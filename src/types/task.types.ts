import { z } from 'zod';

export type TaskMode = 'practice' | 'test' | 'transfer';

export interface TaskRequest {
  skills: string[];           // Target skill IDs from graph
  mode: TaskMode;             // Type of task to generate
  context?: string;           // Optional learner context
}

export interface Task {
  id: string;                 // Unique task identifier
  skills: string[];           // Skills being practiced
  prompt: string;             // Question/problem for learner
  expectedResponseType: 'text' | 'numeric' | 'derivation' | 'code';
  metadata: {
    difficulty: number;       // 1-5
    estimatedTime: number;    // Minutes
    conceptNodes: string[];   // Related graph nodes
  };
  generatedAt: Date;
}

// Zod schemas for runtime validation
export const TaskModeSchema = z.enum(['practice', 'test', 'transfer']);

export const TaskRequestSchema = z.object({
  skills: z.array(z.string()),
  mode: TaskModeSchema,
  context: z.string().optional(),
});

export const TaskSchema = z.object({
  id: z.string(),
  skills: z.array(z.string()),
  prompt: z.string(),
  expectedResponseType: z.enum(['text', 'numeric', 'derivation', 'code']),
  metadata: z.object({
    difficulty: z.number().min(1).max(5),
    estimatedTime: z.number().positive(),
    conceptNodes: z.array(z.string()),
  }),
  generatedAt: z.date(),
});
