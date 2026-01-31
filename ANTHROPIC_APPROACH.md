Simplified Core Architecture
1. Knowledge Graph (Read-Only Reference)
Just a map, not a curriculum:
Graph {
  nodes: Map<id, ConceptNode>
  edges: Map<id, Relationship>
}

ConceptNode {
  id: "hodgkin-huxley-model"
  title: "Hodgkin-Huxley Equations"
  description: "Biophysical model of action potential"
  
  // Metadata for navigation
  suggestedPrereqs: ["differential-equations", "ion-channels"]
  leadsTo: ["compartmental-modeling", "network-dynamics"]
  difficulty: 3 // 1-5 scale
  timeEstimate: "8-12 hours"
  
  // Learning resources (not activities)
  resources: {
    papers: ["hodgkin_huxley_1952.pdf"],
    implementations: ["reference_hh.py"],
    exercises: ["implement_hh", "tune_parameters"]
  }
}

Relationship {
  from: "ion-channels"
  to: "hodgkin-huxley-model"
  type: "prerequisite" | "related" | "alternative"
  strength: 0.8 // how important is this connection
}
Key insight: Graph is just documentation. Learner navigates freely, agent helps when asked.
2. Learner Model (Self-Reported + Inferred)
Minimal state:
LearnerModel {
  // Self-reported
  goal: "Understand WBE technical limitations"
  currentFocus: "hodgkin-huxley-model"
  selfAssessment: Map<nodeId, confidence>
  
  // Inferred from interaction
  conversationHistory: Message[]
  strugglingWith: string[] // detected from questions
  demonstratedUnderstanding: Set<nodeId> // from explanations given
  
  // Navigation hints
  visitedNodes: Set<nodeId>
  timeSpentOn: Map<nodeId, hours>
}
No complex competency tracking. Just:

What they say they know
What they're working on
What they're struggling with (from questions)

3. Agent Behavior (Reactive, Not Prescriptive)
Agent waits for learner signals:
Interaction Patterns:

LEARNER: "I want to learn about X"
AGENT: 
  - Explain X briefly
  - Show position in graph (prereqs, what it unlocks)
  - Ask: "Want to dive in, or review prerequisites first?"

LEARNER: "I'm stuck on Y"
AGENT:
  - Socratic questions based on Y
  - Offer to explain prerequisites
  - Suggest related resources from graph

LEARNER: "What should I learn next?"
AGENT:
  - Based on goal + current focus, suggest 2-3 options
  - Explain why each matters for their goal
  - Let them choose

LEARNER: "Explain concept Z"
AGENT:
  - Explain Z
  - Infer understanding level from their follow-ups
  - Update learnerModel.demonstratedUnderstanding
No session management. No scheduled activities. Pure conversational agent.
4. Dynamic Content Generation
Agent generates content on-demand:
When learner says: "I want to implement Hodgkin-Huxley"

Agent:
  1. Check graph for "hodgkin-huxley-model" node
  2. Load resources (equations, reference code)
  3. Generate project description tailored to learner level
  4. Present it
  5. Wait for questions

When learner asks: "Why isn't my neuron spiking?"

Agent:
  1. Look at their code (if shared)
  2. Generate debugging questions
  3. If needed, create custom explanations
  4. If needed, generate visual aids
  5. Update strugglingWith: ["numerical-stability"]
No pre-built activities. Everything generated in context.
5. Progress Tracking (Implicit)
No explicit checkpoints. Track naturally:
Progress Indicators:

- Node engagement:
  "You've been working on HH neurons for 12 hours.
   Ready to try network modeling, or want to go deeper?"

- Demonstrated understanding:
  [After learner explains something well]
  "That's a clear explanation of membrane dynamics.
   Seems like you have solid grasp of this."
  Update: demonstratedUnderstanding.add("membrane-dynamics")

- Detected gaps:
  [After multiple questions about same concept]
  "I notice you're asking a lot about numerical integration.
   Want to spend some time on that specifically?"
  Update: strugglingWith.add("numerical-methods")

- Goal alignment:
  "You've now covered: single neurons, synapses, small networks.
   For WBE understanding, next useful areas are:
   - Scaling analysis (computational requirements)
   - Measurement problem (connectomics)
   - Fidelity trade-offs
   Which interests you?"
Progress is conversational, not numerical.
Minimal Implementation
Three components:
Component 1: Knowledge Graph (Static)
- JSON/YAML files defining concepts
- Relationships between concepts
- Resource pointers (papers, code, exercises)
- No logic, just data
Component 2: Learner State (Simple DB)
{
  goal: string,
  currentFocus: string,
  conversationHistory: Message[],
  selfAssessment: Map<concept, "confident" | "learning" | "confused">,
  notes: Map<concept, string[]>
}
Component 3: Agent (LLM + Graph Access)
System prompt:
  "You are a neuroscience learning companion.
   You have access to a knowledge graph of concepts.
   The learner is working toward: {goal}
   
   Your role:
   - Answer questions Socratically
   - Suggest relevant concepts from graph when helpful
   - Help debug implementations
   - Provide resources when needed
   - Let learner drive their own path
   
   You do NOT:
   - Assign homework
   - Test them
   - Force linear progression
   - Track their progress numerically
   
   Conversation style: colleague helping colleague learn"

Tools:
  - search_graph(query) -> relevant concepts
  - get_concept(id) -> full details + resources
  - get_path(from, to) -> suggested learning path
  - execute_code(code) -> run simulations
Example Flow
LEARNER: I want to understand the computational requirements 
         for whole brain emulation

AGENT: [searches graph]
       That's a great goal. To understand WBE computational requirements,
       you'll need to know:
       
       1. How much compute it takes to simulate different neuron models
       2. How many neurons/synapses need simulating
       3. What fidelity is actually necessary
       
       Starting points:
       - Implement a few neuron models, measure their cost
       - Analyze scaling (1 neuron → 1000 → 1 million)
       - Study what's been tried (Blue Brain, etc.)
       
       Where do you want to start?

LEARNER: Let's start with implementing neuron models

AGENT: [retrieves hodgkin-huxley-model from graph]
       Good choice. I'd suggest starting with Hodgkin-Huxley - it's
       the classic biophysical model. Gives you the equations for
       ion channel dynamics and membrane potential.
       
       Here are the core equations: [shows math]
       
       Want to try implementing it? I can provide starter code or
       you can build from scratch.

LEARNER: From scratch. [starts coding]

[Time passes...]

LEARNER: My simulation is exploding - membrane potential going to infinity

AGENT: Classic numerical instability. What's your timestep?

LEARNER: 1 millisecond

AGENT: Ah. The sodium channels open/close much faster than that.
       Think about what happens when you take too-large steps
       with steep gradients...
       
       Try reducing dt and see what happens. What's the smallest
       that makes it stable?

LEARNER: 0.01ms works. But now it's really slow.

AGENT: Right! And this is directly relevant to your WBE question.
       
       You need dt=0.01ms for stability. That's 100,000 steps per
       second of biology. A brain has ~86 billion neurons.
       
       Do the math - how many operations per second of brain time?

LEARNER: [calculates] Holy shit, that's like 10^16 operations per second

AGENT: Exactly. And that's for ONE model of ONE neuron.
       Welcome to the WBE scaling problem.
       
       Now you could:
       - Try simpler neuron models (integrate-and-fire) - see the cost reduction
       - Try parallel simulation - how much can you speed up
       - Analyze what fidelity you actually need - can you approximate?
       
       What interests you?
