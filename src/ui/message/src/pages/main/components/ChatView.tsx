import { useState } from "react";
import { useTheme } from "@/context/ThemeContext";
import Icon from "@/assets/icons";

interface ChatViewProps {
  channelId: string | null;
  dmId: string | null;
}

export default function ChatView({ channelId, dmId }: ChatViewProps) {
  const [message, setMessage] = useState("");
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const activeId = channelId || dmId;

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
    </>
  );
}
