/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  preset: 'ts-jest/presets/default-esm',
  testEnvironment: 'node',
  rootDir: '.',
  testMatch: ['**/__tests__/**/*.test.ts'],
  // Resolve the @et/shared workspace dependency to its compiled output so tests
  // can import shared types/DTOs without recompiling from source. The second
  // rule rewrites the `.js` extensions that the ESM source uses back to the
  // corresponding `.ts` files so ts-jest can resolve them.
  moduleNameMapper: {
    '^@et/shared$': '<rootDir>/../../packages/shared/dist/index.js',
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  transform: {
    '^.+\\.tsx?$': [
      'ts-jest',
      {
        useESM: true,
        tsconfig: {
          module: 'esnext',
          moduleResolution: 'bundler',
          target: 'ES2022',
          esModuleInterop: true,
          skipLibCheck: true,
          strict: true,
        },
      },
    ],
  },
  extensionsToTreatAsEsm: ['.ts'],
  transformIgnorePatterns: ['node_modules/(?!@et)'],
  // Ensure consistent trace on failures without noisy verbose output.
  verbose: false,
};
