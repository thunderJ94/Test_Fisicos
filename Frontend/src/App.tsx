import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { HomeRedirect, ProtectedRoute } from './components/ProtectedRoute';
import { AppLayout } from './components/layout/AppLayout';
import { Spinner } from './components/ui/Feedback';

const LoginPage = lazy(() => import('./pages/LoginPage'));
const CambiarPasswordPage = lazy(() => import('./pages/CambiarPasswordPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const CursosPage = lazy(() => import('./pages/CursosPage'));
const EstudiantesPage = lazy(() => import('./pages/EstudiantesPage'));
const TomasTestPage = lazy(() => import('./pages/TomasTestPage'));
const CooperEnVivoPage = lazy(() => import('./pages/CooperEnVivoPage'));
const EstadisticasPage = lazy(() => import('./pages/EstadisticasPage'));
const ConsultasPage = lazy(() => import('./pages/ConsultasPage'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const AdminProfesoresPage = lazy(() => import('./pages/admin/AdminProfesoresPage'));
const AdminLogsPage = lazy(() => import('./pages/admin/AdminLogsPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

/**
 * Rutas protegidas por rol (el rol sale del JWT). Cada grupo envía al usuario
 * a su propio dashboard si intenta abrir una ruta que no le corresponde.
 * La seguridad real la aplica el backend con @Roles.
 */
export default function App() {
  return (
    <Suspense fallback={<Spinner />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<ProtectedRoute />}>
          {/* Cambio obligatorio de contraseña (fuera del layout: no hay menú hasta completarlo) */}
          <Route path="/cambiar-password" element={<CambiarPasswordPage />} />

          <Route element={<AppLayout />}>
            <Route index element={<HomeRedirect />} />

            {/* ADMIN */}
            <Route element={<ProtectedRoute roles={['ADMIN']} />}>
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/admin/profesores" element={<AdminProfesoresPage />} />
              <Route path="/admin/logs" element={<AdminLogsPage />} />
            </Route>

            {/* PROFESOR (y ADMIN, que tiene acceso global a cursos) */}
            <Route element={<ProtectedRoute roles={['PROFESOR', 'ADMIN']} />}>
              <Route path="/cursos" element={<CursosPage />} />
              <Route path="/estudiantes" element={<EstudiantesPage />} />
              <Route path="/estadisticas" element={<EstadisticasPage />} />
            </Route>
            <Route element={<ProtectedRoute roles={['PROFESOR']} />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/tests" element={<TomasTestPage />} />
              <Route path="/tests/cooper/:salaId" element={<CooperEnVivoPage />} />
            </Route>

            {/* ESTUDIANTE */}
            <Route element={<ProtectedRoute roles={['ESTUDIANTE']} />}>
              <Route path="/consultas" element={<ConsultasPage />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}
