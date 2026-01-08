import type { RuleTester } from 'eslint';

import { createRuleTester } from './utils/createRuleTester';
import { noBrowserGlobalsRule } from './no-browser-globals';

const ruleTester: RuleTester = createRuleTester();

ruleTester.run('no-browser-globals', noBrowserGlobalsRule, {
  valid: [
    // Allowed because it's just a normal identifier *as a property key* in an object literal.
    {
      filename: 'foo.ts',
      code: `
        export const x = { window: "nope" };
      `,
    },

    {
      filename: 'foo.ts',
      code: `
        const x = foo.bar.window.env;
      `,
    },

    {
      filename: 'foo.ts',
      code: `
        const x = (foo.bar).window.env;
      `,
    },

    {
      filename: 'foo.ts',
      code: `
        interface Foo {
          window: number;
        }
      `,
    },

    {
      filename: 'foo.ts',
      code: `
        type Foo = {
          window: number;
        }
      `,
    },

    {
      filename: 'foo.ts',
      code: `
        enum Foo {
          window = 1,
        }
      `,
    },

    {
      filename: 'foo.ts',
      code: `
        export class WindowStateService {
          private window: BrowserWindow;
        }
      `,
    },

    {
      filename: 'foo.ts',
      code: `
        export class WindowStateService {
          window: BrowserWindow;
        }
      `,
    },

    {
      filename: 'foo.ts',
      code: `
        export class WindowStateService {
          track(): void {
            this.window.on('resize', () => {
              this.scheduleSave();
            });
          }
        }
      `,
    },
  ],

  invalid: [
    {
      filename: 'foo.ts',
      code: `
        const isBrowser =
          typeof (globalThis as GlobalWithBrowser).window !== 'undefined' &&
          typeof (globalThis as GlobalWithBrowser).document !== 'undefined';
      `,
      errors: [{ messageId: 'window' }, { messageId: 'document' }],
    },

    // MemberExpression
    {
      filename: 'foo.ts',
      code: `
        const x = window.env;
      `,
      errors: [{ messageId: 'window' }],
    },

    // Bare variable
    {
      filename: 'foo.ts',
      code: `
        const x = window;
      `,
      errors: [{ messageId: 'window' }],
    },

    // Bare variable
    {
      filename: 'foo.ts',
      code: `
        window;
      `,
      errors: [{ messageId: 'window' }],
    },

    // Type cast inside parentheses
    {
      filename: 'foo.ts',
      code: `
        const x = (window as any).env;
      `,
      errors: [{ messageId: 'window' }],
    },

    {
      filename: 'foo.ts',
      code: `
        const x = (globalThis as any).window.env;
      `,
      errors: [{ messageId: 'window' }],
    },

    {
      filename: 'foo.ts',
      code: `
        export function bad(): string {
          return window.platform;
        }
      `,
      errors: [{ messageId: 'window' }],
    },

    {
      filename: 'src/shared/universal/foo.ts',
      code: `
        export function bad2(): string {
          return navigator.userAgent;
        }
      `,
      errors: [{ messageId: 'navigator' }],
    },

    {
      filename: 'src/shared/universal/foo.ts',
      code: `
        export function bad3(): string {
          return document.title;
        }
      `,
      errors: [{ messageId: 'document' }],
    },

    {
      filename: 'src/shared/universal/foo.ts',
      code: `
        export function bad4(): unknown {
          return window;
        }
      `,
      errors: [{ messageId: 'window' }],
    },

    {
      filename: 'src/shared/universal/foo.ts',
      code: `
        export function bad5(): unknown {
          return globalThis.window;
        }
      `,
      errors: [{ messageId: 'window' }],
    },
  ],
});
