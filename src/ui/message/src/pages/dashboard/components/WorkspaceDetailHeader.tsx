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
    <header className="border-b border-border/50 bg-background/80 glass sticky top-0 z-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard')} className="text-muted-foreground hover:text-foreground rounded-xl h-8 px-2.5">
            <ArrowLeftIcon className="h-4 w-4 mr-1.5" />
            <span className="text-[13px]">Back</span>
          </Button>
          <div className="h-5 w-px bg-border/50" />
          <div>
            <h1 className="text-base font-semibold tracking-tight">{workspaceName}</h1>
            <p className="text-[11px] text-muted-foreground/50">by {createdByName}</p>
          </div>
        </div>
        <Button size="sm" onClick={() => navigate(`/workspace/${workspaceId}/chat`)} className="gap-2 w-full sm:w-auto rounded-xl text-[13px] h-9 bg-indigo-500 hover:bg-indigo-600">
          <MessageSquareIcon className="h-3.5 w-3.5" />
          Open Chat
        </Button>
      </div>
    </header>
  );
}

