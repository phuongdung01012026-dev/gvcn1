
import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './src/core/AuthContext';

import Layout from './components/Layout';
import Login from './pages/Login'; // Import Login Page

// Admin Pages
import Dashboard from './pages/admin/Dashboard';
import Classes from './pages/admin/Classes';
import Students from './pages/admin/Students';
import Parents from './pages/admin/Parents';
import AttendancePage from './pages/admin/Attendance';
import BehaviorManager from './pages/admin/BehaviorManager';
import Announcements from './pages/admin/Announcements';
import Documents from './pages/admin/Documents';
import Tasks from './pages/admin/Tasks';
import AdminMessages from './pages/admin/Messages';
import Reports from './pages/admin/Reports';
import QuestionBank from './pages/admin/QuestionBank';
import ScoreBoard from './pages/admin/ScoreBoard';

// Parent/App Pages
import ParentDashboard from './pages/app/ParentDashboard';
import AttendanceHistory from './pages/app/AttendanceHistory';
import BehaviorHistory from './pages/app/BehaviorHistory';
import AnnouncementBoard from './pages/app/AnnouncementBoard';
import DocumentLibrary from './pages/app/DocumentLibrary';
import AppTasks from './pages/app/Tasks';
import AppMessages from './pages/app/Messages';
import GameCenter from './pages/app/GameCenter';

// Protected Route Component
const ProtectedRoute = ({ children, allowedRole }: { children?: React.ReactNode, allowedRole?: 'admin' | 'app' }) => {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
     return <div className="h-screen w-screen flex items-center justify-center bg-gray-50">Đang tải...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRole && user?.role !== allowedRole) {
    // Redirect to their allowed dashboard if they try to access wrong area
    return <Navigate to={user?.role === 'admin' ? '/admin' : '/app'} replace />;
  }

  return <>{children}</>;
};

function App() {
  return (
    <HashRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          
          {/* Root Redirect based on login status is handled by ProtectedRoutes implicitly or we can have a smart component */}
          <Route path="/" element={<Navigate to="/login" replace />} />

          {/* Teacher / Admin Routes */}
          <Route path="/admin" element={<ProtectedRoute allowedRole="admin"><Layout role="admin"><Dashboard /></Layout></ProtectedRoute>} />
          <Route path="/admin/reports" element={<ProtectedRoute allowedRole="admin"><Layout role="admin"><Reports /></Layout></ProtectedRoute>} />
          <Route path="/admin/classes" element={<ProtectedRoute allowedRole="admin"><Layout role="admin"><Classes /></Layout></ProtectedRoute>} />
          <Route path="/admin/students" element={<ProtectedRoute allowedRole="admin"><Layout role="admin"><Students /></Layout></ProtectedRoute>} />
          <Route path="/admin/parents" element={<ProtectedRoute allowedRole="admin"><Layout role="admin"><Parents /></Layout></ProtectedRoute>} />
          <Route path="/admin/attendance" element={<ProtectedRoute allowedRole="admin"><Layout role="admin"><AttendancePage /></Layout></ProtectedRoute>} />
          <Route path="/admin/behavior" element={<ProtectedRoute allowedRole="admin"><Layout role="admin"><BehaviorManager /></Layout></ProtectedRoute>} />
          <Route path="/admin/scores" element={<ProtectedRoute allowedRole="admin"><Layout role="admin"><ScoreBoard /></Layout></ProtectedRoute>} />
          <Route path="/admin/tasks" element={<ProtectedRoute allowedRole="admin"><Layout role="admin"><Tasks /></Layout></ProtectedRoute>} />
          <Route path="/admin/messages" element={<ProtectedRoute allowedRole="admin"><Layout role="admin"><AdminMessages /></Layout></ProtectedRoute>} />
          <Route path="/admin/announcements" element={<ProtectedRoute allowedRole="admin"><Layout role="admin"><Announcements /></Layout></ProtectedRoute>} />
          <Route path="/admin/documents" element={<ProtectedRoute allowedRole="admin"><Layout role="admin"><Documents /></Layout></ProtectedRoute>} />
          <Route path="/admin/questions" element={<ProtectedRoute allowedRole="admin"><Layout role="admin"><QuestionBank /></Layout></ProtectedRoute>} />
          
          {/* Parent / Student Routes */}
          <Route path="/app" element={<ProtectedRoute allowedRole="app"><Layout role="app"><ParentDashboard /></Layout></ProtectedRoute>} />
          <Route path="/app/attendance" element={<ProtectedRoute allowedRole="app"><Layout role="app"><AttendanceHistory /></Layout></ProtectedRoute>} />
          <Route path="/app/behavior" element={<ProtectedRoute allowedRole="app"><Layout role="app"><BehaviorHistory /></Layout></ProtectedRoute>} />
          <Route path="/app/tasks" element={<ProtectedRoute allowedRole="app"><Layout role="app"><AppTasks /></Layout></ProtectedRoute>} />
          <Route path="/app/messages" element={<ProtectedRoute allowedRole="app"><Layout role="app"><AppMessages /></Layout></ProtectedRoute>} />
          <Route path="/app/announcements" element={<ProtectedRoute allowedRole="app"><Layout role="app"><AnnouncementBoard /></Layout></ProtectedRoute>} />
          <Route path="/app/documents" element={<ProtectedRoute allowedRole="app"><Layout role="app"><DocumentLibrary /></Layout></ProtectedRoute>} />
          <Route path="/app/games" element={<ProtectedRoute allowedRole="app"><Layout role="app"><GameCenter /></Layout></ProtectedRoute>} />
        </Routes>
      </AuthProvider>
    </HashRouter>
  );
}

export default App;
