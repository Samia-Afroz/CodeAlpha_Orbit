import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { LayoutDashboard, FolderKanban, LogOut, Menu } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import Avatar from './Avatar.jsx';
import OrbitLogo from './OrbitLogo.jsx';
import NotificationBell from './NotificationBell.jsx';

// The frame around every logged-in page: sidebar + top bar.
export default function AppShell() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => setMenuOpen(false), [location.pathname]);

  return (
    <div className="shell">
      <div className={`scrim ${menuOpen ? 'open' : ''}`} onClick={() => setMenuOpen(false)} />
      <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
        <NavLink to="/" className="brand">
          <OrbitLogo size={34} /> Orbit
        </NavLink>

        <nav className="nav" aria-label="Main">
          <NavLink to="/" end>
            <LayoutDashboard size={19} /> Dashboard
          </NavLink>
          <NavLink to="/projects">
            <FolderKanban size={19} /> Projects
          </NavLink>
        </nav>

        <div className="sidebar-foot">
          <Avatar user={user} size={38} className="avatar-on-dark" />
          <div className="who">
            <strong>{user.name}</strong>
            <span>{user.email}</span>
          </div>
          <button className="icon-btn" onClick={logout} aria-label="Log out" title="Log out">
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setMenuOpen(true)} aria-label="Open menu">
            <Menu size={22} />
          </button>
          <span className="spacer" />
          <NotificationBell />
        </header>
        <main className="page">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
