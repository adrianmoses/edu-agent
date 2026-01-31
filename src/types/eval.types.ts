import { z } from 'zod';

// Error tags will be defined in src/domain/error-tags.ts
export type ErrorTag = string;

export interface EvalResult {
  isCorrect: boolean | number;     // boolean or 0-1 score
  errorTags: ErrorTag[];            // Identified errors
  oneHint: string;                  // Next best hint (not full solution)
  oneExplanation?: string;          // Only if needed for understanding
  nextTargets: string[];            // Skill IDs to do next
  confidence: number;               // 0-1, how sure of evaluation
  misconceptionHypothesis?: string; // V2 feature, optional in V1
}

// Zod schema for runtime validation
export const EvalResultSchema = z.object({
  isCorrect: z.union([z.boolean(), z.number().min(0).max(1)]),
  errorTags: z.array(z.string()),
  oneHint: z.string(),
  oneExplanation: z.string().optional(),
  nextTargets: z.array(z.string()),
  confidence: z.number().min(0).max(1),
  misconceptionHypothesis: z.string().optional(),
});
