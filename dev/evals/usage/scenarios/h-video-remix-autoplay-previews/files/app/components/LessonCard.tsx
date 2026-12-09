import MuxPlayer from '@mux/mux-player-react';

export type Lesson = { id: string; title: string; level: string; video: { muxPlaybackId: string } };

export function LessonCard({ lesson }: { lesson: Lesson }) {
  return (
    <article className="lesson-card">
      <MuxPlayer
        playbackId={lesson.video.muxPlaybackId}
        streamType="on-demand"
        autoPlay="muted"
        loop
        preload="auto"
        className="lesson-preview"
      />
      <h3>{lesson.title}</h3>
      <p>{lesson.level}</p>
    </article>
  );
}
