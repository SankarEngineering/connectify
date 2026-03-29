import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';
import { XIcon } from 'lucide-react';

interface ErrorStateProps {
  error: string;
}

export default function ErrorState({ error }: ErrorStateProps) {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background flex items-center justify-center text-foreground">
      <div className="text-center animate-fade-in-up max-w-sm mx-auto px-6">
        <div className="h-14 w-14 rounded-2xl bg-destructive/10 flex items-center justify-center mx-auto mb-5">
          <XIcon className="h-6 w-6 text-destructive" />
        </div>
        <h3 className="text-base font-semibold mb-2">Something went wrong</h3>
        <p className="text-sm text-muted-foreground mb-6">{error}</p>
        <Button onClick={() => navigate('/dashboard')} variant="outline" size="sm" className="rounded-full px-6">
          Back to Dashboard
        </Button>
      </div>
    </div>
  );
}

