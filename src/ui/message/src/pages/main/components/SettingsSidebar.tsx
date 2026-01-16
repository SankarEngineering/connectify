import { useUser } from "@/context/UserContext";
import { useTheme } from "@/context/ThemeContext";
import Icon, { type IconName } from "@/assets/icons";

interface SettingsSidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const settingsTabs: { id: string; label: string; icon: IconName }[] = [
  { id: "account", label: "My Account", icon: "user" },
  { id: "privacy", label: "Privacy & Safety", icon: "shield" },
  { id: "notifications", label: "Notifications", icon: "bell" },
  { id: "appearance", label: "Appearance", icon: "palette" },
  { id: "language", label: "Language", icon: "globe" },
];

const adminTab = { id: "admin", label: "User Management", icon: "admin" as IconName };

export default function SettingsSidebar({ activeTab, onTabChange }: SettingsSidebarProps) {
  const { isAdmin } = useUser();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const tabs = isAdmin ? [...settingsTabs, adminTab] : settingsTabs;

  return (
    <div className="flex flex-col h-full">
      <div className={`p-4 border-b ${isDark ? "border-slate-700/50" : "border-slate-200"}`}>
        <h2 className="text-lg font-semibold theme-text-primary">Settings</h2>
      </div>
      <div className="flex-1 overflow-y-auto custom-scrollbar p-2">
        <div className="space-y-0.5">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`
                w-full flex items-center gap-3 px-3 py-2 rounded-md
                transition-colors duration-150
                ${activeTab === tab.id
                  ? isDark ? "bg-slate-700/70 text-white" : "bg-indigo-100 text-indigo-900"
                  : isDark ? "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }
                ${tab.id === "admin" ? `mt-2 pt-2 border-t ${isDark ? "border-slate-700/50" : "border-slate-200"}` : ""}
              `}
            >
              <Icon name={tab.icon} className="w-5 h-5" />
              <span className="text-sm">{tab.label}</span>
              {tab.id === "admin" && (
                <span className="ml-auto text-xs px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400">
                  Admin
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
