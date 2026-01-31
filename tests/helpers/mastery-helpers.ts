import { MasteryEstimate } from '../../src/types/learner.types';

/**
 * Create a mastery map from a simple object
 *
 * Usage:
 *   const masteryMap = createMasteryMap({
 *     'skill-a': 0.8,
 *     'skill-b': 0.6,
 *     'skill-c': 0.3,
 *   });
 */
export function createMasteryMap(
  skills: Record<string, number>,
  defaultDate: Date = new Date('2026-01-01T00:00:00Z')
): Map<string, MasteryEstimate> {
  const map = new Map<string, MasteryEstimate>();

  for (const [skillId, level] of Object.entries(skills)) {
    map.set(skillId, {
      skillId,
      level,
      lastPracticed: defaultDate,
      successStreak: level >= 0.8 ? 3 : 0,
      attempts: Math.ceil(level * 10),
    });
  }

  return map;
}

/**
 * Create an empty mastery map
 */
export function createEmptyMasteryMap(): Map<string, MasteryEstimate> {
  return new Map();
}

/**
 * Create a mastery map where all skills have the same level
 */
export function createUniformMasteryMap(
  skillIds: string[],
  level: number
): Map<string, MasteryEstimate> {
  const skills: Record<string, number> = {};
  for (const id of skillIds) {
    skills[id] = level;
  }
  return createMasteryMap(skills);
}

/**
 * Check if a node's skills are all mastered at a threshold
 */
export function areSkillsMastered(
  masteryMap: Map<string, MasteryEstimate>,
  skillIds: string[],
  threshold: number = 0.6
): boolean {
  return skillIds.every(skillId => {
    const mastery = masteryMap.get(skillId);
    return mastery && mastery.level >= threshold;
  });
}

/**
 * Get the average mastery level for a set of skills
 */
export function getAverageMastery(
  masteryMap: Map<string, MasteryEstimate>,
  skillIds: string[]
): number {
  if (skillIds.length === 0) return 0;

  const total = skillIds.reduce((sum, skillId) => {
    const mastery = masteryMap.get(skillId);
    return sum + (mastery?.level ?? 0);
  }, 0);

  return total / skillIds.length;
}
