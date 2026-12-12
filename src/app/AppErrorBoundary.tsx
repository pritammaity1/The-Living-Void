import { Component, type ErrorInfo, type ReactNode } from "react";

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
}

export class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = {
    hasError: false,
  };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return {
      hasError: true,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error("THE LIVING VOID — Application Error:", error, errorInfo);
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <main className="app-error-boundary" role="alert" aria-live="assertive">
          <div className="app-error-boundary__content">
            <p className="app-error-boundary__label">THE LIVING VOID</p>

            <h1>Something interrupted the experience.</h1>

            <p>
              An unexpected error occurred while rendering the environment.
              Reload the experience to try again.
            </p>

            <button
              type="button"
              className="app-error-boundary__button"
              onClick={this.handleReload}
            >
              Reload Experience
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
