import { Link, NavLink, Outlet } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';

const links = [
  ['/app/clients', 'Clientes'],
  ['/app/surveys', 'Templates'],
  ['/app/campaigns', 'Campanhas'],
  ['/app/reports', 'Relatórios'],
  ['/app/cases', 'Cases'],
] as const;

export function AppLayout() {
  return (
    <div className="layout">
      <header>
        <Link to="/app/clients"><strong>CS Surveys</strong></Link>
        <nav>
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'active' : '')}>
              {label}
            </NavLink>
          ))}
        </nav>
        <button onClick={() => void supabase.auth.signOut()}>Sair</button>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
