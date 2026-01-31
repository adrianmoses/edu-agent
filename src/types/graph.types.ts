import { z } from 'zod';

export type WBERelevance = 'core' | 'supporting' | 'advanced';
export type ComputationalCost = 'low' | 'medium' | 'high';
export type RelationType = 'prerequisite' | 'related' | 'alternative';

export interface ConceptNode {
  id: string;                       // e.g., "membrane-time-constant"
  title: string;                    // Human-readable name
  description: string;              // Brief explanation

  // Navigation metadata
  suggestedPrereqs: string[];       // Node IDs
  leadsTo: string[];                // Node IDs
  difficulty: number;               // 1-5 scale

  // Learning resources
  resources: {
    exercises: string[];            // Skill IDs that practice this concept
    references?: string[];          // Papers, textbooks
    implementations?: string[];     // Code examples
  };

  // WBE-specific metadata
  wbeRelevance: WBERelevance;
  computationalCost?: ComputationalCost;
}

export interface Relationship {
  from: string;                     // Source node ID
  to: string;                       // Target node ID
  type: RelationType;
  strength: number;                 // 0.0-1.0, importance of relationship
}

export interface KnowledgeGraphData {
  nodes: ConceptNode[];
  edges: Relationship[];
  metadata: {
    domain: string;
    version: string;
    createdAt: string;
  };
}

export interface KnowledgeGraph {
  nodes: Map<string, ConceptNode>;
  edges: Relationship[];
  metadata: {
    domain: string;
    version: string;
    createdAt: Date;
  };
}

// Zod schemas for validation
export const ConceptNodeSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  suggestedPrereqs: z.array(z.string()),
  leadsTo: z.array(z.string()),
  difficulty: z.number().min(1).max(5),
  resources: z.object({
    exercises: z.array(z.string()),
    references: z.array(z.string()).optional(),
    implementations: z.array(z.string()).optional(),
  }),
  wbeRelevance: z.enum(['core', 'supporting', 'advanced']),
  computationalCost: z.enum(['low', 'medium', 'high']).optional(),
});

export const RelationshipSchema = z.object({
  from: z.string(),
  to: z.string(),
  type: z.enum(['prerequisite', 'related', 'alternative']),
  strength: z.number().min(0).max(1),
});

export const KnowledgeGraphDataSchema = z.object({
  nodes: z.array(ConceptNodeSchema),
  edges: z.array(RelationshipSchema),
  metadata: z.object({
    domain: z.string(),
    version: z.string(),
    createdAt: z.string(),
  }),
});
