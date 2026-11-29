import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import { api } from "@/shared/api";
import { useAuthStore } from "@/features/auth/store/authStore";
import { UserAvatar } from "@/shared/ui/UserAvatar";
import {
  clearLocalProfilePicture,
  setLocalProfilePicture,
  useLocalProfilePicture,
} from "@/shared/utils/localImageOverrides";
import { imageFileToDataUrl } from "@/shared/utils/imageFile";

export function ProfileTab() {
  const user = useAuthStore((state) => state.user);
  const accountId = user?.id ?? null;
  const localAvatarUrl = useLocalProfilePicture(accountId);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [following, setFollowing] = useState<any[]>([]);
  const [followers, setFollowers] = useState<any[]>([]);
  const [socialLoading, setSocialLoading] = useState(false);
  const [socialError, setSocialError] = useState<string | null>(null);

  const refreshSocialLists = useCallback(async () => {
    if (!accountId) return;
    setSocialLoading(true);
    setSocialError(null);
    try {
      const lookup = user?.username || accountId;
      const [nextFollowing, nextFollowers] = await Promise.all([
        api.getUserFollowing(lookup),
        api.getUserFollowers(lookup),
      ]);
      setFollowing(nextFollowing ?? []);
      setFollowers(nextFollowers ?? []);
    } catch {
      setSocialError("Could not load your people right now. Try again in a moment.");
    } finally {
      setSocialLoading(false);
    }
  }, [accountId, user?.username]);

  useEffect(() => {
    void refreshSocialLists();
  }, [refreshSocialLists]);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;

    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const image = await imageFileToDataUrl(file, 512);
      setLocalProfilePicture(accountId, image);
      setMessage("Your picture has been saved on this device.");
    } catch {
      setError("Couldn't save that picture. Choose a supported image under 15 MB.");
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = () => {
    clearLocalProfilePicture(accountId);
    setError(null);
    setMessage("Your custom picture has been removed.");
  };

  return (
    <div className="flex flex-col gap-[18px]">
      <section className="overflow-hidden rounded-[16px] border border-border-alpha-8 bg-bg-elevated">
        <div className="flex items-center gap-[16px] border-b border-border-alpha-8 p-[18px]">
          <UserAvatar user={user} size={68} className="!rounded-full" />
          <div className="min-w-0">
            <div className="truncate text-[15px] font-[650] text-text-primary">
              {user?.displayName || user?.username || "Your LYNE account"}
            </div>
            <div className="mt-[4px] text-[12px] text-text-tertiary">
              {user?.username ? `@${user.username}` : user?.email || "Profile picture"}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-[12px] p-[18px]">
          <div className="flex flex-col gap-[5px]">
            <h3 className="m-0 text-[14px] font-[650] text-text-primary">Account picture</h3>
            <p className="m-0 text-[12px] leading-[18px] text-text-tertiary">
              Choose an image from your device. LYNE saves it locally and uses it anywhere your account avatar appears. It does not sync to other devices and may be lost if app data is removed or LYNE is reinstalled.
            </p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
            className="hidden"
            onChange={(event) => void handleFileChange(event)}
          />

          {error && <p role="alert" className="m-0 text-[12px] text-red-400">{error}</p>}
          {message && <p role="status" className="m-0 text-[12px] text-emerald-400">{message}</p>}

          <div className="flex flex-wrap items-center gap-[9px]">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={saving}
              className="inline-flex h-[38px] items-center justify-center rounded-[10px] bg-[#a78bfa] px-[15px] text-[12px] font-[700] text-[#171326] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Saving..." : localAvatarUrl ? "Change picture" : "Choose picture"}
            </button>
            <button
              type="button"
              onClick={handleRemove}
              disabled={saving || !localAvatarUrl}
              className="inline-flex h-[38px] items-center justify-center rounded-[10px] border border-border-alpha-12 bg-transparent px-[14px] text-[12px] font-[600] text-text-secondary transition-colors hover:bg-bg-surface disabled:cursor-not-allowed disabled:opacity-50"
            >
              Remove picture
            </button>
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-[16px] border border-border-alpha-8 bg-bg-elevated">
        <div className="flex items-center justify-between gap-3 border-b border-border-alpha-8 px-[18px] py-[15px]">
          <div>
            <h3 className="m-0 text-[14px] font-[650] text-text-primary">Your people</h3>
            <p className="m-0 mt-1 text-[12px] text-text-tertiary">People you follow and people following you</p>
          </div>
          <button type="button" onClick={() => void refreshSocialLists()} disabled={socialLoading || !accountId} className="rounded-[9px] border border-border-alpha-12 px-3 py-2 text-[11px] font-semibold text-text-secondary hover:bg-bg-surface disabled:opacity-50">{socialLoading ? "Loading..." : "Refresh"}</button>
        </div>
        {socialError && <p role="alert" className="m-0 px-[18px] pt-3 text-[12px] text-red-400">{socialError}</p>}
        <div className="grid grid-cols-2 divide-x divide-border-alpha-8">
          <div className="p-[16px]">
            <p className="m-0 mb-3 text-[12px] font-semibold text-text-secondary">Following <span className="text-text-tertiary">{following.length}</span></p>
            {following.length ? <div className="flex flex-col gap-2">{following.slice(0, 8).map((person) => <div key={person.id} className="flex min-w-0 items-center gap-2"><img src={person.avatarUrl || ""} alt="" className="h-7 w-7 shrink-0 rounded-full bg-bg-surface object-cover" /><span className="truncate text-[12px] text-text-primary">{person.displayName || person.username || "LYNE user"}</span></div>)}</div> : <p className="m-0 text-[11px] text-text-tertiary">You're not following anyone yet.</p>}
          </div>
          <div className="p-[16px]">
            <p className="m-0 mb-3 text-[12px] font-semibold text-text-secondary">Followers <span className="text-text-tertiary">{followers.length}</span></p>
            {followers.length ? <div className="flex flex-col gap-2">{followers.slice(0, 8).map((person) => <div key={person.id} className="flex min-w-0 items-center gap-2"><img src={person.avatarUrl || ""} alt="" className="h-7 w-7 shrink-0 rounded-full bg-bg-surface object-cover" /><span className="truncate text-[12px] text-text-primary">{person.displayName || person.username || "LYNE user"}</span></div>)}</div> : <p className="m-0 text-[11px] text-text-tertiary">No followers to show yet.</p>}
          </div>
        </div>
      </section>
    </div>
  );
}
