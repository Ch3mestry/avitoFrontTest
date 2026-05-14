import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Result, Button } from 'antd';

interface Props {
  children: ReactNode;
  fallback?: (error: Error, reset: () => void) => ReactNode;
}

interface State {
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, info);
  }

  reset = () => this.setState({ error: null });

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    if (this.props.fallback) return this.props.fallback(error, this.reset);

    return (
      <Result
        status="error"
        title="Что-то пошло не так"
        subTitle={error.message || 'Неизвестная ошибка интерфейса'}
        extra={[
          <Button key="reset" type="primary" onClick={this.reset}>
            Попробовать снова
          </Button>,
          <Button key="reload" onClick={() => window.location.reload()}>
            Перезагрузить страницу
          </Button>,
        ]}
      />
    );
  }
}
