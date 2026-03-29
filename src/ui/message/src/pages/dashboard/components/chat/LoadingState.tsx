import { MessageSquareIcon } from 'lucide-react';

export default function LoadingState() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center text-foreground">
      <div className="flex flex-col items-center gap-4 animate-fade-in">
        <div className="h-10 w-10 rounded-xl bg-indigo-500/20 flex items-center justify-center">
          <MessageSquareIcon className="h-5 w-5 text-indigo-400 animate-pulse" />
        </div>
        <div className="flex flex-col items-center gap-2">
          <div className="h-3 w-32 skeleton rounded-full" />
          <div className="h-2 w-20 skeleton rounded-full" />
        </div>
      </div>
    </div>
  );
}

