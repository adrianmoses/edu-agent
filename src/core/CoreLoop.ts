import { DomainModule } from '../types/domain.types';
import { Task, TaskMode, TaskRequest } from '../types/task.types';
import { EvalResult } from '../types/eval.types';
import { LearnerStateManager } from './LearnerStateManager';
import { SkillSelector } from './SkillSelector';

/**
 * CoreLoop orchestrates the generate → attempt → evaluate → update cycle
 * This is the main teaching loop that ties everything together
 */
export class CoreLoop {
  constructor(
    private domain: DomainModule,
    private stateManager: LearnerStateManager,
    private skillSelector: SkillSelector
  ) {}

  /**
   * Generate next task for learner
   */
  async generateTask(
    learnerId: string,
    mode: TaskMode = 'practice'
  ): Promise<Task> {
    // Load learner state
    const state = await this.stateManager.loadState(learnerId);

    // Select appropriate skills using graph-enhanced selector
    const skills = this.skillSelector.selectNextSkills(state, mode);

    // Create task request
    const request: TaskRequest = {
      skills,
      mode,
      context: mode === 'test'
        ? 'This is an assessment task. Do your best without hints.'
        : undefined,
    };

    // Generate task via domain module
    const task = await this.domain.generate(request, state);

    return task;
  }

  /**
   * Evaluate learner's attempt and update state
   */
  async evaluateAttempt(
    learnerId: string,
    task: Task,
    attempt: string
  ): Promise<EvalResult> {
    // Evaluate via domain module
    const result = await this.domain.evaluate(task, attempt);

    // Load current state
    const state = await this.stateManager.loadState(learnerId);

    // Update state based on evaluation
    const updatedState = this.stateManager.updateState(state, task, result);

    // Save updated state
    await this.stateManager.saveState(updatedState);

    return result;
  }

  /**
   * Complete teaching cycle: evaluate previous (if any) → generate next
   */
  async teachingCycle(
    learnerId: string,
    previousAttempt?: { task: Task; attempt: string },
    mode: TaskMode = 'practice'
  ): Promise<{
    task: Task;
    evaluation?: EvalResult;
  }> {
    let evaluation: EvalResult | undefined;

    // If there was a previous attempt, evaluate it first
    if (previousAttempt) {
      evaluation = await this.evaluateAttempt(
        learnerId,
        previousAttempt.task,
        previousAttempt.attempt
      );
    }

    // Determine mode for next task based on evaluation
    const nextMode = this.determineNextMode(evaluation, mode);

    // Generate next task
    const task = await this.generateTask(learnerId, nextMode);

    return { task, evaluation };
  }

  /**
   * Initialize a new learner
   */
  async initializeLearner(
    learnerId: string,
    goal: string = 'Understand whole brain emulation computational requirements'
  ): Promise<void> {
    // Check if learner already exists
    const exists = await this.stateManager.exists(learnerId);
    if (exists) {
      throw new Error(`Learner ${learnerId} already exists`);
    }

    // Create new learner state
    const newState = this.stateManager.createNewLearner(learnerId, goal);

    // Save initial state
    await this.stateManager.saveState(newState);
  }

  /**
   * Get learner summary
   */
  async getLearnerSummary(learnerId: string): Promise<{
    learnerId: string;
    goal: string;
    totalTasksCompleted: number;
    summary: {
      totalSkillsAttempted: number;
      totalSkillsMastered: number;
      averageMastery: number;
      mostCommonErrors: Array<{ tag: string; count: number }>;
    };
  }> {
    const state = await this.stateManager.loadState(learnerId);
    const summary = this.stateManager.getSummary(state);

    return {
      learnerId: state.learnerId,
      goal: state.goal,
      totalTasksCompleted: state.totalTasksCompleted,
      summary,
    };
  }

  /**
   * Get suggested next concepts for learner
   */
  async getSuggestedConcepts(
    learnerId: string,
    count: number = 3
  ): Promise<Array<{ id: string; title: string; description: string }>> {
    const state = await this.stateManager.loadState(learnerId);
    const concepts = this.skillSelector.getSuggestedConcepts(state, count);

    return concepts.map(concept => ({
      id: concept.id,
      title: concept.title,
      description: concept.description,
    }));
  }

  /**
   * Calculate progress toward WBE understanding
   */
  async calculateProgress(learnerId: string): Promise<number> {
    const state = await this.stateManager.loadState(learnerId);
    // Progress toward final WBE requirements node
    return this.skillSelector.calculateProgress(state, 'wbe-requirements');
  }

  /**
   * Determine next task mode based on evaluation
   */
  private determineNextMode(
    evaluation?: EvalResult,
    currentMode: TaskMode = 'practice'
  ): TaskMode {
    if (!evaluation) {
      return currentMode;
    }

    const isHighSuccess = typeof evaluation.isCorrect === 'boolean'
      ? evaluation.isCorrect
      : evaluation.isCorrect > 0.8;

    const hasErrors = evaluation.errorTags.length > 0;

    // If they succeeded with high confidence, offer transfer
    if (isHighSuccess && !hasErrors && currentMode === 'practice') {
      return 'transfer';
    }

    // If they're struggling, stay in practice
    if (!isHighSuccess || hasErrors) {
      return 'practice';
    }

    // Default to practice
    return 'practice';
  }

  /**
   * Delete a learner
   */
  async deleteLearner(learnerId: string): Promise<void> {
    await this.stateManager.deleteLearner(learnerId);
  }

  /**
   * List all learners
   */
  async listLearners(): Promise<string[]> {
    return this.stateManager.listLearners();
  }

  /**
   * Run a full interactive session (for testing)
   */
  async runSession(
    learnerId: string,
    taskCount: number = 5,
    mockAnswers?: string[]
  ): Promise<{
    tasks: Task[];
    evaluations: EvalResult[];
    finalSummary: any;
  }> {
    const tasks: Task[] = [];
    const evaluations: EvalResult[] = [];

    for (let i = 0; i < taskCount; i++) {
      // Generate task
      const task = await this.generateTask(learnerId, 'practice');
      tasks.push(task);

      // Get mock answer if provided, otherwise use placeholder
      const attempt = mockAnswers && mockAnswers[i]
        ? mockAnswers[i]
        : 'I need to think about this more.';

      // Evaluate
      const evaluation = await this.evaluateAttempt(learnerId, task, attempt);
      evaluations.push(evaluation);
    }

    const summary = await this.getLearnerSummary(learnerId);

    return {
      tasks,
      evaluations,
      finalSummary: summary,
    };
  }
}
