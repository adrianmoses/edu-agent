import { Task, TaskRequest } from './task.types';
import { EvalResult } from './eval.types';
import { LearnerState } from './learner.types';

/**
 * DomainModule interface - must be implemented by each subject domain
 * V1 requires only generate() and evaluate()
 */
export interface DomainModule {
  /**
   * Generate a new task based on requested skills and learner state
   */
  generate(
    request: TaskRequest,
    learnerState: LearnerState
  ): Promise<Task>;

  /**
   * Evaluate a learner's attempt at a task
   */
  evaluate(
    task: Task,
    attempt: string
  ): Promise<EvalResult>;

  /**
   * V1.1 - Optional state update logic
   * Can be handled in core, but domain-specific logic helps
   */
  updateState?(
    state: LearnerState,
    result: EvalResult
  ): LearnerState;
}
