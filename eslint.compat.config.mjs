import compat from 'eslint-plugin-compat';
import globals from 'globals';

/**
 * Checks the file HACS installs against the browsers in `browserslist`
 * (package.json): an API one of them lacks fails `yarn compat`. Styles are
 * not checked; they live in template strings this cannot read.
 */
export default [
  {
    files: ['dist/litter-robot-card.js'],
    ...compat.configs['flat/recommended'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: globals.browser,
    },
    linterOptions: { reportUnusedDisableDirectives: 'off' },
  },
];
