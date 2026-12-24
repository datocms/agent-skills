"use client";

import { VideoPlayer } from "react-datocms/video-player";

type ProductVideoProps = {
  video: { muxPlaybackId: string; title: string | null; blurUpThumb: string | null; width: number; height: number };
};

export function ProductVideo({ video }: ProductVideoProps) {
  return (
    <VideoPlayer
      data={video}
      controls
      preload="metadata"
      style={{ width: "100%", aspectRatio: video.width + " / " + video.height }}
    />
  );
}
