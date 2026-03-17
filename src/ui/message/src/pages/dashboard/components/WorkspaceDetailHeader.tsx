import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';
import { ArrowLeftIcon, MessageSquareIcon } from 'lucide-react';

interface WorkspaceDetailHeaderProps {
  workspaceId: string;
  workspaceName: string;
  createdByName: string;
}

export function WorkspaceDetailHeader({
  workspaceId,
  workspaceName,
  createdByName,
}: WorkspaceDetailHeaderProps) {
  const navigate = useNavigate();

  return (
    <header className="border-b border-border bg-background/70 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard')} className="text-muted-foreground hover:text-foreground">
            <ArrowLeftIcon className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-xl font-bold">{workspaceName}</h1>
            <p className="text-sm text-muted-foreground">Created by {createdByName}</p>
          </div>
        </div>
        <Button onClick={() => navigate(`/workspace/${workspaceId}/chat`)} className="gap-2 w-full sm:w-auto">
          <MessageSquareIcon className="h-4 w-4" />
          Open Chat
        </Button>
      </div>
    </header>
  );
}

