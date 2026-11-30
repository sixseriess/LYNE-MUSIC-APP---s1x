import { memo } from "react";
import { Link } from "react-router-dom";
import { useAuthStore } from "@/features/auth/store/authStore";
import { UserAvatar } from "@/shared/ui/UserAvatar";
import { Tooltip } from "@/shared/ui";
import { SidebarNavItems } from "./SidebarNavItems";
import { SidebarLibrary } from "./SidebarLibrary";
import { SidebarSettingsButton } from "./SidebarSettingsButton";
import logo from "@/assets/lyne-wordmark.png";

export interface SidebarProps {
  searchOpen: boolean;
  onSearchToggle: () => void;
}

function Sidebar({ searchOpen, onSearchToggle }: SidebarProps) {
  const user = useAuthStore((state) => state.user);

  return (
    <div className="h-full w-[56px] flex flex-col items-center gap-[6px]">
      <div className="w-full min-h-0 flex flex-col">
        <nav className="shrink-0 flex flex-col items-center gap-[8px] pt-[11px] pb-[14px]">
          <Link
            to="/"
            title="LYNE"
            draggable={false}
            className="mb-[9px] flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
          >
            <img
              src={logo}
              alt="LYNE"
              width={34}
              height={26}
              draggable={false}
              className="h-[26px] w-auto max-w-[38px] object-contain select-none"
            />
          </Link>
          <SidebarNavItems
            searchOpen={searchOpen}
            onSearchToggle={onSearchToggle}
          />
          <SidebarSettingsButton />
        </nav>

        <SidebarLibrary />
      </div>

      <div className="mt-auto shrink-0 flex flex-col items-center pb-[6px]">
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
