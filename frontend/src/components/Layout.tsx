import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  CalendarCheck,
  ClipboardList,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  LogOut,
  School,
  UserRound,
  UsersRound,
  type LucideIcon
} from 'lucide-react';
import type { Role } from '../api';
import { useAuth, useUser } from '../auth';
import { ROLE_LABELS } from '../lib';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  roles: Role[];
}

const NAV: NavItem[] = [
  { to: '/', label: 'الرئيسية', icon: LayoutDashboard, roles: ['Admin', 'Teacher', 'Student'] },
  { to: '/students', label: 'الطلاب', icon: GraduationCap, roles: ['Admin', 'Teacher'] },
  { to: '/teachers', label: 'المعلمون', icon: UsersRound, roles: ['Admin'] },
  { to: '/classes', label: 'الصفوف', icon: School, roles: ['Admin', 'Teacher'] },
  { to: '/subjects', label: 'المواد', icon: BookOpen, roles: ['Admin'] },
  { to: '/attendance', label: 'الحضور والغياب', icon: CalendarCheck, roles: ['Admin', 'Teacher'] },
  { to: '/grades', label: 'العلامات', icon: ClipboardList, roles: ['Admin', 'Teacher'] },
  { to: '/my-grades', label: 'علاماتي', icon: ClipboardList, roles: ['Student'] },
  { to: '/my-attendance', label: 'حضوري', icon: CalendarCheck, roles: ['Student'] },
  { to: '/account', label: 'كلمة السر', icon: KeyRound, roles: ['Admin', 'Teacher', 'Student'] }
];

export default function Layout() {
  const { logout } = useAuth();
  const user = useUser();
  const navigate = useNavigate();

  // Going to /login directly keeps the next person from landing on this user's last page.
  function signOut() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark" aria-hidden>
            <School size={20} />
          </span>
          <span>نظام إدارة المدرسة</span>
        </div>
        <nav aria-label="القائمة الرئيسية">
          {NAV.filter((item) => item.roles.includes(user.role)).map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className="nav-link">
              <item.icon size={18} aria-hidden />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-user">
          <span className="user-avatar" aria-hidden>
            <UserRound size={18} />
          </span>
          <div className="user-text">
            <strong dir="auto">{user.fullName}</strong>
            <span>{ROLE_LABELS[user.role]}</span>
          </div>
          <button type="button" className="icon-button on-dark" onClick={signOut} aria-label="تسجيل الخروج" title="تسجيل الخروج">
            <LogOut size={18} aria-hidden />
          </button>
        </div>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
