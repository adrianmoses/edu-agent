# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Hybrid educational agent for computational neuroscience combining:
- **OpenAI Approach**: Structured generate → evaluate → update loop with tight feedback
- **Anthropic Approach**: Knowledge graph-based navigation with prerequisite awareness

**Key Innovation**: The knowledge graph serves as an intelligent skill selector within the structured teaching loop, not as a separate curriculum engine.

## Essential Commands

```bash
# Build TypeScript
npm run build

# Run demo (requires ANTHROPIC_API_KEY in .env)
npm start

# Development (alias for start)
npm run dev

# Clean build artifacts
npm run clean

# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage report
npm run test:coverage
```

## Architecture: The Hybrid Teaching Loop

The system implements a **graph-enhanced teaching loop** where five components work together:

```
1. GENERATE → SkillSelector queries KnowledgeGraph for eligible skills
           → DomainModule.generate() creates task using Claude
2. ATTEMPT → Learner provides response (external)
3. EVALUATE → DomainModule.evaluate() assesses using Claude
4. UPDATE → LearnerStateManager updates mastery & error tracking
5. LOOP → Back to GENERATE with updated state
```

### Critical Architectural Concepts

#### 1. Skills vs Concepts (Two-Level Hierarchy)

- **Skills** (e.g., `"time-constant-calculation"`) are the atomic units for task generation
  - Defined in `src/domain/skills.ts` (40 skills total)
  - Each skill has prerequisites, difficulty level, and metadata
  - Tasks are generated to practice specific skills

- **Concepts** (e.g., `"membrane-time-constant"`) are graph nodes that group related skills
  - Defined in `src/graph/data/comp-neuro-graph.json` (20 concept nodes)
  - Each concept has `resources.exercises: string[]` mapping to skill IDs
  - Used for navigation and prerequisite checking

**The Mapping**: `ConceptNode.resources.exercises` contains skill IDs. Example:
```json
{
  "id": "membrane-time-constant",
  "resources": {
    "exercises": ["time-constant-calculation", "time-constant-interpretation"]
  }
}
```

#### 2. Graph as Lookup Structure, Not Engine

The `KnowledgeGraph` is NOT a curriculum sequencer. It's a data structure queried by `SkillSelector` to:
- Check if prerequisites are met (`GraphNavigator.canAccess()`)
- Find eligible next concepts (`GraphNavigator.findEligibleNodes()`)
- Map skills to concepts (`findConceptsForSkill()`)

The actual skill selection logic lives in `SkillSelector.selectNextSkills()` with three priority levels:
1. **Remediation**: If same error appears 3+ times in recent 5 → practice skills for that error tag
2. **Transfer**: If recent high success + mode='transfer' → related skill at similar difficulty
3. **Progression**: Otherwise → next skill in prerequisite chain from graph

#### 3. Learner State: Hybrid Tracking

`LearnerState` combines OpenAI's tight loop tracking with Anthropic's graph navigation:

**OpenAI fields** (short-term):
- `recentTasks: Task[]` - Last 10 tasks
- `recentErrors: ErrorTag[]` - Last 10 errors
- `masteryEstimates: Map<skillId, MasteryEstimate>` - Per-skill mastery (0-1)

**Anthropic fields** (long-term):
- `goal: string` - Learning objective
- `currentFocus: string` - Current concept node ID
- `visitedNodes: Set<string>` - Graph traversal history
- `demonstratedUnderstanding: Set<skillId>` - High-mastery skills

**Hybrid field**:
- `preferredDifficulty: number` - Adapts based on performance (1-5)

#### 4. Mastery Calculation

Uses **exponential moving average** for responsive tracking (constants from `src/constants.ts`):
```typescript
mastery = EMA.OLD_WEIGHT * current_mastery + EMA.NEW_WEIGHT * new_score
// i.e., 0.7 * current_mastery + 0.3 * new_score
```

Updates happen in `LearnerStateManager.updateState()` after each evaluation.

#### 5. Centralized Constants

All magic numbers are defined in `src/constants.ts`:
```typescript
MASTERY.THRESHOLD  // 0.6 - prerequisite met
MASTERY.HIGH       // 0.8 - recent success / high competence
MASTERY.FULL       // 0.9 - fully mastered (skip in progression)

EMA.OLD_WEIGHT     // 0.7 - weight for existing mastery
EMA.NEW_WEIGHT     // 0.3 - weight for new score

HISTORY.MAX_RECENT        // 10 - max recent tasks/errors
HISTORY.ERROR_WINDOW      // 5 - window for checking repeated errors
HISTORY.REPEATED_THRESHOLD // 3 - errors to trigger remediation

DIFFICULTY.MIN / MAX / DEFAULT  // 1, 5, 2
```

#### 6. Domain Module Interface

`DomainModule` is the plugin interface for different subjects. V1 requires only 2 methods:
```typescript
generate(request: TaskRequest, state: LearnerState): Promise<Task>
evaluate(task: Task, attempt: string): Promise<EvalResult>
```

Current implementation: `CompNeuroDomain` uses Claude 4.5 Sonnet for both operations via separate prompt templates in `src/llm/prompts/`.

## Component Interactions

### Task Generation Flow

```
CoreLoop.generateTask()
  ↓
SkillSelector.selectNextSkills(state, mode)
  ↓ queries graph for prerequisites
KnowledgeGraph.getPrerequisites() / getDescendants()
  ↓ applies heuristics (remediation/transfer/progression)
SkillSelector returns skill IDs
  ↓
CompNeuroDomain.generate(TaskRequest, LearnerState)
  ↓
TaskGenerator builds prompts → calls Claude → returns Task
```

### Evaluation & Update Flow

```
CoreLoop.evaluateAttempt()
  ↓
CompNeuroDomain.evaluate(task, attempt)
  ↓
TaskEvaluator calls Claude → returns EvalResult
  ↓
LearnerStateManager.updateState(state, task, result)
  ↓ updates mastery estimates, error patterns, visited nodes
LearnerStateManager.saveState() → JSON file
```

## Key Files & Their Roles

### Core Orchestration
- `src/core/CoreLoop.ts` - Main API, orchestrates full cycle
- `src/core/SkillSelector.ts` - **Hybrid brain**: implements the three-tier selection heuristic
- `src/core/LearnerStateManager.ts` - State persistence and mastery calculation

### Graph System
- `src/graph/data/comp-neuro-graph.json` - **Source of truth** for concept relationships
- `src/graph/KnowledgeGraph.ts` - Graph query methods
- `src/graph/GraphNavigator.ts` - Prerequisite checking, path finding

### Domain Implementation
- `src/domain/CompNeuroDomain.ts` - Implements DomainModule for comp neuro
- `src/domain/skills.ts` - **40 skill definitions** with prerequisites
- `src/domain/error-tags.ts` - **40+ error patterns** with skill mappings

### LLM Integration
- `src/llm/AnthropicClient.ts` - Claude SDK wrapper
- `src/llm/prompts/generate.prompts.ts` - Task generation system/user prompts
- `src/llm/prompts/evaluate.prompts.ts` - Evaluation system/user prompts

### Types (Critical Contracts)
- `src/types/domain.types.ts` - `DomainModule` interface (2-method contract)
- `src/types/learner.types.ts` - `LearnerState` with serialization helpers
- `src/types/graph.types.ts` - `ConceptNode`, `Relationship`, `KnowledgeGraph`

### Constants
- `src/constants.ts` - Centralized magic numbers (mastery thresholds, EMA weights, history limits)

## Testing

### Test Framework
Uses **Vitest** with native TypeScript support. Configuration in `vitest.config.ts`.

### Test Structure
```
tests/
├── fixtures/
│   ├── minimal-graph.fixture.ts    # 5-node test graph
│   ├── learner-state.fixture.ts    # Sample learner states
│   └── tasks.fixture.ts            # Sample tasks and results
├── helpers/
│   ├── state-builder.ts            # Fluent API for building test states
│   └── mastery-helpers.ts          # Helpers for creating mastery Maps
├── unit/
│   ├── core/
│   │   ├── SkillSelector.test.ts   # 35 tests - skill selection logic
│   │   └── LearnerStateManager.test.ts  # 50 tests - state & mastery
│   ├── graph/
│   │   ├── GraphNavigator.test.ts  # 46 tests - BFS, prerequisites
│   │   └── KnowledgeGraph.test.ts  # 39 tests - graph queries
│   └── domain/
│       └── error-tags.test.ts      # 16 tests - error mappings
├── setup.ts                        # Global test setup
└── types.test.ts                   # 17 tests - serialization
```

### Coverage
Target: 80% lines/functions for core modules. Current coverage:
- `SkillSelector.ts`: ~98%
- `LearnerStateManager.ts`: 100%
- `GraphNavigator.ts`: ~99%
- `KnowledgeGraph.ts`: ~95%

### Writing Tests
Use the fluent `LearnerStateBuilder` for readable test setup:
```typescript
const state = new LearnerStateBuilder()
  .withCurrentFocus('fundamentals')
  .withMastery('skill-a', 0.8)
  .withRecentErrors(['error-1', 'error-1', 'error-1'])
  .build();
```

Use `createMasteryMap()` for quick mastery setup:
```typescript
const masteryMap = createMasteryMap({
  'skill-a': 0.8,
  'skill-b': 0.6,
});
```

## Data Flow & Persistence

### Learner State Storage
- Location: `data/learner-states/{learnerId}.json`
- Format: Serialized `LearnerState` (Maps → arrays, Sets → arrays, Dates → ISO strings)
- Helpers: `serializeLearnerState()` / `deserializeLearnerState()` in `learner.types.ts`

### Knowledge Graph Loading
- Static JSON loaded at startup via `KnowledgeGraph.loadFromFile()`
- No runtime modifications to graph structure
- Graph data validated with Zod schema on load

## Environment Requirements

Required: `ANTHROPIC_API_KEY` in `.env` file (see `.env.example`)

## Design Constraints & Patterns

### Skill Selection Heuristics (Critical Logic)

From `SkillSelector.selectNextSkills()`:
```typescript
if (repeatedErrors in recent HISTORY.ERROR_WINDOW attempts) {
  return getRemediationSkills(mostCommonError);
}
else if (recentSuccess && mode === 'transfer') {
  return getRelatedSkillsAtSimilarDifficulty();
}
else {
  return getNextInPrerequisiteChain();
}
```

### Prerequisite Checking

A concept is accessible if ALL its prerequisite concepts have their skills mastered above `MASTERY.THRESHOLD` (0.6):
```typescript
canAccess(nodeId, masteryMap) {
  prereqs = graph.getPrerequisites(nodeId);
  return prereqs.every(prereq =>
    prereq.resources.exercises.every(skillId =>
      masteryMap.get(skillId)?.level >= MASTERY.THRESHOLD
    )
  );
}
```

### Error-to-Skill Mapping

`ERROR_TAG_TO_SKILLS` in `error-tags.ts` maps each error tag to remediation skills:
```typescript
NUMERICAL_INSTABILITY → ['numerical-stability-analysis', 'timestep-selection']
WRONG_SPIKE_THRESHOLD → ['threshold-detection']
```

## Adding New Domains

To implement a new subject domain:

1. Create skill definitions (extend `src/domain/skills.ts` pattern)
2. Create error tag mappings (extend `src/domain/error-tags.ts` pattern)
3. Build knowledge graph JSON (follow `comp-neuro-graph.json` schema)
4. Implement `DomainModule` interface:
   - `generate()` - task generation logic
   - `evaluate()` - evaluation logic
5. Create domain-specific prompts in `src/llm/prompts/`

The core loop (`CoreLoop`, `SkillSelector`, `LearnerStateManager`) remains domain-agnostic.

## Pedagogical Principles Encoded

From OPENAI_APPROACH.md and ANTHROPIC_APPROACH.md:

1. **Ask-before-tell**: Prompts in `generate.prompts.ts` emphasize Socratic questioning
2. **Tight feedback loops**: Every task → immediate evaluation → state update
3. **Minimal hints**: `EvalResult.oneHint` provides next step, not full solution
4. **Transfer testing**: Mode 'transfer' applies skills in new context
5. **Remediation on patterns**: 3+ repeated errors trigger focused practice

## Known V1 Limitations

- No spaced repetition (planned for V2)
- No code execution (planned for V3)
- No multimodal tasks (planned for V4)
- Single domain only (computational neuroscience)
- No misconception detection beyond error tags
- Claude API calls not cached (can be expensive for development)
