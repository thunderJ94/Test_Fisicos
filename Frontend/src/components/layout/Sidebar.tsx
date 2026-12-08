import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { ChevronsLeft, ChevronsRight, HeartPulse, LogOut, X } from 'lucide-react';
import { NAV_BY_ROL } from './navigation';
import { ROL_LABEL } from '../../config/roles';
import { useAuth } from '../../context/AuthContext';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function iniciales(nombre?: string) {
  return (nombre ?? '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
}

export function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }: SidebarProps) {
  const { user, logout } = useAuth();
  const [cerrando, setCerrando] = useState(false);
  const cerrarSesion = async () => {
    if (cerrando) return;
    setCerrando(true);
    try {
      await logout();
    } finally {
      setCerrando(false);
    }
  };

  const content = (isMobile: boolean) => {
    const compact = collapsed && !isMobile;
    return (
      <div className="flex h-full flex-col bg-brand-900 text-brand-200">
        {/* Marca */}
        <div className={`flex h-16 shrink-0 items-center ${compact ? 'justify-center' : 'justify-between px-5'}`}>
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-600 text-white shadow-lg shadow-accent-600/40">
              <HeartPulse className="h-5 w-5" aria-hidden />
            </span>
            {!compact && (
              <div className="leading-tight">
                <p className="text-sm font-extrabold tracking-tight text-white">Test Físicos</p>
                <p className="text-[11px] font-medium text-brand-400">Educación Física</p>
              </div>
            )}
          </div>
          {isMobile && (
            <button
              onClick={onCloseMobile}
              className="rounded-lg p-2 text-brand-300 hover:bg-white/10 hover:text-white"
              aria-label="Cerrar menú"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Navegación */}
        <nav className="thin-scroll flex-1 overflow-y-auto px-3 py-4" aria-label="Navegación principal">
          {!compact && (
            <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-brand-500">Menú</p>
          )}
          <ul className="space-y-1">
            {(user ? NAV_BY_ROL[user.rol] : []).map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={to === '/admin'}
                  onClick={onCloseMobile}
                  title={compact ? label : undefined}
                  className={({ isActive }) =>
                    `group flex items-center rounded-xl text-sm font-semibold transition-colors ${
                      compact ? 'h-11 justify-center' : 'h-11 gap-3 px-3'
                    } ${
                      isActive
                        ? 'bg-accent-600 text-white shadow-md shadow-accent-600/30'
                        : 'text-brand-300 hover:bg-white/8 hover:text-white'
                    }`
                  }
                >
                  <span className="relative flex shrink-0">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  {!compact && <span className="truncate">{label}</span>}
                  {compact && <span className="sr-only">{label}</span>}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {/* Usuario */}
        <div className="shrink-0 border-t border-white/10 p-3">
          <div className={`flex items-center ${compact ? 'flex-col gap-2' : 'gap-3 px-1'}`}>
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-700 text-xs font-bold text-white"
              aria-hidden
            >
              {iniciales(user?.nombre)}
            </span>
            {!compact && (
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-sm font-semibold text-white">{user?.nombre}</p>
                <p className="truncate text-xs text-brand-400">{user ? ROL_LABEL[user.rol] : ''}</p>
              </div>
            )}
            <button
              onClick={() => void cerrarSesion()}
              disabled={cerrando}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
              className="rounded-lg p-2 text-brand-400 transition hover:bg-white/10 hover:text-white disabled:cursor-wait disabled:opacity-60"
            >
              <LogOut className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Escritorio: sidebar fijo colapsable */}
      <aside
        className={`relative hidden shrink-0 transition-[width] duration-200 lg:block ${collapsed ? 'w-20' : 'w-64'}`}
      >
        <div className="fixed inset-y-0 left-0 z-30" style={{ width: collapsed ? '5rem' : '16rem' }}>
          {content(false)}
          <button
            onClick={onToggleCollapse}
            className="absolute -right-3 top-[4.5rem] flex h-6 w-6 items-center justify-center rounded-full border border-brand-200 bg-white text-brand-600 shadow-sm transition hover:bg-brand-100"
            aria-label={collapsed ? 'Expandir menú' : 'Contraer menú'}
            title={collapsed ? 'Expandir menú' : 'Contraer menú'}
          >
            {collapsed ? <ChevronsRight className="h-3.5 w-3.5" /> : <ChevronsLeft className="h-3.5 w-3.5" />}
          </button>
        </div>
      </aside>

      {/* Móvil: drawer con fondo */}
      <div className={`fixed inset-0 z-40 lg:hidden ${mobileOpen ? '' : 'pointer-events-none'}`} aria-hidden={!mobileOpen}>
        <div
          onClick={onCloseMobile}
          className={`absolute inset-0 bg-brand-950/60 backdrop-blur-[2px] transition-opacity duration-200 ${
            mobileOpen ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <aside
          className={`absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-2xl transition-transform duration-200 ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {content(true)}
        </aside>
      </div>
    </>
  );
}
