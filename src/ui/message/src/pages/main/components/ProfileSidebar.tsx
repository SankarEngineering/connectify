import { useTheme } from "@/context/ThemeContext";
import Icon from "@/assets/icons";

export default function ProfileSidebar() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  return (
    <div className="flex flex-col h-full">
      <div className={`p-4 border-b ${isDark ? "border-slate-700/50" : "border-slate-200"}`}>
        <h2 className="text-lg font-semibold theme-text-primary">Profile</h2>
      </div>
      <div className="flex-1 overflow-y-auto custom-scrollbar p-4">
        <div className="flex flex-col items-center pt-4">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-2xl font-bold mb-4">
            U
          </div>
          <h3 className="theme-text-primary font-semibold text-lg mb-1">Username</h3>
          <p className="theme-text-muted text-sm">user@email.com</p>
        </div>
        <div className="mt-8 space-y-2">
          <button className={`w-full flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
            isDark ? "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          }`}>
            <Icon name="edit" className="w-5 h-5" />
            <span className="text-sm">Edit Profile</span>
          </button>
          <button className={`w-full flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
            isDark ? "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          }`}>
            <Icon name="verify" className="w-5 h-5" />
            <span className="text-sm">Verify Account</span>
          </button>
          <button className={`w-full flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
            isDark ? "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          }`}>
            <Icon name="key" className="w-5 h-5" />
            <span className="text-sm">Change Password</span>
          </button>
        </div>
      </div>
    </div>
  );
}
