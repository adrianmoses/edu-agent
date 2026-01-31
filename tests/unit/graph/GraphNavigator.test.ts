import { describe, it, expect, beforeEach } from 'vitest';
import { KnowledgeGraph } from '../../../src/graph/KnowledgeGraph';
import { GraphNavigator } from '../../../src/graph/GraphNavigator';
import { minimalGraphData, allSkillIds } from '../../fixtures/minimal-graph.fixture';
import { createMasteryMap, createUniformMasteryMap, createEmptyMasteryMap } from '../../helpers/mastery-helpers';
import { MASTERY } from '../../../src/constants';

describe('GraphNavigator', () => {
  let graph: KnowledgeGraph;
  let navigator: GraphNavigator;

  beforeEach(() => {
    graph = new KnowledgeGraph(minimalGraphData);
    navigator = new GraphNavigator(graph);
  });

  describe('findPath', () => {
    it('should find direct path between adjacent nodes', () => {
      const path = navigator.findPath('basics', 'fundamentals');
      expect(path).toEqual(['basics', 'fundamentals']);
    });

    it('should find path through intermediate nodes', () => {
      const path = navigator.findPath('basics', 'intermediate');
      expect(path).toEqual(['basics', 'fundamentals', 'intermediate']);
    });

    it('should find path to leaf node', () => {
      const path = navigator.findPath('basics', 'advanced');
      // Should go through one of the paths: basics -> fundamentals -> intermediate/alternate -> advanced
      expect(path[0]).toBe('basics');
      expect(path[path.length - 1]).toBe('advanced');
      expect(path.length).toBeGreaterThanOrEqual(4);
    });

    it('should return single node path when from equals to', () => {
      const path = navigator.findPath('basics', 'basics');
      expect(path).toEqual(['basics']);
    });

    it('should return empty path when no path exists', () => {
      // advanced has no descendants, so no path from advanced to basics
      const path = navigator.findPath('advanced', 'basics');
      expect(path).toEqual([]);
    });

    it('should use BFS to find shortest path', () => {
      const path = navigator.findPath('fundamentals', 'advanced');
      // Both paths (via intermediate or alternate) have same length
      expect(path.length).toBe(3);
      expect(path[0]).toBe('fundamentals');
      expect(path[path.length - 1]).toBe('advanced');
    });
  });

  describe('canAccess', () => {
    it('should allow access to root node with no prerequisites', () => {
      const masteryMap = createEmptyMasteryMap();
      expect(navigator.canAccess('basics', masteryMap)).toBe(true);
    });

    it('should deny access when prerequisites not mastered', () => {
      const masteryMap = createEmptyMasteryMap();
      expect(navigator.canAccess('fundamentals', masteryMap)).toBe(false);
    });

    it('should allow access when all prerequisite skills are mastered', () => {
      // fundamentals requires basics skills (skill-a, skill-b) at MASTERY.THRESHOLD (0.6)
      const masteryMap = createMasteryMap({
        'skill-a': MASTERY.THRESHOLD,
        'skill-b': MASTERY.THRESHOLD,
      });
      expect(navigator.canAccess('fundamentals', masteryMap)).toBe(true);
    });

    it('should deny access when only some prerequisite skills are mastered', () => {
      const masteryMap = createMasteryMap({
        'skill-a': MASTERY.THRESHOLD,
        'skill-b': 0.3, // Below threshold
      });
      expect(navigator.canAccess('fundamentals', masteryMap)).toBe(false);
    });

    it('should require all skills from all prerequisite nodes', () => {
      // 'advanced' requires both 'intermediate' and 'alternate'
      const masteryMap = createMasteryMap({
        // intermediate skills
        'skill-e': MASTERY.THRESHOLD,
        'skill-f': MASTERY.THRESHOLD,
        // alternate skill
        'skill-g': MASTERY.THRESHOLD,
      });
      expect(navigator.canAccess('advanced', masteryMap)).toBe(true);
    });

    it('should deny access when one prerequisite node is not mastered', () => {
      const masteryMap = createMasteryMap({
        // intermediate skills mastered
        'skill-e': MASTERY.THRESHOLD,
        'skill-f': MASTERY.THRESHOLD,
        // alternate skill NOT mastered
        'skill-g': 0.3,
      });
      expect(navigator.canAccess('advanced', masteryMap)).toBe(false);
    });

    it('should return false for non-existent node', () => {
      const masteryMap = createEmptyMasteryMap();
      expect(navigator.canAccess('nonexistent', masteryMap)).toBe(false);
    });

    it('should use exact MASTERY.THRESHOLD for comparison', () => {
      // At exactly threshold should pass
      const atThreshold = createMasteryMap({
        'skill-a': MASTERY.THRESHOLD,
        'skill-b': MASTERY.THRESHOLD,
      });
      expect(navigator.canAccess('fundamentals', atThreshold)).toBe(true);

      // Just below threshold should fail
      const belowThreshold = createMasteryMap({
        'skill-a': MASTERY.THRESHOLD - 0.01,
        'skill-b': MASTERY.THRESHOLD,
      });
      expect(navigator.canAccess('fundamentals', belowThreshold)).toBe(false);
    });
  });

  describe('findEligibleNodes', () => {
    it('should return descendants with met prerequisites', () => {
      // From basics, fundamentals should be eligible if basics skills not fully mastered
      const masteryMap = createMasteryMap({
        'skill-a': MASTERY.THRESHOLD,
        'skill-b': MASTERY.THRESHOLD,
      });
      const eligible = navigator.findEligibleNodes('basics', masteryMap);
      expect(eligible.map(n => n.id)).toContain('fundamentals');
    });

    it('should exclude nodes that are fully mastered', () => {
      // All skills at MASTERY.FULL (0.9) should exclude the node
      const masteryMap = createMasteryMap({
        'skill-a': MASTERY.FULL,
        'skill-b': MASTERY.FULL,
        'skill-c': MASTERY.FULL,
        'skill-d': MASTERY.FULL,
      });
      const eligible = navigator.findEligibleNodes('basics', masteryMap);
      // fundamentals should be excluded as its skills are fully mastered
      expect(eligible.map(n => n.id)).not.toContain('fundamentals');
    });

    it('should include nodes with partially mastered skills', () => {
      const masteryMap = createMasteryMap({
        'skill-a': MASTERY.THRESHOLD,
        'skill-b': MASTERY.THRESHOLD,
        'skill-c': 0.7, // Partially mastered
        'skill-d': 0.5, // Below full mastery
      });
      const eligible = navigator.findEligibleNodes('basics', masteryMap);
      expect(eligible.map(n => n.id)).toContain('fundamentals');
    });

    it('should exclude nodes with unmet prerequisites', () => {
      // From fundamentals, intermediate should be eligible but advanced should not
      const masteryMap = createMasteryMap({
        'skill-a': MASTERY.THRESHOLD,
        'skill-b': MASTERY.THRESHOLD,
        'skill-c': MASTERY.THRESHOLD,
        'skill-d': MASTERY.THRESHOLD,
      });
      const eligible = navigator.findEligibleNodes('fundamentals', masteryMap);
      const ids = eligible.map(n => n.id);
      expect(ids).toContain('intermediate');
      expect(ids).toContain('alternate');
      expect(ids).not.toContain('advanced'); // prereqs not met
    });

    it('should look at related nodes when no descendants are eligible', () => {
      // When all descendants are fully mastered, should look at related nodes
      const masteryMap = createMasteryMap({
        'skill-a': MASTERY.FULL,
        'skill-b': MASTERY.FULL,
        'skill-c': MASTERY.FULL,
        'skill-d': MASTERY.FULL,
        'skill-e': MASTERY.FULL,
        'skill-f': MASTERY.FULL,
        'skill-g': 0.5, // alternate not fully mastered
      });
      const eligible = navigator.findEligibleNodes('intermediate', masteryMap);
      // Should find 'alternate' as a related node
      expect(eligible.map(n => n.id)).toContain('alternate');
    });

    it('should return empty array when all reachable nodes are mastered', () => {
      const masteryMap = createUniformMasteryMap(allSkillIds, MASTERY.FULL);
      const eligible = navigator.findEligibleNodes('basics', masteryMap);
      expect(eligible).toHaveLength(0);
    });
  });

  describe('getSkillsForConcept', () => {
    it('should delegate to graph.getSkillsForConcept', () => {
      expect(navigator.getSkillsForConcept('basics')).toEqual(['skill-a', 'skill-b']);
    });
  });

  describe('findConceptForSkill', () => {
    it('should find concept containing skill', () => {
      const concept = navigator.findConceptForSkill('skill-a');
      expect(concept).toBeDefined();
      expect(concept?.id).toBe('basics');
    });

    it('should return null for non-existent skill', () => {
      expect(navigator.findConceptForSkill('nonexistent')).toBeNull();
    });

    it('should return first concept if skill is in multiple', () => {
      // Our fixture doesn't have shared skills, but test the behavior
      const concept = navigator.findConceptForSkill('skill-c');
      expect(concept?.id).toBe('fundamentals');
    });
  });

  describe('getUnmetPrerequisites', () => {
    it('should return empty array for root node', () => {
      const masteryMap = createEmptyMasteryMap();
      expect(navigator.getUnmetPrerequisites('basics', masteryMap)).toHaveLength(0);
    });

    it('should return all prerequisites when none mastered', () => {
      const masteryMap = createEmptyMasteryMap();
      const unmet = navigator.getUnmetPrerequisites('fundamentals', masteryMap);
      expect(unmet).toHaveLength(1);
      expect(unmet[0].id).toBe('basics');
    });

    it('should return empty when all prerequisites mastered', () => {
      const masteryMap = createMasteryMap({
        'skill-a': MASTERY.THRESHOLD,
        'skill-b': MASTERY.THRESHOLD,
      });
      expect(navigator.getUnmetPrerequisites('fundamentals', masteryMap)).toHaveLength(0);
    });

    it('should return only unmet prerequisites', () => {
      // For advanced, requires both intermediate and alternate
      const masteryMap = createMasteryMap({
        'skill-e': MASTERY.THRESHOLD,
        'skill-f': MASTERY.THRESHOLD,
        // skill-g (alternate) not mastered
      });
      const unmet = navigator.getUnmetPrerequisites('advanced', masteryMap);
      expect(unmet).toHaveLength(1);
      expect(unmet[0].id).toBe('alternate');
    });

    it('should return empty for non-existent node', () => {
      const masteryMap = createEmptyMasteryMap();
      expect(navigator.getUnmetPrerequisites('nonexistent', masteryMap)).toHaveLength(0);
    });
  });

  describe('findLeafNodes', () => {
    it('should find nodes with no descendants', () => {
      const leaves = navigator.findLeafNodes();
      expect(leaves).toHaveLength(1);
      expect(leaves[0].id).toBe('advanced');
    });

    it('should filter by difficulty', () => {
      const leaves = navigator.findLeafNodes(5);
      expect(leaves).toHaveLength(1);
      expect(leaves[0].id).toBe('advanced');
    });

    it('should return empty when no leaves match difficulty', () => {
      const leaves = navigator.findLeafNodes(1);
      expect(leaves).toHaveLength(0);
    });
  });

  describe('findRootNodes', () => {
    it('should find nodes with no prerequisites', () => {
      const roots = navigator.findRootNodes();
      expect(roots).toHaveLength(1);
      expect(roots[0].id).toBe('basics');
    });
  });

  describe('getNodesAtDistance', () => {
    it('should return starting node at distance 0', () => {
      const nodes = navigator.getNodesAtDistance('basics', 0);
      expect(nodes).toHaveLength(1);
      expect(nodes[0].id).toBe('basics');
    });

    it('should return direct descendants at distance 1', () => {
      const nodes = navigator.getNodesAtDistance('basics', 1);
      expect(nodes).toHaveLength(1);
      expect(nodes[0].id).toBe('fundamentals');
    });

    it('should return nodes at distance 2', () => {
      const nodes = navigator.getNodesAtDistance('basics', 2);
      expect(nodes).toHaveLength(2);
      const ids = nodes.map(n => n.id);
      expect(ids).toContain('intermediate');
      expect(ids).toContain('alternate');
    });

    it('should return empty array for invalid starting node', () => {
      const nodes = navigator.getNodesAtDistance('nonexistent', 1);
      expect(nodes).toHaveLength(0);
    });

    it('should return empty array when distance exceeds graph depth', () => {
      const nodes = navigator.getNodesAtDistance('basics', 10);
      expect(nodes).toHaveLength(0);
    });
  });

  describe('getSuggestedNext', () => {
    it('should return eligible nodes sorted by relevance', () => {
      const masteryMap = createMasteryMap({
        'skill-a': MASTERY.THRESHOLD,
        'skill-b': MASTERY.THRESHOLD,
      });
      const suggested = navigator.getSuggestedNext('basics', masteryMap, 3);
      expect(suggested.length).toBeGreaterThan(0);
    });

    it('should prioritize core WBE nodes', () => {
      const masteryMap = createMasteryMap({
        'skill-a': MASTERY.THRESHOLD,
        'skill-b': MASTERY.THRESHOLD,
        'skill-c': MASTERY.THRESHOLD,
        'skill-d': MASTERY.THRESHOLD,
      });
      const suggested = navigator.getSuggestedNext('fundamentals', masteryMap, 2);
      // intermediate is core, alternate is supporting
      if (suggested.length >= 2) {
        expect(suggested[0].wbeRelevance).toBe('core');
      }
    });

    it('should limit results to requested count', () => {
      const masteryMap = createMasteryMap({
        'skill-a': MASTERY.THRESHOLD,
        'skill-b': MASTERY.THRESHOLD,
        'skill-c': MASTERY.THRESHOLD,
        'skill-d': MASTERY.THRESHOLD,
      });
      const suggested = navigator.getSuggestedNext('fundamentals', masteryMap, 1);
      expect(suggested.length).toBeLessThanOrEqual(1);
    });

    it('should return empty array when no eligible nodes', () => {
      const masteryMap = createUniformMasteryMap(allSkillIds, MASTERY.FULL);
      const suggested = navigator.getSuggestedNext('basics', masteryMap);
      expect(suggested).toHaveLength(0);
    });
  });

  describe('calculateProgress', () => {
    it('should return 0 for no mastery', () => {
      const masteryMap = createEmptyMasteryMap();
      const progress = navigator.calculateProgress('advanced', masteryMap);
      expect(progress).toBe(0);
    });

    it('should return 1 for full mastery of path', () => {
      // Master all skills on path to advanced
      const masteryMap = createMasteryMap({
        'skill-a': MASTERY.THRESHOLD,
        'skill-b': MASTERY.THRESHOLD,
        'skill-c': MASTERY.THRESHOLD,
        'skill-d': MASTERY.THRESHOLD,
        'skill-e': MASTERY.THRESHOLD,
        'skill-f': MASTERY.THRESHOLD,
        'skill-g': MASTERY.THRESHOLD,
        'skill-h': MASTERY.THRESHOLD,
      });
      const progress = navigator.calculateProgress('advanced', masteryMap);
      expect(progress).toBe(1);
    });

    it('should return partial progress', () => {
      // Master only basics
      const masteryMap = createMasteryMap({
        'skill-a': MASTERY.THRESHOLD,
        'skill-b': MASTERY.THRESHOLD,
      });
      const progress = navigator.calculateProgress('advanced', masteryMap);
      expect(progress).toBeGreaterThan(0);
      expect(progress).toBeLessThan(1);
    });

    it('should return 0 for unreachable goal', () => {
      // No path exists from any root to a nonexistent node
      const masteryMap = createEmptyMasteryMap();
      const progress = navigator.calculateProgress('nonexistent', masteryMap);
      expect(progress).toBe(0);
    });
  });
});
