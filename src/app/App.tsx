import { lazy, Suspense } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/app/AppShell';
import { PlanWorkspaceProvider } from '@/contexts/PlanWorkspaceContext';

const JourneyPage = lazy(() => import('@/features/journey/JourneyPage'));
const LearnersPage = lazy(() => import('@/features/learners/LearnersPage'));
const AnalyticsPage = lazy(() =>
  import('@/features/analytics/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })),
);
const CareerPage = lazy(() =>
  import('@/features/career/CareerPage').then((m) => ({ default: m.CareerPage })),
);
const LearnPage = lazy(() =>
  import('@/features/learning/LearnPage').then((m) => ({ default: m.LearnPage })),
);
const TodayPage = lazy(() =>
  import('@/features/planner/TodayPage').then((m) => ({ default: m.TodayPage })),
);
const PracticePage = lazy(() =>
  import('@/features/practice/PracticePage').then((m) => ({ default: m.PracticePage })),
);
const ProjectsPage = lazy(() =>
  import('@/features/projects/ProjectsPage').then((m) => ({ default: m.ProjectsPage })),
);
const RevisionPage = lazy(() =>
  import('@/features/revision/RevisionPage').then((m) => ({ default: m.RevisionPage })),
);
const RoadmapPage = lazy(() =>
  import('@/features/roadmap/RoadmapPage').then((m) => ({ default: m.RoadmapPage })),
);
const SettingsPage = lazy(() =>
  import('@/features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);

function RouteLoadingFallback() {
  return (
    <div aria-busy="true" className="space-y-4">
      <div className="h-8 w-48 rounded-lg bg-[var(--bg-surface)]" />
      <div className="h-36 rounded-xl bg-[var(--bg-surface)]" />
    </div>
  );
}

export function AppRoutes() {
  return (
    <PlanWorkspaceProvider>
      <AppShell>
        <Suspense fallback={<RouteLoadingFallback />}>
          <Routes>
            <Route path="/" element={<Navigate to="/today" replace />} />
            <Route path="/today" element={<TodayPage />} />
            <Route path="/journey" element={<JourneyPage />} />
            <Route path="/learners" element={<LearnersPage />} />
            <Route path="/roadmap" element={<RoadmapPage />} />
            <Route path="/learn" element={<LearnPage />} />
            <Route path="/practice" element={<PracticePage />} />
            <Route path="/revision" element={<RevisionPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/career" element={<CareerPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/today" replace />} />
          </Routes>
        </Suspense>
      </AppShell>
    </PlanWorkspaceProvider>
  );
}

export function App() {
  return (
    <HashRouter>
      <AppRoutes />
    </HashRouter>
  );
}

export default App;
