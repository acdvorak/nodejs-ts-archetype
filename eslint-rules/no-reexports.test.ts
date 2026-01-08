import type { RuleTester } from 'eslint';

import { createRuleTester } from './utils/createRuleTester';
import { noReexportsRule } from './no-reexports';

const ruleTester: RuleTester = createRuleTester();

ruleTester.run('no-reexports', noReexportsRule, {
  valid: [
    {
      filename: 'foo.ts',
      code: `
        export const value = 1;
      `,
    },
    {
      filename: 'foo.ts',
      code: `
        const foo = 1;
        const bar = 2;
        export { foo, bar };
      `,
    },
    {
      filename: 'foo.ts',
      code: `
        type Foo = { value: number };
        export type { Foo };
      `,
    },
  ],

  invalid: [
    {
      filename: 'foo.ts',
      code: `
        export * from './bar';
      `,
      errors: [
        {
          messageId: 'noReexports',
          data: { source: './bar' },
        },
      ],
    },
    {
      filename: 'foo.ts',
      code: `
        export { baz } from './bar';
      `,
      errors: [
        {
          messageId: 'noReexports',
          data: { source: './bar' },
        },
      ],
    },
    {
      filename: 'foo.ts',
      code: `
        export { default as baz } from './bar';
      `,
      errors: [
        {
          messageId: 'noReexports',
          data: { source: './bar' },
        },
      ],
    },
    {
      filename: 'foo.ts',
      code: `
        export { type Baz } from './bar';
      `,
      errors: [
        {
          messageId: 'noReexports',
          data: { source: './bar' },
        },
      ],
    },
    {
      filename: 'foo.ts',
      code: `
        export * as baz from './bar';
      `,
      errors: [
        {
          messageId: 'noReexports',
          data: { source: './bar' },
        },
      ],
    },
    {
      filename: 'foo.ts',
      code: `
        export type * from './bar';
      `,
      errors: [
        {
          messageId: 'noReexports',
          data: { source: './bar' },
        },
      ],
    },
  ],
});
