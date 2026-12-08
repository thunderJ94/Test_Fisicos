import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Card, EmptyState } from '../components/ui/Feedback';

export default function NotFoundPage() {
  return (
    <Card>
      <EmptyState
        icon={<Compass className="h-7 w-7" />}
        title="Página no encontrada"
        description="La dirección que buscas no existe o fue movida."
        action={
          <Link
            to="/dashboard"
            className="inline-flex h-10 items-center rounded-lg bg-accent-600 px-4 text-sm font-semibold text-white hover:bg-accent-700"
          >
            Volver al Dashboard
          </Link>
        }
      />
    </Card>
  );
}
