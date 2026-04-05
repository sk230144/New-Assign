import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export function AppShell() {
  const { user, logout } = useAuth();

  return (
    <div className="shell">
      <aside className="sidebar">
        <div>
          <p className="eyebrow">Tenant Video Platform</p>
          <h1>Control Tower</h1>
          <p className="muted">
            Live moderation pipeline with tenant isolation, range-based streaming, and role-aware actions.
          </p>
        </div>

        <nav className="nav">
          <NavLink to="/" end>
            Dashboard
          </NavLink>
        </nav>

        <div className="profile-card">
          <strong>{user?.name}</strong>
          <span>{user?.email}</span>
          <span>
            {user?.role} · {user?.tenantId}
          </span>
          <button className="ghost-button" onClick={logout}>
            Sign out
          </button>
        </div>
      </aside>

      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
