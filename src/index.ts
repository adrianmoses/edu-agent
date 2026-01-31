import * as path from 'path';
import { AnthropicClient } from './llm/AnthropicClient';
import { KnowledgeGraph } from './graph/KnowledgeGraph';
import { GraphNavigator } from './graph/GraphNavigator';
import { CompNeuroDomain } from './domain/CompNeuroDomain';
import { LearnerStateManager } from './core/LearnerStateManager';
import { SkillSelector } from './core/SkillSelector';
import { CoreLoop } from './core/CoreLoop';

/**
 * Main entry point for the educational agent
 * Demonstrates full system initialization and usage
 */
async function main() {
  console.log('=== Educational Agent for Computational Neuroscience ===\n');

  // 1. Load API key from environment
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    console.error('Error: ANTHROPIC_API_KEY environment variable not set');
    console.error('Please create a .env file with your API key');
    process.exit(1);
  }

  console.log('✓ API key loaded');

  // 2. Initialize LLM client
  const llmClient = new AnthropicClient(apiKey);
  console.log('✓ Claude client initialized');

  // Test connection
  const connectionOk = await llmClient.test();
  if (!connectionOk) {
    console.error('Error: Failed to connect to Claude API');
    process.exit(1);
  }
  console.log('✓ Claude API connection verified\n');

  // 3. Load knowledge graph
  const graphPath = path.join(__dirname, 'graph/data/comp-neuro-graph.json');
  const graph = await KnowledgeGraph.loadFromFile(graphPath);
  console.log(`✓ Knowledge graph loaded: ${graph.nodes.size} concepts, ${graph.edges.length} relationships`);
  console.log(`  Domain: ${graph.metadata.domain}`);
  console.log(`  Version: ${graph.metadata.version}\n`);

  // 4. Initialize core components
  const navigator = new GraphNavigator(graph);
  const domain = new CompNeuroDomain(llmClient, graph);
  const dataDir = path.join(__dirname, '../data/learner-states');
  const stateManager = new LearnerStateManager(dataDir);
  const skillSelector = new SkillSelector(graph);
  const coreLoop = new CoreLoop(domain, stateManager, skillSelector);

  console.log('✓ Core components initialized\n');

  // 5. Example: Create or load a learner
  const learnerId = 'demo-learner';
  const exists = await stateManager.exists(learnerId);

  if (!exists) {
    console.log(`Creating new learner: ${learnerId}`);
    await coreLoop.initializeLearner(
      learnerId,
      'Understand computational requirements for whole brain emulation'
    );
    console.log('✓ Learner created\n');
  } else {
    console.log(`Loading existing learner: ${learnerId}\n`);
  }

  // 6. Get learner summary
  const summary = await coreLoop.getLearnerSummary(learnerId);
  console.log('Learner Summary:');
  console.log(`  Goal: ${summary.goal}`);
  console.log(`  Tasks Completed: ${summary.totalTasksCompleted}`);
  console.log(`  Skills Attempted: ${summary.summary.totalSkillsAttempted}`);
  console.log(`  Skills Mastered: ${summary.summary.totalSkillsMastered}`);
  console.log(`  Average Mastery: ${(summary.summary.averageMastery * 100).toFixed(1)}%`);

  if (summary.summary.mostCommonErrors.length > 0) {
    console.log('  Most Common Errors:');
    summary.summary.mostCommonErrors.forEach(({ tag, count }) => {
      console.log(`    - ${tag}: ${count} times`);
    });
  }
  console.log();

  // 7. Calculate progress toward WBE understanding
  const progress = await coreLoop.calculateProgress(learnerId);
  console.log(`Progress toward WBE understanding: ${(progress * 100).toFixed(1)}%\n`);

  // 8. Get suggested next concepts
  const suggestedConcepts = await coreLoop.getSuggestedConcepts(learnerId, 3);
  console.log('Suggested Next Concepts:');
  suggestedConcepts.forEach(({ title, description }, i) => {
    console.log(`  ${i + 1}. ${title}`);
    console.log(`     ${description}`);
  });
  console.log();

  // 9. Example: Generate a task
  console.log('=== Generating Practice Task ===\n');
  const task = await coreLoop.generateTask(learnerId, 'practice');

  console.log(`Task ID: ${task.id}`);
  console.log(`Skills: ${task.skills.join(', ')}`);
  console.log(`Difficulty: ${task.metadata.difficulty}/5`);
  console.log(`Estimated Time: ${task.metadata.estimatedTime} minutes`);
  console.log(`Expected Response: ${task.expectedResponseType}\n`);
  console.log('TASK:');
  console.log(task.prompt);
  console.log();

  // 10. Example: Simulate learner attempt (you would get real input here)
  console.log('=== Simulating Learner Attempt ===\n');
  const mockAttempt = task.skills[0] === 'ohms-law-for-membranes'
    ? 'V = I × R, where V is voltage (volts), I is current (amperes), and R is resistance (ohms). For a neuron membrane, this means the voltage across the membrane equals the current flowing through it multiplied by the membrane resistance.'
    : 'I need to think about this more carefully. Let me review the fundamental concepts first.';

  console.log('Learner\'s attempt:');
  console.log(mockAttempt);
  console.log();

  // 11. Example: Evaluate the attempt
  console.log('=== Evaluating Attempt ===\n');
  const evaluation = await coreLoop.evaluateAttempt(learnerId, task, mockAttempt);

  console.log(`Correct: ${typeof evaluation.isCorrect === 'boolean' ? (evaluation.isCorrect ? 'Yes' : 'No') : (evaluation.isCorrect * 100).toFixed(0) + '%'}`);
  console.log(`Confidence: ${(evaluation.confidence * 100).toFixed(0)}%`);

  if (evaluation.errorTags.length > 0) {
    console.log(`Error Tags: ${evaluation.errorTags.join(', ')}`);
  }

  console.log(`\nHint: ${evaluation.oneHint}`);

  if (evaluation.oneExplanation) {
    console.log(`\nExplanation: ${evaluation.oneExplanation}`);
  }

  console.log(`\nNext Targets: ${evaluation.nextTargets.join(', ')}`);
  console.log();

  // 12. Show updated progress
  const updatedSummary = await coreLoop.getLearnerSummary(learnerId);
  console.log('=== Updated Summary ===');
  console.log(`Tasks Completed: ${updatedSummary.totalTasksCompleted}`);
  console.log(`Skills Attempted: ${updatedSummary.summary.totalSkillsAttempted}`);
  console.log(`Average Mastery: ${(updatedSummary.summary.averageMastery * 100).toFixed(1)}%`);
  console.log();

  console.log('✓ Educational agent session complete!');
  console.log('\nTo run another session, execute: npm start');
}

// Run main function
main().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});

// Export components for library use
export {
  AnthropicClient,
  KnowledgeGraph,
  GraphNavigator,
  CompNeuroDomain,
  LearnerStateManager,
  SkillSelector,
  CoreLoop,
};
