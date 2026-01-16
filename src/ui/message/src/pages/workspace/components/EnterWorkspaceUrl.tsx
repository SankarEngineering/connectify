import { useState } from "react";
import BackButton from "./BackButton";
import FormContainer from "./FormContainer";
import RecentWorkspaceItem from "./RecentWorkspaceItem";

interface EnterWorkspaceUrlProps {
  onBack: () => void;
}

export default function EnterWorkspaceUrl({ onBack }: EnterWorkspaceUrlProps) {
  const [workspaceUrl, setWorkspaceUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      // TODO: Implement workspace URL navigation when available
      console.log("Navigating to workspace:", workspaceUrl);
      await new Promise((resolve) => setTimeout(resolve, 1000));
      setError("Workspace URL navigation feature is coming soon!");
    } catch (err) {
      console.error("Failed to navigate to workspace:", err);
      setError("Failed to find workspace. Please check the URL.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <FormContainer gradientFrom="bg-amber-500/10" gradientTo="bg-orange-500/10">
      <BackButton onClick={onBack} />

      <div className="text-center mb-10">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center mb-6 shadow-xl shadow-amber-500/25">
          <svg
            className="w-8 h-8 text-white"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244"
            />
          </svg>
        </div>
        <h2 className="text-3xl font-bold text-white mb-2">Open a workspace</h2>
        <p className="text-slate-400">Enter your workspace URL to sign in</p>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label
            htmlFor="workspace-url"
            className="block text-sm font-medium text-slate-300 mb-2"
          >
            Workspace URL
          </label>
          <div className="relative">
            <input
              id="workspace-url"
              type="text"
              value={workspaceUrl}
              onChange={(e) => setWorkspaceUrl(e.target.value.toLowerCase())}
              placeholder="your-workspace"
              className="w-full pl-4 pr-36 py-3 rounded-xl bg-white/5 border border-white/10 
                text-white placeholder:text-slate-500
                focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50
                transition-all duration-200"
              required
              disabled={isLoading}
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 text-sm">
              .connectify.com
            </span>
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full py-3 px-4 rounded-xl font-semibold text-white
            bg-gradient-to-r from-amber-500 to-orange-600
            hover:from-amber-600 hover:to-orange-700
            focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:ring-offset-2 focus:ring-offset-slate-900
            transform hover:scale-[1.02] active:scale-[0.98]
            transition-all duration-200 shadow-lg shadow-amber-500/25
            disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
        >
          {isLoading ? (
            <span className="flex items-center justify-center gap-2">
              <svg
                className="animate-spin h-5 w-5"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              Finding...
            </span>
          ) : (
            "Continue"
          )}
        </button>
      </form>

      <div className="mt-8 pt-8 border-t border-white/10">
        <p className="text-sm text-slate-400 text-center mb-4">
          Recent workspaces
        </p>
        <div className="space-y-2">
          <RecentWorkspaceItem name="Acme Corp" url="acme" />
          <RecentWorkspaceItem name="My Team" url="my-team" />
        </div>
      </div>
    </FormContainer>
  );
}

