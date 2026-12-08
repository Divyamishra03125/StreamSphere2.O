import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { MovieProvider } from './context/MovieContext';
import { WatchlistProvider } from './context/WatchlistContext';
import { HistoryProvider } from './context/HistoryContext';
import ErrorBoundary from './components/common/ErrorBoundary';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <MovieProvider>
          <WatchlistProvider>
            <HistoryProvider>
              <BrowserRouter>
                <AppRoutes />
                <Toaster
                  position="bottom-right"
                  toastOptions={{
                    style: {
                      background: '#191B28',
                      color: '#F8FAFC',
                      border: '1px solid rgba(124, 58, 237, 0.45)',
                    },
                  }}
                />
              </BrowserRouter>
            </HistoryProvider>
          </WatchlistProvider>
        </MovieProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
