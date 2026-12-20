import { useEffect } from 'react';
import axios from 'axios';
import { api, portal } from '../api/client';
import { useAuth, screenPermissions } from '../lib/auth';
import type { LucideIcon } from 'lucide-react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Database,
  Radio,
  RefreshCw,
  FolderOpen,
  LogOut,
  KeyRound,
  CalendarClock,
  User,
  ShieldCheck,
  Server,
} from 'lucide-react';

const topModules = [
  { to: '/admin', label: 'Bureau', end: true },
  { to: '/admin/planning', label: 'Planification' },
  { to: '/admin/files', label: 'Fichiers' },
  { to: '/admin/sync', label: 'Import' },
  { to: '/admin/minio', label: 'MinIO' },
  { to: '/admin/pelagic', label: 'Pelagic' },
  { to: '/admin/maintenance', label: 'Maintenance' },
];

const sidebarGroups: { title: string; items: { to: string; label: string; icon: LucideIcon; end?: boolean }[] }[] = [
  { title: 'Administration', items: [ { to: '/admin/access', label: 'Utilisateurs & accès', icon: ShieldCheck, end: false }, { to: '/admin/account', label: 'Mon compte & sécurité', icon: User, end: false } ] },
  {
    title: 'Bureau',
    items: [
      { to: '/admin', label: 'Tableau de bord', icon: LayoutDashboard, end: true },
    ],
  },
  {
    title: 'Synchronisation',
    items: [
      { to: '/admin/planning', label: 'Planification & imports', icon: CalendarClock },
      { to: '/admin/sync', label: 'Import manuel', icon: RefreshCw },
      { to: '/admin/files', label: 'Fichiers stockés', icon: FolderOpen },
    ],
  },
  {
    title: 'Configuration',
    items: [
      { to: '/admin/minio', label: 'Configuration MinIO', icon: Database },
      { to: '/admin/pelagic', label: 'Configuration Pelagic', icon: Radio },
      { to: '/admin/maintenance', label: 'Maintenance serveur', icon: Server },
    ],
  },
];

function pageTitle(pathname: string): string {
  const map: Record<string, string> = {
    '/admin/access': 'Utilisateurs & accès',
    '/admin/account': 'Mon compte & sécurité',
    '/admin': 'Tableau de bord',
    '/admin/planning': 'Planification & imports',
    '/admin/files': 'Fichiers stockés',
    '/admin/sync': 'Import manuel',
    '/admin/minio': 'Configuration MinIO',
    '/admin/pelagic': 'Configuration Pelagic',
    '/admin/maintenance': 'Maintenance serveur',
  };
  return map[pathname] || 'IMPORT PDS';
}

export default function AdminLayout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user: account, can, refresh } = useAuth();
  useEffect(() => { void api.post('/api/auth/activity', { page: pathname }).catch(() => {}); }, [pathname]);
  const visible = (to: string) => !account?.mustChangePassword && (to === '/admin/access' ? account?.isAdmin : !screenPermissions[to] || can(screenPermissions[to]));

  return (
    <div className="erp-app">
      <header className="erp-topbar">
        <div className="erp-topbar-left">
          <div className="erp-app-logo">
            <img src={import.meta.env.BASE_URL + 'inrh-logo-white.png'} alt="INRH" className="erp-logo-img" />
            <div>
              <strong>IMPORT PDS</strong>
              <small>INRH — Données halieutiques</small>
            </div>
          </div>
          <nav className="erp-topnav">
            {topModules.filter(item => visible(item.to)).map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) => (isActive ? 'erp-topnav-link active' : 'erp-topnav-link')}
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="erp-topbar-right">
          {portal && <a className="erp-password-link" href="/">SIH-FISH</a>}
          <span className="erp-user-badge">{account?.name}</span>
          <NavLink to="/admin/account" className="erp-password-link">
            <KeyRound size={15} aria-hidden="true" />
            <span>Mot de passe</span>
          </NavLink>
          <button
            type="button"
            className="erp-icon-btn"
            title="Déconnexion"
            onClick={async () => {
              if (portal) {
                const { data } = await axios.get('/api/moi');
                await axios.post('/api/deconnexion', {}, { headers: { 'X-SIH-CSRF': data.csrf } });
                window.location.replace('/');
                return;
              }
              await api.post('/api/auth/logout');
              await refresh();
              navigate('/login');
            }}
          >
            <LogOut size={16} />
          </button>
        </div>
      </header>

      <div className="erp-layout">
        <aside className="erp-sidebar">
          {sidebarGroups.filter(group => group.items.some(item => item.to === '/admin/account' || visible(item.to))).map((group) => (
            <div key={group.title} className="erp-sidebar-group">
              <h3 className="erp-sidebar-title">{group.title}</h3>
              {group.items.filter(item => item.to === '/admin/account' || visible(item.to)).map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) => (isActive ? 'erp-sidebar-link active' : 'erp-sidebar-link')}
                >
                  <Icon size={15} />
                  {label}
                </NavLink>
              ))}
            </div>
          ))}
        </aside>

        <main className="erp-main">
          <div className="erp-breadcrumb">
            <span>Bureau</span>
            <span className="sep">/</span>
            <strong>{pageTitle(pathname)}</strong>
          </div>
          <div className="erp-content fade-in">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
