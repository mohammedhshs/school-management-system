import type { ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import type { Role } from './api';
import { useAuth } from './auth';
import Layout from './components/Layout';
import Account from './pages/Account';
import Attendance from './pages/Attendance';
import Classes from './pages/Classes';
import Dashboard from './pages/Dashboard';
import Grades from './pages/Grades';
import Login from './pages/Login';
import MyAttendance from './pages/MyAttendance';
import MyGrades from './pages/MyGrades';
import Students from './pages/Students';
import Subjects from './pages/Subjects';
import Teachers from './pages/Teachers';

function RequireAuth({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const location = useLocation();
  return user ? children : <Navigate to="/login" replace state={{ from: location.pathname }} />;
}

function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user } = useAuth();
  return user && roles.includes(user.role) ? children : <Navigate to="/" replace />;
}

const STAFF: Role[] = ['Admin', 'Teacher'];

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="students" element={<RequireRole roles={STAFF}><Students /></RequireRole>} />
        <Route path="teachers" element={<RequireRole roles={['Admin']}><Teachers /></RequireRole>} />
        <Route path="classes" element={<RequireRole roles={STAFF}><Classes /></RequireRole>} />
        <Route path="subjects" element={<RequireRole roles={['Admin']}><Subjects /></RequireRole>} />
        <Route path="attendance" element={<RequireRole roles={STAFF}><Attendance /></RequireRole>} />
        <Route path="grades" element={<RequireRole roles={STAFF}><Grades /></RequireRole>} />
        <Route path="my-grades" element={<RequireRole roles={['Student']}><MyGrades /></RequireRole>} />
        <Route path="my-attendance" element={<RequireRole roles={['Student']}><MyAttendance /></RequireRole>} />
        <Route path="account" element={<Account />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
