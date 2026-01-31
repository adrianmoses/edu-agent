import { randomUUID } from 'crypto';
import { Task, TaskRequest } from '../types/task.types';
import { LearnerState } from '../types/learner.types';
import { KnowledgeGraph } from '../graph/KnowledgeGraph';
import { AnthropicClient } from '../llm/AnthropicClient';
import {
  buildGenerateSystemPrompt,
  buildGenerateUserPrompt,
  buildRemediationPrompt,
} from '../llm/prompts/generate.prompts';

interface GeneratedTaskData {
  prompt: string;
  expectedResponseType: 'text' | 'numeric' | 'derivation' | 'code';
  difficulty: number;
  hints?: string[];
  reasoning?: string;
}

export class TaskGenerator {
  constructor(
    private llmClient: AnthropicClient,
    private graph: KnowledgeGraph
  ) {}

  /**
   * Generate a new task based on request and learner state
   */
  async generate(
    request: TaskRequest,
    learnerState: LearnerState
  ): Promise<Task> {
    const systemPrompt = buildGenerateSystemPrompt();
    const userPrompt = buildGenerateUserPrompt(request, learnerState);

    const response = await this.llmClient.generateStructuredCompletion<GeneratedTaskData>(
      systemPrompt,
      userPrompt,
      { maxTokens: 2000, temperature: 0.8 }
    );

    // Find concept nodes for the skills
    const conceptNodes = this.findConceptNodesForSkills(request.skills);

    // Create Task object
    const task: Task = {
      id: randomUUID(),
      skills: request.skills,
      prompt: response.prompt,
      expectedResponseType: response.expectedResponseType,
      metadata: {
        difficulty: response.difficulty,
        estimatedTime: this.estimateTime(request.skills, response.difficulty),
        conceptNodes: conceptNodes.map(node => node.id),
      },
      generatedAt: new Date(),
    };

    return task;
  }

  /**
   * Generate a remediation task after a failed attempt
   */
  async generateRemediation(
    originalTaskPrompt: string,
    attempt: string,
    errorTags: string[],
    skillId: string,
    learnerState: LearnerState
  ): Promise<Task> {
    const systemPrompt = buildGenerateSystemPrompt();
    const userPrompt = buildRemediationPrompt(
      originalTaskPrompt,
      attempt,
      errorTags,
      skillId
    );

    const response = await this.llmClient.generateStructuredCompletion<GeneratedTaskData>(
      systemPrompt,
      userPrompt,
      { maxTokens: 2000, temperature: 0.8 }
    );

    const conceptNodes = this.findConceptNodesForSkills([skillId]);

    const task: Task = {
      id: randomUUID(),
      skills: [skillId],
      prompt: response.prompt,
      expectedResponseType: response.expectedResponseType,
      metadata: {
        difficulty: Math.max(1, response.difficulty - 1), // Easier than original
        estimatedTime: this.estimateTime([skillId], response.difficulty),
        conceptNodes: conceptNodes.map(node => node.id),
      },
      generatedAt: new Date(),
    };

    return task;
  }

  /**
   * Find concept nodes that contain the given skills
   */
  private findConceptNodesForSkills(skillIds: string[]) {
    const nodes = new Set<any>();

    for (const skillId of skillIds) {
      const concepts = this.graph.findConceptsForSkill(skillId);
      concepts.forEach(concept => nodes.add(concept));
    }

    return Array.from(nodes);
  }

  /**
   * Estimate time required for task (in minutes)
   */
  private estimateTime(skills: string[], difficulty: number): number {
    // Base time: 5-15 minutes depending on difficulty
    const baseTime = 5 + (difficulty - 1) * 2.5;

    // Add time for multiple skills
    const skillMultiplier = 1 + (skills.length - 1) * 0.3;

    return Math.round(baseTime * skillMultiplier);
  }
}
