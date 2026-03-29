import { MessageSquareIcon, SearchIcon } from 'lucide-react';

interface EmptyStateProps {
  onOpenSearch: () => void;
}

export default function EmptyState({ onOpenSearch }: EmptyStateProps) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground animate-fade-in-up">
      <div className="h-20 w-20 rounded-3xl bg-muted/30 flex items-center justify-center mb-6">
        <MessageSquareIcon className="h-8 w-8 text-muted-foreground/40" />
      </div>
      <h2 className="text-lg font-semibold text-foreground mb-1.5 tracking-tight">Select a conversation</h2>
      <p className="text-sm text-muted-foreground/60 max-w-sm text-center">Choose a chat from the sidebar or start a new conversation with a team member</p>
      <button
        className="mt-6 flex items-center gap-2 px-4 py-2 rounded-full border border-border/50 text-sm text-muted-foreground hover:text-foreground hover:border-border hover:bg-muted/30 transition-all"
        onClick={onOpenSearch}
      >
        <SearchIcon className="h-3.5 w-3.5" />
        Search messages
        <kbd className="text-[10px] bg-muted px-1.5 py-0.5 rounded-md font-mono ml-1">⌘K</kbd>
      </button>
    </div>
  );
}

