import React from 'react';
import { formatReadableError } from '../lib/firebase';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: formatReadableError(error, 'An unexpected error occurred in BARQ.'),
    };
  }

  componentDidCatch(error: Error) {
    console.error('BARQ ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-white px-6 py-12">
          <div className="max-w-md w-full border border-[#E4E6EA] rounded-2xl p-8 text-center">
            <h1 className="text-2xl font-bold text-[#0B0B0C] mb-2">Something went wrong</h1>
            <p className="text-sm text-[#5A5D66] mb-6">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-3 rounded-xl bg-barq-gradient text-white text-sm font-semibold hover:opacity-95 transition-opacity"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
