import { KnowledgeGraph } from './KnowledgeGraph';
import { ConceptNode, RelationType } from '../types/graph.types';
import { MasteryEstimate } from '../types/learner.types';
import { MASTERY } from '../constants';

export class GraphNavigator {
  constructor(private graph: KnowledgeGraph) {}

  /**
   * Find learning path from one node to another using BFS
   * Returns array of node IDs representing the path
   */
  findPath(fromId: string, toId: string): string[] {
    const visited = new Set<string>();
    const queue: { nodeId: string; path: string[] }[] = [
      { nodeId: fromId, path: [fromId] },
    ];

    while (queue.length > 0) {
      const current = queue.shift()!;

      if (current.nodeId === toId) {
        return current.path;
      }

      if (visited.has(current.nodeId)) {
        continue;
      }

      visited.add(current.nodeId);

      // Get all descendants (nodes this leads to)
      const descendants = this.graph.getDescendants(current.nodeId);
      for (const descendant of descendants) {
        if (!visited.has(descendant.id)) {
          queue.push({
            nodeId: descendant.id,
            path: [...current.path, descendant.id],
          });
        }
      }
    }

    return []; // No path found
  }

  /**
   * Check if all prerequisites for a node are satisfied
   * based on learner's mastery estimates
   */
  canAccess(
    nodeId: string,
    masteryMap: Map<string, MasteryEstimate>
  ): boolean {
    const node = this.graph.getNode(nodeId);
    if (!node) return false;

    // Get all prerequisite nodes
    const prereqs = this.graph.getPrerequisites(nodeId);

    // Check if all prerequisite skills are mastered
    for (const prereq of prereqs) {
      const prereqSkills = prereq.resources.exercises;
      const prereqMastered = prereqSkills.every(skillId => {
        const mastery = masteryMap.get(skillId);
        return mastery && mastery.level >= MASTERY.THRESHOLD;
      });

      if (!prereqMastered) {
        return false;
      }
    }

    return true;
  }

  /**
   * Find all nodes that are currently eligible for the learner
   * (prerequisites met, not yet mastered)
   */
  findEligibleNodes(
    currentNodeId: string,
    masteryMap: Map<string, MasteryEstimate>
  ): ConceptNode[] {
    const eligible: ConceptNode[] = [];

    // Get descendants of current node
    const descendants = this.graph.getDescendants(currentNodeId);

    for (const node of descendants) {
      // Check if prerequisites are met
      if (!this.canAccess(node.id, masteryMap)) {
        continue;
      }

      // Check if not already fully mastered
      const nodeSkills = node.resources.exercises;
      const allMastered = nodeSkills.every(skillId => {
        const mastery = masteryMap.get(skillId);
        return mastery && mastery.level >= MASTERY.FULL;
      });

      if (!allMastered) {
        eligible.push(node);
      }
    }

    // If no descendants are eligible, look at related nodes
    if (eligible.length === 0) {
      const related = this.graph.getRelatedNodes(currentNodeId, 'related');
      for (const node of related) {
        if (this.canAccess(node.id, masteryMap)) {
          const nodeSkills = node.resources.exercises;
          const allMastered = nodeSkills.every(skillId => {
            const mastery = masteryMap.get(skillId);
            return mastery && mastery.level >= MASTERY.FULL;
          });

          if (!allMastered) {
            eligible.push(node);
          }
        }
      }
    }

    return eligible;
  }

  /**
   * Get all skills for a concept node
   */
  getSkillsForConcept(nodeId: string): string[] {
    return this.graph.getSkillsForConcept(nodeId);
  }

  /**
   * Find the concept node that contains a given skill
   */
  findConceptForSkill(skillId: string): ConceptNode | null {
    const concepts = this.graph.findConceptsForSkill(skillId);
    return concepts.length > 0 ? concepts[0] : null;
  }

  /**
   * Get unmet prerequisites for a node
   */
  getUnmetPrerequisites(
    nodeId: string,
    masteryMap: Map<string, MasteryEstimate>
  ): ConceptNode[] {
    const node = this.graph.getNode(nodeId);
    if (!node) return [];

    const prereqs = this.graph.getPrerequisites(nodeId);
    const unmet: ConceptNode[] = [];

    for (const prereq of prereqs) {
      const prereqSkills = prereq.resources.exercises;
      const prereqMastered = prereqSkills.every(skillId => {
        const mastery = masteryMap.get(skillId);
        return mastery && mastery.level >= MASTERY.THRESHOLD;
      });

      if (!prereqMastered) {
        unmet.push(prereq);
      }
    }

    return unmet;
  }

  /**
   * Find all leaf nodes (nodes with no descendants) that match criteria
   */
  findLeafNodes(difficulty?: number): ConceptNode[] {
    return this.graph.getNodes().filter(node => {
      const hasDescendants = node.leadsTo.length > 0;
      const matchesDifficulty = difficulty === undefined || node.difficulty === difficulty;
      return !hasDescendants && matchesDifficulty;
    });
  }

  /**
   * Find all root nodes (nodes with no prerequisites)
   */
  findRootNodes(): ConceptNode[] {
    return this.graph.getNodes().filter(node => node.suggestedPrereqs.length === 0);
  }

  /**
   * Get nodes at a specific distance from a starting node
   */
  getNodesAtDistance(fromId: string, distance: number): ConceptNode[] {
    if (distance === 0) {
      const node = this.graph.getNode(fromId);
      return node ? [node] : [];
    }

    const visited = new Set<string>();
    let currentLevel = [fromId];
    visited.add(fromId);

    for (let i = 0; i < distance; i++) {
      const nextLevel: string[] = [];

      for (const nodeId of currentLevel) {
        const descendants = this.graph.getDescendants(nodeId);
        for (const desc of descendants) {
          if (!visited.has(desc.id)) {
            visited.add(desc.id);
            nextLevel.push(desc.id);
          }
        }
      }

      currentLevel = nextLevel;

      if (currentLevel.length === 0) {
        return []; // No nodes at this distance
      }
    }

    return currentLevel
      .map(id => this.graph.getNode(id))
      .filter((n): n is ConceptNode => n !== undefined);
  }

  /**
   * Get suggested next concepts based on current focus and mastery
   */
  getSuggestedNext(
    currentNodeId: string,
    masteryMap: Map<string, MasteryEstimate>,
    count: number = 3
  ): ConceptNode[] {
    const eligible = this.findEligibleNodes(currentNodeId, masteryMap);

    // Sort by relevance and difficulty
    const sorted = eligible.sort((a, b) => {
      // Prioritize core WBE concepts
      if (a.wbeRelevance === 'core' && b.wbeRelevance !== 'core') return -1;
      if (b.wbeRelevance === 'core' && a.wbeRelevance !== 'core') return 1;

      // Then by difficulty (prefer gradual progression)
      return a.difficulty - b.difficulty;
    });

    return sorted.slice(0, count);
  }

  /**
   * Calculate progress toward a goal node
   */
  calculateProgress(
    goalNodeId: string,
    masteryMap: Map<string, MasteryEstimate>
  ): number {
    // Find all nodes on path to goal
    const rootNodes = this.findRootNodes();
    const allPathNodes = new Set<string>();

    for (const root of rootNodes) {
      const path = this.findPath(root.id, goalNodeId);
      path.forEach(nodeId => allPathNodes.add(nodeId));
    }

    if (allPathNodes.size === 0) return 0;

    // Calculate how many nodes have their skills mastered
    let masteredNodes = 0;
    for (const nodeId of allPathNodes) {
      const node = this.graph.getNode(nodeId);
      if (!node) continue;

      const skills = node.resources.exercises;
      const allSkillsMastered = skills.every(skillId => {
        const mastery = masteryMap.get(skillId);
        return mastery && mastery.level >= MASTERY.THRESHOLD;
      });

      if (allSkillsMastered) {
        masteredNodes++;
      }
    }

    return masteredNodes / allPathNodes.size;
  }
}
