import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
  title?: string;
  description?: string;
  compact?: boolean;
  resetKey?: string | number;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Lightweight recovery boundary keeping unexpected runtime failures
 * isolated inside a Studio Light card instead of crashing to a blank page.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Studio render boundary caught an error:', error, info.componentStack);
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleReset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const {
      title = 'Something interrupted this view',
      description = 'A temporary rendering error occurred. You can retry this panel or reload the studio.',
      compact = false,
    } = this.props;

    return (
      <div
        role="alert"
        className={`w-full flex items-center justify-center ${
          compact ? 'min-h-[260px] p-4' : 'min-h-[60vh] max-w-[720px] mx-auto px-4 py-12'
        }`}
      >
        <div className="studio-card w-full max-w-md rounded-2xl p-6 text-center space-y-4">
          <div className="w-11 h-11 mx-auto rounded-xl bg-[var(--semantic-alert-soft)] border border-[var(--semantic-alert-border)] flex items-center justify-center">
            <AlertTriangle className="w-5 h-5 text-[var(--semantic-alert)]" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-bold text-[var(--ink-primary)]">{title}</h2>
            <p className="text-[13px] text-[var(--ink-body)] leading-relaxed">{description}</p>
          </div>
          <div className="flex items-center justify-center gap-2 pt-1">
            {compact && (
              <button
                type="button"
                onClick={this.handleReset}
                className="studio-btn inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-semibold"
              >
                <span>Try Again</span>
              </button>
            )}
            <button
              type="button"
              onClick={this.handleReload}
              className="studio-btn-primary inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-xs font-semibold"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reload Studio</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
