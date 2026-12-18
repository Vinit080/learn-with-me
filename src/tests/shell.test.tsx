import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppRoutes } from '@/app/App';
import { db } from '@/db/dexie/database';

describe('Ascend Phase 1 Shell, Navigation & Accessibility', () => {
  beforeEach(async () => {
    await db.transaction('rw', db.tables, async () => {
      for (const table of db.tables) {
        await table.clear();
      }
    });
    localStorage.clear();
  });

  it('renders first-run XLSX import prompt with no fake analytics and all desktop routes', async () => {
    render(
      <MemoryRouter initialEntries={['/today']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    expect(
      await screen.findByText(/Import your canonical workbook for Today/i),
    ).toBeInTheDocument();

    const navLabels = [
      'Today',
      'Weekly plan',
      'Learners',
      'Roadmap',
      'Learn',
      'Practice',
      'Revision',
      'Projects',
      'Career',
      'Analytics',
      'Settings',
    ];
    for (const label of navLabels) {
      expect(screen.getAllByRole('link', { name: label }).length).toBeGreaterThanOrEqual(1);
    }
  });

  it('opens Command Palette via Search button and navigates to Settings', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/today']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await screen.findByText(/Import your canonical workbook for Today/i);

    const searchBtn = screen.getByRole('button', {
      name: /Open search and command palette/i,
    });
    await user.click(searchBtn);

    const paletteInput = await screen.findByPlaceholderText(
      /Jump to view, node, task ID, or resource/i,
    );
    await user.type(paletteInput, 'Settings');
    await user.keyboard('{Enter}');

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Settings & Canonical Data/i }),
      ).toBeInTheDocument();
    });
  });

  it('switches theme preference and reduced motion preference in Settings', async () => {
    const user = userEvent.setup();
    const meta = document.createElement('meta');
    meta.setAttribute('name', 'color-scheme');
    meta.setAttribute('content', 'dark');
    document.head.appendChild(meta);

    render(
      <MemoryRouter initialEntries={['/settings']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    const lightRadio = await screen.findByRole('radio', { name: 'Light' });
    await user.click(lightRadio);
    expect(meta.getAttribute('content')).toBe('light');

    const motionCheckbox = screen.getByRole('checkbox', {
      name: /Enable reduced motion across Ascend UI/i,
    });
    await user.click(motionCheckbox);
    expect(document.documentElement.dataset.reducedMotion).toBe('true');

    meta.remove();
  });
});
