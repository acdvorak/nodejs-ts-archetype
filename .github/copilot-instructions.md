# GitHub Copilot Instructions

This repository is a Node.js + TypeScript codebase. These instructions apply to
all code and documentation you generate in this repository.

## Core Principles

- Treat this as a professional-grade Node.js + TypeScript codebase.
- Optimize for correctness, strict type safety, maintainability, and minimal
  diffs.
- Prefer clear architecture and predictable behavior over cleverness.
- When unsure, prefer the smallest change that is easiest to review.

## Hard Requirements

### TypeScript only

- Generate TypeScript only.
- Never create `.js` files (including configs) unless the user explicitly
  requests it.
- Never use `any` (explicit or implicit). No exceptions.
  - Use `unknown` plus narrowing.
  - Use safe, explicitly-shaped types (for example `Record<string, unknown>`).
  - If a type assertion is necessary, keep it minimal and add a short comment
    explaining why it is safe.

### Explicit typing

- Always use explicit parameter types and explicit return types on all
  functions, including arrow functions.
- Avoid implicit inference at public/module boundaries; prefer explicit
  signatures.
- Prefer discriminated unions and generic utilities for domain modeling.
- Prefer string literal unions plus `as const` objects over TypeScript `enum`.
- Prefer `satisfies` to validate object shapes without widening types.

### Curly braces policy

- Always use curly braces for all control-flow blocks. No single-line control
  flow.
  - Applies to: `if`, `else`, `for`, `while`, `switch` cases, `try`, `catch`,
    `finally`, and any other control-flow statements.
- For `switch`:
  - Wrap each `case` body in braces.
  - Do not rely on fallthrough unless explicitly commented and intentional.
- For arrow functions:
  - If the arguments and the function body both fit on one 80-column line, do
    not use curly braces.
  - Otherwise, use curly braces.

Examples:

```ts
// One-line arrow when it fits (no braces):
const toUpper = (value: string): string => value.toUpperCase();

// Multi-line arrow when longer than 80 chars (braces required):
const tryParseInteger = (value: string): number => {
  return Number.parseInt(value, 10) || 0;
};

// Control-flow braces required:
export function isNonEmptyString(value: unknown): value is string {
  if (typeof value !== 'string') {
    return false;
  }
  return value.length > 0;
}
```

### Switch exhaustiveness

- Prefer exhaustiveness checking for discriminated unions.
- Do not add a `default` branch that hides missing-case errors.
- Use an explicit exhaustiveness helper when appropriate.

Example:

```ts
type Shape =
  | { kind: 'circle'; radius: number }
  | { kind: 'square'; size: number };

const assertNever = (value: never): never => {
  throw new Error(`Unhandled case: ${JSON.stringify(value)}`);
};

export const area = (shape: Shape): number => {
  switch (shape.kind) {
    case 'circle': {
      return Math.PI * shape.radius * shape.radius;
    }
    case 'square': {
      return shape.size * shape.size;
    }
  }
  return assertNever(shape);
};
```

### Never break the build

- Do not produce code that fails linting, formatting, typechecking, tests (when
  present), or build.
- Prefer small, safe changes. Avoid speculative refactors.
- If you introduce a new exported API, ensure it is well-typed and documented.

## Sources of Truth

### Follow the repo; do not assume

- Follow the repository’s existing configuration and conventions; do not invent
  new standards.
- Read and follow:
  - `README.md` (if present)
  - `package.json` (`type`, `exports`, `main`, `engines`, scripts)
  - `tsconfig*.json`
  - ESLint/Prettier configs
  - Existing patterns in nearby code
- Do not add new config files unless explicitly requested.

### Module system and resolution

- Follow `tsconfig*.json` and `package.json`; do not guess.
  - Respect `compilerOptions.module` and `compilerOptions.moduleResolution`.
  - Respect `package.json` `"type"` and `exports`.
- If unclear:
  - Assume ESM + `NodeNext` for Node runtime projects.
  - Assume bundler-based resolution only if the repo clearly uses a bundler
    toolchain.
- Use import aliases if they exist in `tsconfig*.json`.
- Keep import alias configuration consistent across `package.json` and
  `tsconfig*.json` when relevant.
- Prefer `node:`-prefixed built-in imports (for example `node:path`,
  `node:fs/promises`).
- Respect `simple-import-sort/imports` and `simple-import-sort/exports` rules
  when present.
- Never re-export symbols from another file.

## Type Safety Posture

Write code as if strict settings are enabled, even if the repo does not
currently enforce them. Do not change `tsconfig` unless explicitly requested.

Code must remain correct under these common strict assumptions:

- Treat indexed access as possibly `undefined` (as if `noUncheckedIndexedAccess`
  were enabled).
- Treat `catch (e)` as `unknown` (as if `useUnknownInCatchVariables` were
  enabled).
- Avoid property access from index signatures unless proven safe (as if
  `noPropertyAccessFromIndexSignature` were enabled).
- Do not assume `exactOptionalPropertyTypes` is enabled.

Additional rules:

- Prefer `unknown` plus narrowing over broad types.
- Avoid unsafe casts like `as unknown as T`.
- Avoid non-null assertions (`!`) unless there is a clear invariant; if used,
  add a short comment explaining the invariant.
- Do not disable ESLint rules unless absolutely necessary.
  - If disabling is necessary, disable narrowly and add a short comment
    explaining why.
  - Do not disable rules for convenience or speed.

## Dependency and Lockfile Hygiene

- Package manager is npm. Use npm commands and npm conventions.
- Do not add, remove, or upgrade dependencies unless the user explicitly asks.
- Prefer Node built-ins and existing dependencies over introducing new ones.
- Do not modify lockfiles unless necessary for the task.

## Repo Hygiene and Diff Discipline

- Make minimal diffs; avoid drive-by refactors.
- Do not reformat unrelated files.
- Keep changes localized; do not rename or move files unless required.
- If a change is large, risky, or architectural, propose it before implementing.

## Security and Safety

- Never commit secrets, tokens, credentials, or any content that looks like real
  secrets (even as placeholders).
- Do not weaken security or validation to make tests pass.
- Validate inputs at boundaries where appropriate, but do not introduce runtime
  schema validation libraries unless explicitly requested.
- Avoid dynamic imports unless there is a documented need.

## Testing

- Do not add tests unless explicitly requested.
- When tests are requested:
  - If the repo already uses a test framework, use it (do not migrate).
  - Otherwise, use Vitest.
  - Use TypeScript test files only.
  - Name tests as `file-being-tested.test.ts` (or `.test.tsx` when needed).
  - Keep tests focused, deterministic, and fast.

## Documentation

- Add TSDoc comments to exported functions, interfaces, classes, and types.
- Comments should explain intent and non-obvious decisions, not restate code.
- If behavior changes, update relevant docs and tests (when tests exist or are
  requested).

## Standard Workflow for Agents

### Before changing code

- Restate the task in one or two sentences.
- Identify the relevant files and read them first.
- If the requested change is risky or large, propose a plan before implementing.

### While making changes

- Prefer the smallest coherent change.
- Keep edits close to the existing patterns in the codebase.
- Avoid introducing new abstractions unless they directly reduce complexity.

### Validation before finalizing

Run repository validation commands when present:

- `npm run fix --if-present`
- `npm run check --if-present`
- `npm run build --if-present`

Guidance:

- If a command fails, fix the underlying issue and re-run.
- Do not get stuck in an infinite repair loop. After a few attempts, stop and
  report:
  - What failed
  - The most likely cause
  - The smallest next action to resolve it

### Final response expectations (when presenting changes)

- Summarize what changed and why.
- Call out any behavior changes explicitly.
- List any files added/modified.
- Mention which validation commands were run (and results), if applicable.

