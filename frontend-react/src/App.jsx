import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import RFIDScan from './pages/RFIDScan';
import Login from './pages/Login';
import Register from './pages/Register';
import UserDashboard from './pages/UserDashboard';
import DoctorDashboard from './pages/DoctorDashboard';
import IoTSimulator from './pages/IoTSimulator';
import ESP32Monitor from './pages/ESP32Monitor';
import Loader from './components/Loader';

// 受保護的路由組件
const ProtectedRoute = ({ children, allowedType }) => {
  const { isAuthenticated, userType, loading } = useAuth();

  if (loading) {
    return <Loader />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  if (allowedType && userType !== allowedType) {
    return <Navigate to="/" replace />;
  }

  return children;
};

const AppRoutes = () => {
  const { isAuthenticated, userType, loading } = useAuth();

  if (loading) {
    return <Loader />;
  }

  return (
    <Routes>
      <Route
        path="/"
        element={
          isAuthenticated ? (
            <Navigate to={userType === 'user' ? '/dashboard' : '/doctor'} replace />
          ) : (
            <RFIDScan />
          )
        }
      />

      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route path="/iot-simulator" element={<IoTSimulator />} />
      <Route path="/esp32-monitor" element={<ESP32Monitor />} />

      <Route
        path="/scan"
        element={
          isAuthenticated ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <RFIDScan />
          )
        }
      />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute allowedType="user">
            <UserDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/doctor"
        element={
          <ProtectedRoute allowedType="doctor">
            <DoctorDashboard />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </Router>
  );
}

export default App;
