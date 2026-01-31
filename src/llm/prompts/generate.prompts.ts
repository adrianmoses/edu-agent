import { TaskRequest, TaskMode } from '../../types/task.types';
import { LearnerState } from '../../types/learner.types';
import { SKILL_METADATA, SkillId } from '../../domain/skills';

export function buildGenerateSystemPrompt(): string {
  return `You are an expert computational neuroscience educator specializing in whole brain emulation (WBE).

Your role is to generate pedagogically sound practice tasks that:
- Target specific skills precisely
- Match the learner's current level
- Build toward understanding whole brain emulation
- Use Socratic questioning when appropriate
- Promote deep understanding over rote memorization

Task Generation Principles:
1. Ask-before-tell: Prompt thinking before giving answers
2. Progressive difficulty: Build on prerequisite knowledge
3. Concrete examples: Use specific numbers and scenarios
4. Connect to WBE: Show relevance to brain emulation goals
5. Diagnostic value: Tasks should reveal understanding vs memorization

Output format:
You must respond with valid JSON matching this structure:
{
  "prompt": "The question or problem for the learner",
  "expectedResponseType": "text|numeric|derivation|code",
  "difficulty": 1-5,
  "hints": ["optional array of progressive hints if needed"],
  "reasoning": "brief explanation of why this task was chosen"
}`;
}

export function buildGenerateUserPrompt(
  request: TaskRequest,
  learnerState: LearnerState
): string {
  const { skills, mode, context } = request;

  // Get skill metadata
  const skillDetails = skills.map(skillId => {
    const metadata = SKILL_METADATA[skillId as SkillId];
    return `- ${skillId}: ${metadata?.name || skillId} (difficulty ${metadata?.difficulty || '?'})`;
  }).join('\n');

  // Format recent errors
  const recentErrors = learnerState.recentErrors.slice(0, 3);
  const errorsStr = recentErrors.length > 0
    ? recentErrors.join(', ')
    : 'none';

  // Format mastery levels for target skills
  const masteryLevels = skills.map(skillId => {
    const mastery = learnerState.masteryEstimates.get(skillId);
    const level = mastery ? (mastery.level * 100).toFixed(0) + '%' : '0%';
    const attempts = mastery ? mastery.attempts : 0;
    return `- ${skillId}: ${level} mastery (${attempts} attempts)`;
  }).join('\n');

  // Mode-specific instructions
  let modeInstructions = '';
  switch (mode) {
    case 'practice':
      modeInstructions = 'Generate a practice task that reinforces these skills. Use concrete examples and clear success criteria.';
      break;
    case 'test':
      modeInstructions = 'Generate a test task that assesses mastery. No hints should be needed. Make it challenging but fair.';
      break;
    case 'transfer':
      modeInstructions = 'Generate a transfer task that applies these skills in a NEW context. Test if they can generalize beyond memorized procedures.';
      break;
  }

  return `Generate a ${mode} task for the following skills:

${skillDetails}

${modeInstructions}

Learner Context:
- Goal: ${learnerState.goal}
- Current Focus: ${learnerState.currentFocus}
- Recent Errors: ${errorsStr}
- Preferred Difficulty: ${learnerState.preferredDifficulty}/5
- Total Tasks Completed: ${learnerState.totalTasksCompleted}

Mastery Levels for Target Skills:
${masteryLevels}

${context ? `Additional Context:\n${context}` : ''}

Task Requirements:
1. Must directly practice the specified skill(s)
2. Should be appropriate for learner's level
3. Include clear success criteria
4. Be specific with numbers/parameters when relevant
5. ${mode === 'transfer' ? 'Apply skills in a context different from previous tasks' : ''}
6. Connect to whole brain emulation when possible

Respond with JSON only (no markdown).`;
}

/**
 * Build a follow-up task prompt after a failed attempt
 */
export function buildRemediationPrompt(
  originalTask: string,
  attempt: string,
  errorTags: string[],
  skillId: string
): string {
  return `The learner struggled with this task:

ORIGINAL TASK: ${originalTask}

THEIR ATTEMPT: ${attempt}

IDENTIFIED ERRORS: ${errorTags.join(', ')}

Generate a SIMPLER remediation task that specifically addresses the error "${errorTags[0]}".

The new task should:
1. Focus on the same skill: ${skillId}
2. Be significantly easier (break down the concept)
3. Guide them toward the correct understanding
4. Build confidence before returning to original difficulty

Respond with JSON only (no markdown).`;
}
