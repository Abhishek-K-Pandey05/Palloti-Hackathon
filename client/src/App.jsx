import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import VoltSyncCompanion from './components/VoltSyncCompanion';

import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterCompanyPage from './pages/RegisterCompanyPage';

import AdminLayout from './layouts/AdminLayout';
import AdminOverview from './pages/admin/AdminOverview';
import FleetAndAllocationPage from './pages/admin/FleetAndAllocationPage';
import TrackAndRoutePage from './pages/admin/TrackAndRoutePage';
import BatteryHealthPage from './pages/admin/BatteryHealthPage';
import ChargingStationsPage from './pages/admin/ChargingStationsPage';
import NotificationsPage from './pages/admin/NotificationsPage';
import SettingsPage from './pages/admin/SettingsPage';

import DriverLayout from './layouts/DriverLayout';
import DriverDashboard from './pages/driver/DriverDashboard';
import DriverDeliveryMap from './pages/driver/DriverDeliveryMap';
import DriverChargingMap from './pages/driver/DriverChargingMap';
import DriverBatteryPage from './pages/driver/DriverBatteryPage';
import DriverAlertsPage from './pages/driver/DriverAlertsPage';
import DriverProfilePage from './pages/driver/DriverProfilePage';

function ProtectedRoute({ allowedRole, children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading session...
      </div>
    );
  }
  if (!user) {
    return <Navigate to={allowedRole === 'driver' ? '/login?role=driver' : '/login'} replace />;
  }
  if (allowedRole && user.role !== allowedRole) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/driver'} replace />;
  }
  return children;
}

function HomeOrDriverRedirect() {
  const isStandaloneApp =
    typeof window !== 'undefined' &&
    (window.Capacitor?.isNativePlatform?.() ||
      window.matchMedia?.('(display-mode: standalone)')?.matches);

  if (isStandaloneApp) {
    return <Navigate to="/driver" replace />;
  }
  return <HomePage />;
}

export default function App() {
  const { pathname } = useLocation();
  const isDriverRoute = pathname.startsWith('/driver');

  return (
    <>
      <Routes>
      {/* Public Routes */}
      <Route path="/" element={<HomeOrDriverRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterCompanyPage />} />

      {/* Logistics Admin Routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRole="admin">
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminOverview />} />
        <Route path="fleet" element={<FleetAndAllocationPage />} />
        <Route path="allot-vehicle" element={<Navigate to="/admin/fleet?tab=allot" replace />} />
        <Route path="track-route" element={<TrackAndRoutePage />} />
        <Route path="track-location" element={<Navigate to="/admin/track-route?tab=track" replace />} />
        <Route path="route-optimization" element={<Navigate to="/admin/track-route?tab=route" replace />} />
        <Route path="battery-health" element={<BatteryHealthPage />} />
        <Route path="charging-stations" element={<ChargingStationsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      {/* Delivery Partner Mobile Routes */}
      <Route
        path="/driver"
        element={
          <ProtectedRoute allowedRole="driver">
            <DriverLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DriverDashboard />} />
        <Route path="map" element={<DriverDeliveryMap />} />
        <Route path="charging" element={<DriverChargingMap />} />
        <Route path="battery" element={<DriverBatteryPage />} />
        <Route path="alerts" element={<DriverAlertsPage />} />
        <Route path="profile" element={<DriverProfilePage />} />
      </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <VoltSyncCompanion zIndex={35} bottomOffset={isDriverRoute ? 68 : 0} />
    </>
  );
}
