import { useState, useEffect, useRef } from "react";
import { useTheme } from "@/context/ThemeContext";
import Icon from "@/assets/icons";

interface ChatViewProps {
  channelId: string | null;
  dmId: string | null;
}

export default function ChatView({ channelId, dmId }: ChatViewProps) {
  const [message, setMessage] = useState("");
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<string[]>([]);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const activeId = channelId || dmId;

  // Handle Command+K or Control+K to open search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setShowSearchModal(true);
        setSearchQuery("");
        setSearchResults([]);
      }
      // Close search modal on Escape
      if (e.key === "Escape" && showSearchModal) {
        setShowSearchModal(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showSearchModal]);

  // Focus search input when modal opens
  useEffect(() => {
    if (showSearchModal && searchInputRef.current) {
      setTimeout(() => searchInputRef.current?.focus(), 0);
    }
  }, [showSearchModal]);

  // Handle search query
  const handleSearch = (query: string) => {
    setSearchQuery(query);
    // Mock search results - replace with actual API call
    if (query.trim()) {
      const mockUsers = ["Alice Johnson", "Bob Smith", "Carol White", "David Brown", "Eve Davis"];
      const results = mockUsers.filter(user =>
        user.toLowerCase().includes(query.toLowerCase())
      );
      setSearchResults(results);
    } else {
      setSearchResults([]);
    }
  };

  const handleSelectUser = (user: string) => {
    // Handle user selection - navigate to DM or perform action
    console.log("Selected user:", user);
    setShowSearchModal(false);
  };

  if (!activeId) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <div className={`w-24 h-24 mx-auto mb-6 rounded-full flex items-center justify-center ${
            isDark ? "bg-slate-800/50" : "bg-slate-100"
          }`}>
            <Icon name="chat" className={`w-12 h-12 ${isDark ? "text-slate-600" : "text-slate-400"}`} strokeWidth={1} />
          </div>
          <h3 className="text-xl font-semibold theme-text-primary mb-2">Select a conversation</h3>
          <p className="theme-text-muted text-sm max-w-xs">
            Choose a channel or direct message from the sidebar to start chatting
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className={`h-14 px-4 flex items-center border-b shrink-0 ${isDark ? "border-slate-800/50" : "border-slate-200"}`}>
        <div className="flex items-center gap-2">
          {channelId ? (
            <>
              <Icon name="hash" className="w-6 h-6 theme-text-muted" />
              <h2 className="theme-text-primary font-semibold">{channelId}</h2>
            </>
          ) : (
            <>
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-sm font-medium">
                {dmId?.charAt(0).toUpperCase()}
              </div>
              <h2 className="theme-text-primary font-semibold">{dmId}</h2>
            </>
          )}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <button className={`p-2 rounded-md transition-colors ${
            isDark ? "text-slate-400 hover:text-white hover:bg-slate-800/50" : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
          }`}>
            <Icon name="search" className="w-5 h-5" />
          </button>
          <button className={`p-2 rounded-md transition-colors ${
            isDark ? "text-slate-400 hover:text-white hover:bg-slate-800/50" : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
          }`}>
            <Icon name="bell" className="w-5 h-5" />
          </button>
          <button className={`p-2 rounded-md transition-colors ${
            isDark ? "text-slate-400 hover:text-white hover:bg-slate-800/50" : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
          }`}>
            <Icon name="members" className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-4">
        <div className="flex flex-col justify-end min-h-full">
          <div className="text-center py-8">
            <div className={`w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center ${
              isDark ? "bg-slate-800/50" : "bg-slate-100"
            }`}>
              {channelId ? (
                <Icon name="hash" className={`w-8 h-8 ${isDark ? "text-slate-500" : "text-slate-400"}`} />
              ) : (
                <span className={`text-2xl ${isDark ? "text-slate-500" : "text-slate-400"}`}>{dmId?.charAt(0).toUpperCase()}</span>
              )}
            </div>
            <h3 className="text-xl font-bold theme-text-primary mb-1">
              {channelId ? `Welcome to #${channelId}` : `Chat with ${dmId}`}
            </h3>
            <p className="theme-text-muted text-sm">
              {channelId 
                ? "This is the start of the channel. Send a message to begin the conversation."
                : "This is the beginning of your conversation. Say hello!"}
            </p>
          </div>
        </div>
      </div>

      <div className="p-4 shrink-0">
        <div className={`flex items-center gap-2 rounded-xl px-4 py-2 ${
          isDark ? "bg-slate-800/70" : "bg-slate-100"
        }`}>
          <button className={`p-2 rounded-md transition-colors ${
            isDark ? "text-slate-400 hover:text-white" : "text-slate-500 hover:text-slate-900"
          }`}>
            <Icon name="plus" className="w-5 h-5" />
          </button>
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={`Message ${channelId ? `#${channelId}` : dmId}`}
            className={`flex-1 bg-transparent focus:outline-none text-sm ${
              isDark ? "text-white placeholder-slate-500" : "text-slate-900 placeholder-slate-400"
            }`}
          />
          <button className={`p-2 rounded-md transition-colors ${
            isDark ? "text-slate-400 hover:text-white" : "text-slate-500 hover:text-slate-900"
          }`}>
            <Icon name="emoji" className="w-5 h-5" />
          </button>
          <button className="p-2 rounded-md bg-indigo-500 text-white hover:bg-indigo-600 transition-colors">
            <Icon name="send" className="w-5 h-5" strokeWidth={2} />
          </button>
        </div>
      </div>

      {/* Search Modal */}
      <SearchModal
        isOpen={showSearchModal}
        onClose={() => setShowSearchModal(false)}
        searchQuery={searchQuery}
        onSearchChange={handleSearch}
        searchResults={searchResults}
        onSelectUser={handleSelectUser}
        searchInputRef={searchInputRef}
        isDark={isDark}
      />
    </>
  );
}

// Search Modal Component
function SearchModal({
  isOpen,
  onClose,
  searchQuery,
  onSearchChange,
  searchResults,
  onSelectUser,
  searchInputRef,
  isDark,
}: {
  isOpen: boolean;
  onClose: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  searchResults: string[];
  onSelectUser: (user: string) => void;
  searchInputRef: React.RefObject<HTMLInputElement>;
  isDark: boolean;
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
      />

      {/* Modal */}
      <div className={`relative w-full max-w-md rounded-lg shadow-2xl ${
        isDark ? "bg-slate-900" : "bg-white"
      }`}>
        {/* Search Input */}
        <div className={`flex items-center gap-3 px-4 py-3 border-b ${
          isDark ? "border-slate-800" : "border-slate-200"
        }`}>
          <Icon name="search" className={`w-5 h-5 ${isDark ? "text-slate-500" : "text-slate-400"}`} />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search users..."
            className={`flex-1 bg-transparent focus:outline-none text-sm ${
              isDark
                ? "text-white placeholder-slate-500"
                : "text-slate-900 placeholder-slate-400"
            }`}
          />
        </div>

        {/* Results */}
        <div className={`max-h-96 overflow-y-auto ${isDark ? "bg-slate-900" : "bg-white"}`}>
          {searchResults.length > 0 ? (
            <div className="py-2">
              {searchResults.map((user, index) => (
                <button
                  key={index}
                  onClick={() => onSelectUser(user)}
                  className={`w-full px-4 py-3 text-left text-sm transition-colors flex items-center gap-3 ${
                    isDark
                      ? "hover:bg-slate-800"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-xs font-medium">
                    {user.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <p className={isDark ? "text-white" : "text-slate-900"}>{user}</p>
                  </div>
                </button>
              ))}
            </div>
          ) : searchQuery ? (
            <div className="px-4 py-8 text-center">
              <p className={`text-sm ${isDark ? "text-slate-500" : "text-slate-400"}`}>
                No users found
              </p>
            </div>
          ) : (
            <div className="px-4 py-8 text-center">
              <p className={`text-sm ${isDark ? "text-slate-500" : "text-slate-400"}`}>
                Start typing to search users
              </p>
            </div>
          )}
        </div>

        {/* Footer Hint */}
        <div className={`px-4 py-2 border-t text-xs ${
          isDark
            ? "border-slate-800 text-slate-500"
            : "border-slate-200 text-slate-400"
        }`}>
          Press <kbd className="px-2 py-1 rounded bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-slate-100">Esc</kbd> to close
        </div>
      </div>
    </div>
  );
}
