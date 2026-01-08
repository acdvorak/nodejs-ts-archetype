/**
 * @fileoverview ESLint rule to require block body for arrow functions
 * that return object literals or have multi-line bodies.
 *
 * Disallows: const f = () => ({ foo: 123 });
 * Requires:  const f = () => { return { foo: 123 }; };
 *
 * Disallows: const f = () =>
 *              someExpression;
 * Requires:  const f = () => { return someExpression; };
 */

import type { Rule } from 'eslint';

export const arrowFunctionReturnRule: Rule.RuleModule = {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Require block body with explicit return for arrow functions ' +
        'returning object literals or having multi-line bodies',
      recommended: true,
    },
    fixable: 'code',
    messages: {
      useBlockBody:
        'Arrow functions returning object literals or having multi-line bodies ' +
        'must use a block body with an explicit return statement. ' +
        'Change `() => (...)` to `() => { return ...; }`.',
    },
    schema: [],
  },

  create(context) {
    const sourceCode = context.sourceCode;

    return {
      ArrowFunctionExpression(node) {
        // Only check concise body (expression body, not block body)
        if (node.body.type === 'BlockStatement') {
          return;
        }

        // Check if body is an object literal
        const isObjectLiteral = node.body.type === 'ObjectExpression';

        // Check if body spans multiple lines
        const bodyStart = node.body.loc?.start.line;
        const bodyEnd = node.body.loc?.end.line;
        const isMultiLine =
          bodyStart !== undefined &&
          bodyEnd !== undefined &&
          bodyStart !== bodyEnd;

        // Only flag if it's an object literal or multi-line
        if (!isObjectLiteral && !isMultiLine) {
          return;
        }

        // This is an arrow function with implicit return that needs fixing
        context.report({
          node,
          messageId: 'useBlockBody',
          fix(fixer) {
            // Get the arrow token
            const arrowToken = sourceCode.getTokenBefore(node.body, {
              filter: (token) => token.value === '=>',
            });
            if (!arrowToken) {
              return null;
            }

            // Find the token after the arrow
            const afterArrow = sourceCode.getTokenAfter(arrowToken);
            if (!afterArrow) {
              return null;
            }

            // Get the body text
            const bodyText = sourceCode.getText(node.body);

            // For object literals wrapped in parens: () => ({ ... })
            if (afterArrow.value === '(') {
              const lastToken = sourceCode.getLastToken(node);
              if (!lastToken) {
                return null;
              }
              // Replace from the opening paren to the closing paren
              return fixer.replaceTextRange(
                [afterArrow.range[0], lastToken.range[1]],
                `{ return ${bodyText}; }`,
              );
            }

            // For non-parenthesized bodies (including multi-line)
            return fixer.replaceText(node.body, `{ return ${bodyText}; }`);
          },
        });
      },
    };
  },
};
