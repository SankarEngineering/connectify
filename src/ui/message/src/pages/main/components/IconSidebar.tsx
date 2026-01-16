import type { NavItem } from "../types";
import { useTheme } from "@/context/ThemeContext";

interface IconSidebarProps {
  items: NavItem[];
  activeItem: string;
  onItemClick: (id: string) => void;
}

export default function IconSidebar({ items, activeItem, onItemClick }: IconSidebarProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  return (
    <div className={`w-[72px] h-full flex flex-col items-center py-4 gap-2 border-r transition-colors duration-200 ${
      isDark ? "bg-slate-950 border-slate-800/50" : "bg-slate-100 border-slate-200"
    }`}>
      {items.map((item, index) => (
        <div key={item.id}>
          {index > 0 && index === items.length - 2 && (
            <div className={`w-8 h-px my-2 ${isDark ? "bg-slate-700/50" : "bg-slate-300"}`} />
          )}
          <button
            onClick={() => onItemClick(item.id)}
            className={`
              group relative w-12 h-12 rounded-2xl flex items-center justify-center
              transition-all duration-200 ease-out
              ${activeItem === item.id 
                ? "bg-indigo-500 rounded-xl text-white" 
                : isDark 
                  ? "bg-slate-800/60 hover:bg-indigo-500/80 hover:rounded-xl text-slate-400 hover:text-white"
                  : "bg-slate-200 hover:bg-indigo-500/80 hover:rounded-xl text-slate-500 hover:text-white"
              }
            `}
          >
            {item.icon}
            <div className={`
              absolute left-0 w-1 rounded-r-full transition-all duration-200
              ${isDark ? "bg-white" : "bg-indigo-500"}
              ${activeItem === item.id ? "h-10 -translate-x-[22px]" : "h-0 -translate-x-[22px] group-hover:h-5"}
            `} />
            <div className={`
              absolute left-16 px-3 py-2 rounded-md text-sm font-medium
              opacity-0 invisible group-hover:opacity-100 group-hover:visible
              transition-all duration-150 whitespace-nowrap z-50 shadow-xl
              ${isDark ? "bg-slate-900 text-white" : "bg-white text-slate-900 border border-slate-200"}
            `}>
              {item.label}
            </div>
          </button>
        </div>
      ))}
    </div>
  );
}
