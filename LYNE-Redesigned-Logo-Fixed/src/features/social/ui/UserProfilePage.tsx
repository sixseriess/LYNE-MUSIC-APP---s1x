import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeftLine, Music2Fill, PlaylistFill, User2Fill } from "@mingcute/react";
import { api } from "@/shared/api";
import type { UserProfile } from "@/shared/contracts/users";
import type { ApiUserPlaylist } from "@/shared/contracts/playlists";
import { collectionPath, collectionPreviewState } from "@/features/collection/lib/collectionPreview";
import { socialMediaUrl, socialRequest } from "@/shared/api/socialApi";

export default function UserProfilePage() {
  const { username = "" } = useParams<{ username: string }>();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [playlists, setPlaylists] = useState<ApiUserPlaylist[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [connectionsTab, setConnectionsTab] = useState<"followers" | "following" | null>(null);
  const [connections, setConnections] = useState<UserProfile[]>([]);
  const [connectionsLoading, setConnectionsLoading] = useState(false);
  const [socialPins, setSocialPins] = useState<Array<{targetType:"user"|"playlist";targetId:string;position:number;pinnedUsername?:string;pinnedAvatar?:string}>>([]);

  const load = useCallback(async () => {
    if (!username) return;
    setLoading(true);
    setError(null);
    try {
      const user = await api.getUserProfile(username);
      setProfile(user);
      try {
        const pinData = await socialRequest<{pins:Array<{targetType:"user"|"playlist";targetId:string;position:number;pinnedUsername?:string}>}>(`/v1/social/profiles/${encodeURIComponent(username)}/pins`);
        setSocialPins(pinData.pins);
      } catch { setSocialPins([]); }
      try {
        const collection = await api.getUserPlaylists(username);
        setPlaylists((collection?.items ?? []).filter((item) => item.isPublic));
      } catch {
        setPlaylists([]);
      }
    } catch {
      setError("This profile couldn't be loaded right now.");
      setProfile(null);
      setPlaylists([]);
      setSocialPins([]);
    } finally {
      setLoading(false);
    }
  }, [username]);

  useEffect(() => { void load(); }, [load]);

  const openConnections = async (tab: "followers" | "following") => {
    if (connectionsTab === tab) {
      setConnectionsTab(null);
      return;
    }
    setConnectionsTab(tab);
    setConnectionsLoading(true);
    try {
      const people = tab === "followers"
        ? await api.getUserFollowers(username)
        : await api.getUserFollowing(username);
      setConnections(people);
    } catch {
      setConnections([]);
      setError("Couldn't load " + tab + ". Please try again.");
    } finally {
      setConnectionsLoading(false);
    }
  };

  const toggleFollow = async () => {
    if (!profile || busy) return;
    setBusy(true);
    try {
      if (profile.isFollowing) {
        await api.unfollowUser(profile.username || profile.id);
        setProfile((current) => current ? { ...current, isFollowing: false, followersCount: Math.max(0, current.followersCount - 1) } : current);
      } else {
        await api.followUser(profile.username || profile.id);
        setProfile((current) => current ? { ...current, isFollowing: true, followersCount: current.followersCount + 1 } : current);
      }
    } catch {
      setError("Couldn't update your follow status. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="flex h-full items-center justify-center text-[13px] text-text-tertiary">Loading profile...</div>;
  if (error && !profile) return <div className="flex h-full flex-col items-center justify-center gap-3 text-center"><p className="m-0 text-[14px] text-text-secondary">{error}</p><button onClick={() => void load()} className="rounded-full border border-border-primary px-4 py-2 text-[12px] text-text-primary hover:bg-bg-glass">Try again</button></div>;
  if (!profile) return null;

  const displayName = profile.displayName || profile.username || "LYNE user";
  return (
    <div className="h-full w-full overflow-y-auto px-7 pb-10 pt-5">
      <button type="button" onClick={() => navigate(-1)} className="mb-6 inline-flex items-center gap-2 rounded-full border border-border-primary/70 bg-bg-glass px-3.5 py-2 text-[12px] text-text-secondary backdrop-blur-xl transition-colors hover:text-text-primary">
        <ArrowLeftLine size={15} /> Back
      </button>
      <section className="relative overflow-hidden rounded-[22px] border border-border-primary/70 bg-bg-glass p-7 shadow-[0_20px_70px_rgba(0,0,0,0.12)] backdrop-blur-2xl">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_15%_0%,color-mix(in_srgb,var(--accent-primary)_14%,transparent),transparent_58%)]" />
        <div className="relative flex flex-wrap items-center gap-5">
          {profile.avatarUrl ? <img src={profile.avatarUrl} alt="" className="h-24 w-24 shrink-0 rounded-full border border-white/10 object-cover shadow-xl" /> : <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-bg-elevated text-text-tertiary"><User2Fill size={36} /></div>}
          <div className="min-w-0 flex-1">
            <h1 className="m-0 truncate text-[27px] font-semibold tracking-tight text-text-primary">{displayName}</h1>
            <p className="mb-0 mt-1 text-[13px] text-text-tertiary">@{profile.username || "user"}</p>
            {profile.bio && <p className="mb-0 mt-3 max-w-[680px] whitespace-pre-wrap text-[13px] leading-6 text-text-secondary">{profile.bio}</p>}
            <div className="mt-4 flex flex-wrap items-center gap-4 text-[12px] text-text-secondary">
              <button type="button" onClick={() => void openConnections("followers")} className="rounded-md text-left text-text-secondary transition-colors hover:text-text-primary"><strong className="text-text-primary">{profile.followersCount.toLocaleString()}</strong> followers</button>
              <button type="button" onClick={() => void openConnections("following")} className="rounded-md text-left text-text-secondary transition-colors hover:text-text-primary"><strong className="text-text-primary">{profile.followingCount.toLocaleString()}</strong> following</button>
              <span><strong className="text-text-primary">{playlists.length}</strong> public playlists</span>
            </div>
          </div>
          <button type="button" onClick={() => void toggleFollow()} disabled={busy} className={profile.isFollowing ? "rounded-full border border-border-primary bg-bg-glass px-5 py-2.5 text-[12px] font-semibold text-text-primary transition-colors hover:bg-bg-elevated disabled:opacity-50" : "rounded-full bg-accent-primary px-5 py-2.5 text-[12px] font-bold text-black transition-opacity hover:opacity-90 disabled:opacity-50"}>
            {busy ? "..." : profile.isFollowing ? "Following" : "Follow"}
          </button>
        </div>
        {error && <p role="alert" className="relative mb-0 mt-4 text-[12px] text-red-400">{error}</p>}
      </section>

      {connectionsTab && (
        <section className="mt-5 rounded-[18px] border border-border-primary/70 bg-bg-glass p-5 backdrop-blur-xl">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="m-0 text-[15px] font-semibold text-text-primary">{connectionsTab === "followers" ? "Followers" : "Following"}</h2>
            <button type="button" onClick={() => setConnectionsTab(null)} className="rounded-full px-3 py-1.5 text-[11px] text-text-tertiary transition-colors hover:bg-bg-elevated hover:text-text-primary">Close</button>
          </div>
          {connectionsLoading ? (
            <p className="m-0 py-5 text-center text-[12px] text-text-tertiary">Loading people...</p>
          ) : connections.length ? (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {connections.map((person) => (
                <button key={person.id} type="button" onClick={() => navigate("/user/" + encodeURIComponent(person.username || person.id))} className="flex min-w-0 items-center gap-3 rounded-[12px] border border-border-primary/60 bg-bg-surface/40 p-3 text-left transition-colors hover:bg-bg-elevated">
                  {person.avatarUrl ? <img src={person.avatarUrl} alt="" className="h-9 w-9 rounded-full object-cover" /> : <span className="flex h-9 w-9 items-center justify-center rounded-full bg-bg-elevated text-text-tertiary"><User2Fill size={16} /></span>}
                  <span className="min-w-0 flex-1"><span className="block truncate text-[12px] font-semibold text-text-primary">{person.displayName || person.username || "LYNE user"}</span><span className="block truncate text-[11px] text-text-tertiary">@{person.username || "user"}</span></span>
                </button>
              ))}
            </div>
          ) : (
            <p className="m-0 py-5 text-center text-[12px] text-text-tertiary">No {connectionsTab} yet.</p>
          )}
        </section>
      )}

      {socialPins.length > 0 && (
        <section className="mt-8">
          <div className="mb-4 flex items-center gap-2">
            <User2Fill size={18} className="text-text-secondary" />
            <h2 className="m-0 text-[18px] font-semibold text-text-primary">Pinned</h2>
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-3">
            {socialPins.map((pin) => (
              <button key={pin.targetType + pin.targetId} type="button" onClick={() => pin.targetType === "user" ? navigate("/user/" + encodeURIComponent(pin.pinnedUsername || pin.targetId)) : navigate(collectionPath("playlist", pin.targetId))} className="flex min-w-0 items-center gap-3 rounded-[14px] border border-border-primary/70 bg-bg-glass p-3 text-left backdrop-blur-xl transition-colors hover:bg-bg-elevated">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-bg-elevated text-text-secondary">{pin.targetType === "user" && pin.pinnedAvatar ? <img src={socialMediaUrl(pin.pinnedAvatar)} alt="" className="h-full w-full object-cover" /> : pin.targetType === "user" ? <User2Fill size={18} /> : <PlaylistFill size={18} />}</span>
                <span className="min-w-0"><span className="block truncate text-[12px] font-semibold text-text-primary">{pin.targetType === "user" ? (pin.pinnedUsername || "LYNE user") : "Pinned playlist"}</span><span className="block text-[10px] text-text-tertiary">{pin.targetType === "user" ? "LYNE user" : "Playlist"}</span></span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="mt-8">
        <div className="mb-4 flex items-center gap-2">
          <PlaylistFill size={19} className="text-text-secondary" />
          <h2 className="m-0 text-[18px] font-semibold text-text-primary">Public playlists</h2>
        </div>
        {playlists.length ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-4">
            {playlists.map((playlist) => (
              <article key={playlist.id} role="button" tabIndex={0} onClick={() => navigate(collectionPath("playlist", playlist.id), { state: collectionPreviewState({ coverUrl: playlist.coverUrls?.[0], title: playlist.title, subtitle: displayName }) })} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); navigate(collectionPath("playlist", playlist.id), { state: collectionPreviewState({ coverUrl: playlist.coverUrls?.[0], title: playlist.title, subtitle: displayName }) }); } }} className="group cursor-pointer rounded-[16px] border border-border-primary/70 bg-bg-glass p-3 backdrop-blur-xl transition-colors hover:border-accent-primary/30 hover:bg-bg-elevated focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-primary">
                <div className="relative mb-3 aspect-square overflow-hidden rounded-[11px] bg-bg-elevated">
                  {playlist.coverUrls?.[0] ? <img src={playlist.coverUrls[0]} alt="" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" /> : <div className="flex h-full w-full items-center justify-center text-text-tertiary"><Music2Fill size={36} /></div>}
                </div>
                <h3 className="m-0 truncate text-[13px] font-semibold text-text-primary">{playlist.title}</h3>
                <p className="mb-0 mt-1 text-[11px] text-text-tertiary">{playlist.trackCount ?? 0} tracks</p>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-[16px] border border-dashed border-border-primary/70 px-5 py-10 text-center text-[12px] text-text-tertiary">No public playlists yet.</div>
        )}
      </section>
    </div>
  );
}
