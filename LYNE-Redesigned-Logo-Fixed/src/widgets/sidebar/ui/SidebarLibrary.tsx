import { useEffect, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { PlaylistFill } from "@mingcute/react";
import { usePlaylistsList, useExternalItems, useLikesCover } from "@/features/library";
import { useCachedTracksStore } from "@/features/library/cached";
import { useLocalLibraryStore } from "@/features/library/local";
import CachedSongsCover from "@/features/library/cached/ui/CachedSongsCover";
import LocalFilesCover from "@/features/library/local/ui/LocalFilesCover";
import CoverImage from "@/features/covers/ui/CoverImage";
import { Tooltip } from "@/shared/ui";
import { cn } from "@/shared/lib";

interface Item {
  key: string;
  title: string;
  href: string;
  image?: string;
  collage?: string[];
  special?: "likes" | "local" | "cached";
  addedAt?: string;
}

function Cover({ item }: { item: Item }) {
  if (item.special === "likes") {
    const src = useLikesCover();
    return <img src={src} alt="" draggable={false} className="h-full w-full object-cover" />;
  }
  if (item.special === "local") return <LocalFilesCover />;
  if (item.special === "cached") return <CachedSongsCover />;
  const urls = item.collage?.length ? item.collage : item.image ? [item.image] : [];
  if (urls.length >= 4) {
    return (
      <div className="grid h-full w-full grid-cols-2 grid-rows-2 gap-px">
        {urls.slice(0, 4).map((url, index) => (
          <CoverImage key={index} src={url} alt="" fill sizes="20px" unoptimized className="h-full w-full object-cover" />
        ))}
      </div>
    );
  }
  if (urls.length) {
    return <CoverImage src={urls[0]} alt="" fill sizes="40px" unoptimized className="h-full w-full object-cover" />;
  }
  return <PlaylistFill size={19} className="text-text-secondary" />;
}

function useSidebarItems(): Item[] {
  const likesCover = useLikesCover();
  const { data: owned } = usePlaylistsList();
  const { data: saved } = useExternalItems("playlist");
  const localLoad = useLocalLibraryStore((state) => state.load);
  const localCount = useLocalLibraryStore((state) => state.records.length);
  const cachedLoad = useCachedTracksStore((state) => state.load);
  const cachedCount = useCachedTracksStore((state) => state.items.length);
  const cachedVisible = useCachedTracksStore((state) => state.visibleOnline);

  useEffect(() => {
    void localLoad();
    void cachedLoad();
  }, [localLoad, cachedLoad]);

  return useMemo(() => {
    const own = new Set(owned.playlists.map((playlist) => playlist.id));
    const playlistItems: Item[] = [
      ...owned.playlists.map((playlist) => ({
        key: `owned:${playlist.id}`,
        title: playlist.title,
        href: `/library/playlist?id=${encodeURIComponent(playlist.id)}`,
        image: playlist.coverUrl,
        collage: playlist.coverUrls,
        addedAt: playlist.updatedAt || playlist.createdAt,
      })),
      ...saved.filter((item) => !own.has(item.id)).map((item) => ({
        key: `saved:${item.id}`,
        title: item.title,
        href: item.href,
        image: item.imageUrl,
        addedAt: item.addedAt,
      })),
    ].sort((a, b) => Date.parse(b.addedAt || "") - Date.parse(a.addedAt || ""));

    return [
      { key: "likes", title: "Liked Songs", href: "/library/playlist?id=likes", special: "likes" as const },
      ...(localCount > 0 ? [{ key: "local", title: "Local Files", href: "/library/local", special: "local" as const }] : []),
      ...(cachedVisible && cachedCount > 0 ? [{ key: "cached", title: "Cached Songs", href: "/library/cached", special: "cached" as const }] : []),
      ...playlistItems,
    ];
  }, [owned.playlists, saved, localCount, cachedCount, cachedVisible, likesCover]);
}

export function SidebarLibrary() {
  const items = useSidebarItems();
  const { pathname, search } = useLocation();
  const current = pathname + search;

  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-[6px] pt-[10px] pb-[6px] sidebar-library-scroll">
      <div className="mx-auto mb-[10px] h-px w-[28px] bg-border-alpha-14" />
      <div className="flex flex-col items-center gap-[6px]">
        {items.map((item) => {
          const active = current === item.href;
          return (
            <Tooltip key={item.key} content={item.title} side="right" sideOffset={12}>
              <Link
                to={item.href}
                aria-label={item.title}
                aria-current={active ? "page" : undefined}
                draggable={false}
                className={cn(
                  "group relative flex h-[40px] w-[40px] shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-border-alpha-14 transition-[transform,box-shadow] duration-150 active:scale-[0.96]",
                  active && "ring-1 ring-accent-primary/70",
                )}
              >
                <Cover item={item} />
                {active ? <span className="pointer-events-none absolute inset-0 rounded-[10px] ring-1 ring-inset ring-white/35" /> : null}
              </Link>
            </Tooltip>
          );
        })}
      </div>
    </div>
  );
}

export default SidebarLibrary;
