
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Login from './components/auth/Login';
import StudentDashboard from './pages/StudentDashboard';
import StudentLearning from './pages/Studentlearning';
import FacultyDashboard from './pages/FacultyDashboard';
import StudentPractice from './pages/StudentPractice';

// Evaluation pages
import StudentEvaluation from './pages/StudentEvaluation';
import StudentEvaluationDetails from './pages/StudentEvaluationDetails';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route
        path="/student/dashboard"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <StudentDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/student/learning"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <StudentLearning />
          </ProtectedRoute>
        }
      />

      <Route
        path="/student/practice"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <StudentPractice />
          </ProtectedRoute>
        }
      />

      {/* Evaluation overview */}
      <Route
        path="/student/evaluation"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <StudentEvaluation />
          </ProtectedRoute>
        }
      />

      {/* Individual evaluation details */}
      <Route
        path="/student/evaluation/:sessionId"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <StudentEvaluationDetails />
          </ProtectedRoute>
        }
      />

      <Route
        path="/faculty/dashboard"
        element={
          <ProtectedRoute allowedRoles={['faculty']}>
            <FacultyDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/"
        element={
          user ? (
            user.role === 'faculty' ?
              <Navigate to="/faculty/dashboard" /> :
              <Navigate to="/student/dashboard" />
          ) : (
            <Navigate to="/login" />
          )
        }
      />

      {/* Unknown routes */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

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
