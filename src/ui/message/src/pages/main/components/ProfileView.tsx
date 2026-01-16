import { useTheme } from "@/context/ThemeContext";
import Icon from "@/assets/icons";

export default function ProfileView() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  return (
    <>
      <div className={`h-14 px-6 flex items-center border-b shrink-0 ${isDark ? "border-slate-800/50" : "border-slate-200"}`}>
        <h2 className="theme-text-primary font-semibold">My Profile</h2>
      </div>
      <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
        <div className="max-w-2xl">
          <div className={`rounded-2xl overflow-hidden ${isDark ? "bg-slate-800/50" : "bg-slate-100"}`}>
            <div className="h-32 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
            <div className="px-6 pb-6">
              <div className="-mt-12 flex items-end gap-4 mb-6">
                <div className={`w-24 h-24 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-3xl font-bold border-4 ${
                  isDark ? "border-slate-800" : "border-slate-100"
                }`}>
                  U
                </div>
                <div className="pb-2">
                  <h3 className="text-xl font-bold theme-text-primary">Username</h3>
                  <p className="theme-text-muted">username#0001</p>
                </div>
              </div>
              <div className="space-y-4">
                <div>
                  <h4 className="text-xs font-semibold theme-text-muted uppercase tracking-wide mb-2">About Me</h4>
                  <p className="theme-text-secondary text-sm">
                    No bio set yet. Click edit to add something about yourself!
                  </p>
                </div>
                <div>
                  <h4 className="text-xs font-semibold theme-text-muted uppercase tracking-wide mb-2">Member Since</h4>
                  <p className="theme-text-secondary text-sm">January 2026</p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <h3 className="text-lg font-semibold theme-text-primary">Customization</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button className={`flex items-center gap-4 p-4 rounded-xl transition-colors text-left ${
                isDark ? "bg-slate-800/50 hover:bg-slate-800/70" : "bg-slate-100 hover:bg-slate-200"
              }`}>
                <div className="w-12 h-12 rounded-xl bg-indigo-500/20 flex items-center justify-center">
                  <Icon name="image" className="w-6 h-6 text-indigo-400" />
                </div>
                <div>
                  <p className="theme-text-primary font-medium">Change Avatar</p>
                  <p className="text-sm theme-text-muted">Upload a new profile picture</p>
                </div>
              </button>
              <button className={`flex items-center gap-4 p-4 rounded-xl transition-colors text-left ${
                isDark ? "bg-slate-800/50 hover:bg-slate-800/70" : "bg-slate-100 hover:bg-slate-200"
              }`}>
                <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center">
                  <Icon name="brush" className="w-6 h-6 text-purple-400" />
                </div>
                <div>
                  <p className="theme-text-primary font-medium">Edit Banner</p>
                  <p className="text-sm theme-text-muted">Customize your profile banner</p>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
