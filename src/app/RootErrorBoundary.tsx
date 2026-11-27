import { Component, type ErrorInfo, type ReactNode } from 'react';

interface RootErrorBoundaryProps {
  readonly children: ReactNode;
}

interface RootErrorBoundaryState {
  readonly hasError: boolean;
}

/** Safety net: keeps an unexpected render error from becoming a white screen. */
export class RootErrorBoundary extends Component<RootErrorBoundaryProps, RootErrorBoundaryState> {
  override state: RootErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): RootErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled render error', error, info.componentStack);
  }

  private readonly handleReload = (): void => {
    window.location.reload();
  };

  override render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-4 py-16 text-center text-ink">
        <h1 className="font-display text-3xl font-semibold">Не удалось отобразить страницу</h1>
        <p className="mt-3 max-w-md text-base text-ink/70">
          Обновите страницу. Если ошибка повторяется, попробуйте открыть демо позже.
        </p>
        <button
          type="button"
          onClick={this.handleReload}
          className="mt-6 inline-flex min-h-11 items-center rounded-full bg-vermilion px-5 text-sm font-medium text-on-vermilion transition-colors hover:bg-ink"
        >
          Перезагрузить страницу
        </button>
      </div>
    );
  }
}
