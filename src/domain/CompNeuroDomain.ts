import { DomainModule } from '../types/domain.types';
import { Task, TaskRequest } from '../types/task.types';
import { EvalResult } from '../types/eval.types';
import { LearnerState } from '../types/learner.types';
import { KnowledgeGraph } from '../graph/KnowledgeGraph';
import { AnthropicClient } from '../llm/AnthropicClient';
import { TaskGenerator } from './TaskGenerator';
import { TaskEvaluator } from './TaskEvaluator';

/**
 * Computational Neuroscience Domain Module
 * Implements the DomainModule interface for WBE-focused learning
 */
export class CompNeuroDomain implements DomainModule {
  private generator: TaskGenerator;
  private evaluator: TaskEvaluator;

  constructor(
    llmClient: AnthropicClient,
    graph: KnowledgeGraph
  ) {
    this.generator = new TaskGenerator(llmClient, graph);
    this.evaluator = new TaskEvaluator(llmClient);
  }

  /**
   * Generate a new task based on requested skills and learner state
   */
  async generate(
    request: TaskRequest,
    learnerState: LearnerState
  ): Promise<Task> {
    return this.generator.generate(request, learnerState);
  }

  /**
   * Evaluate a learner's attempt at a task
   */
  async evaluate(task: Task, attempt: string): Promise<EvalResult> {
    // Use stricter evaluation for transfer tasks
    if (task.skills.length > 0 && task.metadata.difficulty >= 4) {
      return this.evaluator.evaluateTransfer(task, attempt);
    }

    return this.evaluator.evaluate(task, attempt);
  }

  /**
   * Optional: Domain-specific state update logic (V1.1)
   * Currently handled by core LearnerStateManager
   */
  updateState?(state: LearnerState, result: EvalResult): LearnerState {
    // Future: Add domain-specific logic for WBE progression tracking
    // For V1, this is handled by the core
    return state;
  }

  /**
   * Generate a remediation task after errors
   */
  async generateRemediation(
    originalTaskPrompt: string,
    attempt: string,
    errorTags: string[],
    skillId: string,
    learnerState: LearnerState
  ): Promise<Task> {
    return this.generator.generateRemediation(
      originalTaskPrompt,
      attempt,
      errorTags,
      skillId,
      learnerState
    );
  }

  /**
   * Generate additional hints
   */
  async generateSecondHint(
    task: Task,
    firstAttempt: string,
    firstHint: string,
    secondAttempt: string
  ): Promise<string> {
    return this.evaluator.generateSecondHint(
      task,
      firstAttempt,
      firstHint,
      secondAttempt
    );
  }

  /**
   * Generate detailed explanation
   */
  async generateExplanation(
    task: Task,
    attempts: string[],
    errorTag: string
  ): Promise<string> {
    return this.evaluator.generateExplanation(task, attempts, errorTag as any);
  }

  /**
   * Quick assessment for testing/debugging
   */
  async quickAssess(
    task: Task,
    attempt: string
  ): Promise<{ correct: boolean; feedback: string }> {
    return this.evaluator.quickAssess(task, attempt);
  }
}
