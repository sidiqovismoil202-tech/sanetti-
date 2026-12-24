import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || "Kutilmagan xatolik yuz berdi.",
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Ilova xatosi:', error, errorInfo);
  }

  private handleReload = () => {
    this.setState({ hasError: false, errorMessage: '' });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-neutral-200 p-8 text-center">
            <h1 className="font-display text-2xl font-semibold text-[#111315]">
              Xatolik yuz berdi
            </h1>
            <p className="mt-3 text-sm text-neutral-600 leading-relaxed">
              Sahifani yuklashda muammo chiqdi. Qayta urinib ko&apos;ring.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-6 px-6 py-3 bg-[#111315] text-white text-sm font-medium hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              Sahifani yangilash
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
