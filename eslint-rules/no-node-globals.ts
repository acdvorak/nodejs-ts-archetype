/* eslint-disable @typescript-eslint/no-unnecessary-condition */

import type { Scope } from '@typescript-eslint/scope-manager';
import { TSESTree as TS } from '@typescript-eslint/types';
// import {
//   EstreeToTsNodeTypes,
//   TSNode as TSNode2,
// } from '@typescript-eslint/typescript-estree';
import type { Rule } from 'eslint';
import type JS from 'estree';

// type TSNodeType = `${TS.Node['type']}`;

type InferSetType<S> = S extends Set<infer T> ? T : never;

const globalVars = new Set(['process'] as const);

type GlobalVar = InferSetType<typeof globalVars>;

const messages: Record<GlobalVar, string> = {
  process:
    'Do not read from process.* directly. Use typed runtime helpers instead.',
};

const isGlobalVar = (name: string): name is GlobalVar => {
  return globalVars.has(name as GlobalVar);
};

const isShadowed = (scope: Scope | null, name: string): boolean => {
  let current: Scope | null = scope;
  while (current) {
    if (current.set.has(name)) {
      return true;
    }
    current = current.upper ?? null;
  }
  return false;
};

const getScopeForNode = (
  context: Rule.RuleContext,
  node: JS.Identifier | TS.Identifier,
): Scope | null => {
  const sourceCode = context.sourceCode as unknown as {
    readonly getScope?: (target: JS.Identifier | TS.Identifier) => Scope | null;
  };
  if (typeof sourceCode.getScope !== 'function') {
    return null;
  }
  return sourceCode.getScope(node);
};

export const noNodeGlobalsRule: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow reading Node.js environment globals like `process`.',
      recommended: true,
    },
    schema: [],
    messages,
  },

  create(context: Rule.RuleContext): Rule.RuleListener {
    const reportIdentifier = (
      node: JS.Identifier | TS.Identifier,
      key: GlobalVar,
    ): void => {
      const scope = getScopeForNode(context, node);
      if (isShadowed(scope, node.name)) {
        return;
      }

      context.report({
        node,
        messageId: key,
      });
    };

    return {
      Identifier(
        node: (JS.Identifier | TS.Identifier) & Rule.NodeParentExtension,
      ) {
        if (!isGlobalVar(node.name)) {
          return;
        }

        const parent = node.parent;
        if (!parent || typeof parent !== 'object') {
          reportIdentifier(node, node.name);
          return;
        }

        const tsParent = parent as TS.Node;

        // Skip if this identifier is a property key in an object literal
        // e.g., { window: true } should not trigger
        if (parent.type === 'Property' && parent.key === node) {
          return;
        }

        // foo.process
        if (
          parent.type === 'Identifier' &&
          !['global', 'globalThis'].includes(parent.name)
        ) {
          return;
        }

        // foo.bar.process
        if (
          parent.type === 'MemberExpression' &&
          parent.object.type === 'MemberExpression'
        ) {
          return;
        }

        // Skip if this identifier is a TypeScript property signature key
        // e.g., interface Foo { document: string } should not trigger
        if (
          tsParent.type === TS.AST_NODE_TYPES.TSPropertySignature ||
          tsParent.type === TS.AST_NODE_TYPES.TSEnumMember
        ) {
          return;
        }

        reportIdentifier(node, node.name);
      },
    };
  },
};
