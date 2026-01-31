import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: [
        'src/index.ts',
        'src/llm/**',
        'src/types/index.ts',
        // LLM-dependent modules (require integration testing)
        'src/core/CoreLoop.ts',
        'src/domain/CompNeuroDomain.ts',
        'src/domain/TaskGenerator.ts',
        'src/domain/TaskEvaluator.ts',
        'src/domain/skills.ts',
        // Type-only files
        'src/types/domain.types.ts',
        'src/types/eval.types.ts',
        'src/types/task.types.ts',
      ],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 70,
        statements: 80,
      },
    },
    setupFiles: ['tests/setup.ts'],
  },
});
