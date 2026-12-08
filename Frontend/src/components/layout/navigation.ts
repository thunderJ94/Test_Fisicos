import {
  Activity,
  BarChart3,
  BookOpen,
  GraduationCap,
  LayoutDashboard,
  ShieldCheck,
  Trophy,
  TrophyIcon,
  UserCog,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { Rol } from '../../types';



export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  title: string;
}


const DASHBOARD: NavItem = { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, title: 'Dashboard' };
const CURSOS: NavItem = { to: '/cursos', label: 'Cursos', icon: BookOpen, title: 'Cursos' };
const ESTUDIANTES: NavItem = { to: '/estudiantes', label: 'Estudiantes', icon: Users, title: 'Estudiantes' };
const TESTS: NavItem = { to: '/tests', label: 'Tomas de Test', icon: Activity, title: 'Tomas de Test' };
const ESTADISTICAS: NavItem = { to: '/estadisticas', label: 'Estadísticas', icon: BarChart3, title: 'Estadísticas y reportes' };

/** Menú lateral según el rol. */
export const NAV_BY_ROL: Record<Rol, NavItem[]> = {
  ADMIN: [
    { to: '/admin', label: 'Panel general', icon: ShieldCheck, title: 'Panel general' },
    { to: '/admin/profesores', label: 'Profesores', icon: UserCog, title: 'Cuentas de profesores' },
    { to: '/admin/logs', label: 'Logs de acceso', icon: Activity, title: 'Logs de seguridad' },
    CURSOS,
    ESTUDIANTES,
    ESTADISTICAS,
  ],
  PROFESOR: [DASHBOARD, CURSOS, ESTUDIANTES, TESTS, ESTADISTICAS],
  ESTUDIANTE: [{ to: '/consultas', label: 'Mis calificaciones', icon: GraduationCap, title: 'Vista de consultas' }],
};

export const PANEL_LABEL: Record<Rol, string> = {
  ADMIN: 'Panel de administración',
  PROFESOR: 'Panel del profesor',
  ESTUDIANTE: 'Portal del estudiante',
};

/** Item activo según la URL (el más específico gana: /admin/logs antes que /admin). */
export function itemActual(rol: Rol, pathname: string): NavItem | undefined {
  return [...NAV_BY_ROL[rol]]
    .sort((a, b) => b.to.length - a.to.length)
    .find((n) => pathname === n.to || pathname.startsWith(n.to + '/'));
}
