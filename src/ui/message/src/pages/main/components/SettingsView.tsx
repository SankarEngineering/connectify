import AdminView from "./AdminView";
import { useTheme } from "@/context/ThemeContext";
import Icon from "@/assets/icons";

interface SettingsViewProps {
  activeTab: string;
}

export default function SettingsView({ activeTab }: SettingsViewProps) {
  const { theme, setTheme } = useTheme();

  if (activeTab === "admin") {
    return <AdminView />;
  }

  const renderContent = () => {
    switch (activeTab) {
      case "account":
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold theme-text-primary mb-4">Account Information</h3>
              <div className="theme-bg-tertiary/50 rounded-xl p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm theme-text-muted">Username</p>
                    <p className="theme-text-primary">username#0001</p>
                  </div>
                  <button className="px-3 py-1.5 text-sm theme-bg-tertiary hover:opacity-80 theme-text-primary rounded-md transition-colors">
                    Edit
                  </button>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm theme-text-muted">Email</p>
                    <p className="theme-text-primary">user@email.com</p>
                  </div>
                  <button className="px-3 py-1.5 text-sm theme-bg-tertiary hover:opacity-80 theme-text-primary rounded-md transition-colors">
                    Edit
                  </button>
                </div>
              </div>
            </div>
            <div>
              <h3 className="text-lg font-semibold theme-text-primary mb-4">Password & Authentication</h3>
              <button className="px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg transition-colors">
                Change Password
              </button>
            </div>
            <div className="pt-4 border-t theme-border">
              <h3 className="text-lg font-semibold text-red-400 mb-4">Danger Zone</h3>
              <button className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30 rounded-lg transition-colors">
                Delete Account
              </button>
            </div>
          </div>
        );
      case "privacy":
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold theme-text-primary mb-4">Privacy & Safety</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between theme-bg-tertiary/50 rounded-xl p-4">
                <div>
                  <p className="theme-text-primary font-medium">Direct Messages</p>
                  <p className="text-sm theme-text-muted">Allow direct messages from server members</p>
                </div>
                <button className="w-12 h-6 rounded-full bg-indigo-500 relative transition-colors">
                  <span className="absolute right-1 top-1 w-4 h-4 rounded-full bg-white transition-transform" />
                </button>
              </div>
              <div className="flex items-center justify-between theme-bg-tertiary/50 rounded-xl p-4">
                <div>
                  <p className="theme-text-primary font-medium">Read Receipts</p>
                  <p className="text-sm theme-text-muted">Show when you've read messages</p>
                </div>
                <button className="w-12 h-6 rounded-full theme-bg-tertiary relative transition-colors">
                  <span className="absolute left-1 top-1 w-4 h-4 rounded-full bg-white transition-transform" />
                </button>
              </div>
            </div>
          </div>
        );
      case "notifications":
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold theme-text-primary mb-4">Notifications</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between theme-bg-tertiary/50 rounded-xl p-4">
                <div>
                  <p className="theme-text-primary font-medium">Desktop Notifications</p>
                  <p className="text-sm theme-text-muted">Show notifications on your desktop</p>
                </div>
                <button className="w-12 h-6 rounded-full bg-indigo-500 relative transition-colors">
                  <span className="absolute right-1 top-1 w-4 h-4 rounded-full bg-white transition-transform" />
                </button>
              </div>
              <div className="flex items-center justify-between theme-bg-tertiary/50 rounded-xl p-4">
                <div>
                  <p className="theme-text-primary font-medium">Sound</p>
                  <p className="text-sm theme-text-muted">Play sound for notifications</p>
                </div>
                <button className="w-12 h-6 rounded-full bg-indigo-500 relative transition-colors">
                  <span className="absolute right-1 top-1 w-4 h-4 rounded-full bg-white transition-transform" />
                </button>
              </div>
            </div>
          </div>
        );
      case "appearance":
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold theme-text-primary mb-4">Appearance</h3>
            <div className="space-y-4">
              <div>
                <p className="theme-text-primary font-medium mb-3">Theme</p>
                <div className="grid grid-cols-3 gap-3">
                  <button
                    onClick={() => setTheme("dark")}
                    className={`p-4 rounded-xl theme-bg-tertiary/50 border-2 text-center transition-all ${
                      theme === "dark" ? "border-indigo-500" : "border-transparent hover:border-slate-600"
                    }`}
                  >
                    <div className="w-10 h-10 mx-auto mb-2 rounded-full bg-slate-900 border-2 border-slate-700 flex items-center justify-center">
                      <Icon name="chat" className="w-5 h-5 text-slate-400" />
                    </div>
                    <span className={`text-sm ${theme === "dark" ? "theme-text-primary font-medium" : "theme-text-muted"}`}>
                      Dark
                    </span>
                    {theme === "dark" && (
                      <div className="mt-2">
                        <Icon name="check-circle" className="w-5 h-5 mx-auto text-indigo-500" />
                      </div>
                    )}
                  </button>
                  <button
                    onClick={() => setTheme("light")}
                    className={`p-4 rounded-xl theme-bg-tertiary/50 border-2 text-center transition-all ${
                      theme === "light" ? "border-indigo-500" : "border-transparent hover:border-slate-600"
                    }`}
                  >
                    <div className="w-10 h-10 mx-auto mb-2 rounded-full bg-white border-2 border-slate-200 flex items-center justify-center">
                      <Icon name="chat" className="w-5 h-5 text-slate-600" />
                    </div>
                    <span className={`text-sm ${theme === "light" ? "theme-text-primary font-medium" : "theme-text-muted"}`}>
                      Light
                    </span>
                    {theme === "light" && (
                      <div className="mt-2">
                        <Icon name="check-circle" className="w-5 h-5 mx-auto text-indigo-500" />
                      </div>
                    )}
                  </button>
                  <button
                    onClick={() => setTheme("system")}
                    className={`p-4 rounded-xl theme-bg-tertiary/50 border-2 text-center transition-all ${
                      theme === "system" ? "border-indigo-500" : "border-transparent hover:border-slate-600"
                    }`}
                  >
                    <div className="w-10 h-10 mx-auto mb-2 rounded-full bg-gradient-to-br from-white to-slate-900 border-2 border-slate-400 flex items-center justify-center">
                      <Icon name="settings" className="w-5 h-5 text-slate-500" />
                    </div>
                    <span className={`text-sm ${theme === "system" ? "theme-text-primary font-medium" : "theme-text-muted"}`}>
                      System
                    </span>
                    {theme === "system" && (
                      <div className="mt-2">
                        <Icon name="check-circle" className="w-5 h-5 mx-auto text-indigo-500" />
                      </div>
                    )}
                  </button>
                </div>
                <p className="mt-4 text-sm theme-text-muted">
                  {theme === "system" 
                    ? "Automatically switches between light and dark themes based on your system preferences."
                    : `Currently using ${theme} theme.`}
                </p>
              </div>
            </div>
          </div>
        );
      case "language":
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold theme-text-primary mb-4">Language</h3>
            <div className="theme-bg-tertiary/50 rounded-xl p-4">
              <select className="w-full theme-bg-tertiary theme-text-primary rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500">
                <option>English (US)</option>
                <option>English (UK)</option>
                <option>Español</option>
                <option>Français</option>
                <option>Deutsch</option>
                <option>日本語</option>
              </select>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <>
      <div className="h-14 px-6 flex items-center border-b theme-border shrink-0">
        <h2 className="theme-text-primary font-semibold capitalize">{activeTab.replace("-", " ")}</h2>
      </div>
      <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
        {renderContent()}
      </div>
    </>
  );
}
