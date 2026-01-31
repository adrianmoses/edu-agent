import { Task } from '../types/task.types';
import { EvalResult } from '../types/eval.types';
import { AnthropicClient } from '../llm/AnthropicClient';
import {
  buildEvaluateSystemPrompt,
  buildEvaluateUserPrompt,
  buildTransferEvaluationPrompt,
  buildSecondHintPrompt,
  buildExplanationPrompt,
} from '../llm/prompts/evaluate.prompts';
import { ErrorTag } from '../domain/error-tags';

interface EvaluationResponseData {
  isCorrect: boolean | number;
  errorTags: string[];
  oneHint: string;
  oneExplanation?: string;
  nextTargets: string[];
  confidence: number;
  reasoning?: string;
}

export class TaskEvaluator {
  constructor(private llmClient: AnthropicClient) {}

  /**
   * Evaluate a learner's attempt at a task
   */
  async evaluate(task: Task, attempt: string): Promise<EvalResult> {
    const systemPrompt = buildEvaluateSystemPrompt();
    const userPrompt = buildEvaluateUserPrompt(task, attempt);

    try {
      const response = await this.llmClient.generateStructuredCompletion<EvaluationResponseData>(
        systemPrompt,
        userPrompt,
        { maxTokens: 1500, temperature: 0.3 } // Lower temperature for consistency
      );

      return {
        isCorrect: response.isCorrect,
        errorTags: response.errorTags as ErrorTag[],
        oneHint: response.oneHint,
        oneExplanation: response.oneExplanation,
        nextTargets: response.nextTargets,
        confidence: response.confidence,
      };
    } catch (error) {
      // Fallback if Claude response is malformed
      console.error('Evaluation error:', error);
      return this.createFallbackEvaluation(task, attempt);
    }
  }

  /**
   * Evaluate a transfer task (stricter evaluation)
   */
  async evaluateTransfer(task: Task, attempt: string): Promise<EvalResult> {
    const systemPrompt = buildEvaluateSystemPrompt();
    const userPrompt = buildTransferEvaluationPrompt(task, attempt);

    try {
      const response = await this.llmClient.generateStructuredCompletion<EvaluationResponseData>(
        systemPrompt,
        userPrompt,
        { maxTokens: 1500, temperature: 0.3 }
      );

      return {
        isCorrect: response.isCorrect,
        errorTags: response.errorTags as ErrorTag[],
        oneHint: response.oneHint,
        oneExplanation: response.oneExplanation,
        nextTargets: response.nextTargets,
        confidence: response.confidence,
      };
    } catch (error) {
      console.error('Transfer evaluation error:', error);
      return this.createFallbackEvaluation(task, attempt);
    }
  }

  /**
   * Generate a second hint after first hint was insufficient
   */
  async generateSecondHint(
    task: Task,
    firstAttempt: string,
    firstHint: string,
    secondAttempt: string
  ): Promise<string> {
    const systemPrompt = 'You are a helpful tutor providing progressive hints.';
    const userPrompt = buildSecondHintPrompt(
      task,
      firstAttempt,
      firstHint,
      secondAttempt
    );

    try {
      return await this.llmClient.generateCompletion(
        systemPrompt,
        userPrompt,
        { maxTokens: 500, temperature: 0.7 }
      );
    } catch (error) {
      console.error('Second hint generation error:', error);
      return 'Try breaking down the problem into smaller steps. What do you know so far?';
    }
  }

  /**
   * Generate explanation after multiple failed attempts
   */
  async generateExplanation(
    task: Task,
    attempts: string[],
    errorTag: ErrorTag
  ): Promise<string> {
    const systemPrompt = 'You are a patient tutor providing clear explanations.';
    const userPrompt = buildExplanationPrompt(task, attempts, errorTag);

    try {
      return await this.llmClient.generateCompletion(
        systemPrompt,
        userPrompt,
        { maxTokens: 1000, temperature: 0.7 }
      );
    } catch (error) {
      console.error('Explanation generation error:', error);
      return 'Let\'s review the fundamental concept. The key insight here is understanding the relationship between the variables involved.';
    }
  }

  /**
   * Create a fallback evaluation when Claude fails
   */
  private createFallbackEvaluation(task: Task, attempt: string): EvalResult {
    // Simple heuristic: check if attempt is empty or very short
    const isLikelyIncorrect = attempt.trim().length < 10;

    return {
      isCorrect: !isLikelyIncorrect,
      errorTags: isLikelyIncorrect ? ['careless_arithmetic'] : [],
      oneHint: 'Please review your approach. Consider the fundamental principles involved.',
      nextTargets: task.skills,
      confidence: 0.3, // Low confidence for fallback
    };
  }

  /**
   * Quick assessment for debugging (uses simpler prompt)
   */
  async quickAssess(task: Task, attempt: string): Promise<{ correct: boolean; feedback: string }> {
    const prompt = `Is this answer correct for the task?

Task: ${task.prompt}
Answer: ${attempt}

Respond with JSON: { "correct": true/false, "feedback": "brief feedback" }`;

    try {
      const response = await this.llmClient.generateStructuredCompletion<{ correct: boolean; feedback: string }>(
        'You are a helpful tutor.',
        prompt,
        { maxTokens: 300, temperature: 0.3 }
      );
      return response;
    } catch (error) {
      return {
        correct: false,
        feedback: 'Could not assess. Please try again.',
      };
    }
  }
}
