import { Component, type ErrorInfo, type ReactNode } from 'react';

import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

interface ErrorBoundaryProps {
  readonly children: ReactNode;
  /** Changing it clears a caught error, for example when another file is loaded. */
  readonly resetKey?: unknown;
  readonly title: string;
}

interface ErrorBoundaryState {
  readonly error: Error | undefined;
  readonly resetKey: unknown;
}

/**
 * Shows a render error in place of its children, instead of React unmounting the whole app.
 * Try again remounts the children with fresh state.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { error: undefined, resetKey: this.props.resetKey };

  static getDerivedStateFromError(error: unknown): Partial<ErrorBoundaryState> {
    return { error: error instanceof Error ? error : new Error(String(error)) };
  }

  static getDerivedStateFromProps(
    props: ErrorBoundaryProps,
    state: ErrorBoundaryState,
  ): ErrorBoundaryState | null {
    return props.resetKey === state.resetKey
      ? null
      : { error: undefined, resetKey: props.resetKey };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(error, info.componentStack);
  }

  override render(): ReactNode {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <Alert variant="destructive">
        <AlertTitle>{this.props.title}</AlertTitle>
        <AlertAction>
          <Button onClick={this.retry} size="sm" type="button" variant="outline">
            Try again
          </Button>
        </AlertAction>
        <AlertDescription>
          <pre className="mt-2 font-mono text-xs whitespace-pre-wrap">
            {error.name}: {error.message}
          </pre>
        </AlertDescription>
      </Alert>
    );
  }

  readonly retry = (): void => {
    this.setState({ error: undefined });
  };
}
