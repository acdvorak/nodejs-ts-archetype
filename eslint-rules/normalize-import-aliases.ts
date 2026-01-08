/* eslint-disable @typescript-eslint/unbound-method */

/**
 * @fileoverview ESLint rule to normalize import paths:
 * - Remove trailing ".js" extensions
 * - Only allow relative imports that are siblings or children (no "..")
 * - Auto-fix parent imports to shortest matching tsconfig path alias
 */

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

import type { Rule } from 'eslint';
import type {
  ExportAllDeclaration,
  ExportNamedDeclaration,
  ImportDeclaration,
} from 'estree';
import * as ts from 'typescript';

import type { TsConfigFile } from '../tsconfig.types';

interface ParsedTsConfig {
  /** Absolute path to the tsconfig file */
  configPath: string;
  /** Parsed compiler options */
  compilerOptions: ts.CompilerOptions;
  /** Set of absolute file paths included in this project */
  fileSet: Set<string>;
  /** Absolute base URL */
  baseUrl: string;
  /** Computed alias matchers for path mapping */
  aliasMatchers: AliasMatcherEntry[];
}

interface AliasMatcherEntry {
  /** Alias key pattern (e.g. "#app/*") */
  alias: string;
  /** RegExp to match target absolute paths */
  targetPattern: RegExp;
  /** Template function to convert matched file path to alias specifier */
  buildSpecifier: (targetPath: string) => string;
  /** Length of the target pattern prefix (for choosing most specific) */
  targetPrefixLength: number;
}

// Module-level caches (per ESLint run)
const rootTsConfigCache = new Map<string, string[]>();
const parsedTsConfigCache = new Map<string, ParsedTsConfig | null>();
const fileToConfigCache = new Map<string, ParsedTsConfig | null>();

/**
 * Get list of referenced tsconfig paths from root tsconfig.json.
 */
function getReferencedTsConfigs(rootDir: string): string[] {
  // Resolve symlinks for cache consistency
  const normalizedRootDir = normalizePathForMatching(rootDir);
  const rootTsConfigPath = path.join(normalizedRootDir, 'tsconfig.json');

  const cached = rootTsConfigCache.get(rootTsConfigPath);
  if (cached !== undefined) {
    return cached;
  }

  if (!fs.existsSync(rootTsConfigPath)) {
    rootTsConfigCache.set(rootTsConfigPath, []);
    return [];
  }

  try {
    const configFile = ts.readConfigFile(rootTsConfigPath, ts.sys.readFile);
    if (configFile.error) {
      rootTsConfigCache.set(rootTsConfigPath, []);
      return [];
    }

    const config = configFile.config as TsConfigFile | undefined;

    const references = config?.references || [];
    const referencedPaths = references
      .map((ref: { path: string }) => {
        return path.resolve(normalizedRootDir, ref.path);
      })
      .filter((p: string) => fs.existsSync(p));

    rootTsConfigCache.set(rootTsConfigPath, referencedPaths);
    return referencedPaths;
  } catch {
    rootTsConfigCache.set(rootTsConfigPath, []);
    return [];
  }
}

/**
 * Parse a tsconfig and build alias matchers.
 */
function parseTsConfig(configPath: string): ParsedTsConfig | null {
  const cached = parsedTsConfigCache.get(configPath);
  if (cached !== undefined) {
    return cached;
  }

  try {
    const configDir = path.dirname(configPath);

    // Parse the config file with extends support
    const configFile = ts.readConfigFile(configPath, ts.sys.readFile);
    if (configFile.error) {
      parsedTsConfigCache.set(configPath, null);
      return null;
    }

    const parsedConfig = ts.parseJsonConfigFileContent(
      configFile.config,
      ts.sys,
      configDir,
      undefined,
      configPath,
    );

    if (parsedConfig.errors.length > 0) {
      parsedTsConfigCache.set(configPath, null);
      return null;
    }

    const compilerOptions = parsedConfig.options;
    const baseUrl = compilerOptions.baseUrl
      ? path.resolve(configDir, compilerOptions.baseUrl)
      : configDir;

    // Build file set - resolve symlinks for consistent matching
    const fileSet = new Set<string>(
      parsedConfig.fileNames.map((f) => {
        try {
          return path.normalize(fs.realpathSync(f));
        } catch {
          return path.normalize(f);
        }
      }),
    );

    // Build alias matchers
    const aliasMatchers: AliasMatcherEntry[] = [];
    const paths = compilerOptions.paths || {};

    for (const [aliasKey, targetPatterns] of Object.entries(paths)) {
      if (!Array.isArray(targetPatterns) || targetPatterns.length === 0) {
        continue;
      }

      // Use first target pattern
      const targetPattern = targetPatterns[0] ?? '';
      if (!targetPattern) {
        console.error(`${__filename}: targetPatterns[0] is empty`);
        continue;
      }

      if (aliasKey.includes('*')) {
        // Wildcard pattern
        const aliasPrefix = aliasKey.slice(0, aliasKey.indexOf('*'));
        const aliasSuffix = aliasKey.slice(aliasKey.indexOf('*') + 1);

        const targetPrefix = targetPattern.slice(0, targetPattern.indexOf('*'));
        const targetSuffix = targetPattern.slice(
          targetPattern.indexOf('*') + 1,
        );

        const targetPrefixAbs = path.resolve(baseUrl, targetPrefix);
        // Normalize to forward slashes for consistent matching
        // Add trailing slash to ensure we capture the path segment after the prefix
        const targetPrefixNormalized =
          path.normalize(targetPrefixAbs).replace(/\\/g, '/') + '/';
        const targetSuffixNormalized = targetSuffix.replace(/\\/g, '/');

        // Build regex to match target paths
        const escapedPrefix = escapeRegExp(targetPrefixNormalized);
        const escapedSuffix = escapeRegExp(targetSuffixNormalized);
        const regex = new RegExp(`^${escapedPrefix}(.*)${escapedSuffix}$`);

        aliasMatchers.push({
          alias: aliasKey,
          targetPattern: regex,
          buildSpecifier: (targetPath: string) => {
            const normalized = path.normalize(targetPath).replace(/\\/g, '/');
            const match = regex.exec(normalized);
            if (!match) {
              return '';
            }
            const wildcard = match[1] ?? '';
            return `${aliasPrefix}${wildcard}${aliasSuffix}`;
          },
          targetPrefixLength: targetPrefixNormalized.length,
        });
      } else {
        // Exact pattern (no wildcard)
        const targetAbs = path.resolve(baseUrl, targetPattern);
        const targetNormalized = path.normalize(targetAbs).replace(/\\/g, '/');

        aliasMatchers.push({
          alias: aliasKey,
          targetPattern: new RegExp(`^${escapeRegExp(targetNormalized)}$`),
          buildSpecifier: () => aliasKey,
          targetPrefixLength: targetNormalized.length,
        });
      }
    }

    // Sort by target prefix length DESC (prefer more specific/longer patterns)
    // This ensures #components/* (longer) is chosen over #app/* (shorter)
    aliasMatchers.sort((a, b) => {
      if (a.targetPrefixLength !== b.targetPrefixLength) {
        return b.targetPrefixLength - a.targetPrefixLength; // DESC
      }
      // Tie-breaker: lexicographic on alias
      return a.alias.localeCompare(b.alias);
    });

    const result: ParsedTsConfig = {
      configPath,
      compilerOptions,
      fileSet,
      baseUrl,
      aliasMatchers,
    };

    parsedTsConfigCache.set(configPath, result);
    return result;
  } catch {
    parsedTsConfigCache.set(configPath, null);
    return null;
  }
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Normalize a path, resolving symlinks if possible.
 * On macOS, /var is a symlink to /private/var, so we handle this manually
 * when the file doesn't exist (common during linting).
 */
function normalizePathForMatching(filePath: string): string {
  try {
    return path.normalize(fs.realpathSync(filePath));
  } catch {
    // File doesn't exist or realpath failed
    // Manually handle macOS /var -> /private/var symlink
    const normalized = path.normalize(filePath);
    if (os.platform() === 'darwin' && normalized.startsWith('/var/')) {
      return '/private' + normalized;
    }
    return normalized;
  }
}

/**
 * Determine which tsconfig owns the given file.
 */
function getTsConfigForFile(
  filePath: string,
  rootDir: string,
): ParsedTsConfig | null {
  const normalizedFilePath = normalizePathForMatching(filePath);
  const normalizedRootDir = normalizePathForMatching(rootDir);

  const cached = fileToConfigCache.get(normalizedFilePath);
  if (cached !== undefined) {
    return cached;
  }

  const referencedConfigs = getReferencedTsConfigs(normalizedRootDir);
  if (referencedConfigs.length === 0) {
    fileToConfigCache.set(normalizedFilePath, null);
    return null;
  }

  let bestConfig: ParsedTsConfig | null = null;
  let bestDepth = -1;

  for (const configPath of referencedConfigs) {
    const parsed = parseTsConfig(configPath);
    if (!parsed) {
      continue;
    }

    if (parsed.fileSet.has(normalizedFilePath)) {
      const configDir = path.dirname(parsed.configPath);
      const depth = configDir.split(path.sep).length;

      if (depth > bestDepth) {
        bestDepth = depth;
        bestConfig = parsed;
      }
    }
  }

  fileToConfigCache.set(normalizedFilePath, bestConfig);
  return bestConfig;
}

/**
 * Try to resolve a relative import to an absolute file path.
 */
function resolveImportPath(
  currentFilePath: string,
  relativeSpecifier: string,
): string | null {
  const currentDir = path.dirname(currentFilePath);
  const basePath = path.resolve(currentDir, relativeSpecifier);

  // Try extensions
  const extensions = ['.ts', '.tsx', '.js', '.jsx'];
  const candidates = [
    basePath,
    ...extensions.map((ext) => basePath + ext),
    ...extensions.map((ext) => path.join(basePath, `index${ext}`)),
  ];

  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        return path.normalize(candidate);
      }
    } catch {
      // Ignore errors and try next candidate
    }
  }

  return null;
}

/**
 * Convert absolute target path to shortest matching alias specifier.
 */
function computeAliasSpecifier(
  targetPath: string,
  tsConfig: ParsedTsConfig,
): string | null {
  // Strip extension from target path (imports don't include extensions)
  const parsed = path.parse(targetPath);
  const withoutExt = path.join(parsed.dir, parsed.name);
  const normalizedTarget = path.normalize(withoutExt).replace(/\\/g, '/');

  for (const matcher of tsConfig.aliasMatchers) {
    if (matcher.targetPattern.test(normalizedTarget)) {
      const specifier = matcher.buildSpecifier(normalizedTarget);
      if (specifier) {
        return specifier;
      }
    }
  }

  return null;
}

/**
 * Check if a relative path contains any ".." segments.
 */
function hasParentTraversal(relativePath: string): boolean {
  // Normalize to POSIX for consistent checking
  const posixPath = relativePath.split(path.sep).join('/');
  const segments = posixPath.split('/').filter((s) => s !== '' && s !== '.');
  return segments.some((seg) => seg === '..');
}

export const normalizeImportAliasesRule: Rule.RuleModule = {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Normalize import paths: remove .js extensions, disallow parent traversal, use tsconfig aliases',
      recommended: true,
    },
    fixable: 'code',
    messages: {
      removeJsExtension: 'Remove trailing ".js" extension from import path',
      noParentImport:
        'Relative imports with parent traversal ("..") are not allowed. Use a tsconfig path alias instead.',
      normalizeToAlias:
        'Relative import "{{original}}" should use alias "{{alias}}"',
    },
    schema: [],
  },

  create(context) {
    const sourceCode = context.sourceCode;
    const filename = context.filename;

    // Skip if filename is unknown
    if (!filename || filename === '<text>' || filename === '<input>') {
      return {};
    }

    // Find root directory by walking up from the file until we find tsconfig.json
    function findRootDir(filePath: string): string | null {
      let currentDir = path.dirname(filePath);
      const root = path.parse(currentDir).root;

      while (currentDir !== root) {
        const tsconfigPath = path.join(currentDir, 'tsconfig.json');
        if (fs.existsSync(tsconfigPath)) {
          return currentDir;
        }
        const parentDir = path.dirname(currentDir);
        if (parentDir === currentDir) {
          break; // Reached root
        }
        currentDir = parentDir;
      }
      return null;
    }

    const rootDir = findRootDir(filename);
    if (!rootDir) {
      // No tsconfig.json found, skip this file
      return {};
    }

    const checkModuleSpecifier = (
      node: ImportDeclaration | ExportNamedDeclaration | ExportAllDeclaration,
    ): void => {
      if (node.source?.type !== 'Literal') {
        return;
      }

      const sourceValue = node.source.value;
      if (typeof sourceValue !== 'string') {
        return;
      }

      const endsWithJs = sourceValue.endsWith('.js');
      const isRelative = sourceValue.startsWith('.');

      // Strip .js if present
      const withoutJs = endsWithJs ? sourceValue.slice(0, -3) : sourceValue;

      // Check for parent traversal (only relevant for relative imports)
      const hasParent = isRelative && hasParentTraversal(sourceValue);

      // If it ends with .js but is not a relative import, just strip .js
      // (e.g., alias imports like "#main/foo.js" should become "#main/foo")
      if (endsWithJs && !isRelative) {
        context.report({
          node: node.source,
          messageId: 'removeJsExtension',
          fix(fixer) {
            const start = node.source?.range?.[0];
            if (typeof start === 'undefined') {
              return null;
            }
            const quote = sourceCode.text[start];
            if (!quote) {
              return null;
            }
            return fixer.replaceText(
              node.source,
              `${quote}${withoutJs}${quote}`,
            );
          },
        });
        return;
      }

      // If relative without parent, just strip .js
      if (isRelative && !hasParent) {
        if (endsWithJs) {
          context.report({
            node: node.source,
            messageId: 'removeJsExtension',
            fix(fixer) {
              const start = node.source?.range?.[0];
              if (typeof start === 'undefined') {
                return null;
              }
              const quote = sourceCode.text[start];
              if (!quote) {
                return null;
              }
              return fixer.replaceText(
                node.source,
                `${quote}${withoutJs}${quote}`,
              );
            },
          });
        }
        return;
      }

      // If we get here, it's not ending with .js and not a parent traversal
      if (!hasParent) {
        return;
      }

      // Parent traversal detected - compute alias
      const tsConfig = getTsConfigForFile(filename, rootDir);
      if (!tsConfig) {
        // No tsconfig found; report but don't fix
        context.report({
          node: node.source,
          messageId: 'noParentImport',
        });
        return;
      }

      const targetPath = resolveImportPath(filename, withoutJs);
      if (!targetPath) {
        // Cannot resolve; report but don't fix
        context.report({
          node: node.source,
          messageId: 'noParentImport',
        });
        return;
      }

      const aliasSpecifier = computeAliasSpecifier(targetPath, tsConfig);
      if (!aliasSpecifier) {
        // No matching alias; report but don't fix
        context.report({
          node: node.source,
          messageId: 'noParentImport',
        });
        return;
      }

      // Report with fix
      context.report({
        node: node.source,
        messageId: 'normalizeToAlias',
        data: {
          original: sourceValue,
          alias: aliasSpecifier,
        },
        fix(fixer) {
          const start = node.source?.range?.[0];
          if (typeof start === 'undefined') {
            return null;
          }
          const quote = sourceCode.text[start];
          if (!quote) {
            return null;
          }
          return fixer.replaceText(
            node.source,
            `${quote}${aliasSpecifier}${quote}`,
          );
        },
      });
    };

    return {
      ImportDeclaration: checkModuleSpecifier,
      ExportNamedDeclaration: checkModuleSpecifier,
      ExportAllDeclaration: checkModuleSpecifier,
    };
  },
};
