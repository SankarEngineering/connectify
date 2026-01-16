import appLogo from "@/assets/app.svg";
import WorkspaceOption from "./WorkspaceOption";

type WorkspaceView = "chooser" | "create" | "join" | "url";

interface WorkspaceChooserProps {
  onNavigate: (view: WorkspaceView) => void;
}

export default function WorkspaceChooser({ onNavigate }: WorkspaceChooserProps) {
  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 flex flex-col">
      {/* Decorative background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-violet-500/10 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-indigo-600/5 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-12">
        {/* Header */}
        <div className="text-center mb-12 animate-fade-in">
          <img
            src={appLogo}
            alt="Connectify"
            className="mx-auto h-20 w-20 mb-6 drop-shadow-2xl"
          />
          <h1 className="text-4xl font-bold text-white mb-3 tracking-tight">
            Welcome to Connectify
          </h1>
          <p className="text-lg text-indigo-200/70 max-w-md">
            Connect with your team in a workspace built for collaboration
          </p>
        </div>

        {/* Options Grid */}
        <div className="w-full max-w-2xl grid gap-4 md:grid-cols-1 lg:grid-cols-1">
          <WorkspaceOption
            icon={
              <svg
                className="w-7 h-7"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 4.5v15m7.5-7.5h-15"
                />
              </svg>
            }
            title="Create a new workspace"
            description="Start fresh with your own workspace for your team or project"
            onClick={() => onNavigate("create")}
            gradient="from-emerald-500 to-teal-600"
          />

          <WorkspaceOption
            icon={
              <svg
                className="w-7 h-7"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z"
                />
              </svg>
            }
            title="Join an existing workspace"
            description="Use an invite code to join a team that's already on Connectify"
            onClick={() => onNavigate("join")}
            gradient="from-violet-500 to-purple-600"
          />

          <WorkspaceOption
            icon={
              <svg
                className="w-7 h-7"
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
            }
            title="Open a workspace URL"
            description="Enter your workspace URL to sign in directly"
            onClick={() => onNavigate("url")}
            gradient="from-amber-500 to-orange-600"
          />
        </div>

        {/* Footer hint */}
        <p className="mt-12 text-sm text-slate-400 text-center">
          Need help?{" "}
          <a
            href="#"
            className="text-indigo-400 hover:text-indigo-300 underline underline-offset-2 transition-colors"
          >
            Contact support
          </a>
        </p>
      </div>
    </div>
  );
}

