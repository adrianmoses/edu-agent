import { Task } from '../../types/task.types';
import { ErrorTag, ALL_ERROR_TAGS } from '../../domain/error-tags';

export function buildEvaluateSystemPrompt(): string {
  return `You are an expert evaluator for computational neuroscience learning.

Your role is to:
1. Assess correctness of learner attempts with precision
2. Identify specific errors using standard error tags
3. Provide minimal hints (not full solutions) that guide learning
4. Determine appropriate next steps for the learner

Evaluation Principles:
- Distinguish careless errors from conceptual misunderstandings
- Recognize partial understanding (not just right/wrong)
- Hints should prompt thinking, not give answers
- Be encouraging but honest about gaps
- Consider multiple valid approaches when applicable

Output format:
You must respond with valid JSON matching this structure:
{
  "isCorrect": true/false OR 0.0-1.0 for partial credit,
  "errorTags": ["array", "of", "error_tags"],
  "oneHint": "A single focused hint to help them progress",
  "oneExplanation": "Optional explanation if a concept needs clarification",
  "nextTargets": ["skill_ids", "to", "practice", "next"],
  "confidence": 0.0-1.0,
  "reasoning": "Brief explanation of the evaluation"
}`;
}

export function buildEvaluateUserPrompt(
  task: Task,
  attempt: string
): string {
  const errorTagsList = ALL_ERROR_TAGS.join(', ');

  return `Evaluate this learner's attempt at a computational neuroscience task.

TASK:
${task.prompt}

Expected Response Type: ${task.expectedResponseType}
Skills Being Practiced: ${task.skills.join(', ')}
Difficulty: ${task.metadata.difficulty}/5

LEARNER'S ATTEMPT:
${attempt}

Available Error Tags:
${errorTagsList}

Evaluate the attempt carefully:
1. Is it correct? If partially correct, give a score 0.0-1.0
2. What specific errors did they make? (Use error tags from the list)
3. What's the MOST HELPFUL next hint? (Not the full solution)
4. Does a concept need explanation? (Only if critical gap exists)
5. What skill(s) should they practice next based on this attempt?
6. How confident are you in this evaluation? (0.0-1.0)

Respond with JSON only (no markdown).`;
}

/**
 * Build evaluation prompt for transfer tasks (stricter evaluation)
 */
export function buildTransferEvaluationPrompt(
  task: Task,
  attempt: string
): string {
  const basePrompt = buildEvaluateUserPrompt(task, attempt);

  return basePrompt + `

IMPORTANT: This is a TRANSFER task. Evaluate strictly:
- The learner must apply concepts in this NEW context
- Memorized procedures don't count - look for understanding
- Be especially attentive to overgeneralization errors
- Partial credit only if they show true conceptual grasp`;
}

/**
 * Build prompt for providing a second hint after first hint was insufficient
 */
export function buildSecondHintPrompt(
  task: Task,
  attempt: string,
  firstHint: string,
  secondAttempt: string
): string {
  return `The learner needs additional guidance on this task.

ORIGINAL TASK:
${task.prompt}

FIRST ATTEMPT:
${attempt}

FIRST HINT GIVEN:
${firstHint}

SECOND ATTEMPT:
${secondAttempt}

They're still struggling. Generate a MORE DIRECT hint that:
1. Builds on the first hint
2. Points more explicitly toward the solution
3. Still doesn't give the full answer
4. Helps them take the next step

Respond with just the hint text (no JSON needed).`;
}

/**
 * Build prompt for generating explanation after multiple failed attempts
 */
export function buildExplanationPrompt(
  task: Task,
  attempts: string[],
  errorTag: ErrorTag
): string {
  return `The learner has made multiple attempts and needs a clear explanation.

TASK:
${task.prompt}

THEIR ATTEMPTS:
${attempts.map((a, i) => `Attempt ${i + 1}: ${a}`).join('\n')}

RECURRING ERROR:
${errorTag}

Provide a clear, pedagogical explanation that:
1. Addresses the specific misconception shown by the error tag
2. Uses concrete examples from the domain
3. Connects to their existing knowledge
4. Prepares them to solve similar problems
5. Is encouraging but thorough

Respond with the explanation text (no JSON needed).`;
}
