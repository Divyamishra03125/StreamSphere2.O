import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../src/context/AuthContext';
import { MovieProvider } from '../src/context/MovieContext';
import { WatchlistProvider } from '../src/context/WatchlistContext';
import { HistoryProvider } from '../src/context/HistoryContext';
import MovieDetails from '../src/pages/MovieDetails';
import Movies from '../src/pages/Movies';
import WebSeries from '../src/pages/WebSeries';
import SeriesDetails from '../src/pages/SeriesDetails';
import SphereCast from '../src/pages/SphereCast';
import SphereVerdict from '../src/pages/SphereVerdict';
import Watchlist from '../src/pages/Watchlist';
import Login from '../src/pages/Login';
import AdminLogin from '../src/pages/admin/AdminLogin';
import Register from '../src/pages/Register';
import ForgotPassword from '../src/pages/ForgotPassword';
import CheckRecoveryStatus from '../src/pages/CheckRecoveryStatus';
import SetupSecurityQuestions from '../src/pages/SetupSecurityQuestions';
import AccountSecurity from '../src/components/profile/AccountSecurity';
import PasswordRecoveryRequests from '../src/pages/admin/PasswordRecoveryRequests';
import SphereAI from '../src/pages/SphereAI';
import { normalizeMovieRecord } from '../src/utils/movieNormalizer';

function renderWithProviders(ui, initialRoute = '/') {
  return render(
    <AuthProvider>
      <MovieProvider>
        <WatchlistProvider>
          <HistoryProvider>
            <MemoryRouter initialEntries={[initialRoute]}>{ui}</MemoryRouter>
          </HistoryProvider>
        </WatchlistProvider>
      </MovieProvider>
    </AuthProvider>
  );
}

describe('StreamSphere Permanent Catalogue & Dynamic Discovery UI workflows', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('omits Play Movie on trailer-only titles, promotes Watch Trailer, and removes Remake connections', () => {
    renderWithProviders(
      <Routes>
        <Route path="/movie/:id" element={<MovieDetails />} />
      </Routes>,
      '/movie/102'
    );

    expect(screen.getByRole('heading', { name: 'Drishyam 2' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /play movie/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /watch trailer/i })).toHaveClass('ss-btn-primary');
    expect(screen.queryByText(/Original & Remake Connections/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Explore Cast in Sphere Cast/i)).toBeInTheDocument();
    expect(screen.getByText(/Sphere Verdict/i)).toBeInTheDocument();
  });

  it('shows Play Movie as primary action when a legitimate playable video exists', () => {
    renderWithProviders(
      <Routes>
        <Route path="/movie/:id" element={<MovieDetails />} />
      </Routes>,
      '/movie/103'
    );

    const playBtn = screen.getByRole('button', { name: /play movie/i });
    expect(playBtn).toBeEnabled();
    expect(playBtn).toHaveClass('ss-btn-primary');
  });

  it('renders dedicated Movies page with expanded categories & pagination', () => {
    renderWithProviders(<Movies />, '/movies');
    expect(screen.getByText(/Discover Movies Across Languages & Eras/i)).toBeInTheDocument();
    expect(screen.getByText(/Verified Movies/i)).toBeInTheDocument();
    expect(screen.getByText(/Bollywood Movies/i)).toBeInTheDocument();
    expect(screen.getByText(/South Indian Movies/i)).toBeInTheDocument();
    expect(screen.getByText(/Hollywood Movies/i)).toBeInTheDocument();
  });

  it('renders dedicated Web Series page and navigates series details with seasons & episodes', async () => {
    renderWithProviders(<WebSeries />, '/web-series');
    expect(screen.getByText(/Browse Web Series/i)).toBeInTheDocument();
    expect(screen.getByText(/Popular Indian Web Series/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Mirzapur/i).length).toBeGreaterThan(0);

    renderWithProviders(
      <Routes>
        <Route path="/web-series/:id" element={<SeriesDetails />} />
      </Routes>,
      '/web-series/series-002'
    );
    expect(await screen.findByText(/Seasons & Episodes/i)).toBeInTheDocument();
    expect(await screen.findByRole('tab', { name: /Season 1/i })).toBeInTheDocument();
  });

  it('renders single-actor Sphere Cast search (Salman Khan) and tabs for All | Movies | Web Series', () => {
    renderWithProviders(
      <Routes>
        <Route path="/sphere-cast" element={<SphereCast />} />
        <Route path="/sphere-cast/actor/:actorId" element={<SphereCast />} />
      </Routes>,
      '/sphere-cast/actor/actor-salman-khan'
    );

    expect(screen.getByText(/Your Favorite Stars\. Their Cinematic World\./i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Salman Khan' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /^All \(/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Movies \(/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Web Series \(/i })).toBeInTheDocument();
    expect(screen.getAllByText(/Bajrangi Bhaijaan/i).length).toBeGreaterThan(0);
  });

  it('renders Sphere Verdict with spoiler-free insights for movies and web series', async () => {
    renderWithProviders(
      <Routes>
        <Route path="/sphere-verdict/:movieId" element={<SphereVerdict />} />
      </Routes>,
      '/sphere-verdict/102'
    );
    expect(screen.getByText(/Spoiler-Free Movie & Series Intelligence/i)).toBeInTheDocument();
    expect(await screen.findByText(/Layered crime mystery/i)).toBeInTheDocument();
  });

  it('renders Watchlist with All | Movies | Web Series tabs and clear confirmation modal', () => {
    renderWithProviders(<Watchlist />, '/watchlist');
    expect(screen.getByText(/Your Watchlist/i)).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /^All \(/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /^Movies \(/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /^Web Series \(/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /clear watchlist/i }));
    fireEvent.click(screen.getByRole('button', { name: /yes, clear all/i }));
    expect(screen.getByText(/Your next favorite watch is waiting\./i)).toBeInTheDocument();
  });

  it('requires two different security questions during registration and omits recovery codes', async () => {
    renderWithProviders(
      <Routes>
        <Route path="/register" element={<Register />} />
        <Route path="/" element={<div>Home Destination</div>} />
      </Routes>,
      '/register'
    );

    fireEvent.change(screen.getByPlaceholderText(/Your name/i), { target: { value: 'Divya Test' } });
    fireEvent.change(screen.getByPlaceholderText(/you@example\.com/i), { target: { value: 'divya@example.com' } });
    fireEvent.change(screen.getByPlaceholderText(/Minimum 8 characters/i), { target: { value: 'StrongPass123!' } });
    fireEvent.change(screen.getByPlaceholderText(/Re-enter password/i), { target: { value: 'StrongPass123!' } });

    const q1Select = screen.getByLabelText(/Security Question 1/i);
    const q2Select = screen.getByLabelText(/Security Question 2/i);
    fireEvent.change(q1Select, { target: { value: '1' } });

    // Option 1 is disabled in Security Question 2 dropdown to prevent duplicates
    const duplicateOptionInQ2 = Array.from(q2Select.options).find((o) => o.value === '1');
    expect(duplicateOptionInQ2.disabled).toBe(true);

    fireEvent.change(q2Select, { target: { value: '3' } });
    fireEvent.change(screen.getByPlaceholderText(/Enter answer for question 1/i), { target: { value: 'Moti' } });
    fireEvent.change(screen.getByPlaceholderText(/Enter answer for question 2/i), { target: { value: 'Bruno' } });

    fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));

    expect(await screen.findByText(/Home Destination/i)).toBeInTheDocument();
    expect(screen.queryByText(/Save Your Recovery Code/i)).not.toBeInTheDocument();
  });

  it('renders Forgot Password with Submit Request and Check Existing Request Status security question flows', async () => {
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/check-recovery-status" element={<CheckRecoveryStatus />} />
      </Routes>,
      '/login'
    );
    const forgotLink = screen.getByRole('link', { name: /Forgot Password\?/i });
    expect(forgotLink).toHaveAttribute('href', '/forgot-password');

    const adminLink = screen.getByRole('link', { name: /Admin Portal Login/i });
    expect(adminLink).toHaveAttribute('href', '/admin/login');
    fireEvent.click(adminLink);
    expect(await screen.findByRole('heading', { name: /Admin Sign In/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign In to Admin Studio/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('link', { name: /User Sign In/i }));
    fireEvent.click(await screen.findByRole('link', { name: /Forgot Password\?/i }));
    expect(await screen.findByText(/Security Question Verification/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/name@example\.com/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Security Question 1/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Security Question 2/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Submit Recovery Request/i })).toBeInTheDocument();

    const checkTab = screen.getByRole('tab', { name: /Check Existing Request Status/i });
    fireEvent.click(checkTab);
    expect(await screen.findByRole('button', { name: /Check Request Status/i })).toBeInTheDocument();
  });

  it('redirects unauthenticated users away from SetupSecurityQuestions and renders AccountSecurity update form', async () => {
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<div>Login Page</div>} />
        <Route path="/setup-security-questions" element={<SetupSecurityQuestions />} />
      </Routes>,
      '/setup-security-questions'
    );
    expect(await screen.findByText(/Login Page/i)).toBeInTheDocument();

    renderWithProviders(<AccountSecurity />, '/profile');
    expect(screen.getByText(/Account Security & Recovery Questions/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Update Security Questions|Set Up Security Questions/i })).toBeInTheDocument();
  });

  it('renders Admin PasswordRecoveryRequests page without exposing secrets', () => {
    renderWithProviders(
      <Routes>
        <Route path="/admin/recovery-requests" element={<PasswordRecoveryRequests />} />
      </Routes>,
      '/admin/recovery-requests'
    );
    expect(screen.getByRole('heading', { name: /Password Recovery Requests/i })).toBeInTheDocument();
    expect(screen.getByText(/Security answers, passwords, recovery sessions, and reset tokens are never visible to administrators/i)).toBeInTheDocument();
  });

  it('maps backend overview cleanly and never injects placeholder synopsis strings', () => {
    const normalized = normalizeMovieRecord({
      id: 901,
      title: 'Sample Cinema',
      overview: 'A grounded backend overview.',
      originalLanguage: 'Hindi',
      releaseYear: 2024,
    });
    expect(normalized.description).toBe('A grounded backend overview.');

    const missingOverview = normalizeMovieRecord({
      id: 902,
      title: 'Missing Synopsis',
      description: 'Synopsis metadata pending enrichment.',
    });
    expect(missingOverview.description).toBe('');
  });

  it('handles Sphere AI greeting "Hii" warmly without returning unrelated movie cards', async () => {
    renderWithProviders(<SphereAI />, '/sphere-ai');
    const input = screen.getByPlaceholderText(/Describe your mood|Tell Sphere AI|Ask/i);
    fireEvent.change(input, { target: { value: 'Hii' } });
    fireEvent.submit(input.closest('form'));

    expect(
      await screen.findByText(/I am Sphere AI, your StreamSphere movie and web series discovery assistant/i)
    ).toBeInTheDocument();
  });
});
