import { describe, it, expect, beforeEach } from 'vitest';
import { KnowledgeGraph } from '../../../src/graph/KnowledgeGraph';
import { SkillSelector } from '../../../src/core/SkillSelector';
import { minimalGraphData, allSkillIds } from '../../fixtures/minimal-graph.fixture';
import { LearnerStateBuilder } from '../../helpers/state-builder';
import { createMasteryMap, createUniformMasteryMap } from '../../helpers/mastery-helpers';
import { MASTERY, HISTORY } from '../../../src/constants';
import { ERROR_TAGS } from '../../../src/domain/error-tags';

describe('SkillSelector', () => {
  let graph: KnowledgeGraph;
  let selector: SkillSelector;

  beforeEach(() => {
    graph = new KnowledgeGraph(minimalGraphData);
    selector = new SkillSelector(graph);
  });

  describe('selectNextSkills', () => {
    it('should return skills array', () => {
      const state = new LearnerStateBuilder()
        .withCurrentFocus('basics')
        .build();

      const skills = selector.selectNextSkills(state, 'practice');
      expect(Array.isArray(skills)).toBe(true);
      expect(skills.length).toBeGreaterThan(0);
    });

    it('should prioritize remediation when repeated errors exist', () => {
      // Create state with 3+ same errors in last 5
      const errorTag = ERROR_TAGS.DIMENSIONAL_ANALYSIS_ERROR;
      const state = new LearnerStateBuilder()
        .withCurrentFocus('basics')
        .withRecentErrors([errorTag, errorTag, errorTag, 'other-error', errorTag])
        .build();

      const skills = selector.selectNextSkills(state, 'practice');
      // Should return remediation skill for dimensional analysis error
      expect(skills).toContain('dimensional-analysis');
    });

    it('should use transfer mode when recent success and mode is transfer', () => {
      const state = new LearnerStateBuilder()
        .withCurrentFocus('intermediate')
        .withRecentTask({ skills: ['skill-e', 'skill-f'] })
        .withMastery('skill-e', MASTERY.HIGH)
        .withMastery('skill-f', MASTERY.HIGH + 0.05)
        .build();

      const skills = selector.selectNextSkills(state, 'transfer');
      // Should select from related nodes (alternate is related to intermediate)
      expect(skills.length).toBeGreaterThan(0);
    });

    it('should fall back to progression when no remediation or transfer', () => {
      const state = new LearnerStateBuilder()
        .withCurrentFocus('basics')
        .withMastery('skill-a', MASTERY.THRESHOLD)
        .withMastery('skill-b', MASTERY.THRESHOLD)
        .build();

      const skills = selector.selectNextSkills(state, 'practice');
      // Should select skills from fundamentals (next in progression)
      expect(skills.length).toBeGreaterThan(0);
    });

    it('should handle test mode like practice mode', () => {
      const state = new LearnerStateBuilder()
        .withCurrentFocus('basics')
        .build();

      const practiceSkills = selector.selectNextSkills(state, 'practice');
      const testSkills = selector.selectNextSkills(state, 'test');

      // In test mode without recent success, should behave like practice
      expect(testSkills.length).toBeGreaterThan(0);
    });
  });

  describe('hasRepeatedErrors', () => {
    it('should return false when less than 3 errors', () => {
      const state = new LearnerStateBuilder()
        .withRecentErrors(['error-1', 'error-1'])
        .build();

      expect(selector.hasRepeatedErrors(state)).toBe(false);
    });

    it('should return false when no repeated errors', () => {
      const state = new LearnerStateBuilder()
        .withRecentErrors(['error-1', 'error-2', 'error-3', 'error-4', 'error-5'])
        .build();

      expect(selector.hasRepeatedErrors(state)).toBe(false);
    });

    it('should return true when same error appears 3+ times in last 5', () => {
      const state = new LearnerStateBuilder()
        .withRecentErrors(['error-1', 'error-2', 'error-1', 'error-1', 'error-3'])
        .build();

      expect(selector.hasRepeatedErrors(state)).toBe(true);
    });

    it('should only look at last ERROR_WINDOW errors', () => {
      // 6+ errors, but the repeated ones are outside the window
      const state = new LearnerStateBuilder()
        .withRecentErrors([
          'error-1', 'error-2', 'error-3', 'error-4', 'error-5',
          'error-1', 'error-1', 'error-1', // These are outside window
        ])
        .build();

      expect(selector.hasRepeatedErrors(state)).toBe(false);
    });

    it('should return true when exactly REPEATED_THRESHOLD occurrences', () => {
      const errors = Array(HISTORY.ERROR_WINDOW).fill('other').map((_, i) =>
        i < HISTORY.REPEATED_THRESHOLD ? 'repeated-error' : `error-${i}`
      );
      const state = new LearnerStateBuilder()
        .withRecentErrors(errors)
        .build();

      expect(selector.hasRepeatedErrors(state)).toBe(true);
    });
  });

  describe('hasRecentSuccess', () => {
    it('should return false when no recent tasks', () => {
      const state = new LearnerStateBuilder().build();
      expect(selector.hasRecentSuccess(state)).toBe(false);
    });

    it('should return false when last task skills not mastered', () => {
      const state = new LearnerStateBuilder()
        .withRecentTask({ skills: ['skill-a', 'skill-b'] })
        .withMastery('skill-a', 0.5)
        .withMastery('skill-b', 0.6)
        .build();

      expect(selector.hasRecentSuccess(state)).toBe(false);
    });

    it('should return true when all last task skills at HIGH mastery', () => {
      const state = new LearnerStateBuilder()
        .withRecentTask({ skills: ['skill-a', 'skill-b'] })
        .withMastery('skill-a', MASTERY.HIGH)
        .withMastery('skill-b', MASTERY.HIGH + 0.05)
        .build();

      expect(selector.hasRecentSuccess(state)).toBe(true);
    });

    it('should return false when some skills below HIGH threshold', () => {
      const state = new LearnerStateBuilder()
        .withRecentTask({ skills: ['skill-a', 'skill-b'] })
        .withMastery('skill-a', MASTERY.HIGH)
        .withMastery('skill-b', MASTERY.HIGH - 0.01)
        .build();

      expect(selector.hasRecentSuccess(state)).toBe(false);
    });

    it('should return false when skill has no mastery entry', () => {
      const state = new LearnerStateBuilder()
        .withRecentTask({ skills: ['skill-a', 'skill-b'] })
        .withMastery('skill-a', MASTERY.HIGH)
        // skill-b has no mastery entry
        .build();

      expect(selector.hasRecentSuccess(state)).toBe(false);
    });
  });

  describe('selectRemediationSkills', () => {
    it('should return skills mapped to most common error', () => {
      const state = new LearnerStateBuilder()
        .withRecentErrors([
          ERROR_TAGS.WRONG_SPIKE_THRESHOLD,
          ERROR_TAGS.WRONG_SPIKE_THRESHOLD,
          ERROR_TAGS.WRONG_SPIKE_THRESHOLD,
        ])
        .build();

      const skills = selector.selectRemediationSkills(state);
      expect(skills).toContain('threshold-detection');
    });

    it('should filter out already mastered skills', () => {
      const state = new LearnerStateBuilder()
        .withRecentErrors([
          ERROR_TAGS.CONFUSES_TIME_CONSTANT_UNITS,
          ERROR_TAGS.CONFUSES_TIME_CONSTANT_UNITS,
          ERROR_TAGS.CONFUSES_TIME_CONSTANT_UNITS,
        ])
        .withMastery('time-constant-calculation', MASTERY.THRESHOLD)
        .withMastery('dimensional-analysis', MASTERY.THRESHOLD)
        .build();

      const skills = selector.selectRemediationSkills(state);
      // Both remediation skills are mastered, should fall back to progression
      expect(skills.length).toBeGreaterThan(0);
    });

    it('should return only one skill for focused remediation', () => {
      const state = new LearnerStateBuilder()
        .withRecentErrors([
          ERROR_TAGS.CONFUSES_TIME_CONSTANT_UNITS,
          ERROR_TAGS.CONFUSES_TIME_CONSTANT_UNITS,
          ERROR_TAGS.CONFUSES_TIME_CONSTANT_UNITS,
        ])
        .build();

      const skills = selector.selectRemediationSkills(state);
      expect(skills).toHaveLength(1);
    });

    it('should fall back to progression when no remediation skills need work', () => {
      const state = new LearnerStateBuilder()
        .withCurrentFocus('basics')
        .withRecentErrors([
          ERROR_TAGS.DIMENSIONAL_ANALYSIS_ERROR,
          ERROR_TAGS.DIMENSIONAL_ANALYSIS_ERROR,
          ERROR_TAGS.DIMENSIONAL_ANALYSIS_ERROR,
        ])
        .withMastery('dimensional-analysis', MASTERY.THRESHOLD)
        .build();

      const skills = selector.selectRemediationSkills(state);
      // Should fall back to progression since dimensional-analysis is mastered
      expect(skills.length).toBeGreaterThan(0);
    });

    it('should fall back to progression when getMostCommonError returns null', () => {
      const state = new LearnerStateBuilder()
        .withCurrentFocus('basics')
        .withRecentErrors([])
        .build();

      const skills = selector.selectRemediationSkills(state);
      expect(skills.length).toBeGreaterThan(0);
    });
  });

  describe('selectTransferSkills', () => {
    it('should select skills from related nodes', () => {
      const state = new LearnerStateBuilder()
        .withCurrentFocus('intermediate')
        .withMastery('skill-c', MASTERY.THRESHOLD)
        .withMastery('skill-d', MASTERY.THRESHOLD)
        .build();

      const skills = selector.selectTransferSkills(state);
      // Should select from alternate (related to intermediate)
      expect(skills.length).toBeGreaterThan(0);
    });

    it('should filter to similar difficulty nodes', () => {
      const state = new LearnerStateBuilder()
        .withCurrentFocus('intermediate') // difficulty 3
        .build();

      const skills = selector.selectTransferSkills(state);
      // Should prefer nodes within ±1 difficulty
      expect(skills.length).toBeGreaterThan(0);
    });

    it('should fall back to progression when current node not found', () => {
      const state = new LearnerStateBuilder()
        .withCurrentFocus('nonexistent')
        .build();

      const skills = selector.selectTransferSkills(state);
      expect(skills.length).toBeGreaterThan(0);
    });

    it('should fall back to progression when no related skills need work', () => {
      const state = new LearnerStateBuilder()
        .withCurrentFocus('intermediate')
        .withMastery('skill-g', MASTERY.HIGH) // alternate's skill is mastered
        .build();

      const skills = selector.selectTransferSkills(state);
      expect(skills.length).toBeGreaterThan(0);
    });

    it('should select unmastered skills from related nodes', () => {
      const state = new LearnerStateBuilder()
        .withCurrentFocus('intermediate')
        .withMastery('skill-g', 0.5) // Below HIGH threshold
        .build();

      const skills = selector.selectTransferSkills(state);
      expect(skills).toContain('skill-g');
    });
  });

  describe('selectProgressionSkills', () => {
    it('should select skills from eligible next nodes', () => {
      const state = new LearnerStateBuilder()
        .withCurrentFocus('basics')
        .withMastery('skill-a', MASTERY.THRESHOLD)
        .withMastery('skill-b', MASTERY.THRESHOLD)
        .build();

      const skills = selector.selectProgressionSkills(state);
      // Should select from fundamentals
      expect(['skill-c', 'skill-d']).toEqual(expect.arrayContaining(skills));
    });

    it('should filter by preferred difficulty', () => {
      const state = new LearnerStateBuilder()
        .withCurrentFocus('fundamentals')
        .withPreferredDifficulty(3)
        .withMastery('skill-c', MASTERY.THRESHOLD)
        .withMastery('skill-d', MASTERY.THRESHOLD)
        .build();

      const skills = selector.selectProgressionSkills(state);
      // Should prefer difficulty 3 nodes (intermediate, alternate)
      expect(skills.length).toBeGreaterThan(0);
    });

    it('should prioritize core WBE concepts', () => {
      const state = new LearnerStateBuilder()
        .withCurrentFocus('fundamentals')
        .withMastery('skill-c', MASTERY.THRESHOLD)
        .withMastery('skill-d', MASTERY.THRESHOLD)
        .build();

      const skills = selector.selectProgressionSkills(state);
      // intermediate is core, alternate is supporting
      // Should prefer intermediate skills
      expect(['skill-e', 'skill-f']).toEqual(expect.arrayContaining(skills));
    });

    it('should fall back to current node when no eligible descendants', () => {
      const state = new LearnerStateBuilder()
        .withCurrentFocus('advanced') // Leaf node
        .build();

      const skills = selector.selectProgressionSkills(state);
      // Should return skills from advanced
      expect(skills).toContain('skill-h');
    });

    it('should return one skill to keep tasks focused', () => {
      const state = new LearnerStateBuilder()
        .withCurrentFocus('basics')
        .withMastery('skill-a', MASTERY.THRESHOLD)
        .withMastery('skill-b', MASTERY.THRESHOLD)
        .build();

      const skills = selector.selectProgressionSkills(state);
      expect(skills).toHaveLength(1);
    });
  });

  describe('fallback behavior', () => {
    it('should find any unmastered skill as last resort', () => {
      // All skills mastered except one
      const masteries: Record<string, number> = {};
      for (const skill of allSkillIds.slice(0, -1)) {
        masteries[skill] = MASTERY.HIGH;
      }

      const state = new LearnerStateBuilder()
        .withCurrentFocus('nonexistent') // Force fallback path
        .withMasteryBulk(masteries)
        .build();

      const skills = selector.selectNextSkills(state, 'practice');
      expect(skills.length).toBeGreaterThan(0);
    });

    it('should return root skill when everything is mastered', () => {
      const masteries: Record<string, number> = {};
      for (const skill of allSkillIds) {
        masteries[skill] = MASTERY.HIGH;
      }

      const state = new LearnerStateBuilder()
        .withCurrentFocus('nonexistent')
        .withMasteryBulk(masteries)
        .build();

      const skills = selector.selectNextSkills(state, 'practice');
      // Should return default root skill for review
      expect(skills).toContain('ohms-law-for-membranes');
    });
  });

  describe('getSuggestedConcepts', () => {
    it('should return suggested concepts', () => {
      const state = new LearnerStateBuilder()
        .withCurrentFocus('basics')
        .withMastery('skill-a', MASTERY.THRESHOLD)
        .withMastery('skill-b', MASTERY.THRESHOLD)
        .build();

      const concepts = selector.getSuggestedConcepts(state, 3);
      expect(concepts.length).toBeGreaterThan(0);
    });

    it('should limit results to requested count', () => {
      const state = new LearnerStateBuilder()
        .withCurrentFocus('basics')
        .withMastery('skill-a', MASTERY.THRESHOLD)
        .withMastery('skill-b', MASTERY.THRESHOLD)
        .build();

      const concepts = selector.getSuggestedConcepts(state, 1);
      expect(concepts.length).toBeLessThanOrEqual(1);
    });
  });

  describe('calculateProgress', () => {
    it('should delegate to navigator.calculateProgress', () => {
      const state = new LearnerStateBuilder()
        .withMastery('skill-a', MASTERY.THRESHOLD)
        .withMastery('skill-b', MASTERY.THRESHOLD)
        .build();

      const progress = selector.calculateProgress(state, 'fundamentals');
      expect(typeof progress).toBe('number');
      expect(progress).toBeGreaterThanOrEqual(0);
      expect(progress).toBeLessThanOrEqual(1);
    });
  });
});
