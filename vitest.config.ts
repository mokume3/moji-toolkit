import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'node',
          environment: 'node',
          include: ['test/**/*.test.ts'],
        },
      },
      {
        test: {
          name: 'tables',
          environment: 'node',
          include: ['test/**/*.test.ts'],
          exclude: ['test/tables.test.ts', 'test/install.test.ts'],
          setupFiles: ['test/setup-tables-mode.ts'],
        },
      },
    ],
  },
});
