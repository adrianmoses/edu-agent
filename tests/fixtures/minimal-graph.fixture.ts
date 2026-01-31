import { KnowledgeGraphData, ConceptNode } from '../../src/types/graph.types';

/**
 * Minimal test graph with 5 nodes:
 *
 *   basics (root) --> fundamentals --> intermediate --> advanced
 *                                   \                /
 *                                    -> alternate ---/
 *
 * Node structure:
 * - basics: root node, no prereqs, 2 skills
 * - fundamentals: prereq basics, 2 skills
 * - intermediate: prereq fundamentals, 2 skills
 * - alternate: prereq fundamentals, related to intermediate, 1 skill
 * - advanced: prereq intermediate + alternate, 1 skill
 */
export const minimalGraphData: KnowledgeGraphData = {
  metadata: {
    domain: 'test-domain',
    version: '1.0.0',
    createdAt: '2026-01-01',
  },
  nodes: [
    {
      id: 'basics',
      title: 'Basics',
      description: 'Fundamental concepts',
      suggestedPrereqs: [],
      leadsTo: ['fundamentals'],
      difficulty: 1,
      resources: {
        exercises: ['skill-a', 'skill-b'],
      },
      wbeRelevance: 'core',
    },
    {
      id: 'fundamentals',
      title: 'Fundamentals',
      description: 'Building on basics',
      suggestedPrereqs: ['basics'],
      leadsTo: ['intermediate', 'alternate'],
      difficulty: 2,
      resources: {
        exercises: ['skill-c', 'skill-d'],
      },
      wbeRelevance: 'core',
    },
    {
      id: 'intermediate',
      title: 'Intermediate',
      description: 'More advanced concepts',
      suggestedPrereqs: ['fundamentals'],
      leadsTo: ['advanced'],
      difficulty: 3,
      resources: {
        exercises: ['skill-e', 'skill-f'],
      },
      wbeRelevance: 'core',
    },
    {
      id: 'alternate',
      title: 'Alternate Path',
      description: 'Alternative approach',
      suggestedPrereqs: ['fundamentals'],
      leadsTo: ['advanced'],
      difficulty: 3,
      resources: {
        exercises: ['skill-g'],
      },
      wbeRelevance: 'supporting',
    },
    {
      id: 'advanced',
      title: 'Advanced',
      description: 'Advanced topics requiring both paths',
      suggestedPrereqs: ['intermediate', 'alternate'],
      leadsTo: [],
      difficulty: 5,
      resources: {
        exercises: ['skill-h'],
      },
      wbeRelevance: 'advanced',
    },
  ],
  edges: [
    { from: 'basics', to: 'fundamentals', type: 'prerequisite', strength: 0.9 },
    { from: 'fundamentals', to: 'intermediate', type: 'prerequisite', strength: 0.8 },
    { from: 'fundamentals', to: 'alternate', type: 'prerequisite', strength: 0.7 },
    { from: 'intermediate', to: 'advanced', type: 'prerequisite', strength: 0.9 },
    { from: 'alternate', to: 'advanced', type: 'prerequisite', strength: 0.8 },
    { from: 'intermediate', to: 'alternate', type: 'related', strength: 0.6 },
  ],
};

/**
 * All skill IDs in the minimal graph
 */
export const allSkillIds = [
  'skill-a', 'skill-b', // basics
  'skill-c', 'skill-d', // fundamentals
  'skill-e', 'skill-f', // intermediate
  'skill-g',            // alternate
  'skill-h',            // advanced
];

/**
 * Helper to create a simple node for quick tests
 */
export function createTestNode(overrides: Partial<ConceptNode> & { id: string }): ConceptNode {
  return {
    title: overrides.id,
    description: `Description for ${overrides.id}`,
    suggestedPrereqs: [],
    leadsTo: [],
    difficulty: 2,
    resources: { exercises: [] },
    wbeRelevance: 'core',
    ...overrides,
  };
}
