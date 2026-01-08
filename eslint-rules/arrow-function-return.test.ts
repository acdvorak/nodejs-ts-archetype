import type { RuleTester } from 'eslint';

import { createRuleTester } from './utils/createRuleTester';
import { arrowFunctionReturnRule } from './arrow-function-return';

const ruleTester: RuleTester = createRuleTester();

ruleTester.run('arrow-function-return', arrowFunctionReturnRule, {
  valid: [
    // Simple single-line arrow functions returning primitives are allowed
    {
      filename: 'foo.ts',
      code: `const f = () => 123;`,
    },
    {
      filename: 'foo.ts',
      code: `const f = () => "hello";`,
    },
    {
      filename: 'foo.ts',
      code: `const f = () => true;`,
    },
    {
      filename: 'foo.ts',
      code: `const f = () => null;`,
    },
    {
      filename: 'foo.ts',
      code: `const f = () => undefined;`,
    },

    // Single-line arrow functions with simple expressions are allowed
    {
      filename: 'foo.ts',
      code: `const f = () => x + y;`,
    },
    {
      filename: 'foo.ts',
      code: `const f = () => foo.bar();`,
    },
    {
      filename: 'foo.ts',
      code: `const f = (x: number) => x * 2;`,
    },
    {
      filename: 'foo.ts',
      code: `const f = (x: string, y: string) => x + y;`,
    },

    // Single-line arrow functions with arrays are allowed
    {
      filename: 'foo.ts',
      code: `const f = () => [1, 2, 3];`,
    },
    {
      filename: 'foo.ts',
      code: `const f = () => [];`,
    },

    // Single-line arrow functions with template literals are allowed
    {
      filename: 'foo.ts',
      code: 'const f = () => `hello ${name}`;',
    },

    // Single-line arrow functions with ternary expressions are allowed
    {
      filename: 'foo.ts',
      code: `const f = () => x > 5 ? "big" : "small";`,
    },

    // Arrow functions that already have block bodies are allowed
    {
      filename: 'foo.ts',
      code: `const f = () => { return { foo: 123 }; };`,
    },
    {
      filename: 'foo.ts',
      code: `
        const f = () => {
          return someExpression;
        };
      `,
    },
    {
      filename: 'foo.ts',
      code: `
        const f = () => {
          const x = 5;
          return x * 2;
        };
      `,
    },

    // Block bodies without return (void functions) are allowed
    {
      filename: 'foo.ts',
      code: `
        const f = () => {
          console.log('hello');
        };
      `,
    },

    // Single-line JSX expressions are allowed (not object literals)
    {
      filename: 'foo.tsx',
      code: `const f = () => <div>Hello</div>;`,
    },

    // Single-line function calls are allowed
    {
      filename: 'foo.ts',
      code: `const f = () => someFunction();`,
    },

    // Nested arrow functions (valid ones)
    {
      filename: 'foo.ts',
      code: `const outer = () => (x: number) => x * 2;`,
    },
  ],

  invalid: [
    // Object literal without parentheses should be flagged (unusual but technically parseable)
    {
      filename: 'foo.ts',
      code: `const f = () => ({ foo: 123 });`,
      errors: [{ messageId: 'useBlockBody' }],
      output: `const f = () => { return { foo: 123 }; };`,
    },

    // Object literal with multiple properties
    {
      filename: 'foo.ts',
      code: `const f = () => ({ foo: 123, bar: 456 });`,
      errors: [{ messageId: 'useBlockBody' }],
      output: `const f = () => { return { foo: 123, bar: 456 }; };`,
    },

    // Empty object literal
    {
      filename: 'foo.ts',
      code: `const f = () => ({});`,
      errors: [{ messageId: 'useBlockBody' }],
      output: `const f = () => { return {}; };`,
    },

    // Object literal with nested objects
    {
      filename: 'foo.ts',
      code: `const f = () => ({ foo: { bar: 123 } });`,
      errors: [{ messageId: 'useBlockBody' }],
      output: `const f = () => { return { foo: { bar: 123 } }; };`,
    },

    // Object literal with complex values
    {
      filename: 'foo.ts',
      code: `const f = () => ({ foo: x + y, bar: z.method() });`,
      errors: [{ messageId: 'useBlockBody' }],
      output: `const f = () => { return { foo: x + y, bar: z.method() }; };`,
    },

    // Object literal with methods
    {
      filename: 'foo.ts',
      code: `const f = () => ({ method() { return 5; } });`,
      errors: [{ messageId: 'useBlockBody' }],
      output: `const f = () => { return { method() { return 5; } }; };`,
    },

    // Object literal with spread
    {
      filename: 'foo.ts',
      code: `const f = () => ({ ...obj, foo: 123 });`,
      errors: [{ messageId: 'useBlockBody' }],
      output: `const f = () => { return { ...obj, foo: 123 }; };`,
    },

    // Multi-line arrow function with chained method calls
    {
      filename: 'foo.ts',
      code: `
        const f = () =>
          items
            .filter(x => x > 5)
            .map(x => x * 2);
      `,
      errors: [{ messageId: 'useBlockBody' }],
      output: `
        const f = () =>
          { return items
            .filter(x => x > 5)
            .map(x => x * 2); };
      `,
    },

    // Multi-line arrow function with array
    {
      filename: 'foo.ts',
      code: `
        const f = () => [
          1,
          2,
          3
        ];
      `,
      errors: [{ messageId: 'useBlockBody' }],
      output: `
        const f = () => { return [
          1,
          2,
          3
        ]; };
      `,
    },

    // Multi-line arrow function with ternary
    {
      filename: 'foo.ts',
      code: `
        const f = () =>
          condition
            ? valueIfTrue
            : valueIfFalse;
      `,
      errors: [{ messageId: 'useBlockBody' }],
      output: `
        const f = () =>
          { return condition
            ? valueIfTrue
            : valueIfFalse; };
      `,
    },

    // Multi-line JSX
    {
      filename: 'foo.tsx',
      code: `
        const Component = () =>
          <div>
            <span>Hello</span>
          </div>;
      `,
      errors: [{ messageId: 'useBlockBody' }],
      output: `
        const Component = () =>
          { return <div>
            <span>Hello</span>
          </div>; };
      `,
    },

    // Arrow function with parameters and object literal return
    {
      filename: 'foo.ts',
      code: `const f = (x: number, y: string) => ({ x, y });`,
      errors: [{ messageId: 'useBlockBody' }],
      output: `const f = (x: number, y: string) => { return { x, y }; };`,
    },

    // Arrow function with default parameters and object literal return
    {
      filename: 'foo.ts',
      code: `const f = (x = 5) => ({ value: x });`,
      errors: [{ messageId: 'useBlockBody' }],
      output: `const f = (x = 5) => { return { value: x }; };`,
    },

    // Arrow function with destructured parameters and object literal return
    {
      filename: 'foo.ts',
      code: `const f = ({ a, b }: Props) => ({ result: a + b });`,
      errors: [{ messageId: 'useBlockBody' }],
      output: `const f = ({ a, b }: Props) => { return { result: a + b }; };`,
    },

    // Arrow function with rest parameters and object literal return
    {
      filename: 'foo.ts',
      code: `const f = (...args: number[]) => ({ sum: args.reduce((a, b) => a + b, 0) });`,
      errors: [{ messageId: 'useBlockBody' }],
      output: `const f = (...args: number[]) => { return { sum: args.reduce((a, b) => a + b, 0) }; };`,
    },

    // Object literal with type annotations
    {
      filename: 'foo.ts',
      code: `const f = (): Result => ({ status: 'ok', data: null });`,
      errors: [{ messageId: 'useBlockBody' }],
      output: `const f = (): Result => { return { status: 'ok', data: null }; };`,
    },

    // Async arrow function with object literal
    {
      filename: 'foo.ts',
      code: `const f = async () => ({ data: await fetchData() });`,
      errors: [{ messageId: 'useBlockBody' }],
      output: `const f = async () => { return { data: await fetchData() }; };`,
    },

    // Generic arrow function with object literal
    {
      filename: 'foo.ts',
      code: `const f = <T,>(value: T) => ({ value });`,
      errors: [{ messageId: 'useBlockBody' }],
      output: `const f = <T,>(value: T) => { return { value }; };`,
    },

    // Nested arrow functions where inner one needs fixing
    {
      filename: 'foo.ts',
      code: `const outer = () => { return (x: number) => ({ result: x * 2 }); };`,
      errors: [{ messageId: 'useBlockBody' }],
      output: `const outer = () => { return (x: number) => { return { result: x * 2 }; }; };`,
    },

    // Object literal in callback position
    {
      filename: 'foo.ts',
      code: `items.map(item => ({ id: item.id, name: item.name }));`,
      errors: [{ messageId: 'useBlockBody' }],
      output: `items.map(item => { return { id: item.id, name: item.name }; });`,
    },

    // Object literal with computed property names
    {
      filename: 'foo.ts',
      code: `const f = (key: string) => ({ [key]: value });`,
      errors: [{ messageId: 'useBlockBody' }],
      output: `const f = (key: string) => { return { [key]: value }; };`,
    },

    // Object literal with getters/setters
    {
      filename: 'foo.ts',
      code: `const f = () => ({ get value() { return this._value; } });`,
      errors: [{ messageId: 'useBlockBody' }],
      output: `const f = () => { return { get value() { return this._value; } }; };`,
    },

    // Multi-line with template literal
    {
      filename: 'foo.ts',
      code: `
        const f = () =>
          \`
            Line 1
            Line 2
          \`;
      `,
      errors: [{ messageId: 'useBlockBody' }],
      output: `
        const f = () =>
          { return \`
            Line 1
            Line 2
          \`; };
      `,
    },

    // Multi-line with logical operators
    {
      filename: 'foo.ts',
      code: `
        const f = () =>
          condition1 &&
          condition2 &&
          value;
      `,
      errors: [{ messageId: 'useBlockBody' }],
      output: `
        const f = () =>
          { return condition1 &&
          condition2 &&
          value; };
      `,
    },

    // Multi-line with nullish coalescing
    {
      filename: 'foo.ts',
      code: `
        const f = () =>
          value1 ??
          value2 ??
          defaultValue;
      `,
      errors: [{ messageId: 'useBlockBody' }],
      output: `
        const f = () =>
          { return value1 ??
          value2 ??
          defaultValue; };
      `,
    },

    // Object literal as class property
    {
      filename: 'foo.ts',
      code: `
        class Foo {
          method = () => ({ value: 42 });
        }
      `,
      errors: [{ messageId: 'useBlockBody' }],
      output: `
        class Foo {
          method = () => { return { value: 42 }; };
        }
      `,
    },

    // Object literal in object property
    {
      filename: 'foo.ts',
      code: `
        const obj = {
          method: () => ({ data: 123 })
        };
      `,
      errors: [{ messageId: 'useBlockBody' }],
      output: `
        const obj = {
          method: () => { return { data: 123 }; }
        };
      `,
    },

    // Multi-line in array
    {
      filename: 'foo.ts',
      code: `
        const handlers = [
          () =>
            process1() &&
            process2()
        ];
      `,
      errors: [{ messageId: 'useBlockBody' }],
      output: `
        const handlers = [
          () =>
            { return process1() &&
            process2(); }
        ];
      `,
    },
  ],
});
