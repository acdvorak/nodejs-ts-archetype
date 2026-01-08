import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

import type { RuleTester } from 'eslint';

import { createRuleTester } from './utils/createRuleTester';
import { normalizeImportAliasesRule } from './normalize-import-aliases';

/**
 * Setup a temporary fixture directory with mock tsconfigs.
 */
function setupFixtures(): { rootDir: string; cleanup: () => void } {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'eslint-test-'));
  // Resolve symlinks immediately to ensure consistency
  const rootDir = fs.realpathSync(tempDir);

  // Create tsconfig.json (root)
  fs.writeFileSync(
    path.join(rootDir, 'tsconfig.json'),
    JSON.stringify({
      files: [],
      references: [
        { path: './tsconfig.main.json' },
        { path: './tsconfig.renderer.json' },
      ],
    }),
  );

  // Create tsconfig.main.json
  fs.writeFileSync(
    path.join(rootDir, 'tsconfig.main.json'),
    JSON.stringify({
      compilerOptions: {
        baseUrl: '.',
        paths: {
          '#main/*': ['src/main/*'],
          '#shared/*': ['src/shared/*'],
        },
      },
      include: ['src/main/**/*', 'src/shared/**/*'],
    }),
  );

  // Create tsconfig.renderer.json
  fs.writeFileSync(
    path.join(rootDir, 'tsconfig.renderer.json'),
    JSON.stringify({
      compilerOptions: {
        baseUrl: '.',
        paths: {
          '#app/*': ['src/renderer/app/*'],
          '#components/*': ['src/renderer/app/components/*'],
          '#shared/*': ['src/shared/*'],
        },
      },
      include: ['src/renderer/**/*', 'src/shared/**/*'],
    }),
  );

  // Create directory structure
  fs.mkdirSync(path.join(rootDir, 'src', 'main'), { recursive: true });
  fs.mkdirSync(path.join(rootDir, 'src', 'shared'), { recursive: true });
  fs.mkdirSync(path.join(rootDir, 'src', 'renderer', 'app', 'components'), {
    recursive: true,
  });

  // Create mock files
  fs.writeFileSync(
    path.join(rootDir, 'src', 'main', 'app.ts'),
    'export const app = {};',
  );
  fs.writeFileSync(
    path.join(rootDir, 'src', 'shared', 'types.ts'),
    'export type Foo = {};',
  );
  fs.writeFileSync(
    path.join(rootDir, 'src', 'renderer', 'app', 'components', 'Button.tsx'),
    'export const Button = () => null;',
  );
  fs.writeFileSync(
    path.join(rootDir, 'src', 'renderer', 'app', 'components', 'Widget.tsx'),
    'export const Widget = () => null;',
  );
  fs.writeFileSync(
    path.join(rootDir, 'src', 'renderer', 'app', 'page.tsx'),
    'export default function Page() { return null; }',
  );

  const cleanup = (): void => {
    fs.rmSync(rootDir, { recursive: true, force: true });
  };

  return { rootDir, cleanup };
}

// Run tests
(() => {
  const { rootDir, cleanup: _cleanup } = setupFixtures();

  // Change to the fixture directory so context.getCwd() returns the right path
  const originalCwd = process.cwd();
  process.chdir(rootDir);

  try {
    const ruleTester: RuleTester = createRuleTester();

    ruleTester.run('normalize-import-aliases', normalizeImportAliasesRule, {
      valid: [
        // Sibling relative import without .js - allowed
        {
          filename: path.join(rootDir, 'src', 'renderer', 'app', 'page.tsx'),
          code: `import { Button } from './components/Button';`,
        },

        // Child relative import without .js - allowed
        {
          filename: path.join(rootDir, 'src', 'main', 'index.ts'),
          code: `import { app } from './app';`,
        },

        // Already using alias - valid
        {
          filename: path.join(rootDir, 'src', 'renderer', 'app', 'page.tsx'),
          code: `import { Button } from '#components/Button';`,
        },

        // Non-relative import - allowed
        {
          filename: path.join(rootDir, 'src', 'main', 'app.ts'),
          code: `import React from 'react';`,
        },

        // Absolute alias path - allowed
        {
          filename: path.join(rootDir, 'src', 'main', 'app.ts'),
          code: `import { Foo } from '#shared/types';`,
        },

        // Alias path without .js - valid
        {
          filename: path.join(rootDir, 'src', 'main', 'app.ts'),
          code: `import { Foo } from '#main/app';`,
        },
      ],

      invalid: [
        // Sibling import with .js - should remove .js
        {
          filename: path.join(rootDir, 'src', 'main', 'index.ts'),
          code: `import { app } from './app.js';`,
          output: `import { app } from './app';`,
          errors: [{ messageId: 'removeJsExtension' }],
        },

        // Child import with .js - should remove .js
        {
          filename: path.join(rootDir, 'src', 'renderer', 'app', 'page.tsx'),
          code: `import { Button } from './components/Button.js';`,
          output: `import { Button } from './components/Button';`,
          errors: [{ messageId: 'removeJsExtension' }],
        },

        // Parent traversal without .js - should rewrite to alias
        {
          filename: path.join(rootDir, 'src', 'renderer', 'app', 'page.tsx'),
          code: `import { Button } from '../app/components/Button';`,
          output: `import { Button } from '#components/Button';`,
          errors: [{ messageId: 'normalizeToAlias' }],
        },

        // Parent traversal with .js - should rewrite to alias AND remove .js
        {
          filename: path.join(
            rootDir,
            'src',
            'renderer',
            'app',
            'components',
            'Widget.tsx',
          ),
          code: `import { Button } from '../components/Button.js';`,
          output: `import { Button } from '#components/Button';`,
          errors: [{ messageId: 'normalizeToAlias' }],
        },

        // Export with parent traversal - should rewrite
        {
          filename: path.join(rootDir, 'src', 'renderer', 'app', 'page.tsx'),
          code: `export { Button } from '../app/components/Button';`,
          output: `export { Button } from '#components/Button';`,
          errors: [{ messageId: 'normalizeToAlias' }],
        },

        // Export all with .js - should remove .js
        {
          filename: path.join(rootDir, 'src', 'main', 'index.ts'),
          code: `export * from './app.js';`,
          output: `export * from './app';`,
          errors: [{ messageId: 'removeJsExtension' }],
        },

        // Prefer shorter alias #components over #app/components
        {
          filename: path.join(rootDir, 'src', 'renderer', 'app', 'page.tsx'),
          code: `import { Button } from '../app/components/Button.js';`,
          output: `import { Button } from '#components/Button';`,
          errors: [{ messageId: 'normalizeToAlias' }],
        },

        // Alias import with .js - should remove .js
        {
          filename: path.join(rootDir, 'src', 'main', 'app.ts'),
          code: `import { Foo } from '#shared/types.js';`,
          output: `import { Foo } from '#shared/types';`,
          errors: [{ messageId: 'removeJsExtension' }],
        },

        // Multiple alias imports with .js - should remove all
        {
          filename: path.join(rootDir, 'src', 'main', 'index.ts'),
          code: `import { app } from '#main/app.js';`,
          output: `import { app } from '#main/app';`,
          errors: [{ messageId: 'removeJsExtension' }],
        },
      ],
    });
  } finally {
    process.chdir(originalCwd);
    // Don't cleanup here - the temp directory will be cleaned up by the OS
    // cleanup();
  }
})();
