import { describe, it, expect } from 'vitest';
import {
  serializeLearnerState,
  deserializeLearnerState,
  LearnerState,
  MasteryEstimate,
} from '../../src/types/learner.types';
import { createFreshLearnerState, createProgressedLearnerState, createTestTask } from '../fixtures/learner-state.fixture';

describe('learner.types serialization', () => {
  describe('serializeLearnerState', () => {
    it('should serialize Maps to arrays of entries', () => {
      const state = createProgressedLearnerState();
      const serialized = serializeLearnerState(state);

      expect(Array.isArray(serialized.masteryEstimates)).toBe(true);
      expect(serialized.masteryEstimates.length).toBe(state.masteryEstimates.size);

      // Check structure of entries
      const [skillId, estimate] = serialized.masteryEstimates[0];
      expect(typeof skillId).toBe('string');
      expect(estimate).toHaveProperty('skillId');
      expect(estimate).toHaveProperty('level');
    });

    it('should serialize Sets to arrays', () => {
      const state = createProgressedLearnerState();
      const serialized = serializeLearnerState(state);

      expect(Array.isArray(serialized.visitedNodes)).toBe(true);
      expect(serialized.visitedNodes).toContain('basics');
      expect(serialized.visitedNodes).toContain('fundamentals');

      expect(Array.isArray(serialized.demonstratedUnderstanding)).toBe(true);
    });

    it('should serialize Dates to ISO strings', () => {
      const state = createFreshLearnerState();
      const serialized = serializeLearnerState(state);

      expect(typeof serialized.createdAt).toBe('string');
      expect(typeof serialized.lastActive).toBe('string');
      expect(serialized.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    });

    it('should preserve scalar values unchanged', () => {
      const state = createProgressedLearnerState();
      const serialized = serializeLearnerState(state);

      expect(serialized.learnerId).toBe(state.learnerId);
      expect(serialized.goal).toBe(state.goal);
      expect(serialized.currentFocus).toBe(state.currentFocus);
      expect(serialized.preferredDifficulty).toBe(state.preferredDifficulty);
      expect(serialized.totalTasksCompleted).toBe(state.totalTasksCompleted);
    });

    it('should preserve recentTasks array', () => {
      const task = createTestTask();
      const state = createFreshLearnerState({ recentTasks: [task] });
      const serialized = serializeLearnerState(state);

      expect(serialized.recentTasks).toHaveLength(1);
      expect(serialized.recentTasks[0].id).toBe(task.id);
    });

    it('should preserve recentErrors array', () => {
      const state = createFreshLearnerState({ recentErrors: ['error-1', 'error-2'] });
      const serialized = serializeLearnerState(state);

      expect(serialized.recentErrors).toEqual(['error-1', 'error-2']);
    });

    it('should serialize errorPatterns Map', () => {
      const errorPatterns = new Map<string, number>([
        ['error-1', 3],
        ['error-2', 1],
      ]);
      const state = createFreshLearnerState({ errorPatterns });
      const serialized = serializeLearnerState(state);

      expect(Array.isArray(serialized.errorPatterns)).toBe(true);
      expect(serialized.errorPatterns).toContainEqual(['error-1', 3]);
      expect(serialized.errorPatterns).toContainEqual(['error-2', 1]);
    });
  });

  describe('deserializeLearnerState', () => {
    it('should restore Maps from arrays', () => {
      const original = createProgressedLearnerState();
      const serialized = serializeLearnerState(original);
      const deserialized = deserializeLearnerState(serialized);

      expect(deserialized.masteryEstimates).toBeInstanceOf(Map);
      expect(deserialized.masteryEstimates.size).toBe(original.masteryEstimates.size);

      for (const [skillId, estimate] of original.masteryEstimates) {
        const restored = deserialized.masteryEstimates.get(skillId);
        expect(restored).toBeDefined();
        expect(restored?.level).toBe(estimate.level);
      }
    });

    it('should restore Sets from arrays', () => {
      const original = createProgressedLearnerState();
      const serialized = serializeLearnerState(original);
      const deserialized = deserializeLearnerState(serialized);

      expect(deserialized.visitedNodes).toBeInstanceOf(Set);
      expect(deserialized.demonstratedUnderstanding).toBeInstanceOf(Set);

      for (const nodeId of original.visitedNodes) {
        expect(deserialized.visitedNodes.has(nodeId)).toBe(true);
      }
    });

    it('should restore Dates from ISO strings', () => {
      const original = createFreshLearnerState();
      const serialized = serializeLearnerState(original);
      const deserialized = deserializeLearnerState(serialized);

      expect(deserialized.createdAt).toBeInstanceOf(Date);
      expect(deserialized.lastActive).toBeInstanceOf(Date);
      expect(deserialized.createdAt.getTime()).toBe(original.createdAt.getTime());
    });

    it('should restore MasteryEstimate lastPracticed dates', () => {
      const original = createProgressedLearnerState();
      const serialized = serializeLearnerState(original);
      const deserialized = deserializeLearnerState(serialized);

      for (const [skillId, estimate] of deserialized.masteryEstimates) {
        expect(estimate.lastPracticed).toBeInstanceOf(Date);
      }
    });

    it('should restore task generatedAt dates', () => {
      const task = createTestTask();
      const original = createFreshLearnerState({ recentTasks: [task] });
      const serialized = serializeLearnerState(original);
      const deserialized = deserializeLearnerState(serialized);

      expect(deserialized.recentTasks[0].generatedAt).toBeInstanceOf(Date);
    });

    it('should restore errorPatterns as Map', () => {
      const errorPatterns = new Map<string, number>([
        ['error-1', 3],
        ['error-2', 1],
      ]);
      const original = createFreshLearnerState({ errorPatterns });
      const serialized = serializeLearnerState(original);
      const deserialized = deserializeLearnerState(serialized);

      expect(deserialized.errorPatterns).toBeInstanceOf(Map);
      expect(deserialized.errorPatterns.get('error-1')).toBe(3);
      expect(deserialized.errorPatterns.get('error-2')).toBe(1);
    });
  });

  describe('round-trip serialization', () => {
    it('should preserve fresh learner state through serialize/deserialize', () => {
      const original = createFreshLearnerState();
      const serialized = serializeLearnerState(original);
      const deserialized = deserializeLearnerState(serialized);

      expect(deserialized.learnerId).toBe(original.learnerId);
      expect(deserialized.goal).toBe(original.goal);
      expect(deserialized.currentFocus).toBe(original.currentFocus);
      expect(deserialized.preferredDifficulty).toBe(original.preferredDifficulty);
      expect(deserialized.totalTasksCompleted).toBe(original.totalTasksCompleted);
    });

    it('should preserve progressed learner state through serialize/deserialize', () => {
      const original = createProgressedLearnerState();
      const serialized = serializeLearnerState(original);
      const deserialized = deserializeLearnerState(serialized);

      // Check mastery levels are preserved
      for (const [skillId, estimate] of original.masteryEstimates) {
        expect(deserialized.masteryEstimates.get(skillId)?.level).toBe(estimate.level);
      }

      // Check visited nodes are preserved
      expect(deserialized.visitedNodes.size).toBe(original.visitedNodes.size);
      for (const nodeId of original.visitedNodes) {
        expect(deserialized.visitedNodes.has(nodeId)).toBe(true);
      }
    });

    it('should preserve state with tasks and errors', () => {
      const task = createTestTask({ skills: ['skill-a', 'skill-b'] });
      const original = createFreshLearnerState({
        recentTasks: [task],
        recentErrors: ['error-1', 'error-2', 'error-1'],
      });

      const serialized = serializeLearnerState(original);
      const deserialized = deserializeLearnerState(serialized);

      expect(deserialized.recentTasks).toHaveLength(1);
      expect(deserialized.recentTasks[0].skills).toEqual(['skill-a', 'skill-b']);
      expect(deserialized.recentErrors).toEqual(['error-1', 'error-2', 'error-1']);
    });

    it('should produce identical JSON when serialized twice', () => {
      const original = createProgressedLearnerState();
      const serialized1 = serializeLearnerState(original);
      const deserialized = deserializeLearnerState(serialized1);
      const serialized2 = serializeLearnerState(deserialized);

      expect(JSON.stringify(serialized1)).toBe(JSON.stringify(serialized2));
    });
  });
});
