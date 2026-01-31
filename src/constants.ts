/**
 * Centralized constants for the edu-agent system
 * These magic numbers control core teaching behavior
 */

/**
 * Mastery level thresholds
 */
export const MASTERY = {
  /** Minimum level to consider a prerequisite met */
  THRESHOLD: 0.6,
  /** Level indicating recent success / high competence */
  HIGH: 0.8,
  /** Level at which a skill is considered fully mastered (skip in progression) */
  FULL: 0.9,
} as const;

/**
 * Exponential Moving Average weights for mastery calculation
 */
export const EMA = {
  /** Weight applied to existing mastery level */
  OLD_WEIGHT: 0.7,
  /** Weight applied to new score */
  NEW_WEIGHT: 0.3,
} as const;

/**
 * History tracking limits
 */
export const HISTORY = {
  /** Maximum number of recent tasks to keep */
  MAX_RECENT: 10,
  /** Window size for checking repeated errors */
  ERROR_WINDOW: 5,
  /** Number of same errors in window to trigger remediation */
  REPEATED_THRESHOLD: 3,
} as const;

/**
 * Difficulty adjustment parameters
 */
export const DIFFICULTY = {
  /** Minimum difficulty level */
  MIN: 1,
  /** Maximum difficulty level */
  MAX: 5,
  /** Default starting difficulty */
  DEFAULT: 2,
  /** How much to increase difficulty on easy success */
  INCREASE_STEP: 0.1,
  /** How much to decrease difficulty on failure */
  DECREASE_STEP: 0.2,
  /** Weight for current difficulty in smoothing */
  CURRENT_WEIGHT: 0.9,
  /** Weight for task difficulty in smoothing */
  TASK_WEIGHT: 0.1,
} as const;
