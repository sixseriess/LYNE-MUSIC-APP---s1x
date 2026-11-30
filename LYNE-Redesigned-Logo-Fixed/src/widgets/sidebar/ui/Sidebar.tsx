import { memo } from "react";
import { Link } from "react-router-dom";
import { useAuthStore } from "@/features/auth/store/authStore";
import { UserAvatar } from "@/shared/ui/UserAvatar";
import { Tooltip } from "@/shared/ui";
import { SidebarNavItems } from "./SidebarNavItems";
import { SidebarLibrary } from "./SidebarLibrary";
import { SidebarSettingsButton } from "./SidebarSettingsButton";
import { cn } from "@/shared/lib";
import logo from "@/assets/lyne-wordmark.png";

export interface SidebarProps {
  searchOpen: boolean;
  onSearchToggle: () => void;
}

function Sidebar({ searchOpen, onSearchToggle }: SidebarProps) {
  const user = useAuthStore((state) => state.user);

  return (
    <div
      className={cn(
        "h-full w-[58px] rounded-xl flex flex-col overflow-hidden border-none bg-bg-glass backdrop-blur-[20px]",
      )}
    >
      <div className="shrink-0 flex items-center justify-center pt-[11px] pb-[9px]">
        <img
          src={logo}
          alt="LYNE"
          width={46}
          height={23}
          draggable={false}
          className="h-[23px] w-[46px] object-contain theme-logo select-none"
        />
      </div>

      <nav className="relative shrink-0 flex flex-col items-center gap-[8px] pt-[2px]">
        <SidebarNavItems
          searchOpen={searchOpen}
          onSearchToggle={onSearchToggle}
        />
      </nav>

      <SidebarLibrary />

      <div className="shrink-0 flex flex-col items-center gap-[8px] pt-[8px] pb-[8px]">
        <SidebarSettingsButton />
        {user?.username ? (
          <Tooltip content="Your profile" side="right" sideOffset={12}>
            <Link
              to={`/user/${encodeURIComponent(user.username)}`}
              aria-label="Your profile"
              className="rounded-full transition-transform duration-150 hover:scale-[1.04] active:scale-[0.96]"
            >
              <UserAvatar user={user} size={36} className="!rounded-full" />
            </Link>
          </Tooltip>
        ) : null}
      </div>
    </div>
  );
}

export default memo(Sidebar);
