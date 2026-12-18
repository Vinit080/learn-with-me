import type { PlanTask } from '@/domain/types/plan';

export function routeForTask(task: PlanTask) {
  const id = encodeURIComponent(task.task_id);
  switch (task.task_type) {
    case 'dsa_problem':
    case 'sql_exercise':
      return `/practice?task=${id}`;
    case 'project_milestone':
      return `/projects?task=${id}`;
    case 'mock_interview':
      return `/career?mock=${id}`;
    default:
      return `/learn?task=${id}`;
  }
}
