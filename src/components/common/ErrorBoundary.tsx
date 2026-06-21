import { Component, ReactNode, ErrorInfo } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught', error, info);
  }

  reset = () => this.setState({ hasError: false, error: null });

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-sk-bg text-sk-text p-8">
          <h1 className="text-3xl text-sk-shu font-kai mb-4">页面出错了</h1>
          <p className="text-sm text-sk-muted mb-4 max-w-2xl text-center">
            {this.state.error?.message ?? '未知错误'}
          </p>
          <div className="flex gap-2">
            <button
              onClick={this.reset}
              className="sk-btn-primary"
            >
              重试
            </button>
            <button
              onClick={() => { localStorage.clear(); window.location.hash = '/'; }}
              className="sk-btn-secondary"
            >
              清存档回主菜单
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
