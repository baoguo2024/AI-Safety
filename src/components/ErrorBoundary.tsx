import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application boundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F4EE] text-[#1C1917] flex items-center justify-center px-6">
          <div className="max-w-md w-full border border-[#D8D1C6] bg-[#FBF9F5] p-8 text-center">
            <p className="text-xs font-mono tracking-widest text-[#8C2D19] mb-3">
              Rendering Issue
            </p>
            <h1 className="font-serif text-2xl font-bold mb-3 text-balance">
              Unable to display this page
            </h1>
            <p className="text-sm text-[#57534E] leading-relaxed mb-6">
              A temporary network or data interruption occurred. Please reload the page to return to the archive and community.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-medium bg-[#1C1917] text-[#FBF9F5] hover:bg-[#8C2D19] transition-colors cursor-pointer whitespace-nowrap"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
