import { Children, isValidElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { ErrorBoundary } from '@/components/error-boundary';

type State = ErrorBoundary['state'];

// Node has no DOM to mount into, so the test plays React's part: it hands the boundary the
// caught error, applies setState and presses a button through its onClick prop.
function boundaryThatCaught(error: Error): ErrorBoundary {
  const boundary = new ErrorBoundary({
    children: <p>the page</p>,
    title: 'The page stopped working',
  });
  boundary.setState = ((update: Partial<State>) => {
    boundary.state = { ...boundary.state, ...update };
  }) as ErrorBoundary['setState'];
  boundary.state = { ...boundary.state, ...ErrorBoundary.getDerivedStateFromError(error) };
  return boundary;
}

function button(node: ReactNode, label: string): (() => void) | undefined {
  if (!isValidElement<{ children?: ReactNode; onClick?: () => void }>(node)) return undefined;
  const { children, onClick } = node.props;
  if (children === label && onClick) return onClick;
  for (const child of Children.toArray(children)) {
    const found = button(child, label);
    if (found) return found;
  }
  return undefined;
}

describe('ErrorBoundary', () => {
  it('shows the caught error with a retry in place of its children', () => {
    const shown = renderToStaticMarkup(boundaryThatCaught(new Error('boom')).render());

    expect(shown).toContain('The page stopped working');
    expect(shown).toContain('Error: boom');
    expect(shown).toContain('Try again');
    expect(shown).not.toContain('the page</p>');
  });

  it('renders its children again after a retry', () => {
    const boundary = boundaryThatCaught(new Error('boom'));

    const retry = button(boundary.render(), 'Try again');
    expect(retry).toBeDefined();
    retry?.();

    expect(renderToStaticMarkup(boundary.render())).toBe('<p>the page</p>');
  });
});
