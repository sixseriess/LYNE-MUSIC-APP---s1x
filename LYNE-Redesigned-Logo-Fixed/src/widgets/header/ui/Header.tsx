import { forwardRef, memo } from "react";
import WindowControls from "@/features/navigation/ui/WindowControls";
import { useWindowState } from "@/features/navigation";
import { cn } from "@/shared/lib";
import { HistoryNavIsland } from "./HistoryNavIsland";

export interface HeaderProps {
  searchOpen?: boolean;
  onSearchToggle?: () => void;
  className?: string;
}

export const Header = forwardRef<HTMLElement, HeaderProps>(function Header(
  { className },
  ref,
) {
  const usesNativeControls = window.linerElectron?.platform === "darwin";
  useWindowState();

  return (
    <header
      ref={ref}
      data-lyne-header
      data-window-drag
      className={cn(
        "relative z-45 w-full shrink-0 select-none bg-transparent h-[28px] flex items-center justify-between",
        className,
      )}
    >
      <HistoryNavIsland className="ml-[8px] gap-[8px]" />

      <div className="flex items-center gap-[8px] mr-[6px] shrink-0">
        {!usesNativeControls && (
          <div
            data-no-window-drag
            data-window-controls
            data-no-tooltip="true"
            className="flex items-center gap-[10px] shrink-0 select-none pointer-events-auto"
          >
            <WindowControls bare />
          </div>
        )}
      </div>
    </header>
  );
});

export default memo(Header);
