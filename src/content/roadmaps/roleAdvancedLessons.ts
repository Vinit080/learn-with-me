import { buildRoleLesson, SPECS_A } from '@/content/roadmaps/roleAdvancedLessonsA';
import { SPECS_B } from '@/content/roadmaps/roleAdvancedLessonsB';
import type { LessonDocument } from '@/domain/types/lesson';
import type { RoadmapRoleId } from '@/services/roadmapGenerator/roadmapGenerator';

const ALL_SPECS = [...SPECS_A, ...SPECS_B];

export const ALL_ROLE_ADVANCED_LESSONS: LessonDocument[] = ALL_SPECS.map(buildRoleLesson);

export function getAdvancedLessonIdsForRole(roleId: RoadmapRoleId): string[] {
  return ALL_SPECS.filter((s) => s.roleId === roleId).map((s) => s.id);
}
