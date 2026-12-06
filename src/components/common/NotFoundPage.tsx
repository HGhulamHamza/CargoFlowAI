import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/lib/routes';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6">
      <EmptyState
        icon={<Compass className="h-5 w-5" />}
        title="Page not found"
        description="The workspace route you requested does not exist or has been moved."
        action={
          <Link to={ROUTES.DASHBOARD}>
            <Button variant="primary" size="sm">
              Return to Dashboard
            </Button>
          </Link>
        }
      />
    </div>
  );
}
