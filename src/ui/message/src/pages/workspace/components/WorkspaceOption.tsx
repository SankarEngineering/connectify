interface WorkspaceOptionProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  onClick: () => void;
  gradient: string;
}

export default function WorkspaceOption({
  icon,
  title,
  description,
  onClick,
  gradient,
}: WorkspaceOptionProps) {
  return (
    <button
      onClick={onClick}
      className="group relative w-full text-left p-6 rounded-2xl 
        bg-white/5 backdrop-blur-sm border border-white/10
        hover:bg-white/10 hover:border-white/20
        transition-all duration-300 ease-out
        hover:scale-[1.02] hover:shadow-xl hover:shadow-indigo-500/10
        focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:ring-offset-2 focus:ring-offset-slate-900"
    >
      <div className="flex items-start gap-5">
        <div
          className={`flex-shrink-0 w-14 h-14 rounded-xl bg-gradient-to-br ${gradient} 
          flex items-center justify-center text-white shadow-lg
          group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300`}
        >
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-semibold text-white mb-1 group-hover:text-indigo-200 transition-colors">
            {title}
          </h3>
          <p className="text-sm text-slate-400 group-hover:text-slate-300 transition-colors">
            {description}
          </p>
        </div>
        <div className="flex-shrink-0 self-center">
          <svg
            className="w-5 h-5 text-slate-500 group-hover:text-indigo-400 group-hover:translate-x-1 transition-all duration-300"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9 5l7 7-7 7"
            />
          </svg>
        </div>
      </div>
    </button>
  );
}

