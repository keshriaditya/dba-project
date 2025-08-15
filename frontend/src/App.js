import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

// Components
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Clients from './pages/Clients';
import Projects from './pages/Projects';
import Tasks from './pages/Tasks';
import Invoices from './pages/Invoices';
import Users from './pages/Users';
import Profile from './pages/Profile';
import LoadingSpinner from './components/ui/LoadingSpinner';

// Route guards
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';

function App() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <LoadingSpinner size="lg" />
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="App">
      <Routes>
        {/* Public routes */}
        <Route 
          path="/login" 
          element={
            isAuthenticated ? <Navigate to="/dashboard" replace /> : <Login />
          } 
        />

        {/* Protected routes */}
        <Route path="/" element={<ProtectedRoute />}>
          <Route path="" element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Layout><Dashboard /></Layout>} />
          <Route path="clients" element={<Layout><Clients /></Layout>} />
          <Route path="projects" element={<Layout><Projects /></Layout>} />
          <Route path="tasks" element={<Layout><Tasks /></Layout>} />
          <Route path="invoices" element={<Layout><Invoices /></Layout>} />
          <Route path="profile" element={<Layout><Profile /></Layout>} />
          
          {/* Admin only routes */}
          <Route path="users" element={<AdminRoute><Layout><Users /></Layout></AdminRoute>} />
        </Route>

        {/* Catch all route */}
        <Route path="*" element={<Navigate to={isAuthenticated ? "/dashboard" : "/login"} replace />} />
      </Routes>
    </div>
  );
}

export default App;
