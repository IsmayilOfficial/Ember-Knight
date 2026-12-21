import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = { hasError: false, message: '' };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected application error.',
    };
  }

  public componentDidCatch(error: Error): void {
    console.error('Ember Knight boundary caught error:', error);
  }

  public render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#141824] text-[#f3f0e6] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#1e2436] border-2 border-[#f3f0e6] p-6 text-center shadow-[0_6px_0_#0b0e17]">
            <h1 className="font-pixel text-base text-[#ff6e4a]">Connection Interrupted</h1>
            <p className="mt-3 text-xs text-[#cbd2e1] break-words">
              Something went wrong while loading Ember Knight.
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="pixel-button mt-5 px-5 py-2.5 text-[11px] bg-[#e0523d] hover:bg-[#f0644e] text-[#fffdf7] border-2 border-[#fffdf7] shadow-[0_3px_0_#7d2219] whitespace-nowrap"
            >
              Retry
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
