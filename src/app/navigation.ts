import {
  BarChart3,
  BookOpen,
  Briefcase,
  CalendarCheck,
  Code2,
  FolderGit2,
  MapPinned,
  Users,
  Network,
  RotateCcw,
  Settings,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  id: string;
  label: string;
  shortLabel: string;
  path: string;
  icon: LucideIcon;
  description: string;
  mobilePrimary?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  {
    id: 'today',
    label: 'Today',
    shortLabel: 'Today',
    path: '/today',
    icon: CalendarCheck,
    description: 'Daily schedule, blocks, targets, and study timer',
    mobilePrimary: true,
  },
  {
    id: 'journey',
    label: 'Weekly plan',
    shortLabel: 'Weeks',
    path: '/journey',
    icon: MapPinned,
    description: 'Phase goals, weekly targets and daily assignments',
  },
  {
    id: 'roadmap',
    label: 'Roadmap',
    shortLabel: 'Roadmap',
    path: '/roadmap',
    icon: Network,
    description: 'Interactive skill tree, dependencies, and track progress',
    mobilePrimary: true,
  },
  {
    id: 'learn',
    label: 'Learn',
    shortLabel: 'Learn',
    path: '/learn',
    icon: BookOpen,
    description: 'Structured CS, DSA, SQL, and system design lessons',
    mobilePrimary: true,
  },
  {
    id: 'practice',
    label: 'Practice',
    shortLabel: 'Practice',
    path: '/practice',
    icon: Code2,
    description: 'DSA Java workspace, local SQL scratchpad, and attempts',
    mobilePrimary: true,
  },
  {
    id: 'revision',
    label: 'Revision',
    shortLabel: 'Revision',
    path: '/revision',
    icon: RotateCcw,
    description: '+1/+7/+21 spaced review queue, flashcards, and notebook',
  },
  {
    id: 'projects',
    label: 'Projects',
    shortLabel: 'Projects',
    path: '/projects',
    icon: FolderGit2,
    description: 'EOP, Heimdall, RepoTracker milestones and evidence',
  },
  {
    id: 'career',
    label: 'Career',
    shortLabel: 'Career',
    path: '/career',
    icon: Briefcase,
    description: 'Applications Kanban, referrals, mock interviews, offers',
  },
  {
    id: 'analytics',
    label: 'Analytics',
    shortLabel: 'Analytics',
    path: '/analytics',
    icon: BarChart3,
    description: 'Real adherence, unique solved counts, and reports',
  },
  {
    id: 'learners',
    label: 'Learners',
    shortLabel: 'Learners',
    path: '/learners',
    icon: Users,
    description: 'Enroll, invite or switch learners on this device',
  },
  {
    id: 'settings',
    label: 'Settings',
    shortLabel: 'Settings',
    path: '/settings',
    icon: Settings,
    description: 'Workbook import, JSON backup/restore, theme, and motion',
  },
];

export const MOBILE_PRIMARY_NAV = NAV_ITEMS.filter((item) => item.mobilePrimary);
export const MOBILE_OVERFLOW_NAV = NAV_ITEMS.filter((item) => !item.mobilePrimary);
