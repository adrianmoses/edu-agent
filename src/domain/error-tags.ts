/**
 * Error tags for computational neuroscience domain
 * These represent common mistakes and misconceptions
 */

export const ERROR_TAGS = {
  // Units & Dimensions
  CONFUSES_TIME_CONSTANT_UNITS: 'confuses_time_constant_units',
  DIMENSIONAL_ANALYSIS_ERROR: 'dimensional_analysis_error',
  CONFUSES_VOLTAGE_CURRENT: 'confuses_voltage_current',
  WRONG_CAPACITANCE_UNITS: 'wrong_capacitance_units',
  WRONG_RESISTANCE_UNITS: 'wrong_resistance_units',

  // Membrane Dynamics
  INCORRECT_MEMBRANE_EQUATION: 'incorrect_membrane_equation',
  FORGETS_LEAK_TERM: 'forgets_leak_term',
  WRONG_STEADY_STATE: 'wrong_steady_state',
  MISINTERPRETS_TIME_CONSTANT: 'misinterprets_time_constant',
  WRONG_SIGN_CURRENT: 'wrong_sign_current',

  // Spiking
  WRONG_SPIKE_THRESHOLD: 'wrong_spike_threshold',
  FORGETS_RESET_CONDITION: 'forgets_reset_condition',
  MISUNDERSTANDS_REFRACTORY_PERIOD: 'misunderstands_refractory_period',
  INCORRECT_ISI_CALCULATION: 'incorrect_isi_calculation',
  CONFUSES_ABSOLUTE_RELATIVE_REFRACTORY: 'confuses_absolute_relative_refractory',

  // F-I Curves
  WRONG_FI_CURVE_SLOPE: 'wrong_fi_curve_slope',
  INCORRECT_RHEOBASE: 'incorrect_rheobase',
  MISUNDERSTANDS_GAIN: 'misunderstands_gain',

  // Numerical Methods
  NUMERICAL_INSTABILITY: 'numerical_instability',
  TIMESTEP_TOO_LARGE: 'timestep_too_large',
  EULER_ERROR_ACCUMULATION: 'euler_error_accumulation',
  WRONG_INTEGRATION_ORDER: 'wrong_integration_order',
  FORGETS_UPDATE_STEP: 'forgets_update_step',

  // Stochastic Processes
  CONFUSES_RATE_TEMPORAL_CODING: 'confuses_rate_temporal_coding',
  MISUNDERSTANDS_POISSON_PROCESS: 'misunderstands_poisson_process',
  WRONG_CV_CALCULATION: 'wrong_cv_calculation',
  WRONG_FANO_FACTOR: 'wrong_fano_factor',
  CONFUSES_MEAN_RATE: 'confuses_mean_rate',

  // Synaptic Dynamics
  WRONG_SYNAPSE_TIMESCALE: 'wrong_synapse_timescale',
  INCORRECT_EPSP_AMPLITUDE: 'incorrect_epsp_amplitude',
  FORGETS_SYNAPTIC_DELAY: 'forgets_synaptic_delay',
  WRONG_STDP_WINDOW: 'wrong_stdp_window',
  REVERSES_STDP_POLARITY: 'reverses_stdp_polarity',

  // WBE-Specific
  UNDERESTIMATES_COMPUTE_COST: 'underestimates_compute_cost',
  OVERESTIMATES_COMPUTE_COST: 'overestimates_compute_cost',
  IGNORES_PARALLELIZATION: 'ignores_parallelization',
  WRONG_SCALING_ASSUMPTION: 'wrong_scaling_assumption',
  MISUNDERSTANDS_FIDELITY_REQUIREMENTS: 'misunderstands_fidelity_requirements',
  FORGETS_COMMUNICATION_COST: 'forgets_communication_cost',

  // Conceptual
  CONFUSES_MODEL_REALITY: 'confuses_model_reality',
  CIRCULAR_REASONING: 'circular_reasoning',
  MISSING_ASSUMPTIONS: 'missing_assumptions',
  OVERGENERALIZES: 'overgeneralizes',
  CARELESS_ARITHMETIC: 'careless_arithmetic',
} as const;

export type ErrorTag = typeof ERROR_TAGS[keyof typeof ERROR_TAGS];

export const ALL_ERROR_TAGS = Object.values(ERROR_TAGS);

// Mapping from error tags to related skills that can help remediate
export const ERROR_TAG_TO_SKILLS: Record<ErrorTag, string[]> = {
  [ERROR_TAGS.CONFUSES_TIME_CONSTANT_UNITS]: ['time-constant-calculation', 'dimensional-analysis'],
  [ERROR_TAGS.DIMENSIONAL_ANALYSIS_ERROR]: ['dimensional-analysis'],
  [ERROR_TAGS.CONFUSES_VOLTAGE_CURRENT]: ['ohms-law-for-membranes'],
  [ERROR_TAGS.WRONG_CAPACITANCE_UNITS]: ['capacitance-concept', 'dimensional-analysis'],
  [ERROR_TAGS.WRONG_RESISTANCE_UNITS]: ['ohms-law-for-membranes', 'dimensional-analysis'],

  [ERROR_TAGS.INCORRECT_MEMBRANE_EQUATION]: ['membrane-differential-equation'],
  [ERROR_TAGS.FORGETS_LEAK_TERM]: ['membrane-differential-equation', 'steady-state-voltage'],
  [ERROR_TAGS.WRONG_STEADY_STATE]: ['steady-state-voltage'],
  [ERROR_TAGS.MISINTERPRETS_TIME_CONSTANT]: ['time-constant-interpretation'],
  [ERROR_TAGS.WRONG_SIGN_CURRENT]: ['ohms-law-for-membranes'],

  [ERROR_TAGS.WRONG_SPIKE_THRESHOLD]: ['threshold-detection'],
  [ERROR_TAGS.FORGETS_RESET_CONDITION]: ['reset-mechanism'],
  [ERROR_TAGS.MISUNDERSTANDS_REFRACTORY_PERIOD]: ['refractory-period'],
  [ERROR_TAGS.INCORRECT_ISI_CALCULATION]: ['spike-train-analysis'],
  [ERROR_TAGS.CONFUSES_ABSOLUTE_RELATIVE_REFRACTORY]: ['refractory-period'],

  [ERROR_TAGS.WRONG_FI_CURVE_SLOPE]: ['fi-curve-derivation'],
  [ERROR_TAGS.INCORRECT_RHEOBASE]: ['rheobase-calculation'],
  [ERROR_TAGS.MISUNDERSTANDS_GAIN]: ['gain-modulation'],

  [ERROR_TAGS.NUMERICAL_INSTABILITY]: ['numerical-stability-analysis', 'timestep-selection'],
  [ERROR_TAGS.TIMESTEP_TOO_LARGE]: ['timestep-selection'],
  [ERROR_TAGS.EULER_ERROR_ACCUMULATION]: ['euler-method', 'runge-kutta-implementation'],
  [ERROR_TAGS.WRONG_INTEGRATION_ORDER]: ['euler-method'],
  [ERROR_TAGS.FORGETS_UPDATE_STEP]: ['euler-method'],

  [ERROR_TAGS.CONFUSES_RATE_TEMPORAL_CODING]: ['rate-coding', 'temporal-coding'],
  [ERROR_TAGS.MISUNDERSTANDS_POISSON_PROCESS]: ['poisson-spike-generation'],
  [ERROR_TAGS.WRONG_CV_CALCULATION]: ['coefficient-of-variation'],
  [ERROR_TAGS.WRONG_FANO_FACTOR]: ['fano-factor'],
  [ERROR_TAGS.CONFUSES_MEAN_RATE]: ['rate-coding'],

  [ERROR_TAGS.WRONG_SYNAPSE_TIMESCALE]: ['exponential-synapse', 'alpha-synapse'],
  [ERROR_TAGS.INCORRECT_EPSP_AMPLITUDE]: ['epsp-amplitude'],
  [ERROR_TAGS.FORGETS_SYNAPTIC_DELAY]: ['exponential-synapse'],
  [ERROR_TAGS.WRONG_STDP_WINDOW]: ['stdp-window'],
  [ERROR_TAGS.REVERSES_STDP_POLARITY]: ['stdp-rule'],

  [ERROR_TAGS.UNDERESTIMATES_COMPUTE_COST]: ['computational-cost-analysis'],
  [ERROR_TAGS.OVERESTIMATES_COMPUTE_COST]: ['computational-cost-analysis'],
  [ERROR_TAGS.IGNORES_PARALLELIZATION]: ['parallelization-potential'],
  [ERROR_TAGS.WRONG_SCALING_ASSUMPTION]: ['scaling-analysis'],
  [ERROR_TAGS.MISUNDERSTANDS_FIDELITY_REQUIREMENTS]: ['fidelity-tradeoffs'],
  [ERROR_TAGS.FORGETS_COMMUNICATION_COST]: ['parallelization-potential'],

  [ERROR_TAGS.CONFUSES_MODEL_REALITY]: ['neuron-model-complexity'],
  [ERROR_TAGS.CIRCULAR_REASONING]: ['dimensional-analysis'],
  [ERROR_TAGS.MISSING_ASSUMPTIONS]: ['dimensional-analysis'],
  [ERROR_TAGS.OVERGENERALIZES]: ['fidelity-tradeoffs'],
  [ERROR_TAGS.CARELESS_ARITHMETIC]: ['dimensional-analysis'],
};

// Helper to get remediation skills for an error tag
export function getRemediationSkills(errorTag: ErrorTag): string[] {
  return ERROR_TAG_TO_SKILLS[errorTag] || [];
}

// Helper to get most common error from a list
export function getMostCommonError(errors: ErrorTag[]): ErrorTag | null {
  if (errors.length === 0) return null;

  const counts = new Map<ErrorTag, number>();
  for (const error of errors) {
    counts.set(error, (counts.get(error) || 0) + 1);
  }

  let maxCount = 0;
  let mostCommon: ErrorTag | null = null;
  for (const [error, count] of counts.entries()) {
    if (count > maxCount) {
      maxCount = count;
      mostCommon = error;
    }
  }

  return mostCommon;
}
