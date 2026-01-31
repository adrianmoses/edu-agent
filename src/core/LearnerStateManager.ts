import * as fs from 'fs/promises';
import * as path from 'path';
import {
  LearnerState,
  MasteryEstimate,
  serializeLearnerState,
  deserializeLearnerState,
} from '../types/learner.types';
import { Task } from '../types/task.types';
import { EvalResult, ErrorTag } from '../types/eval.types';
import { EMA, HISTORY, DIFFICULTY, MASTERY } from '../constants';

export class LearnerStateManager {
  constructor(private dataDir: string) {}

  /**
   * Load learner state from JSON file
   */
  async loadState(learnerId: string): Promise<LearnerState> {
    const filePath = this.getFilePath(learnerId);

    try {
      const data = await fs.readFile(filePath, 'utf-8');
      const json = JSON.parse(data);
      return deserializeLearnerState(json);
    } catch (error: any) {
      if (error.code === 'ENOENT') {
        throw new Error(`Learner state not found: ${learnerId}`);
      }
      throw error;
    }
  }

  /**
   * Save learner state to JSON file
   */
  async saveState(state: LearnerState): Promise<void> {
    const filePath = this.getFilePath(state.learnerId);

    // Ensure directory exists
    await fs.mkdir(this.dataDir, { recursive: true });

    const serialized = serializeLearnerState(state);
    await fs.writeFile(filePath, JSON.stringify(serialized, null, 2), 'utf-8');
  }

  /**
   * Check if learner state exists
   */
  async exists(learnerId: string): Promise<boolean> {
    try {
      await fs.access(this.getFilePath(learnerId));
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Create new learner state
   */
  createNewLearner(
    learnerId: string,
    goal: string,
    startingNodeId: string = 'basic-electrophysics'
  ): LearnerState {
    return {
      learnerId,
      goal,
      currentFocus: startingNodeId,
      recentTasks: [],
      recentErrors: [],
      masteryEstimates: new Map(),
      visitedNodes: new Set([startingNodeId]),
      demonstratedUnderstanding: new Set(),
      errorPatterns: new Map(),
      preferredDifficulty: DIFFICULTY.DEFAULT,
      createdAt: new Date(),
      lastActive: new Date(),
      totalTasksCompleted: 0,
    };
  }

  /**
   * Update state after task evaluation
   */
  updateState(
    state: LearnerState,
    task: Task,
    result: EvalResult
  ): LearnerState {
    const updated = { ...state };

    // Update recent tasks (keep last N)
    updated.recentTasks = [task, ...state.recentTasks].slice(0, HISTORY.MAX_RECENT);

    // Update recent errors (keep last N)
    updated.recentErrors = [
      ...result.errorTags,
      ...state.recentErrors,
    ].slice(0, HISTORY.MAX_RECENT);

    // Update mastery estimates for each skill in the task
    updated.masteryEstimates = new Map(state.masteryEstimates);
    for (const skillId of task.skills) {
      const current = state.masteryEstimates.get(skillId) || {
        skillId,
        level: 0,
        lastPracticed: new Date(),
        successStreak: 0,
        attempts: 0,
      };

      const isSuccess = typeof result.isCorrect === 'boolean'
        ? result.isCorrect
        : result.isCorrect > 0.7;

      // Update mastery level using exponential moving average
      const newLevel = typeof result.isCorrect === 'number'
        ? EMA.OLD_WEIGHT * current.level + EMA.NEW_WEIGHT * result.isCorrect
        : isSuccess
          ? Math.min(1.0, current.level + 0.1)
          : Math.max(0.0, current.level - 0.05);

      updated.masteryEstimates.set(skillId, {
        skillId,
        level: newLevel,
        lastPracticed: new Date(),
        successStreak: isSuccess ? current.successStreak + 1 : 0,
        attempts: current.attempts + 1,
      });
    }

    // Update error patterns
    updated.errorPatterns = new Map(state.errorPatterns);
    for (const tag of result.errorTags) {
      updated.errorPatterns.set(
        tag,
        (updated.errorPatterns.get(tag) || 0) + 1
      );
    }

    // Update visited nodes
    updated.visitedNodes = new Set(state.visitedNodes);
    for (const nodeId of task.metadata.conceptNodes) {
      updated.visitedNodes.add(nodeId);
    }

    // Update demonstrated understanding
    updated.demonstratedUnderstanding = new Set(state.demonstratedUnderstanding);
    const highSuccess = typeof result.isCorrect === 'boolean'
      ? result.isCorrect
      : result.isCorrect > 0.8;

    if (highSuccess) {
      for (const skillId of task.skills) {
        updated.demonstratedUnderstanding.add(skillId);
      }
    }

    // Update current focus if appropriate
    if (task.metadata.conceptNodes.length > 0) {
      updated.currentFocus = task.metadata.conceptNodes[0];
    }

    // Adjust preferred difficulty based on performance
    updated.preferredDifficulty = this.adjustPreferredDifficulty(
      state.preferredDifficulty,
      task.metadata.difficulty,
      result.isCorrect
    );

    // Update metadata
    updated.lastActive = new Date();
    updated.totalTasksCompleted += 1;

    return updated;
  }

  /**
   * Adjust preferred difficulty based on performance
   */
  adjustPreferredDifficulty(
    current: number,
    taskDifficulty: number,
    isCorrect: boolean | number
  ): number {
    const success = typeof isCorrect === 'boolean' ? isCorrect : isCorrect > 0.7;

    // If task was too easy and they succeeded, increase difficulty
    if (success && taskDifficulty < current) {
      return Math.min(DIFFICULTY.MAX, current + DIFFICULTY.INCREASE_STEP);
    }

    // If task was appropriate difficulty and they failed, decrease difficulty
    if (!success && taskDifficulty >= current) {
      return Math.max(DIFFICULTY.MIN, current - DIFFICULTY.DECREASE_STEP);
    }

    // Otherwise, slowly move toward task difficulty
    return current * DIFFICULTY.CURRENT_WEIGHT + taskDifficulty * DIFFICULTY.TASK_WEIGHT;
  }

  /**
   * Get file path for learner state
   */
  private getFilePath(learnerId: string): string {
    return path.join(this.dataDir, `${learnerId}.json`);
  }

  /**
   * List all learner IDs
   */
  async listLearners(): Promise<string[]> {
    try {
      const files = await fs.readdir(this.dataDir);
      return files
        .filter(file => file.endsWith('.json'))
        .map(file => file.replace('.json', ''));
    } catch (error: any) {
      if (error.code === 'ENOENT') {
        return [];
      }
      throw error;
    }
  }

  /**
   * Delete learner state
   */
  async deleteLearner(learnerId: string): Promise<void> {
    const filePath = this.getFilePath(learnerId);
    await fs.unlink(filePath);
  }

  /**
   * Get summary statistics for a learner
   */
  getSummary(state: LearnerState): {
    totalSkillsAttempted: number;
    totalSkillsMastered: number;
    averageMastery: number;
    mostCommonErrors: Array<{ tag: ErrorTag; count: number }>;
  } {
    const totalSkillsAttempted = state.masteryEstimates.size;
    const totalSkillsMastered = Array.from(state.masteryEstimates.values())
      .filter(m => m.level >= MASTERY.HIGH).length;

    const totalMastery = Array.from(state.masteryEstimates.values())
      .reduce((sum, m) => sum + m.level, 0);
    const averageMastery = totalSkillsAttempted > 0
      ? totalMastery / totalSkillsAttempted
      : 0;

    const mostCommonErrors = Array.from(state.errorPatterns.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      totalSkillsAttempted,
      totalSkillsMastered,
      averageMastery,
      mostCommonErrors,
    };
  }
}
