interface RecentWorkspaceItemProps {
  name: string;
  url: string;
  onClick?: () => void;
}

export default function RecentWorkspaceItem({
  name,
  url,
  onClick,
}: RecentWorkspaceItemProps) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 p-3 rounded-lg 
        bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/10
        transition-all duration-200 group"
    >
      <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-semibold text-sm">
        {name.charAt(0)}
      </div>
      <div className="flex-1 text-left">
        <p className="text-sm font-medium text-white group-hover:text-indigo-200 transition-colors">
          {name}
        </p>
        <p className="text-xs text-slate-500">{url}.connectify.com</p>
      </div>
      <svg
        className="w-4 h-4 text-slate-500 group-hover:text-indigo-400 group-hover:translate-x-0.5 transition-all"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
      </svg>
    </button>
  );
}

