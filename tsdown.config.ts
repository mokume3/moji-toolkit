import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: { index: 'src/index.ts', tables: 'src/tables/install.ts' },
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
});
