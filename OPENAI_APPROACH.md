V1: the smallest interface that can still teach
Core idea

V1 should do one loop extremely well:

generate a task → get an attempt → evaluate + diagnose → choose next move

So the domain module only needs to answer:

“What should the learner do next?”

“How did they do, and why?”

V1 interface (2 methods)

1) generate(task_request, learner_state) -> Task

Inputs:

task_request: target skill(s) + mode (practice | test | transfer)

learner_state: a tiny state (even just recent errors + current level)

Output: a Task with prompt + expected response type

2) evaluate(task, attempt) -> EvalResult

Output includes:

is_correct (or score 0–1)

error_tags (small set)

one_hint (next best hint)

one_explanation (only if needed)

next_targets (skills to do next)

That’s it. No concept graph required in V1.

Optional V1.1 (adds long-term learning)

3) update_state(learner_state, eval_result) -> learner_state
You can also keep this in the core, but having domain-specific updates can help.

What the core does in V1 (domain-agnostic)

Even with only those methods, the core should enforce a few non-negotiables:

Ask-before-tell: first prompt learner thinking, then hint, then explain

Tight turn structure: each turn has a teaching intent (probe / hint / verify)

Memory-lite learner state:

recent tasks

recent error_tags

rough mastery estimate per skill (even if heuristic)

A good V1 core can be mostly rules + a small policy.

V1 scope recommendation

Pick one micro-domain, 20–40 skills max.
For you: a “toy computational neuroscience” slice is perfect:

membrane equation intuition

time constants

threshold + reset

firing-rate vs input (f–I curve)

Poisson spikes, rate vs temporal code

STDP intuition

Don’t do full “computational neuroscience” yet. Do one semester’s spine.

High-level roadmap (4 phases)
Phase 0 — Define the learning target (1 page)

Deliverable:

list of ~30 skills

list of ~30–60 “error tags” (common mistakes)

3 task types (e.g. prediction, derivation, transfer)

This is the pedagogical dataset you’ll build everything around.

Phase 1 — V1 tutor loop (works, but dumb memory)

Deliverables:

working chat loop with strict structure:

task

learner attempt

evaluation + hint

retry

short recap

skill selection heuristic:

if error tag repeats → remediation task

if success twice → move to transfer variant

simple learner state (JSON) saved per user

Success criterion:

after 30–60 minutes, the learner can do tasks they couldn’t do before, without the agent giving full solutions.

Phase 2 — “Diagnosis-first” upgrade (makes it good)

Deliverables:

richer EvalResult:

misconception hypotheses

confidence

minimal intervention hint

add “transfer checks”:

same concept, different surface form

add “explain in 2 representations” rule:

equation + intuition, or intuition + simulation sketch

Success criterion:

the agent can distinguish:

careless error vs misconception

memorized procedure vs understanding

Phase 3 — Curriculum + spacing (makes it sticky over weeks)

Deliverables:

concept graph (skills + prerequisites)

spaced repetition scheduling:

retrieval tasks queued by forgetting curve heuristics

long-term memory features:

“things you always confuse”

“best explanation style for you”

“confidence calibration”

Success criterion:

learner returns after 1–2 weeks and shows retained ability + improved transfer.

Phase 4 — Multimodal & tooling (makes it feel like a lab)

For computational neuro:

executable notebooks / small simulators

plot-based questions (“interpret this raster plot”)

parameter sweeps

For Spanish:

audio input/output

pronunciation feedback

scenario roleplay with constraints

Success criterion:

the agent becomes a practice environment, not just a chat tutor.
