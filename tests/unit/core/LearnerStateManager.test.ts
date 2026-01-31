import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import * as fs from 'fs/promises';
import * as path from 'path';
import { LearnerStateManager } from '../../../src/core/LearnerStateManager';
import { createFreshLearnerState, createTestTask, createMasteryEstimate } from '../../fixtures/learner-state.fixture';
import { createTask, createSuccessResult, createFailureResult, createPartialResult } from '../../fixtures/tasks.fixture';
import { LearnerStateBuilder } from '../../helpers/state-builder';
import { EMA, HISTORY, DIFFICULTY, MASTERY } from '../../../src/constants';
import { serializeLearnerState } from '../../../src/types/learner.types';

// Mock the fs module
vi.mock('fs/promises');

describe('LearnerStateManager', () => {
  let manager: LearnerStateManager;
  const testDataDir = '/test/data/learner-states';

  beforeEach(() => {
    manager = new LearnerStateManager(testDataDir);
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('loadState', () => {
    it('should load and deserialize state from file', async () => {
      const originalState = createFreshLearnerState({ learnerId: 'test-learner' });
      const serialized = serializeLearnerState(originalState);

      vi.mocked(fs.readFile).mockResolvedValue(JSON.stringify(serialized));

      const loaded = await manager.loadState('test-learner');

      expect(fs.readFile).toHaveBeenCalledWith(
        path.join(testDataDir, 'test-learner.json'),
        'utf-8'
      );
      expect(loaded.learnerId).toBe('test-learner');
      expect(loaded.masteryEstimates).toBeInstanceOf(Map);
      expect(loaded.visitedNodes).toBeInstanceOf(Set);
    });

    it('should throw error when file not found', async () => {
      const error = new Error('File not found') as NodeJS.ErrnoException;
      error.code = 'ENOENT';
      vi.mocked(fs.readFile).mockRejectedValue(error);

      await expect(manager.loadState('nonexistent')).rejects.toThrow(
        'Learner state not found: nonexistent'
      );
    });

    it('should rethrow non-ENOENT errors', async () => {
      const error = new Error('Permission denied') as NodeJS.ErrnoException;
      error.code = 'EACCES';
      vi.mocked(fs.readFile).mockRejectedValue(error);

      await expect(manager.loadState('test')).rejects.toThrow('Permission denied');
    });
  });

  describe('saveState', () => {
    it('should serialize and save state to file', async () => {
      const state = createFreshLearnerState({ learnerId: 'save-test' });

      vi.mocked(fs.mkdir).mockResolvedValue(undefined);
      vi.mocked(fs.writeFile).mockResolvedValue(undefined);

      await manager.saveState(state);

      expect(fs.mkdir).toHaveBeenCalledWith(testDataDir, { recursive: true });
      expect(fs.writeFile).toHaveBeenCalledWith(
        path.join(testDataDir, 'save-test.json'),
        expect.any(String),
        'utf-8'
      );

      // Verify JSON structure
      const writtenData = vi.mocked(fs.writeFile).mock.calls[0][1] as string;
      const parsed = JSON.parse(writtenData);
      expect(parsed.learnerId).toBe('save-test');
      expect(Array.isArray(parsed.masteryEstimates)).toBe(true);
    });

    it('should create directory if it does not exist', async () => {
      const state = createFreshLearnerState();

      vi.mocked(fs.mkdir).mockResolvedValue(undefined);
      vi.mocked(fs.writeFile).mockResolvedValue(undefined);

      await manager.saveState(state);

      expect(fs.mkdir).toHaveBeenCalledWith(testDataDir, { recursive: true });
    });
  });

  describe('exists', () => {
    it('should return true when file exists', async () => {
      vi.mocked(fs.access).mockResolvedValue(undefined);

      const exists = await manager.exists('test-learner');

      expect(exists).toBe(true);
      expect(fs.access).toHaveBeenCalledWith(
        path.join(testDataDir, 'test-learner.json')
      );
    });

    it('should return false when file does not exist', async () => {
      vi.mocked(fs.access).mockRejectedValue(new Error('Not found'));

      const exists = await manager.exists('nonexistent');

      expect(exists).toBe(false);
    });
  });

  describe('createNewLearner', () => {
    it('should create state with correct defaults', () => {
      const state = manager.createNewLearner('new-learner', 'Learn comp neuro');

      expect(state.learnerId).toBe('new-learner');
      expect(state.goal).toBe('Learn comp neuro');
      expect(state.currentFocus).toBe('basic-electrophysics');
      expect(state.recentTasks).toHaveLength(0);
      expect(state.recentErrors).toHaveLength(0);
      expect(state.masteryEstimates.size).toBe(0);
      expect(state.visitedNodes.has('basic-electrophysics')).toBe(true);
      expect(state.preferredDifficulty).toBe(DIFFICULTY.DEFAULT);
      expect(state.totalTasksCompleted).toBe(0);
    });

    it('should accept custom starting node', () => {
      const state = manager.createNewLearner('new-learner', 'Goal', 'custom-start');

      expect(state.currentFocus).toBe('custom-start');
      expect(state.visitedNodes.has('custom-start')).toBe(true);
    });
  });

  describe('updateState', () => {
    describe('recent tasks and errors', () => {
      it('should prepend new task to recentTasks', () => {
        const state = createFreshLearnerState();
        const task = createTask({ id: 'new-task' });
        const result = createSuccessResult();

        const updated = manager.updateState(state, task, result);

        expect(updated.recentTasks[0].id).toBe('new-task');
      });

      it('should limit recentTasks to HISTORY.MAX_RECENT', () => {
        const existingTasks = Array.from({ length: 15 }, (_, i) =>
          createTask({ id: `old-task-${i}` })
        );
        const state = createFreshLearnerState({ recentTasks: existingTasks });
        const task = createTask({ id: 'new-task' });
        const result = createSuccessResult();

        const updated = manager.updateState(state, task, result);

        expect(updated.recentTasks).toHaveLength(HISTORY.MAX_RECENT);
        expect(updated.recentTasks[0].id).toBe('new-task');
      });

      it('should prepend new errors to recentErrors', () => {
        const state = createFreshLearnerState();
        const task = createTask();
        const result = createFailureResult(['error-1', 'error-2']);

        const updated = manager.updateState(state, task, result);

        expect(updated.recentErrors[0]).toBe('error-1');
        expect(updated.recentErrors[1]).toBe('error-2');
      });

      it('should limit recentErrors to HISTORY.MAX_RECENT', () => {
        const existingErrors = Array.from({ length: 15 }, (_, i) => `old-error-${i}`);
        const state = createFreshLearnerState({ recentErrors: existingErrors });
        const task = createTask();
        const result = createFailureResult(['new-error']);

        const updated = manager.updateState(state, task, result);

        expect(updated.recentErrors).toHaveLength(HISTORY.MAX_RECENT);
        expect(updated.recentErrors[0]).toBe('new-error');
      });
    });

    describe('mastery calculation with EMA', () => {
      it('should apply EMA formula for numeric scores', () => {
        const state = new LearnerStateBuilder()
          .withMastery('skill-a', 0.5)
          .build();
        const task = createTask({ skills: ['skill-a'] });
        const result = createPartialResult(0.8);

        const updated = manager.updateState(state, task, result);
        const newMastery = updated.masteryEstimates.get('skill-a')!.level;

        // Expected: 0.7 * 0.5 + 0.3 * 0.8 = 0.35 + 0.24 = 0.59
        const expected = EMA.OLD_WEIGHT * 0.5 + EMA.NEW_WEIGHT * 0.8;
        expect(newMastery).toBeCloseTo(expected, 5);
      });

      it('should use EMA.OLD_WEIGHT and EMA.NEW_WEIGHT', () => {
        const initialMastery = 0.4;
        const newScore = 1.0;

        const state = new LearnerStateBuilder()
          .withMastery('skill-a', initialMastery)
          .build();
        const task = createTask({ skills: ['skill-a'] });
        const result = createPartialResult(newScore);

        const updated = manager.updateState(state, task, result);
        const newMastery = updated.masteryEstimates.get('skill-a')!.level;

        const expected = EMA.OLD_WEIGHT * initialMastery + EMA.NEW_WEIGHT * newScore;
        expect(newMastery).toBeCloseTo(expected, 5);
      });

      it('should increase mastery by 0.1 for boolean true success', () => {
        const state = new LearnerStateBuilder()
          .withMastery('skill-a', 0.5)
          .build();
        const task = createTask({ skills: ['skill-a'] });
        const result = createSuccessResult({ isCorrect: true });

        const updated = manager.updateState(state, task, result);
        const newMastery = updated.masteryEstimates.get('skill-a')!.level;

        expect(newMastery).toBeCloseTo(0.6, 5);
      });

      it('should decrease mastery by 0.05 for boolean false failure', () => {
        const state = new LearnerStateBuilder()
          .withMastery('skill-a', 0.5)
          .build();
        const task = createTask({ skills: ['skill-a'] });
        const result = createFailureResult([], { isCorrect: false });

        const updated = manager.updateState(state, task, result);
        const newMastery = updated.masteryEstimates.get('skill-a')!.level;

        expect(newMastery).toBeCloseTo(0.45, 5);
      });

      it('should cap mastery at 1.0', () => {
        const state = new LearnerStateBuilder()
          .withMastery('skill-a', 0.95)
          .build();
        const task = createTask({ skills: ['skill-a'] });
        const result = createSuccessResult({ isCorrect: true });

        const updated = manager.updateState(state, task, result);
        const newMastery = updated.masteryEstimates.get('skill-a')!.level;

        expect(newMastery).toBe(1.0);
      });

      it('should floor mastery at 0.0', () => {
        const state = new LearnerStateBuilder()
          .withMastery('skill-a', 0.02)
          .build();
        const task = createTask({ skills: ['skill-a'] });
        const result = createFailureResult([], { isCorrect: false });

        const updated = manager.updateState(state, task, result);
        const newMastery = updated.masteryEstimates.get('skill-a')!.level;

        expect(newMastery).toBe(0);
      });

      it('should initialize mastery for new skills', () => {
        const state = createFreshLearnerState();
        const task = createTask({ skills: ['new-skill'] });
        const result = createPartialResult(0.6);

        const updated = manager.updateState(state, task, result);

        expect(updated.masteryEstimates.has('new-skill')).toBe(true);
        // EMA: 0.7 * 0 + 0.3 * 0.6 = 0.18
        const newMastery = updated.masteryEstimates.get('new-skill')!.level;
        expect(newMastery).toBeCloseTo(0.18, 5);
      });

      it('should update multiple skills in same task', () => {
        const state = new LearnerStateBuilder()
          .withMastery('skill-a', 0.5)
          .withMastery('skill-b', 0.6)
          .build();
        const task = createTask({ skills: ['skill-a', 'skill-b'] });
        const result = createPartialResult(0.8);

        const updated = manager.updateState(state, task, result);

        expect(updated.masteryEstimates.get('skill-a')!.level).toBeCloseTo(
          EMA.OLD_WEIGHT * 0.5 + EMA.NEW_WEIGHT * 0.8, 5
        );
        expect(updated.masteryEstimates.get('skill-b')!.level).toBeCloseTo(
          EMA.OLD_WEIGHT * 0.6 + EMA.NEW_WEIGHT * 0.8, 5
        );
      });

      it('should increment attempts counter', () => {
        const state = new LearnerStateBuilder()
          .withMastery('skill-a', 0.5, { attempts: 3 })
          .build();
        const task = createTask({ skills: ['skill-a'] });
        const result = createSuccessResult();

        const updated = manager.updateState(state, task, result);

        expect(updated.masteryEstimates.get('skill-a')!.attempts).toBe(4);
      });

      it('should increment success streak on success', () => {
        const state = new LearnerStateBuilder()
          .withMastery('skill-a', 0.5, { successStreak: 2 })
          .build();
        const task = createTask({ skills: ['skill-a'] });
        const result = createSuccessResult({ isCorrect: true });

        const updated = manager.updateState(state, task, result);

        expect(updated.masteryEstimates.get('skill-a')!.successStreak).toBe(3);
      });

      it('should reset success streak on failure', () => {
        const state = new LearnerStateBuilder()
          .withMastery('skill-a', 0.5, { successStreak: 5 })
          .build();
        const task = createTask({ skills: ['skill-a'] });
        const result = createFailureResult([], { isCorrect: false });

        const updated = manager.updateState(state, task, result);

        expect(updated.masteryEstimates.get('skill-a')!.successStreak).toBe(0);
      });

      it('should treat numeric score > 0.7 as success for streak', () => {
        const state = new LearnerStateBuilder()
          .withMastery('skill-a', 0.5, { successStreak: 2 })
          .build();
        const task = createTask({ skills: ['skill-a'] });
        const result = createPartialResult(0.75);

        const updated = manager.updateState(state, task, result);

        expect(updated.masteryEstimates.get('skill-a')!.successStreak).toBe(3);
      });

      it('should update lastPracticed timestamp', () => {
        const oldDate = new Date('2020-01-01');
        const state = new LearnerStateBuilder()
          .withMastery('skill-a', 0.5, { lastPracticed: oldDate })
          .build();
        const task = createTask({ skills: ['skill-a'] });
        const result = createSuccessResult();

        const updated = manager.updateState(state, task, result);

        expect(updated.masteryEstimates.get('skill-a')!.lastPracticed.getTime())
          .toBeGreaterThan(oldDate.getTime());
      });
    });

    describe('error patterns', () => {
      it('should track error patterns', () => {
        const state = createFreshLearnerState();
        const task = createTask();
        const result = createFailureResult(['error-type-1']);

        const updated = manager.updateState(state, task, result);

        expect(updated.errorPatterns.get('error-type-1')).toBe(1);
      });

      it('should increment existing error counts', () => {
        const state = createFreshLearnerState({
          errorPatterns: new Map([['error-type-1', 2]]),
        });
        const task = createTask();
        const result = createFailureResult(['error-type-1']);

        const updated = manager.updateState(state, task, result);

        expect(updated.errorPatterns.get('error-type-1')).toBe(3);
      });

      it('should track multiple error types', () => {
        const state = createFreshLearnerState();
        const task = createTask();
        const result = createFailureResult(['error-1', 'error-2']);

        const updated = manager.updateState(state, task, result);

        expect(updated.errorPatterns.get('error-1')).toBe(1);
        expect(updated.errorPatterns.get('error-2')).toBe(1);
      });
    });

    describe('visited nodes and demonstrated understanding', () => {
      it('should add task concept nodes to visited nodes', () => {
        const state = createFreshLearnerState();
        const task = createTask({
          metadata: { difficulty: 2, estimatedTime: 5, conceptNodes: ['new-node'] },
        });
        const result = createSuccessResult();

        const updated = manager.updateState(state, task, result);

        expect(updated.visitedNodes.has('new-node')).toBe(true);
      });

      it('should add skills to demonstrated understanding on high success', () => {
        const state = createFreshLearnerState();
        const task = createTask({ skills: ['skill-a'] });
        const result = createSuccessResult({ isCorrect: true });

        const updated = manager.updateState(state, task, result);

        expect(updated.demonstratedUnderstanding.has('skill-a')).toBe(true);
      });

      it('should add skills on numeric score > 0.8', () => {
        const state = createFreshLearnerState();
        const task = createTask({ skills: ['skill-a'] });
        const result = createPartialResult(0.85);

        const updated = manager.updateState(state, task, result);

        expect(updated.demonstratedUnderstanding.has('skill-a')).toBe(true);
      });

      it('should not add skills on low score', () => {
        const state = createFreshLearnerState();
        const task = createTask({ skills: ['skill-a'] });
        const result = createPartialResult(0.5);

        const updated = manager.updateState(state, task, result);

        expect(updated.demonstratedUnderstanding.has('skill-a')).toBe(false);
      });

      it('should update current focus to first concept node', () => {
        const state = createFreshLearnerState({ currentFocus: 'old-focus' });
        const task = createTask({
          metadata: { difficulty: 2, estimatedTime: 5, conceptNodes: ['new-focus', 'other'] },
        });
        const result = createSuccessResult();

        const updated = manager.updateState(state, task, result);

        expect(updated.currentFocus).toBe('new-focus');
      });
    });

    describe('metadata updates', () => {
      it('should update lastActive timestamp', () => {
        const oldDate = new Date('2020-01-01');
        const state = createFreshLearnerState({ lastActive: oldDate });
        const task = createTask();
        const result = createSuccessResult();

        const updated = manager.updateState(state, task, result);

        expect(updated.lastActive.getTime()).toBeGreaterThan(oldDate.getTime());
      });

      it('should increment totalTasksCompleted', () => {
        const state = createFreshLearnerState({ totalTasksCompleted: 5 });
        const task = createTask();
        const result = createSuccessResult();

        const updated = manager.updateState(state, task, result);

        expect(updated.totalTasksCompleted).toBe(6);
      });
    });
  });

  describe('adjustPreferredDifficulty', () => {
    it('should increase difficulty when success on easy task', () => {
      const current = 3;
      const taskDifficulty = 2; // Below current
      const isCorrect = true;

      const adjusted = manager.adjustPreferredDifficulty(current, taskDifficulty, isCorrect);

      expect(adjusted).toBe(current + DIFFICULTY.INCREASE_STEP);
    });

    it('should decrease difficulty when failure on hard task', () => {
      const current = 3;
      const taskDifficulty = 4; // At or above current
      const isCorrect = false;

      const adjusted = manager.adjustPreferredDifficulty(current, taskDifficulty, isCorrect);

      expect(adjusted).toBe(current - DIFFICULTY.DECREASE_STEP);
    });

    it('should smoothly move toward task difficulty otherwise', () => {
      const current = 3;
      const taskDifficulty = 4;
      const isCorrect = true; // Success, but task was hard

      const adjusted = manager.adjustPreferredDifficulty(current, taskDifficulty, isCorrect);

      const expected = current * DIFFICULTY.CURRENT_WEIGHT + taskDifficulty * DIFFICULTY.TASK_WEIGHT;
      expect(adjusted).toBeCloseTo(expected, 5);
    });

    it('should cap at DIFFICULTY.MAX', () => {
      const adjusted = manager.adjustPreferredDifficulty(
        DIFFICULTY.MAX,
        DIFFICULTY.MAX - 1,
        true
      );

      expect(adjusted).toBe(DIFFICULTY.MAX);
    });

    it('should floor at DIFFICULTY.MIN', () => {
      const adjusted = manager.adjustPreferredDifficulty(
        DIFFICULTY.MIN,
        DIFFICULTY.MIN,
        false
      );

      expect(adjusted).toBe(DIFFICULTY.MIN);
    });

    it('should treat numeric score > 0.7 as success', () => {
      const current = 3;
      const taskDifficulty = 2;
      const isCorrect = 0.75;

      const adjusted = manager.adjustPreferredDifficulty(current, taskDifficulty, isCorrect);

      expect(adjusted).toBe(current + DIFFICULTY.INCREASE_STEP);
    });

    it('should treat numeric score <= 0.7 as failure', () => {
      const current = 3;
      const taskDifficulty = 4;
      const isCorrect = 0.7;

      const adjusted = manager.adjustPreferredDifficulty(current, taskDifficulty, isCorrect);

      expect(adjusted).toBe(current - DIFFICULTY.DECREASE_STEP);
    });
  });

  describe('listLearners', () => {
    it('should list all learner IDs from directory', async () => {
      vi.mocked(fs.readdir).mockResolvedValue([
        'learner1.json',
        'learner2.json',
        'not-json.txt',
      ] as any);

      const learners = await manager.listLearners();

      expect(learners).toEqual(['learner1', 'learner2']);
    });

    it('should return empty array when directory does not exist', async () => {
      const error = new Error('Not found') as NodeJS.ErrnoException;
      error.code = 'ENOENT';
      vi.mocked(fs.readdir).mockRejectedValue(error);

      const learners = await manager.listLearners();

      expect(learners).toEqual([]);
    });

    it('should rethrow non-ENOENT errors', async () => {
      const error = new Error('Permission denied') as NodeJS.ErrnoException;
      error.code = 'EACCES';
      vi.mocked(fs.readdir).mockRejectedValue(error);

      await expect(manager.listLearners()).rejects.toThrow('Permission denied');
    });
  });

  describe('deleteLearner', () => {
    it('should delete learner file', async () => {
      vi.mocked(fs.unlink).mockResolvedValue(undefined);

      await manager.deleteLearner('test-learner');

      expect(fs.unlink).toHaveBeenCalledWith(
        path.join(testDataDir, 'test-learner.json')
      );
    });
  });

  describe('getSummary', () => {
    it('should calculate summary statistics', () => {
      const state = new LearnerStateBuilder()
        .withMastery('skill-a', 0.9)
        .withMastery('skill-b', 0.85)
        .withMastery('skill-c', 0.5)
        .withErrorPatterns({
          'error-1': 5,
          'error-2': 3,
          'error-3': 1,
        })
        .build();

      const summary = manager.getSummary(state);

      expect(summary.totalSkillsAttempted).toBe(3);
      expect(summary.totalSkillsMastered).toBe(2); // >= MASTERY.HIGH
      expect(summary.averageMastery).toBeCloseTo((0.9 + 0.85 + 0.5) / 3, 5);
      expect(summary.mostCommonErrors[0].tag).toBe('error-1');
      expect(summary.mostCommonErrors[0].count).toBe(5);
    });

    it('should return zero average for no skills', () => {
      const state = createFreshLearnerState();

      const summary = manager.getSummary(state);

      expect(summary.averageMastery).toBe(0);
      expect(summary.totalSkillsAttempted).toBe(0);
      expect(summary.totalSkillsMastered).toBe(0);
    });

    it('should limit most common errors to 5', () => {
      const errorPatterns = new Map<string, number>([
        ['e1', 10], ['e2', 9], ['e3', 8], ['e4', 7], ['e5', 6], ['e6', 5], ['e7', 4],
      ]);
      const state = createFreshLearnerState({ errorPatterns });

      const summary = manager.getSummary(state);

      expect(summary.mostCommonErrors).toHaveLength(5);
      expect(summary.mostCommonErrors[0].count).toBe(10);
    });
  });
});
