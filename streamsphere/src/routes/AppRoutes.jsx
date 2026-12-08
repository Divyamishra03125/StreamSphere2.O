import React, { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Loader from '../components/common/Loader';
import MainLayout from '../layouts/MainLayout';
import AuthLayout from '../layouts/AuthLayout';
import AdminLayout from '../layouts/AdminLayout';
import ProtectedRoute from './ProtectedRoute';
import AdminRoute from './AdminRoute';

const Home = lazy(() => import('../pages/Home'));
const Movies = lazy(() => import('../pages/Movies'));
const WebSeries = lazy(() => import('../pages/WebSeries'));
const SeriesDetails = lazy(() => import('../pages/SeriesDetails'));
const Search = lazy(() => import('../pages/Search'));
const MovieDetails = lazy(() => import('../pages/MovieDetails'));
const WatchMovie = lazy(() => import('../pages/WatchMovie'));
const SphereAI = lazy(() => import('../pages/SphereAI'));
const SphereCast = lazy(() => import('../pages/SphereCast'));
const SphereVerdict = lazy(() => import('../pages/SphereVerdict'));
const SphereConnect = lazy(() => import('../pages/SphereConnect'));
const Watchlist = lazy(() => import('../pages/Watchlist'));
const WatchHistory = lazy(() => import('../pages/WatchHistory'));
const Profile = lazy(() => import('../pages/Profile'));
const Login = lazy(() => import('../pages/Login'));
const Register = lazy(() => import('../pages/Register'));
const SetupSecurityQuestions = lazy(() => import('../pages/SetupSecurityQuestions'));
const ForgotPassword = lazy(() => import('../pages/ForgotPassword'));
const CheckRecoveryStatus = lazy(() => import('../pages/CheckRecoveryStatus'));
const RecoveryStatus = lazy(() => import('../pages/RecoveryStatus'));
const ResetPassword = lazy(() => import('../pages/ResetPassword'));
const About = lazy(() => import('../pages/About'));
const NotFound = lazy(() => import('../pages/NotFound'));

const AdminLogin = lazy(() => import('../pages/admin/AdminLogin'));
const AdminDashboard = lazy(() => import('../pages/admin/Dashboard'));
const ManageMovies = lazy(() => import('../pages/admin/ManageMovies'));
const AddMovie = lazy(() => import('../pages/admin/AddMovie'));
const EditMovie = lazy(() => import('../pages/admin/EditMovie'));
const BulkImport = lazy(() => import('../pages/admin/BulkImport'));
const ManageUsers = lazy(() => import('../pages/admin/ManageUsers'));
const AdminAnalytics = lazy(() => import('../pages/admin/Analytics'));
const RecoveryRequests = lazy(() => import('../pages/admin/RecoveryRequests'));
const SecurityActivity = lazy(() => import('../pages/admin/SecurityActivity'));

export default function AppRoutes() {
  return (
    <Suspense fallback={<Loader />}>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/movies" element={<Movies />} />
          <Route path="/explore" element={<Navigate to="/movies" replace />} />
          <Route path="/web-series" element={<WebSeries />} />
          <Route path="/web-series/:id" element={<SeriesDetails />} />
          <Route path="/search" element={<Search />} />
          <Route path="/movie/:id" element={<MovieDetails />} />
          <Route path="/watch/:id" element={<WatchMovie />} />
          <Route path="/sphere-ai" element={<SphereAI />} />
          <Route path="/sphere-cast" element={<SphereCast />} />
          <Route path="/sphere-cast/actor/:actorId" element={<SphereCast />} />
          <Route path="/sphere-verdict" element={<SphereVerdict />} />
          <Route path="/sphere-verdict/:movieId" element={<SphereVerdict />} />
          <Route path="/sphere-connect" element={<SphereConnect />} />
          <Route path="/watchlist" element={<Watchlist />} />
          <Route path="/history" element={<WatchHistory />} />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/setup-security-questions"
            element={
              <ProtectedRoute allowIncompleteSecuritySetup>
                <SetupSecurityQuestions />
              </ProtectedRoute>
            }
          />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/check-recovery-status" element={<CheckRecoveryStatus />} />
          <Route path="/recovery-status" element={<RecoveryStatus />} />
          <Route path="/reset-password" element={<ResetPassword />} />
        </Route>

        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminLayout />
            </AdminRoute>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="movies" element={<ManageMovies />} />
          <Route path="movies/add" element={<AddMovie />} />
          <Route path="movies/edit/:id" element={<EditMovie />} />
          <Route path="import" element={<BulkImport />} />
          <Route path="users" element={<ManageUsers />} />
          <Route path="recovery-requests" element={<RecoveryRequests />} />
          <Route path="security-activity" element={<SecurityActivity />} />
          <Route path="analytics" element={<AdminAnalytics />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
