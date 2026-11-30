import { MusicNote } from "@solar-icons/react";
import { motion } from "framer-motion";
import { cn } from "@/shared/lib";
import { usePlayerStore } from "../store/playerStore";
import { CrossfadeCover } from "./CrossfadeCover";

interface FullscreenCoverArtProps {
  sizes: string;
}

export function FullscreenCoverArt({ sizes }: FullscreenCoverArtProps) {
  const track = usePlayerStore((s) => s.currentTrack);
  const coverUrl = track?.coverUrl || "";

  return (
    <motion.div
      layout
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      data-ambient-hole
      style={{ borderRadius: 12 }}
      className={cn("relative aspect-square w-full shrink-0 overflow-hidden bg-black/20")}
    >
      {coverUrl ? (
        <CrossfadeCover
          url={coverUrl}
          sizes={sizes}
          priority
          imageClassName="rounded-item object-cover"
          unoptimized
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-white/5 text-white/40">
          <MusicNote size={64} />
        </div>
      )}
    </motion.div>
  );
}
