import { LearnerState, MasteryEstimate } from '../../src/types/learner.types';
import { Task } from '../../src/types/task.types';
import { ErrorTag } from '../../src/types/eval.types';

/**
 * Create a fresh learner state for testing
 */
export function createFreshLearnerState(overrides?: Partial<LearnerState>): LearnerState {
  return {
    learnerId: 'test-learner',
    goal: 'Learn computational neuroscience',
    currentFocus: 'basics',
    recentTasks: [],
    recentErrors: [],
    masteryEstimates: new Map(),
    visitedNodes: new Set(['basics']),
    demonstratedUnderstanding: new Set(),
    errorPatterns: new Map(),
    preferredDifficulty: 2,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    lastActive: new Date('2026-01-01T00:00:00Z'),
    totalTasksCompleted: 0,
    ...overrides,
  };
}

/**
 * Create a learner with some mastery progress
 */
export function createProgressedLearnerState(): LearnerState {
  const masteryEstimates = new Map<string, MasteryEstimate>([
    ['skill-a', createMasteryEstimate('skill-a', 0.9)],
    ['skill-b', createMasteryEstimate('skill-b', 0.85)],
    ['skill-c', createMasteryEstimate('skill-c', 0.7)],
    ['skill-d', createMasteryEstimate('skill-d', 0.6)],
  ]);

  return {
    learnerId: 'test-learner-progressed',
    goal: 'Master all concepts',
    currentFocus: 'fundamentals',
    recentTasks: [],
    recentErrors: [],
    masteryEstimates,
    visitedNodes: new Set(['basics', 'fundamentals']),
    demonstratedUnderstanding: new Set(['skill-a', 'skill-b']),
    errorPatterns: new Map(),
    preferredDifficulty: 3,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    lastActive: new Date('2026-01-15T00:00:00Z'),
    totalTasksCompleted: 10,
  };
}

/**
 * Create a learner with repeated errors (triggers remediation)
 */
export function createLearnerWithRepeatedErrors(
  errorTag: ErrorTag = 'test-error'
): LearnerState {
  return createFreshLearnerState({
    recentErrors: [errorTag, errorTag, errorTag, 'other-error', errorTag],
  });
}

/**
 * Create a learner with recent success (high mastery on recent task skills)
 */
export function createLearnerWithRecentSuccess(): LearnerState {
  const task = createTestTask({ skills: ['skill-a', 'skill-b'] });
  const masteryEstimates = new Map<string, MasteryEstimate>([
    ['skill-a', createMasteryEstimate('skill-a', 0.85)],
    ['skill-b', createMasteryEstimate('skill-b', 0.9)],
  ]);

  return createFreshLearnerState({
    recentTasks: [task],
    masteryEstimates,
  });
}

/**
 * Create a MasteryEstimate helper
 */
export function createMasteryEstimate(
  skillId: string,
  level: number,
  overrides?: Partial<MasteryEstimate>
): MasteryEstimate {
  return {
    skillId,
    level,
    lastPracticed: new Date('2026-01-01T00:00:00Z'),
    successStreak: level >= 0.8 ? 3 : 0,
    attempts: 5,
    ...overrides,
  };
}

/**
 * Create a test Task
 */
export function createTestTask(overrides?: Partial<Task>): Task {
  return {
    id: `task-${Date.now()}`,
    skills: ['skill-a'],
    prompt: 'Test question?',
    expectedResponseType: 'text',
    metadata: {
      difficulty: 2,
      estimatedTime: 5,
      conceptNodes: ['basics'],
    },
    generatedAt: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  };
}
