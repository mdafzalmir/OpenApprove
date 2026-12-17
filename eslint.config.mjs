import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'

const eslintConfig = [
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],
    },
  },
  {
    files: ['src/components/**/*.tsx', 'src/app/(frontend)/**/*.tsx', 'src/hooks/**/*.ts'],
    rules: {
      // UI must go through controllers (see .kiro/steering/03-layered-backend-architecture.md).
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'payload',
              message: 'Use src/server/controllers instead.',
              allowTypeImports: true,
            },
            { name: '@payload-config', message: 'Use src/server/controllers instead.' },
          ],
          patterns: [
            {
              group: ['@/server/repositories/*', '@/server/services/*', '@/server/modules/*'],
              message: 'UI may only import controllers.',
            },
          ],
        },
      ],
    },
  },
  {
    ignores: [
      '.next/',
      'node_modules/',
      'src/payload-types.ts',
      'src/migrations/',
      'src/app/(payload)/',
      'public/sw.js',
    ],
  },
]

export default eslintConfig
