import { defineConfig } from 'tsup';

export default defineConfig({
  entry: { index: 'src/index.ts', tables: 'src/tables/install.ts' },
  format: ['esm', 'cjs'],
  dts: true,
  treeshake: true,
  splitting: false,
  clean: true,
});
