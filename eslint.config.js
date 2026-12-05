import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';

export default tseslint.config(
  {
    ignores: ['dist/**', 'public/dist/**', 'vendor/**', 'node_modules/**', 'webpack.config.js'],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/frontend/**/*.ts'],
    languageOptions: {
      globals: {
        ...globals.browser,
      },
    },
  },
  {
    files: ['eslint.config.js', 'bump-version.js'],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
  }
);
