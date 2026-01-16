import type { NavItemId } from "../types";
import { useTheme } from "@/context/ThemeContext";
import ChatView from "./ChatView";
import SettingsView from "./SettingsView";
import ProfileView from "./ProfileView";

interface ChatAreaProps {
  activeView: NavItemId;
  selectedChannel: string | null;
  selectedDM: string | null;
  settingsTab: string;
}

export default function ChatArea({ activeView, selectedChannel, selectedDM, settingsTab }: ChatAreaProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const renderContent = () => {
    switch (activeView) {
      case "chat":
        return <ChatView channelId={selectedChannel} dmId={selectedDM} />;
      case "settings":
        return <SettingsView activeTab={settingsTab} />;
      case "profile":
        return <ProfileView />;
      default:
        return null;
    }
  };

  return (
    <div className={`flex-1 h-full flex flex-col transition-colors duration-200 ${
      isDark ? "bg-slate-900/70" : "bg-white"
    }`}>
      {renderContent()}
    </div>
  );
}
