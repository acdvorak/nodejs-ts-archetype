/* eslint-disable @typescript-eslint/consistent-type-imports */

// eslint-disable-next-line no-restricted-syntax
import tsLintRules from '@typescript-eslint/eslint-plugin/use-at-your-own-risk/rules';
import type { IntClosedRange as Int } from 'type-fest';

type TSLintRules = typeof tsLintRules;

type ExtractTSRuleOptionsType<TOpts> =
  TOpts extends import('@typescript-eslint/utils/ts-eslint').RuleModule<
    string,
    infer T extends readonly unknown[]
  >
    ? T
    : never;

export type NoUnusedVarsOptions = ExtractTSRuleOptionsType<
  TSLintRules['no-unused-vars']
>[0];

export type ExplicitFunctionReturnTypeOptions = ExtractTSRuleOptionsType<
  TSLintRules['explicit-function-return-type']
>[0];

export type ConsistentTypeImportsOptions = ExtractTSRuleOptionsType<
  TSLintRules['consistent-type-imports']
>[0];

export type ArrayTypeOptions = ExtractTSRuleOptionsType<
  TSLintRules['array-type']
>[0];

export type RestrictTemplateExpressionsOptions = ExtractTSRuleOptionsType<
  TSLintRules['restrict-template-expressions']
>[0];

export interface SimpleImportSortImportsRuleOptions {
  groups: string[][];
}

/**
 * Defines a specific restriction zone within the ESLint configuration.
 *
 * @module import/no-restricted-paths
 */
export interface NoRestrictedPathsZone {
  /**
   * The path(s) that are restricted from being imported FROM.
   * Can be a single glob pattern string or an array of glob pattern strings.
   */
  from: string | string[];

  /**
   * The path(s) that are restricted from being imported INTO.
   * Can be a single glob pattern string or an array of glob pattern strings.
   */
  target: string | string[];

  /**
   * An optional array of glob patterns for paths that are exempt from this restriction,
   * even if they match the 'from' and 'target' criteria.
   */
  except?: string[];

  /**
   * An optional message to display when the restriction is violated.
   */
  message?: string;
}

/**
 * The configuration object for the 'no-restricted-paths' rule.
 * This corresponds to the single item in the ESLint rule's options array.
 *
 * @module import/no-restricted-paths
 */
export interface NoRestrictedPathsOptions {
  /**
   * An array of restriction zone objects, where each object defines a
   * 'from' path(s) that cannot import into a 'target' path(s).
   */
  zones: NoRestrictedPathsZone[];

  /**
   * An optional base path to which all relative paths in 'from', 'target', and 'except'
   * are resolved.
   */
  basePath?: string;
}

/**
 * Forbid a module from importing a module with a dependency path back to itself.
 */
export interface NoImportCycleOptions {
  /**
   * Maximum dependency depth to traverse.
   */
  maxDepth?: Int<1, 100> | '∞';

  /**
   * Ignore external modules.
   *
   * @default false
   */
  ignoreExternal?: boolean;

  /**
   * Allow cyclic dependency if there is at least one dynamic import in the chain.
   *
   * @default false
   */
  allowUnsafeDynamicCyclicDependency?: boolean;

  /**
   * When true, don't calculate a strongly-connected-components graph.
   *
   * SCC is used to reduce the time-complexity of cycle detection,
   * but adds overhead.
   *
   * @default false
   */
  disableScc?: boolean;
}
