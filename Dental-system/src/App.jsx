import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Clinics from './pages/Clinics';
import ClinicDetail from './pages/ClinicDetail';
import Login from './pages/Login';
import Register from './pages/Register';
import ConfirmAccount from './pages/ConfirmAccount';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import BookAppointment from './pages/BookAppointment';
import UserAppointments from './pages/UserAppointments';
import AdminDashboard from './pages/AdminDashboard';
import SuperAdminDashboard from './pages/SuperAdminDashboard';
import './pages/pages.css';

function DashboardRedirect() {
  const { currentUser } = useAuth();
  if (!currentUser) return <Navigate to="/login" replace />;
  if (currentUser.role === 'super_admin') return <Navigate to="/panel/super" replace />;
  if (currentUser.role === 'admin') return <Navigate to="/panel/admin" replace />;
  return <Navigate to="/panel/mis-citas" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <DataProvider>
        <BrowserRouter>
          <Layout>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/clinicas" element={<Clinics />} />
              <Route path="/clinicas/:id" element={<ClinicDetail />} />
              <Route path="/login" element={<Login />} />
              <Route path="/registro" element={<Register />} />
              <Route path="/confirmar/:token" element={<ConfirmAccount />} />
              <Route path="/recuperar-contrasena" element={<ForgotPassword />} />
              <Route path="/restablecer-contrasena/:token" element={<ResetPassword />} />

              <Route
                path="/agendar"
                element={
                  <ProtectedRoute>
                    <BookAppointment />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/agendar/:clinicId"
                element={
                  <ProtectedRoute>
                    <BookAppointment />
                  </ProtectedRoute>
                }
              />

              <Route path="/panel" element={<DashboardRedirect />} />
              <Route
                path="/panel/mis-citas"
                element={
                  <ProtectedRoute roles={['usuario']}>
                    <UserAppointments />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/panel/admin"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/panel/super"
                element={
                  <ProtectedRoute roles={['super_admin']}>
                    <SuperAdminDashboard />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Layout>
        </BrowserRouter>
      </DataProvider>
    </AuthProvider>
  );
}
