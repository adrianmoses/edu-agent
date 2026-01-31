import { z } from 'zod';
import { Task } from './task.types';
import { ErrorTag } from './eval.types';

export interface MasteryEstimate {
  skillId: string;
  level: number;              // 0.0 (no mastery) to 1.0 (mastered)
  lastPracticed: Date;
  successStreak: number;      // Consecutive successes
  attempts: number;           // Total attempts on this skill
}

export interface LearnerState {
  learnerId: string;

  // Short-term memory (OpenAI approach)
  recentTasks: Task[];
  recentErrors: ErrorTag[];
  masteryEstimates: Map<string, MasteryEstimate>;

  // Long-term goals (Anthropic approach)
  goal: string;
  currentFocus: string;
  visitedNodes: Set<string>;
  demonstratedUnderstanding: Set<string>;

  // Combined tracking
  errorPatterns: Map<ErrorTag, number>;
  preferredDifficulty: number;

  // Metadata
  createdAt: Date;
  lastActive: Date;
  totalTasksCompleted: number;
}

// Zod schemas for validation
export const MasteryEstimateSchema = z.object({
  skillId: z.string(),
  level: z.number().min(0).max(1),
  lastPracticed: z.date(),
  successStreak: z.number().nonnegative(),
  attempts: z.number().nonnegative(),
});

// Helper for JSON serialization (Maps and Sets need special handling)
export interface SerializedLearnerState {
  learnerId: string;
  recentTasks: Task[];
  recentErrors: ErrorTag[];
  masteryEstimates: [string, MasteryEstimate][];
  goal: string;
  currentFocus: string;
  visitedNodes: string[];
  demonstratedUnderstanding: string[];
  errorPatterns: [ErrorTag, number][];
  preferredDifficulty: number;
  createdAt: string;
  lastActive: string;
  totalTasksCompleted: number;
}

export function serializeLearnerState(state: LearnerState): SerializedLearnerState {
  return {
    learnerId: state.learnerId,
    recentTasks: state.recentTasks,
    recentErrors: state.recentErrors,
    masteryEstimates: Array.from(state.masteryEstimates.entries()),
    goal: state.goal,
    currentFocus: state.currentFocus,
    visitedNodes: Array.from(state.visitedNodes),
    demonstratedUnderstanding: Array.from(state.demonstratedUnderstanding),
    errorPatterns: Array.from(state.errorPatterns.entries()),
    preferredDifficulty: state.preferredDifficulty,
    createdAt: state.createdAt.toISOString(),
    lastActive: state.lastActive.toISOString(),
    totalTasksCompleted: state.totalTasksCompleted,
  };
}

export function deserializeLearnerState(data: SerializedLearnerState): LearnerState {
  return {
    learnerId: data.learnerId,
    recentTasks: data.recentTasks.map(task => ({
      ...task,
      generatedAt: new Date(task.generatedAt),
    })),
    recentErrors: data.recentErrors,
    masteryEstimates: new Map(data.masteryEstimates.map(([k, v]) => [
      k,
      { ...v, lastPracticed: new Date(v.lastPracticed) },
    ])),
    goal: data.goal,
    currentFocus: data.currentFocus,
    visitedNodes: new Set(data.visitedNodes),
    demonstratedUnderstanding: new Set(data.demonstratedUnderstanding),
    errorPatterns: new Map(data.errorPatterns),
    preferredDifficulty: data.preferredDifficulty,
    createdAt: new Date(data.createdAt),
    lastActive: new Date(data.lastActive),
    totalTasksCompleted: data.totalTasksCompleted,
  };
}
