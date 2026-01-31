import { KnowledgeGraph } from '../graph/KnowledgeGraph';
import { GraphNavigator } from '../graph/GraphNavigator';
import { LearnerState } from '../types/learner.types';
import { TaskMode } from '../types/task.types';
import { getRemediationSkills, getMostCommonError } from '../domain/error-tags';
import { ConceptNode } from '../types/graph.types';
import { MASTERY, HISTORY } from '../constants';

export class SkillSelector {
  private navigator: GraphNavigator;

  constructor(private graph: KnowledgeGraph) {
    this.navigator = new GraphNavigator(graph);
  }

  /**
   * Select next skills based on learner state and mode
   * This is the hybrid brain combining OpenAI loop with Anthropic graph
   */
  selectNextSkills(
    learnerState: LearnerState,
    mode: TaskMode
  ): string[] {
    // Priority 1: Remediation for repeated errors
    if (this.hasRepeatedErrors(learnerState)) {
      return this.selectRemediationSkills(learnerState);
    }

    // Priority 2: Transfer task after recent success
    if (mode === 'transfer' && this.hasRecentSuccess(learnerState)) {
      return this.selectTransferSkills(learnerState);
    }

    // Priority 3: Normal progression through graph
    return this.selectProgressionSkills(learnerState);
  }

  /**
   * Check if learner has repeated errors requiring remediation
   */
  hasRepeatedErrors(state: LearnerState): boolean {
    const recent = state.recentErrors.slice(0, HISTORY.ERROR_WINDOW) as import('../domain/error-tags').ErrorTag[];
    if (recent.length < HISTORY.REPEATED_THRESHOLD) return false;

    const mostCommon = getMostCommonError(recent);
    if (!mostCommon) return false;

    // If same error appears 3+ times in last 5, trigger remediation
    return recent.filter(e => e === mostCommon).length >= HISTORY.REPEATED_THRESHOLD;
  }

  /**
   * Check if learner had recent success
   */
  hasRecentSuccess(state: LearnerState): boolean {
    if (state.recentTasks.length === 0) return false;

    const lastTask = state.recentTasks[0];
    const skillMastery = lastTask.skills.map(skillId =>
      state.masteryEstimates.get(skillId)?.level || 0
    );

    return skillMastery.every(level => level >= MASTERY.HIGH);
  }

  /**
   * Select skills for remediation based on errors
   */
  selectRemediationSkills(state: LearnerState): string[] {
    const recentErrors = state.recentErrors.slice(0, HISTORY.ERROR_WINDOW) as import('../domain/error-tags').ErrorTag[];
    const mostCommon = getMostCommonError(recentErrors);
    if (!mostCommon) {
      // Fallback to progression
      return this.selectProgressionSkills(state);
    }

    const remediationSkills = getRemediationSkills(mostCommon);

    // Filter to skills that aren't already mastered
    const needsWork = remediationSkills.filter(skillId => {
      const mastery = state.masteryEstimates.get(skillId);
      return !mastery || mastery.level < MASTERY.THRESHOLD;
    });

    if (needsWork.length > 0) {
      return [needsWork[0]]; // Focus on one skill at a time for remediation
    }

    // If all remediation skills are mastered, move to progression
    return this.selectProgressionSkills(state);
  }

  /**
   * Select skills for transfer tasks (related but new context)
   */
  selectTransferSkills(state: LearnerState): string[] {
    const currentNode = this.graph.getNode(state.currentFocus);
    if (!currentNode) {
      return this.selectProgressionSkills(state);
    }

    // Get related nodes at similar difficulty
    const relatedNodes = this.graph.getRelatedNodes(
      currentNode.id,
      'related'
    ).filter((node: ConceptNode) => Math.abs(node.difficulty - currentNode.difficulty) <= 1);

    // Find skills from related nodes that need practice
    for (const node of relatedNodes) {
      const skills = node.resources.exercises.filter((skillId: string) => {
        const mastery = state.masteryEstimates.get(skillId);
        return !mastery || mastery.level < MASTERY.HIGH;
      });

      if (skills.length > 0) {
        return [skills[0]];
      }
    }

    // Fallback to progression
    return this.selectProgressionSkills(state);
  }

  /**
   * Select skills for normal progression through graph
   */
  selectProgressionSkills(state: LearnerState): string[] {
    // Find eligible next nodes based on prerequisites
    const eligibleNodes = this.navigator.findEligibleNodes(
      state.currentFocus,
      state.masteryEstimates
    );

    if (eligibleNodes.length === 0) {
      // No eligible descendants - look for any unmastered skills in current node
      return this.selectFromCurrentNode(state);
    }

    // Filter by preferred difficulty
    const appropriateDifficulty = eligibleNodes.filter(
      node => Math.abs(node.difficulty - state.preferredDifficulty) <= 1
    );

    const targetNodes = appropriateDifficulty.length > 0
      ? appropriateDifficulty
      : eligibleNodes;

    // Prioritize core WBE concepts
    const coreNodes = targetNodes.filter(node => node.wbeRelevance === 'core');
    const nodesToCheck = coreNodes.length > 0 ? coreNodes : targetNodes;

    // Find skills from first appropriate node that need practice
    for (const node of nodesToCheck) {
      const skills = node.resources.exercises.filter(skillId => {
        const mastery = state.masteryEstimates.get(skillId);
        return !mastery || mastery.level < MASTERY.HIGH;
      });

      if (skills.length > 0) {
        // Return 1-2 skills to keep tasks focused
        return skills.slice(0, 1);
      }
    }

    // Fallback to current node
    return this.selectFromCurrentNode(state);
  }

  /**
   * Select skills from current node
   */
  private selectFromCurrentNode(state: LearnerState): string[] {
    const currentNode = this.graph.getNode(state.currentFocus);
    if (!currentNode) {
      // Absolute fallback - return any unmastered skill
      return this.selectAnyUnmasteredSkill(state);
    }

    const skills = currentNode.resources.exercises.filter(skillId => {
      const mastery = state.masteryEstimates.get(skillId);
      return !mastery || mastery.level < MASTERY.HIGH;
    });

    if (skills.length > 0) {
      return [skills[0]];
    }

    // Current node fully mastered - try to move forward
    return this.selectAnyUnmasteredSkill(state);
  }

  /**
   * Absolute fallback - select any unmastered skill
   */
  private selectAnyUnmasteredSkill(state: LearnerState): string[] {
    const allNodes = this.graph.getNodes();

    for (const node of allNodes) {
      const skills = node.resources.exercises.filter(skillId => {
        const mastery = state.masteryEstimates.get(skillId);
        return !mastery || mastery.level < MASTERY.HIGH;
      });

      if (skills.length > 0) {
        return [skills[0]];
      }
    }

    // Everything mastered - return root skill for review
    return ['ohms-law-for-membranes'];
  }

  /**
   * Get suggested next concepts for learner
   */
  getSuggestedConcepts(
    state: LearnerState,
    count: number = 3
  ): ConceptNode[] {
    return this.navigator.getSuggestedNext(
      state.currentFocus,
      state.masteryEstimates,
      count
    );
  }

  /**
   * Calculate progress toward goal
   */
  calculateProgress(state: LearnerState, goalNodeId: string): number {
    return this.navigator.calculateProgress(goalNodeId, state.masteryEstimates);
  }
}
