import React from 'react';
import ErrorState from './ErrorState';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected application error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="ss-container" style={{ paddingTop: 48 }}>
          <ErrorState
            title="Unexpected UI Error"
            message={this.state.message}
            onRetry={() => {
              this.setState({ hasError: false, message: '' });
              window.location.href = '/';
            }}
          />
        </div>
      );
    }
    return this.props.children;
  }
}
