import { expect, test } from '@playwright/test';

test('study a week, track completion, enroll a partner and return to the original profile', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Start placement plan' }).click();
  const tracker = page.getByRole('region', { name: 'Roadmap tracker' });
  await expect(tracker).toContainText('0 / 572 tasks');
  await expect(tracker.getByRole('button')).toHaveCount(5);
  const select = page.getByLabel('Study week', { exact: true });
  await tracker.getByRole('button', { name: /Core engineering/ }).click();
  await expect(select).toHaveValue('3');
  await expect(page.getByText('Foundation → Core engineering')).toBeVisible();
  await select.selectOption('1');
  await expect(page.getByText('Java, hashing and the first API')).toBeVisible();
  await expect(page.getByRole('link', { name: /D001.*Two Sum/ })).toHaveAttribute('href', /practice\?task=D001/);
  await page.getByRole('link', { name: /Continue · 18 Dec/ }).click();
  await page.getByRole('button', { name: 'Mark Done', exact: true }).click();
  await expect(page.getByText(/1\/7 tasks done/)).toBeVisible();
  await page.getByRole('link', { name: /Weekly plan →/ }).click();
  await expect(tracker).toContainText('1 / 572 tasks');
  await select.selectOption('20');
  await page.getByRole('link', { name: 'Review week 20' }).click();
  await expect(page.locator('#weekly-review-select')).toHaveValue('20');

  await page.getByRole('link', { name: 'Switch learner, My workspace' }).click();
  await expect(page.getByLabel('Join link')).toHaveValue(/\/ascend\/#\/learners$/);
  await page.getByLabel('New learner name').fill('Ada');
  await page.getByRole('button', { name: 'Enroll learner' }).click();
  await expect(page.getByRole('link', { name: 'Switch learner, Ada' })).toBeVisible();
  await expect(tracker).toContainText('0 / 572 tasks');
  await page.reload();
  await expect(tracker).toContainText('0 / 572 tasks');
  await page.getByRole('link', { name: 'Switch learner, Ada' }).click();
  await page.getByLabel('New learner name').fill('ada');
  await page.getByRole('button', { name: 'Enroll learner' }).click();
  await expect(page.getByRole('alert')).toContainText('already on this device');
  await page.getByRole('button', { name: 'Switch', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Switch learner, My workspace' })).toBeVisible();
  await page.getByRole('link', { name: /Weekly plan →/ }).click();
  await expect(tracker).toContainText('1 / 572 tasks');
});

test('week links open the selected project and mock', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Start placement plan' }).click();
  await page.getByLabel('Study week', { exact: true }).selectOption('12');
  await page.getByRole('link', { name: /P11.*Event processing/ }).click();
  await expect(page.getByRole('button', { name: /P11.*Event processing/ })).toHaveAttribute('aria-current', 'true');
  await page.goto('./#/journey?week=5');
  await page.locator('summary').filter({ hasText: 'Sat, 16 Jan' }).click();
  await page.getByRole('link', { name: /M02.*Java/ }).click();
  await expect(page.locator('#mock-task-select')).toHaveValue('M02');
});

test('focus walkthrough can be skipped, replayed and opens a study task', async ({ page }) => {
  await page.goto('./');
  const open = page.getByRole('button', { name: 'Focus walkthrough' });
  await open.click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Maybe later' }).click();
  await expect(dialog).not.toBeVisible();
  await open.click();
  const next = dialog.getByRole('button', { name: 'Next' });
  await next.click();
  await dialog.getByRole('button', { name: '10 min' }).click();
  await next.click();
  await expect(dialog).toContainText('10 minutes');
  await next.click();
  await dialog.getByRole('button', { name: 'Start week 1' }).click();
  await expect(page.getByRole('region', { name: 'Roadmap tracker' })).toContainText('0 / 572 tasks');
  await open.click();
  await expect(dialog).toContainText('1 / 4');
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
});
