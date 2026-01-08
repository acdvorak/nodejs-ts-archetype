import type { Plugin as ESLintPlugin } from '@eslint/core';
import eslint from '@eslint/js';
import type TSESTree from '@typescript-eslint/typescript-estree';
import { defineConfig } from 'eslint/config';
import type { ESLintRules } from 'eslint/rules';
import prettierConfig from 'eslint-config-prettier';
import importPlugin from 'eslint-plugin-import';
import simpleImportSortPlugin from 'eslint-plugin-simple-import-sort';
import tsESLint from 'typescript-eslint';

import { arrowFunctionReturnRule } from './eslint-rules/arrow-function-return';
import { noBrowserGlobalsRule } from './eslint-rules/no-browser-globals';
import { noNodeGlobalsRule } from './eslint-rules/no-node-globals';
import { noReexportsRule } from './eslint-rules/no-reexports';
import { normalizeImportAliasesRule } from './eslint-rules/normalize-import-aliases';
import type {
  ArrayTypeOptions,
  ConsistentTypeImportsOptions,
  ExplicitFunctionReturnTypeOptions,
  NoImportCycleOptions,
  NoUnusedVarsOptions,
  RestrictTemplateExpressionsOptions,
  SimpleImportSortImportsRuleOptions,
} from './eslint.types';

const customRulesPlugin = {
  rules: {
    'arrow-function-return': arrowFunctionReturnRule,
    'no-browser-globals': noBrowserGlobalsRule,
    'no-node-globals': noNodeGlobalsRule,
    'no-reexports': noReexportsRule,
    'normalize-import-aliases': normalizeImportAliasesRule,
  },
} as const satisfies ESLintPlugin;

const ext = `{ts,cts,mts,tsx,js,cjs,mjs}`;
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const rootConfigFiles = [`*.${ext}`];
const allFiles = [`**/*.${ext}`];
const srcFiles = [`src/**/*.${ext}`];
const cliFiles = [`src/cli/**/*.${ext}`];
const typeOnlyFiles = [
  `**/*types.${ext}`,
  `**/*Types.${ext}`,
  `**/types.${ext}`,
  `**/Types.${ext}`,
];

const nodeBuiltIns = [
  'assert',
  'assert/strict',
  'async_hooks',
  'buffer',
  'child_process',
  'cluster',
  'console',
  'constants',
  'crypto',
  'dgram',
  'diagnostics_channel',
  'dns',
  'dns/promises',
  'fs',
  'fs/promises',
  'http',
  'http2',
  'https',
  'inspector',
  'module',
  'net',
  'os',
  'path',
  'path/posix',
  'path/win32',
  'perf_hooks',
  'process',
  'punycode',
  'querystring',
  'readline',
  'readline/promises',
  'repl',
  'stream',
  'stream/consumers',
  'stream/promises',
  'stream/web',
  'string_decoder',
  'sys',
  'timers',
  'timers/promises',
  'tls',
  'trace_events',
  'tty',
  'url',
  'util',
  'util/types',
  'v8',
  'vm',
  'wasi',
  'worker_threads',
  'zlib',
] as const;

export default defineConfig(
  {
    ignores: [
      '**/.dependency-cruiser.cjs',
      '**/build/**',
      '**/dist/**',
      '**/node_modules/**',
      '**/out/**',
      '**/release/**',
      '**/scripts/**',
    ],
  },

  eslint.configs.recommended,
  ...tsESLint.configs.strictTypeChecked,
  ...tsESLint.configs.stylisticTypeChecked,

  {
    settings: {
      'import/parsers': {
        '@typescript-eslint/parser': ['.ts', '.mts', '.cts'],
      },
      'import/resolver': {
        typescript: true, // or { project: './tsconfig.json' }
        node: true,
      },
    },
  },

  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      } satisfies TSESTree.TSESTreeOptions,
    },
  },

  // ALL TypeScript files, everywhere.
  {
    files: allFiles,

    plugins: {
      import: importPlugin,
      'simple-import-sort': simpleImportSortPlugin,
      'custom-rules': customRulesPlugin,
    },

    rules: {
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
        } satisfies NoUnusedVarsOptions,
      ],
      '@typescript-eslint/explicit-function-return-type': [
        'error',
        {
          allowExpressions: true,
          allowTypedFunctionExpressions: true,
        } satisfies ExplicitFunctionReturnTypeOptions,
      ],
      '@typescript-eslint/prefer-optional-chain': 'warn',
      '@typescript-eslint/prefer-nullish-coalescing': 'off',
      '@typescript-eslint/no-non-null-assertion': 'warn',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unnecessary-condition': 'warn',
      '@typescript-eslint/consistent-type-imports': [
        'error',
        {
          prefer: 'type-imports',
        } satisfies ConsistentTypeImportsOptions,
      ],
      '@typescript-eslint/consistent-type-exports': 'error',
      '@typescript-eslint/no-shadow': 'error',
      '@typescript-eslint/array-type': [
        'warn',
        {
          default: 'array-simple',
        } satisfies ArrayTypeOptions,
      ],
      '@typescript-eslint/restrict-template-expressions': [
        'warn',
        {
          allowBoolean: true,
          allowNumber: true,
          allowRegExp: true,
          allowNullish: true,
        } satisfies RestrictTemplateExpressionsOptions,
      ],

      'no-shadow': 'off', // Disable base rule as it's replaced by @typescript-eslint/no-shadow

      'no-useless-rename': 'error', // Prohibit redundant renaming in imports, exports, and destructuring

      'object-shorthand': 'error', // Require shorthand syntax in object literals

      'no-console': [
        'off',
        { allow: ['warn', 'error'] },
      ] satisfies ESLintRules['no-console'],

      'import/first': 'error',

      // TODO(acdvorak): Re-enable these rules and fix the resulting errors
      'import/no-duplicates': 'off',
      'import/no-cycle': [
        'off',
        {
          maxDepth: 5,
          ignoreExternal: true,
        } satisfies NoImportCycleOptions,
      ],

      'simple-import-sort/imports': [
        'error',
        {
          groups: [
            // Node.js built-in modules first
            ['^node:', '^\\u0000'],
            // External packages
            ['^@?[\\w-]'],
            // Internal packages (#foo imports)
            ['^#'],
            // Parent imports (../)
            ['^\\.\\.(?!/?$)', '^\\.\\./?$'],
            // Sibling imports (./)
            ['^\\./(?=.*/)(?!/?$)', '^\\.(?!/?$)', '^\\./?$'],
          ],
        } satisfies SimpleImportSortImportsRuleOptions,
      ],

      'simple-import-sort/exports': 'error',

      'custom-rules/arrow-function-return': 'error',
      'custom-rules/no-reexports': 'error',
    },
  },

  // Disallow browser globals.
  {
    files: srcFiles,

    rules: {
      'custom-rules/no-browser-globals': 'error',
      // TODO(acdvorak): Re-enable import aliases
      'custom-rules/normalize-import-aliases': 'off',
    },
  },

  // Disallow Node.js globals and imports.
  {
    files: srcFiles,
    ignores: cliFiles,

    rules: {
      'custom-rules/no-node-globals': 'error',

      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['node:*', ...nodeBuiltIns],
              message: `Universal code must not import Node.js built-in modules.`,
              allowTypeImports: true,
            },
          ],
        },
      ] satisfies ESLintRules['no-restricted-imports'],

      // Prevent NodeJS.* types in renderer (e.g., NodeJS.Timeout)
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "TSQualifiedName[left.type='Identifier'][left.name='NodeJS']",
          message:
            'Do not use NodeJS.* types. Use ReturnType<typeof setTimeout> or DOM-safe equivalents.',
        },
      ] satisfies ESLintRules['no-restricted-syntax'],
    },
  },

  // Type-only files.
  {
    files: typeOnlyFiles,

    rules: {
      // forbid exporting any value declarations (functions, const, enums, etc.)
      'no-restricted-syntax': [
        'error',
        // prohibit importing values into types-only files
        {
          selector:
            "ImportDeclaration[importKind!='type'][specifiers.length=0]",
          message:
            'types files may only import types; side-effect imports are not allowed.',
        },
        {
          selector:
            "ImportDeclaration[importKind!='type'] ImportNamespaceSpecifier",
          message:
            'types files may only import types; use import type or move value imports elsewhere.',
        },
        {
          selector:
            "ImportDeclaration[importKind!='type'] ImportDefaultSpecifier",
          message:
            'types files may only import types; use import type or move value imports elsewhere.',
        },
        {
          selector:
            "ImportDeclaration[importKind!='type'] ImportSpecifier:not([importKind='type']):not([imported.name=/Enum$/i]):not([local.name=/Enum$/i])",
          message:
            'types files may only import types or enums; use import type or move value imports elsewhere.',
        },
        // default export of anything
        {
          selector: 'ExportDefaultDeclaration',
          message: 'types files may only export types',
        },
        // export * from './foo'
        {
          selector: 'ExportAllDeclaration',
          message: 'types files may only export types',
        },
        // export const/let/var/class/function or non-type declarations
        {
          selector:
            'ExportNamedDeclaration[declaration!=null][declaration.type!=' +
            "'TSTypeAliasDeclaration'][declaration.type!=" +
            "'TSInterfaceDeclaration'][declaration.type!='TSEnumDeclaration']" +
            "[declaration.type!='ClassDeclaration']",
          message:
            'types files may only export type aliases, interfaces, enums, or classes',
        },
        // export { Foo } from './bar' or export { Foo };
        {
          selector:
            "ExportNamedDeclaration[specifiers.length>0][exportKind!='type'] ExportSpecifier:not([exported.name=/Enum$/i]):not([local.name=/Enum$/i])",
          message: 'types files may only re-export types or enums',
        },
      ],
    },
  },

  prettierConfig,
);
