import { createRequire } from 'node:module';

import type TSParser from '@typescript-eslint/parser';
import type TSESTree from '@typescript-eslint/typescript-estree';
import { RuleTester } from 'eslint';

const require = createRequire(import.meta.url);

// @typescript-eslint/parser is typically CJS.
// require() is the most robust in ESM repos.
const tsParser = require('@typescript-eslint/parser') as typeof TSParser;

export function createRuleTester(): RuleTester {
  return new RuleTester({
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        sourceType: 'module',
      } satisfies TSESTree.TSESTreeOptions,
    },
  });
}
