import type { HeadersFunction } from '@remix-run/node';
import { json } from '@remix-run/node';
import { useLoaderData } from '@remix-run/react';
import { LessonCard, type Lesson } from '../components/LessonCard';
import { cms } from '../lib/cms.server';

export async function loader() {
  const data = await cms<{ allLessons: Lesson[] }>(
    'query { allLessons(first: 24, orderBy: position_ASC) { id title level video { muxPlaybackId } } }',
  );
  return json({ lessons: data.allLessons });
}

export const headers: HeadersFunction = () => ({ 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' });

export default function Courses() {
  const { lessons } = useLoaderData<typeof loader>();
  return (
    <main className="grid">
      {lessons.map((lesson) => (
        <LessonCard key={lesson.id} lesson={lesson} />
      ))}
    </main>
  );
}
