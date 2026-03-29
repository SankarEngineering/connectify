import { type RefObject } from 'react';
import { type SearchResultItem } from '@/services/api';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { SearchIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getInitials, formatTime } from './chat-utils';

interface SearchModalProps {
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  searchResults: SearchResultItem[];
  searchLoading: boolean;
  searchTotalCount: number;
  searchInputRef: RefObject<HTMLInputElement | null>;
  onResultClick: (result: SearchResultItem) => void;
  onClose: () => void;
}

export default function SearchModal({
  searchQuery, onSearchQueryChange, searchResults, searchLoading,
  searchTotalCount, searchInputRef, onResultClick, onClose,
}: SearchModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] animate-fade-in">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={() => { onClose(); }}
      />
      <div className="relative w-full max-w-xl mx-4 bg-card border border-border/50 rounded-2xl shadow-2xl overflow-hidden animate-scale-in">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border/50">
          <SearchIcon className="h-4 w-4 text-muted-foreground/50 flex-shrink-0" />
          <Input
            ref={searchInputRef}
            type="text"
            placeholder="Search messages..."
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            className="pl-10 flex-1 border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 text-sm h-8 p-0"
          />
          {searchLoading && <div className="h-4 w-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />}
          <kbd className="text-[10px] text-muted-foreground/50 bg-muted px-1.5 py-0.5 rounded font-mono">ESC</kbd>
        </div>

        <div className="max-h-[45vh] overflow-y-auto custom-scrollbar">
          {searchQuery.trim() === '' ? (
            <div className="p-10 text-center text-muted-foreground">
              <div className="h-12 w-12 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto mb-4">
                <SearchIcon className="h-5 w-5 text-muted-foreground/40" />
              </div>
              <p className="text-sm">Search messages across this workspace</p>
            </div>
          ) : searchResults.length === 0 && !searchLoading ? (
            <div className="p-10 text-center text-muted-foreground">
              <p className="text-sm">No results for "<span className="text-foreground font-medium">{searchQuery}</span>"</p>
            </div>
          ) : (
            <div>
              {searchResults.map((result, i) => (
                <button
                  key={result.id}
                  onClick={() => onResultClick(result)}
                  className={cn("w-full px-4 py-3 text-left hover:bg-muted/30 transition-colors", i > 0 && "border-t border-border/30")}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <Avatar className="h-5 w-5">
                      <AvatarFallback className="text-[9px] bg-muted font-medium">{getInitials(result.senderName)}</AvatarFallback>
                    </Avatar>
                    <span className="font-medium text-[12px]">{result.senderName}</span>
                    <span className="text-[11px] text-muted-foreground/50">in</span>
                    <span className="text-[12px] text-indigo-400 font-medium">
                      {result.channelType === 'DM' ? result.channelName : `#${result.channelName}`}
                    </span>
                    <span className="text-[11px] text-muted-foreground/40 ml-auto">{formatTime(result.sentAt)}</span>
                  </div>
                  <p className="text-[12px] text-muted-foreground/70 line-clamp-2 leading-relaxed" dangerouslySetInnerHTML={{ __html: result.highlightedContent }} />
                </button>
              ))}
            </div>
          )}
        </div>

        {searchTotalCount > 0 && (
          <div className="px-4 py-2.5 border-t border-border/30 text-center text-[11px] text-muted-foreground/50">
            {searchTotalCount} result{searchTotalCount !== 1 ? 's' : ''}
          </div>
        )}
      </div>
    </div>
  );
}

