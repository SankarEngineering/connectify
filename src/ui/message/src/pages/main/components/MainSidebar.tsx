import type { NavItemId, Channel, DirectMessage } from "../types";
import { useTheme } from "@/context/ThemeContext";
import ChannelList from "./ChannelList";
import DirectMessageList from "./DirectMessageList";
import SettingsSidebar from "./SettingsSidebar";
import ProfileSidebar from "./ProfileSidebar";

interface MainSidebarProps {
  activeView: NavItemId;
  channels: Channel[];
  directMessages: DirectMessage[];
  selectedChannel: string | null;
  selectedDM: string | null;
  onChannelSelect: (id: string) => void;
  onDMSelect: (id: string) => void;
  settingsTab: string;
  onSettingsTabChange: (tab: string) => void;
}

export default function MainSidebar({
  activeView,
  channels,
  directMessages,
  selectedChannel,
  selectedDM,
  onChannelSelect,
  onDMSelect,
  settingsTab,
  onSettingsTabChange,
}: MainSidebarProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const renderContent = () => {
    switch (activeView) {
      case "chat":
        return (
          <div className="flex flex-col h-full">
            <div className={`p-4 border-b ${isDark ? "border-slate-700/50" : "border-slate-200"}`}>
              <h2 className="text-lg font-semibold theme-text-primary">Workspace</h2>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar">
              <ChannelList
                channels={channels}
                selectedId={selectedChannel}
                onSelect={onChannelSelect}
              />
              <DirectMessageList
                messages={directMessages}
                selectedId={selectedDM}
                onSelect={onDMSelect}
              />
            </div>
          </div>
        );
      case "settings":
        return (
          <SettingsSidebar
            activeTab={settingsTab}
            onTabChange={onSettingsTabChange}
          />
        );
      case "profile":
        return <ProfileSidebar />;
      default:
        return null;
    }
  };

  return (
    <div className={`w-60 h-full border-r flex flex-col transition-colors duration-200 ${
      isDark ? "bg-slate-900/95 border-slate-800/50" : "bg-slate-50 border-slate-200"
    }`}>
      {renderContent()}
    </div>
  );
}
