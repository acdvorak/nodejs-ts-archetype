import type { RuleTester } from 'eslint';

import { createRuleTester } from './utils/createRuleTester';
import { noNodeGlobalsRule } from './no-node-globals';

const ruleTester: RuleTester = createRuleTester();

ruleTester.run('no-node-globals', noNodeGlobalsRule, {
  valid: [
    // Allowed because it's just a normal identifier *as a property key* in an object literal.
    {
      filename: 'foo.ts',
      code: `
        export const x = { process: "nope" };
      `,
    },

    {
      filename: 'foo.ts',
      code: `
        const x = foo.bar.process.env;
      `,
    },

    {
      filename: 'foo.ts',
      code: `
        const x = (foo.bar).process.env;
      `,
    },

    {
      filename: 'foo.ts',
      code: `
        interface Foo {
          process: number;
        }
      `,
    },

    {
      filename: 'foo.ts',
      code: `
        type Foo = {
          process: number;
        }
      `,
    },

    {
      filename: 'foo.ts',
      code: `
        enum Foo {
          process = 1,
        }
      `,
    },
  ],

  invalid: [
    // {
    //   filename: 'src/shared/universal/foo.ts',
    //   code: `
    //     const isBrowser =
    //       typeof (globalThis as GlobalWithBrowser).window !== 'undefined' &&
    //       typeof (globalThis as GlobalWithBrowser).document !== 'undefined';
    //   `,
    //   errors: [{ messageId: 'window' }, { messageId: 'document' }],
    // },

    // MemberExpression
    {
      filename: 'foo.ts',
      code: `
        const x = process.env;
      `,
      errors: [{ messageId: 'process' }],
    },

    // Bare variable
    {
      filename: 'foo.ts',
      code: `
        const x = process;
      `,
      errors: [{ messageId: 'process' }],
    },

    // Bare variable
    {
      filename: 'foo.ts',
      code: `
        process;
      `,
      errors: [{ messageId: 'process' }],
    },

    // Type cast inside parentheses
    {
      filename: 'foo.ts',
      code: `
        const x = (process as any).env;
      `,
      errors: [{ messageId: 'process' }],
    },

    {
      filename: 'foo.ts',
      code: `
        const x = (globalThis as any).process.env;
      `,
      errors: [{ messageId: 'process' }],
    },

    {
      filename: 'foo.ts',
      code: `
        export function bad(): string {
          return process.platform;
        }
      `,
      errors: [{ messageId: 'process' }],
    },
  ],
});
