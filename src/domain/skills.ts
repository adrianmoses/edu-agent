/**
 * Skill definitions for computational neuroscience domain
 * Each skill represents a specific competency that can be practiced
 */

export const SKILLS = {
  // Foundational Skills (Difficulty 1-2)
  OHMS_LAW_FOR_MEMBRANES: 'ohms-law-for-membranes',
  CAPACITANCE_CONCEPT: 'capacitance-concept',
  TIME_CONSTANT_CALCULATION: 'time-constant-calculation',
  DIMENSIONAL_ANALYSIS: 'dimensional-analysis',
  STEADY_STATE_VOLTAGE: 'steady-state-voltage',

  // Core Membrane Dynamics (Difficulty 2-3)
  MEMBRANE_DIFFERENTIAL_EQUATION: 'membrane-differential-equation',
  TIME_CONSTANT_INTERPRETATION: 'time-constant-interpretation',
  VOLTAGE_CLAMP_ANALYSIS: 'voltage-clamp-analysis',
  CURRENT_CLAMP_ANALYSIS: 'current-clamp-analysis',
  EXPONENTIAL_DECAY_PATTERN: 'exponential-decay-pattern',
  SUBTHRESHOLD_INTEGRATION: 'subthreshold-integration',
  THRESHOLD_DETECTION: 'threshold-detection',

  // Spike Generation (Difficulty 3-4)
  LIF_MODEL_IMPLEMENTATION: 'lif-model-implementation',
  RESET_MECHANISM: 'reset-mechanism',
  REFRACTORY_PERIOD: 'refractory-period',
  SPIKE_TRAIN_ANALYSIS: 'spike-train-analysis',
  FI_CURVE_DERIVATION: 'fi-curve-derivation',
  RHEOBASE_CALCULATION: 'rheobase-calculation',
  GAIN_MODULATION: 'gain-modulation',

  // Stochastic Processes (Difficulty 3-4)
  POISSON_SPIKE_GENERATION: 'poisson-spike-generation',
  RATE_CODING: 'rate-coding',
  TEMPORAL_CODING: 'temporal-coding',
  COEFFICIENT_OF_VARIATION: 'coefficient-of-variation',
  FANO_FACTOR: 'fano-factor',

  // Synaptic Dynamics (Difficulty 3-4)
  EXPONENTIAL_SYNAPSE: 'exponential-synapse',
  ALPHA_SYNAPSE: 'alpha-synapse',
  EPSP_AMPLITUDE: 'epsp-amplitude',
  SYNAPTIC_INTEGRATION: 'synaptic-integration',
  STDP_RULE: 'stdp-rule',
  STDP_WINDOW: 'stdp-window',

  // Numerical Methods (Difficulty 4-5)
  EULER_METHOD: 'euler-method',
  RUNGE_KUTTA_IMPLEMENTATION: 'runge-kutta-implementation',
  TIMESTEP_SELECTION: 'timestep-selection',
  NUMERICAL_STABILITY_ANALYSIS: 'numerical-stability-analysis',
  COMPUTATIONAL_COST_ANALYSIS: 'computational-cost-analysis',

  // WBE-Specific (Difficulty 4-5)
  NEURON_MODEL_COMPLEXITY: 'neuron-model-complexity',
  SCALING_ANALYSIS: 'scaling-analysis',
  PARALLELIZATION_POTENTIAL: 'parallelization-potential',
  FIDELITY_TRADEOFFS: 'fidelity-tradeoffs',
  WBE_COMPUTATIONAL_REQUIREMENTS: 'wbe-computational-requirements',
} as const;

export type SkillId = typeof SKILLS[keyof typeof SKILLS];

export interface SkillMetadata {
  id: SkillId;
  name: string;
  description: string;
  difficulty: number;
  prerequisites: SkillId[];
}

export const SKILL_METADATA: Record<SkillId, SkillMetadata> = {
  [SKILLS.OHMS_LAW_FOR_MEMBRANES]: {
    id: SKILLS.OHMS_LAW_FOR_MEMBRANES,
    name: "Ohm's Law for Membranes",
    description: "Apply V = IR to cell membranes",
    difficulty: 1,
    prerequisites: [],
  },
  [SKILLS.CAPACITANCE_CONCEPT]: {
    id: SKILLS.CAPACITANCE_CONCEPT,
    name: "Capacitance Concept",
    description: "Understand membrane as capacitor, C = Q/V",
    difficulty: 1,
    prerequisites: [],
  },
  [SKILLS.TIME_CONSTANT_CALCULATION]: {
    id: SKILLS.TIME_CONSTANT_CALCULATION,
    name: "Time Constant Calculation",
    description: "Calculate and interpret τ = RC",
    difficulty: 2,
    prerequisites: [SKILLS.OHMS_LAW_FOR_MEMBRANES, SKILLS.CAPACITANCE_CONCEPT],
  },
  [SKILLS.DIMENSIONAL_ANALYSIS]: {
    id: SKILLS.DIMENSIONAL_ANALYSIS,
    name: "Dimensional Analysis",
    description: "Check units in equations",
    difficulty: 1,
    prerequisites: [],
  },
  [SKILLS.STEADY_STATE_VOLTAGE]: {
    id: SKILLS.STEADY_STATE_VOLTAGE,
    name: "Steady State Voltage",
    description: "Find equilibrium points",
    difficulty: 2,
    prerequisites: [SKILLS.OHMS_LAW_FOR_MEMBRANES],
  },
  [SKILLS.MEMBRANE_DIFFERENTIAL_EQUATION]: {
    id: SKILLS.MEMBRANE_DIFFERENTIAL_EQUATION,
    name: "Membrane Differential Equation",
    description: "Understand RC circuit ODE",
    difficulty: 3,
    prerequisites: [SKILLS.TIME_CONSTANT_CALCULATION],
  },
  [SKILLS.TIME_CONSTANT_INTERPRETATION]: {
    id: SKILLS.TIME_CONSTANT_INTERPRETATION,
    name: "Time Constant Interpretation",
    description: "Understand physical meaning of τ",
    difficulty: 2,
    prerequisites: [SKILLS.TIME_CONSTANT_CALCULATION],
  },
  [SKILLS.VOLTAGE_CLAMP_ANALYSIS]: {
    id: SKILLS.VOLTAGE_CLAMP_ANALYSIS,
    name: "Voltage Clamp Analysis",
    description: "Analyze fixed voltage experiments",
    difficulty: 3,
    prerequisites: [SKILLS.MEMBRANE_DIFFERENTIAL_EQUATION],
  },
  [SKILLS.CURRENT_CLAMP_ANALYSIS]: {
    id: SKILLS.CURRENT_CLAMP_ANALYSIS,
    name: "Current Clamp Analysis",
    description: "Analyze fixed current experiments",
    difficulty: 3,
    prerequisites: [SKILLS.MEMBRANE_DIFFERENTIAL_EQUATION],
  },
  [SKILLS.EXPONENTIAL_DECAY_PATTERN]: {
    id: SKILLS.EXPONENTIAL_DECAY_PATTERN,
    name: "Exponential Decay Pattern",
    description: "Solve first-order ODEs",
    difficulty: 2,
    prerequisites: [SKILLS.TIME_CONSTANT_INTERPRETATION],
  },
  [SKILLS.SUBTHRESHOLD_INTEGRATION]: {
    id: SKILLS.SUBTHRESHOLD_INTEGRATION,
    name: "Subthreshold Integration",
    description: "Sum inputs before spike",
    difficulty: 3,
    prerequisites: [SKILLS.MEMBRANE_DIFFERENTIAL_EQUATION],
  },
  [SKILLS.THRESHOLD_DETECTION]: {
    id: SKILLS.THRESHOLD_DETECTION,
    name: "Threshold Detection",
    description: "Identify spike conditions",
    difficulty: 2,
    prerequisites: [SKILLS.STEADY_STATE_VOLTAGE],
  },
  [SKILLS.LIF_MODEL_IMPLEMENTATION]: {
    id: SKILLS.LIF_MODEL_IMPLEMENTATION,
    name: "Leaky Integrate-and-Fire Model",
    description: "Implement LIF neuron model",
    difficulty: 3,
    prerequisites: [SKILLS.SUBTHRESHOLD_INTEGRATION, SKILLS.THRESHOLD_DETECTION],
  },
  [SKILLS.RESET_MECHANISM]: {
    id: SKILLS.RESET_MECHANISM,
    name: "Reset Mechanism",
    description: "Implement post-spike reset logic",
    difficulty: 3,
    prerequisites: [SKILLS.LIF_MODEL_IMPLEMENTATION],
  },
  [SKILLS.REFRACTORY_PERIOD]: {
    id: SKILLS.REFRACTORY_PERIOD,
    name: "Refractory Period",
    description: "Understand absolute vs relative refractory periods",
    difficulty: 3,
    prerequisites: [SKILLS.RESET_MECHANISM],
  },
  [SKILLS.SPIKE_TRAIN_ANALYSIS]: {
    id: SKILLS.SPIKE_TRAIN_ANALYSIS,
    name: "Spike Train Analysis",
    description: "Analyze ISI distributions",
    difficulty: 3,
    prerequisites: [SKILLS.LIF_MODEL_IMPLEMENTATION],
  },
  [SKILLS.FI_CURVE_DERIVATION]: {
    id: SKILLS.FI_CURVE_DERIVATION,
    name: "F-I Curve Derivation",
    description: "Derive firing rate vs input current relationship",
    difficulty: 4,
    prerequisites: [SKILLS.LIF_MODEL_IMPLEMENTATION],
  },
  [SKILLS.RHEOBASE_CALCULATION]: {
    id: SKILLS.RHEOBASE_CALCULATION,
    name: "Rheobase Calculation",
    description: "Calculate minimum current for spiking",
    difficulty: 3,
    prerequisites: [SKILLS.THRESHOLD_DETECTION],
  },
  [SKILLS.GAIN_MODULATION]: {
    id: SKILLS.GAIN_MODULATION,
    name: "Gain Modulation",
    description: "Understand how parameters shift f-I curve",
    difficulty: 4,
    prerequisites: [SKILLS.FI_CURVE_DERIVATION],
  },
  [SKILLS.POISSON_SPIKE_GENERATION]: {
    id: SKILLS.POISSON_SPIKE_GENERATION,
    name: "Poisson Spike Generation",
    description: "Generate random spike times",
    difficulty: 3,
    prerequisites: [SKILLS.SPIKE_TRAIN_ANALYSIS],
  },
  [SKILLS.RATE_CODING]: {
    id: SKILLS.RATE_CODING,
    name: "Rate Coding",
    description: "Information in spike frequency",
    difficulty: 3,
    prerequisites: [SKILLS.SPIKE_TRAIN_ANALYSIS],
  },
  [SKILLS.TEMPORAL_CODING]: {
    id: SKILLS.TEMPORAL_CODING,
    name: "Temporal Coding",
    description: "Information in spike timing",
    difficulty: 4,
    prerequisites: [SKILLS.SPIKE_TRAIN_ANALYSIS],
  },
  [SKILLS.COEFFICIENT_OF_VARIATION]: {
    id: SKILLS.COEFFICIENT_OF_VARIATION,
    name: "Coefficient of Variation",
    description: "Measure spike train regularity",
    difficulty: 3,
    prerequisites: [SKILLS.SPIKE_TRAIN_ANALYSIS],
  },
  [SKILLS.FANO_FACTOR]: {
    id: SKILLS.FANO_FACTOR,
    name: "Fano Factor",
    description: "Calculate variance-to-mean ratio",
    difficulty: 3,
    prerequisites: [SKILLS.SPIKE_TRAIN_ANALYSIS],
  },
  [SKILLS.EXPONENTIAL_SYNAPSE]: {
    id: SKILLS.EXPONENTIAL_SYNAPSE,
    name: "Exponential Synapse",
    description: "Simple conductance model",
    difficulty: 3,
    prerequisites: [SKILLS.EXPONENTIAL_DECAY_PATTERN],
  },
  [SKILLS.ALPHA_SYNAPSE]: {
    id: SKILLS.ALPHA_SYNAPSE,
    name: "Alpha Synapse",
    description: "Realistic rise/fall synapse model",
    difficulty: 4,
    prerequisites: [SKILLS.EXPONENTIAL_SYNAPSE],
  },
  [SKILLS.EPSP_AMPLITUDE]: {
    id: SKILLS.EPSP_AMPLITUDE,
    name: "EPSP Amplitude",
    description: "Calculate post-synaptic potential size",
    difficulty: 3,
    prerequisites: [SKILLS.EXPONENTIAL_SYNAPSE],
  },
  [SKILLS.SYNAPTIC_INTEGRATION]: {
    id: SKILLS.SYNAPTIC_INTEGRATION,
    name: "Synaptic Integration",
    description: "Combine multiple synaptic inputs",
    difficulty: 4,
    prerequisites: [SKILLS.SUBTHRESHOLD_INTEGRATION, SKILLS.EPSP_AMPLITUDE],
  },
  [SKILLS.STDP_RULE]: {
    id: SKILLS.STDP_RULE,
    name: "STDP Rule",
    description: "Spike-timing dependent plasticity",
    difficulty: 4,
    prerequisites: [SKILLS.TEMPORAL_CODING],
  },
  [SKILLS.STDP_WINDOW]: {
    id: SKILLS.STDP_WINDOW,
    name: "STDP Window",
    description: "Time window for potentiation/depression",
    difficulty: 4,
    prerequisites: [SKILLS.STDP_RULE],
  },
  [SKILLS.EULER_METHOD]: {
    id: SKILLS.EULER_METHOD,
    name: "Euler Method",
    description: "Basic numerical integration",
    difficulty: 4,
    prerequisites: [SKILLS.MEMBRANE_DIFFERENTIAL_EQUATION],
  },
  [SKILLS.RUNGE_KUTTA_IMPLEMENTATION]: {
    id: SKILLS.RUNGE_KUTTA_IMPLEMENTATION,
    name: "Runge-Kutta Implementation",
    description: "More accurate numerical integration",
    difficulty: 5,
    prerequisites: [SKILLS.EULER_METHOD],
  },
  [SKILLS.TIMESTEP_SELECTION]: {
    id: SKILLS.TIMESTEP_SELECTION,
    name: "Timestep Selection",
    description: "Choose dt for stability",
    difficulty: 4,
    prerequisites: [SKILLS.EULER_METHOD],
  },
  [SKILLS.NUMERICAL_STABILITY_ANALYSIS]: {
    id: SKILLS.NUMERICAL_STABILITY_ANALYSIS,
    name: "Numerical Stability Analysis",
    description: "Identify numerical instabilities",
    difficulty: 5,
    prerequisites: [SKILLS.TIMESTEP_SELECTION],
  },
  [SKILLS.COMPUTATIONAL_COST_ANALYSIS]: {
    id: SKILLS.COMPUTATIONAL_COST_ANALYSIS,
    name: "Computational Cost Analysis",
    description: "Calculate operations per second",
    difficulty: 4,
    prerequisites: [SKILLS.EULER_METHOD],
  },
  [SKILLS.NEURON_MODEL_COMPLEXITY]: {
    id: SKILLS.NEURON_MODEL_COMPLEXITY,
    name: "Neuron Model Complexity",
    description: "Compare LIF vs HH vs detailed models",
    difficulty: 4,
    prerequisites: [SKILLS.LIF_MODEL_IMPLEMENTATION, SKILLS.COMPUTATIONAL_COST_ANALYSIS],
  },
  [SKILLS.SCALING_ANALYSIS]: {
    id: SKILLS.SCALING_ANALYSIS,
    name: "Scaling Analysis",
    description: "Analyze scaling from 1 to 1M neurons",
    difficulty: 5,
    prerequisites: [SKILLS.COMPUTATIONAL_COST_ANALYSIS],
  },
  [SKILLS.PARALLELIZATION_POTENTIAL]: {
    id: SKILLS.PARALLELIZATION_POTENTIAL,
    name: "Parallelization Potential",
    description: "Identify parallel computation opportunities",
    difficulty: 5,
    prerequisites: [SKILLS.SCALING_ANALYSIS],
  },
  [SKILLS.FIDELITY_TRADEOFFS]: {
    id: SKILLS.FIDELITY_TRADEOFFS,
    name: "Fidelity Tradeoffs",
    description: "Understand necessary detail levels",
    difficulty: 5,
    prerequisites: [SKILLS.NEURON_MODEL_COMPLEXITY],
  },
  [SKILLS.WBE_COMPUTATIONAL_REQUIREMENTS]: {
    id: SKILLS.WBE_COMPUTATIONAL_REQUIREMENTS,
    name: "WBE Computational Requirements",
    description: "Full analysis of whole brain emulation requirements",
    difficulty: 5,
    prerequisites: [
      SKILLS.SCALING_ANALYSIS,
      SKILLS.PARALLELIZATION_POTENTIAL,
      SKILLS.FIDELITY_TRADEOFFS,
    ],
  },
};

// Helper to get all skill IDs
export const ALL_SKILLS = Object.values(SKILLS);

// Helper to get skills by difficulty
export function getSkillsByDifficulty(difficulty: number): SkillId[] {
  return ALL_SKILLS.filter(skillId => SKILL_METADATA[skillId].difficulty === difficulty);
}

// Helper to check if prerequisites are met
export function arePrerequisitesMet(
  skillId: SkillId,
  masteredSkills: Set<SkillId>
): boolean {
  const prerequisites = SKILL_METADATA[skillId].prerequisites;
  return prerequisites.every(prereq => masteredSkills.has(prereq));
}
