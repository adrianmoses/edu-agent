import { LearnerState, MasteryEstimate } from '../../src/types/learner.types';
import { Task } from '../../src/types/task.types';
import { ErrorTag } from '../../src/types/eval.types';
import { createTestTask } from '../fixtures/learner-state.fixture';

/**
 * Fluent builder for LearnerState to make test setup easier
 *
 * Usage:
 *   const state = new LearnerStateBuilder()
 *     .withMastery('skill-a', 0.8)
 *     .withMastery('skill-b', 0.9)
 *     .withRecentErrors(['error-1', 'error-1', 'error-1'])
 *     .withCurrentFocus('intermediate')
 *     .build();
 */
export class LearnerStateBuilder {
  private state: LearnerState;

  constructor(learnerId: string = 'test-learner') {
    this.state = {
      learnerId,
      goal: 'Test goal',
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
    };
  }

  /**
   * Set the current focus node
   */
  withCurrentFocus(nodeId: string): this {
    this.state.currentFocus = nodeId;
    this.state.visitedNodes.add(nodeId);
    return this;
  }

  /**
   * Set mastery for a skill
   */
  withMastery(skillId: string, level: number, overrides?: Partial<MasteryEstimate>): this {
    this.state.masteryEstimates.set(skillId, {
      skillId,
      level,
      lastPracticed: new Date('2026-01-01T00:00:00Z'),
      successStreak: level >= 0.8 ? 3 : 0,
      attempts: 5,
      ...overrides,
    });

    if (level >= 0.8) {
      this.state.demonstratedUnderstanding.add(skillId);
    }

    return this;
  }

  /**
   * Set mastery for multiple skills at once
   */
  withMasteryBulk(skills: Record<string, number>): this {
    for (const [skillId, level] of Object.entries(skills)) {
      this.withMastery(skillId, level);
    }
    return this;
  }

  /**
   * Set all skills in a node to a mastery level
   */
  withNodeMastery(nodeSkills: string[], level: number): this {
    for (const skillId of nodeSkills) {
      this.withMastery(skillId, level);
    }
    return this;
  }

  /**
   * Set recent errors
   */
  withRecentErrors(errors: ErrorTag[]): this {
    this.state.recentErrors = errors;
    return this;
  }

  /**
   * Add a recent task
   */
  withRecentTask(taskOrOverrides?: Task | Partial<Task>): this {
    const task = taskOrOverrides && 'id' in taskOrOverrides && taskOrOverrides.prompt
      ? taskOrOverrides as Task
      : createTestTask(taskOrOverrides as Partial<Task>);

    this.state.recentTasks = [task, ...this.state.recentTasks].slice(0, 10);
    return this;
  }

  /**
   * Set recent tasks array directly
   */
  withRecentTasks(tasks: Task[]): this {
    this.state.recentTasks = tasks;
    return this;
  }

  /**
   * Set preferred difficulty
   */
  withPreferredDifficulty(difficulty: number): this {
    this.state.preferredDifficulty = difficulty;
    return this;
  }

  /**
   * Add visited nodes
   */
  withVisitedNodes(nodeIds: string[]): this {
    for (const id of nodeIds) {
      this.state.visitedNodes.add(id);
    }
    return this;
  }

  /**
   * Set total tasks completed
   */
  withTasksCompleted(count: number): this {
    this.state.totalTasksCompleted = count;
    return this;
  }

  /**
   * Set error patterns
   */
  withErrorPatterns(patterns: Record<ErrorTag, number>): this {
    this.state.errorPatterns = new Map(Object.entries(patterns) as [ErrorTag, number][]);
    return this;
  }

  /**
   * Set goal
   */
  withGoal(goal: string): this {
    this.state.goal = goal;
    return this;
  }

  /**
   * Build the final state
   */
  build(): LearnerState {
    return { ...this.state };
  }
}
