import { Task, TaskMode } from '../../src/types/task.types';
import { EvalResult, ErrorTag } from '../../src/types/eval.types';

/**
 * Create a test task with defaults
 */
export function createTask(overrides?: Partial<Task>): Task {
  const id = overrides?.id ?? `task-${Math.random().toString(36).slice(2, 9)}`;
  return {
    id,
    skills: ['test-skill'],
    prompt: 'What is the membrane time constant?',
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

/**
 * Create a successful evaluation result
 */
export function createSuccessResult(overrides?: Partial<EvalResult>): EvalResult {
  return {
    isCorrect: true,
    errorTags: [],
    oneHint: 'No hint needed, you got it right!',
    nextTargets: [],
    confidence: 0.95,
    ...overrides,
  };
}

/**
 * Create a partial success evaluation result
 */
export function createPartialResult(
  score: number = 0.6,
  overrides?: Partial<EvalResult>
): EvalResult {
  return {
    isCorrect: score,
    errorTags: ['minor-error'],
    oneHint: 'Try checking your units',
    nextTargets: ['same-skill'],
    confidence: 0.8,
    ...overrides,
  };
}

/**
 * Create a failure evaluation result
 */
export function createFailureResult(
  errorTags: ErrorTag[] = ['test-error'],
  overrides?: Partial<EvalResult>
): EvalResult {
  return {
    isCorrect: false,
    errorTags,
    oneHint: 'Review the fundamental equation',
    nextTargets: ['remediation-skill'],
    confidence: 0.9,
    ...overrides,
  };
}

/**
 * Create a series of tasks for testing history
 */
export function createTaskHistory(count: number): Task[] {
  return Array.from({ length: count }, (_, i) =>
    createTask({
      id: `task-${i}`,
      skills: [`skill-${i % 3}`],
      metadata: {
        difficulty: (i % 5) + 1,
        estimatedTime: 5,
        conceptNodes: ['basics'],
      },
    })
  );
}

/**
 * All task modes for iteration
 */
export const allTaskModes: TaskMode[] = ['practice', 'test', 'transfer'];
