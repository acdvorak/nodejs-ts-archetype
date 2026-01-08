import type { Rule } from 'eslint';
import type {
  ExportAllDeclaration,
  ExportNamedDeclaration,
  Literal,
} from 'estree';

const messages = {
  noReexports:
    'Re-exports are disallowed. Import directly from {{source}} where needed.',
} as const;

type ExportWithSource =
  | (ExportNamedDeclaration & { source?: ExportNamedDeclaration['source'] })
  | ExportAllDeclaration;

const getSourceName = (source: ExportWithSource['source']): string => {
  if (!source) {
    return 'the target module';
  }

  const value = source.value;
  if (typeof value === 'string') {
    return value;
  }

  if (typeof value === 'number') {
    return value.toString();
  }

  const literal = value as Literal | null;
  if (literal && typeof literal.value === 'string') {
    return literal.value;
  }

  return 'the target module';
};

const reportReexport = (
  context: Rule.RuleContext,
  node: ExportWithSource,
): void => {
  const sourceName = getSourceName(node.source);

  context.report({
    node,
    messageId: 'noReexports',
    data: { source: sourceName },
  });
};

export const noReexportsRule: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow module re-exports (export * from, export { ... } from).',
      recommended: true,
    },
    messages,
    schema: [],
  },

  create(context: Rule.RuleContext): Rule.RuleListener {
    return {
      ExportAllDeclaration(
        node: ExportAllDeclaration & Rule.NodeParentExtension,
      ) {
        reportReexport(context, node);
      },

      ExportNamedDeclaration(
        node: ExportNamedDeclaration & Rule.NodeParentExtension,
      ) {
        if (!node.source) {
          return;
        }

        reportReexport(context, node);
      },
    };
  },
};
