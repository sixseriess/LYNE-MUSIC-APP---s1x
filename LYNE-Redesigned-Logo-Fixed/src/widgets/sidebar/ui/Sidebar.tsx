import { memo } from "react";
import { SidebarNavItems } from "./SidebarNavItems";
import { SidebarSettingsButton } from "./SidebarSettingsButton";
import { cn } from "@/shared/lib";

export interface SidebarProps {
  searchOpen: boolean;
  onSearchToggle: () => void;
}

function Sidebar({ searchOpen, onSearchToggle }: SidebarProps) {
  return (
    <div
      className={cn(
        "h-full w-[58px] rounded-xl flex flex-col overflow-hidden border-none bg-bg-glass backdrop-blur-[20px]",
      )}
    >
      <div className="shrink-0 flex items-center justify-center pt-[11px] pb-[9px]">
        <span
          aria-label="LYNE"
          className="select-none text-[12px] font-black tracking-[-0.08em] text-text-primary"
        >
          LYNE
        </span>
      </div>

      <nav className="relative flex-1 min-h-0 flex flex-col items-center gap-[8px] pt-[2px]">
        <SidebarNavItems
          searchOpen={searchOpen}
          onSearchToggle={onSearchToggle}
        />
      </nav>

      <div className="shrink-0 flex flex-col items-center pt-[8px] pb-[8px]">
        <SidebarSettingsButton />
      </div>
    </div>
  );
}

export default memo(Sidebar);
