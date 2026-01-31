import { describe, it, expect, beforeEach } from 'vitest';
import { KnowledgeGraph } from '../../../src/graph/KnowledgeGraph';
import { minimalGraphData, createTestNode } from '../../fixtures/minimal-graph.fixture';
import { KnowledgeGraphData } from '../../../src/types/graph.types';

describe('KnowledgeGraph', () => {
  let graph: KnowledgeGraph;

  beforeEach(() => {
    graph = new KnowledgeGraph(minimalGraphData);
  });

  describe('constructor', () => {
    it('should create a graph from valid data', () => {
      expect(graph).toBeInstanceOf(KnowledgeGraph);
      expect(graph.nodes.size).toBe(5);
    });

    it('should build node map correctly', () => {
      expect(graph.nodes.get('basics')).toBeDefined();
      expect(graph.nodes.get('fundamentals')).toBeDefined();
      expect(graph.nodes.get('advanced')).toBeDefined();
    });

    it('should store edges', () => {
      expect(graph.edges).toHaveLength(minimalGraphData.edges.length);
    });

    it('should store metadata', () => {
      expect(graph.metadata.domain).toBe('test-domain');
      expect(graph.metadata.version).toBe('1.0.0');
      expect(graph.metadata.createdAt).toBeInstanceOf(Date);
    });

    it('should throw on invalid data', () => {
      const invalidData = {
        metadata: { domain: 'test', version: '1.0' },
        nodes: [],
        // missing createdAt
      };
      expect(() => new KnowledgeGraph(invalidData as any)).toThrow();
    });
  });

  describe('getNode', () => {
    it('should return node by ID', () => {
      const node = graph.getNode('basics');
      expect(node).toBeDefined();
      expect(node?.title).toBe('Basics');
    });

    it('should return undefined for non-existent node', () => {
      expect(graph.getNode('nonexistent')).toBeUndefined();
    });
  });

  describe('getNodes', () => {
    it('should return all nodes as array', () => {
      const nodes = graph.getNodes();
      expect(nodes).toHaveLength(5);
      expect(nodes.map(n => n.id)).toContain('basics');
      expect(nodes.map(n => n.id)).toContain('advanced');
    });
  });

  describe('getPrerequisites', () => {
    it('should return empty array for root node', () => {
      const prereqs = graph.getPrerequisites('basics');
      expect(prereqs).toHaveLength(0);
    });

    it('should return prerequisites for node with prereqs', () => {
      const prereqs = graph.getPrerequisites('fundamentals');
      expect(prereqs).toHaveLength(1);
      expect(prereqs[0].id).toBe('basics');
    });

    it('should return multiple prerequisites', () => {
      const prereqs = graph.getPrerequisites('advanced');
      expect(prereqs).toHaveLength(2);
      const prereqIds = prereqs.map(p => p.id);
      expect(prereqIds).toContain('intermediate');
      expect(prereqIds).toContain('alternate');
    });

    it('should return empty array for non-existent node', () => {
      expect(graph.getPrerequisites('nonexistent')).toHaveLength(0);
    });
  });

  describe('getDescendants', () => {
    it('should return empty array for leaf node', () => {
      const descendants = graph.getDescendants('advanced');
      expect(descendants).toHaveLength(0);
    });

    it('should return descendants for node with children', () => {
      const descendants = graph.getDescendants('basics');
      expect(descendants).toHaveLength(1);
      expect(descendants[0].id).toBe('fundamentals');
    });

    it('should return multiple descendants', () => {
      const descendants = graph.getDescendants('fundamentals');
      expect(descendants).toHaveLength(2);
      const ids = descendants.map(d => d.id);
      expect(ids).toContain('intermediate');
      expect(ids).toContain('alternate');
    });

    it('should return empty array for non-existent node', () => {
      expect(graph.getDescendants('nonexistent')).toHaveLength(0);
    });
  });

  describe('getRelatedNodes', () => {
    it('should return related nodes', () => {
      const related = graph.getRelatedNodes('intermediate', 'related');
      expect(related).toHaveLength(1);
      expect(related[0].id).toBe('alternate');
    });

    it('should return nodes from both directions', () => {
      const related = graph.getRelatedNodes('alternate', 'related');
      expect(related.map(n => n.id)).toContain('intermediate');
    });

    it('should filter by edge type', () => {
      const prerequisiteNodes = graph.getRelatedNodes('fundamentals', 'prerequisite');
      // Should include nodes connected by prerequisite edges
      expect(prerequisiteNodes.length).toBeGreaterThan(0);
    });

    it('should return all connected nodes when type is not specified', () => {
      const allRelated = graph.getRelatedNodes('fundamentals');
      expect(allRelated.length).toBeGreaterThan(0);
    });
  });

  describe('getOutgoingEdges', () => {
    it('should return outgoing edges from a node', () => {
      const edges = graph.getOutgoingEdges('basics');
      expect(edges).toHaveLength(1);
      expect(edges[0].to).toBe('fundamentals');
    });

    it('should return empty array for leaf node', () => {
      // Note: 'advanced' has no outgoing edges in the graph
      const edges = graph.getOutgoingEdges('advanced');
      // Check edges array - may have incoming but not outgoing
      const outgoing = graph.edges.filter(e => e.from === 'advanced');
      expect(edges).toHaveLength(outgoing.length);
    });
  });

  describe('getIncomingEdges', () => {
    it('should return incoming edges to a node', () => {
      const edges = graph.getIncomingEdges('advanced');
      expect(edges).toHaveLength(2); // from intermediate and alternate
    });

    it('should return empty array for root node', () => {
      const edges = graph.getIncomingEdges('basics');
      expect(edges).toHaveLength(0);
    });
  });

  describe('getNodesByDifficulty', () => {
    it('should return nodes at specified difficulty', () => {
      const difficultyOne = graph.getNodesByDifficulty(1);
      expect(difficultyOne).toHaveLength(1);
      expect(difficultyOne[0].id).toBe('basics');
    });

    it('should return multiple nodes at same difficulty', () => {
      const difficultyThree = graph.getNodesByDifficulty(3);
      expect(difficultyThree).toHaveLength(2);
      const ids = difficultyThree.map(n => n.id);
      expect(ids).toContain('intermediate');
      expect(ids).toContain('alternate');
    });

    it('should return empty array for non-existent difficulty', () => {
      expect(graph.getNodesByDifficulty(4)).toHaveLength(0);
    });
  });

  describe('getNodesByWBERelevance', () => {
    it('should return core nodes', () => {
      const coreNodes = graph.getNodesByWBERelevance('core');
      expect(coreNodes.length).toBeGreaterThan(0);
      expect(coreNodes.every(n => n.wbeRelevance === 'core')).toBe(true);
    });

    it('should return supporting nodes', () => {
      const supportingNodes = graph.getNodesByWBERelevance('supporting');
      expect(supportingNodes).toHaveLength(1);
      expect(supportingNodes[0].id).toBe('alternate');
    });

    it('should return advanced nodes', () => {
      const advancedNodes = graph.getNodesByWBERelevance('advanced');
      expect(advancedNodes).toHaveLength(1);
      expect(advancedNodes[0].id).toBe('advanced');
    });
  });

  describe('getSkillsForConcept', () => {
    it('should return skills for a concept', () => {
      const skills = graph.getSkillsForConcept('basics');
      expect(skills).toEqual(['skill-a', 'skill-b']);
    });

    it('should return empty array for non-existent concept', () => {
      expect(graph.getSkillsForConcept('nonexistent')).toEqual([]);
    });
  });

  describe('findConceptsForSkill', () => {
    it('should find concept containing a skill', () => {
      const concepts = graph.findConceptsForSkill('skill-a');
      expect(concepts).toHaveLength(1);
      expect(concepts[0].id).toBe('basics');
    });

    it('should return empty array for non-existent skill', () => {
      expect(graph.findConceptsForSkill('nonexistent-skill')).toHaveLength(0);
    });
  });

  describe('isPrerequisite', () => {
    it('should return true for direct prerequisite relationship', () => {
      expect(graph.isPrerequisite('basics', 'fundamentals')).toBe(true);
    });

    it('should return false for non-prerequisite relationship', () => {
      expect(graph.isPrerequisite('basics', 'advanced')).toBe(false);
    });

    it('should return false for related but not prerequisite', () => {
      // intermediate and alternate are related, not prerequisite
      expect(graph.isPrerequisite('intermediate', 'alternate')).toBe(false);
    });
  });

  describe('getRelationshipStrength', () => {
    it('should return strength for existing edge', () => {
      const strength = graph.getRelationshipStrength('basics', 'fundamentals');
      expect(strength).toBe(0.9);
    });

    it('should return null for non-existent edge', () => {
      expect(graph.getRelationshipStrength('basics', 'advanced')).toBeNull();
    });
  });
});
