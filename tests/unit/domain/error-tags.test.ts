import { describe, it, expect } from 'vitest';
import {
  ERROR_TAGS,
  ALL_ERROR_TAGS,
  ERROR_TAG_TO_SKILLS,
  getRemediationSkills,
  getMostCommonError,
  ErrorTag,
} from '../../../src/domain/error-tags';

describe('error-tags', () => {
  describe('ERROR_TAGS constant', () => {
    it('should have all expected error categories', () => {
      // Spot check key categories
      expect(ERROR_TAGS.CONFUSES_TIME_CONSTANT_UNITS).toBe('confuses_time_constant_units');
      expect(ERROR_TAGS.NUMERICAL_INSTABILITY).toBe('numerical_instability');
      expect(ERROR_TAGS.WRONG_SPIKE_THRESHOLD).toBe('wrong_spike_threshold');
      expect(ERROR_TAGS.CARELESS_ARITHMETIC).toBe('careless_arithmetic');
    });

    it('should have unique values', () => {
      const values = Object.values(ERROR_TAGS);
      const uniqueValues = new Set(values);
      expect(uniqueValues.size).toBe(values.length);
    });
  });

  describe('ALL_ERROR_TAGS', () => {
    it('should contain all error tags from ERROR_TAGS', () => {
      const errorTagValues = Object.values(ERROR_TAGS);
      expect(ALL_ERROR_TAGS).toHaveLength(errorTagValues.length);
      for (const tag of errorTagValues) {
        expect(ALL_ERROR_TAGS).toContain(tag);
      }
    });
  });

  describe('ERROR_TAG_TO_SKILLS mapping', () => {
    it('should have a mapping for every error tag', () => {
      for (const tag of ALL_ERROR_TAGS) {
        expect(ERROR_TAG_TO_SKILLS[tag]).toBeDefined();
        expect(Array.isArray(ERROR_TAG_TO_SKILLS[tag])).toBe(true);
      }
    });

    it('should have at least one skill for each error tag', () => {
      for (const tag of ALL_ERROR_TAGS) {
        expect(ERROR_TAG_TO_SKILLS[tag].length).toBeGreaterThan(0);
      }
    });

    it('should map dimensional errors to dimensional-analysis skill', () => {
      expect(ERROR_TAG_TO_SKILLS[ERROR_TAGS.DIMENSIONAL_ANALYSIS_ERROR]).toContain('dimensional-analysis');
      expect(ERROR_TAG_TO_SKILLS[ERROR_TAGS.WRONG_CAPACITANCE_UNITS]).toContain('dimensional-analysis');
      expect(ERROR_TAG_TO_SKILLS[ERROR_TAGS.WRONG_RESISTANCE_UNITS]).toContain('dimensional-analysis');
    });

    it('should map numerical errors to appropriate skills', () => {
      expect(ERROR_TAG_TO_SKILLS[ERROR_TAGS.NUMERICAL_INSTABILITY]).toContain('numerical-stability-analysis');
      expect(ERROR_TAG_TO_SKILLS[ERROR_TAGS.TIMESTEP_TOO_LARGE]).toContain('timestep-selection');
      expect(ERROR_TAG_TO_SKILLS[ERROR_TAGS.EULER_ERROR_ACCUMULATION]).toContain('euler-method');
    });
  });

  describe('getRemediationSkills', () => {
    it('should return skills for a known error tag', () => {
      const skills = getRemediationSkills(ERROR_TAGS.WRONG_SPIKE_THRESHOLD);
      expect(skills).toContain('threshold-detection');
    });

    it('should return multiple skills when mapped', () => {
      const skills = getRemediationSkills(ERROR_TAGS.CONFUSES_TIME_CONSTANT_UNITS);
      expect(skills).toContain('time-constant-calculation');
      expect(skills).toContain('dimensional-analysis');
      expect(skills.length).toBe(2);
    });

    it('should return empty array for unknown error tag', () => {
      const skills = getRemediationSkills('unknown-error' as ErrorTag);
      expect(skills).toEqual([]);
    });

    it('should return the same skills as ERROR_TAG_TO_SKILLS', () => {
      const tag = ERROR_TAGS.MISUNDERSTANDS_POISSON_PROCESS;
      expect(getRemediationSkills(tag)).toEqual(ERROR_TAG_TO_SKILLS[tag]);
    });
  });

  describe('getMostCommonError', () => {
    it('should return null for empty array', () => {
      expect(getMostCommonError([])).toBeNull();
    });

    it('should return the only error when array has one element', () => {
      const errors: ErrorTag[] = [ERROR_TAGS.CARELESS_ARITHMETIC];
      expect(getMostCommonError(errors)).toBe(ERROR_TAGS.CARELESS_ARITHMETIC);
    });

    it('should return the most frequent error', () => {
      const errors: ErrorTag[] = [
        ERROR_TAGS.CARELESS_ARITHMETIC,
        ERROR_TAGS.WRONG_SIGN_CURRENT,
        ERROR_TAGS.CARELESS_ARITHMETIC,
        ERROR_TAGS.CARELESS_ARITHMETIC,
      ];
      expect(getMostCommonError(errors)).toBe(ERROR_TAGS.CARELESS_ARITHMETIC);
    });

    it('should return one of the tied errors when counts are equal', () => {
      const errors: ErrorTag[] = [
        ERROR_TAGS.CARELESS_ARITHMETIC,
        ERROR_TAGS.WRONG_SIGN_CURRENT,
        ERROR_TAGS.CARELESS_ARITHMETIC,
        ERROR_TAGS.WRONG_SIGN_CURRENT,
      ];
      const result = getMostCommonError(errors);
      expect([ERROR_TAGS.CARELESS_ARITHMETIC, ERROR_TAGS.WRONG_SIGN_CURRENT]).toContain(result);
    });

    it('should work with all unique errors', () => {
      const errors: ErrorTag[] = [
        ERROR_TAGS.CARELESS_ARITHMETIC,
        ERROR_TAGS.WRONG_SIGN_CURRENT,
        ERROR_TAGS.NUMERICAL_INSTABILITY,
      ];
      const result = getMostCommonError(errors);
      expect(errors).toContain(result);
    });
  });
});
