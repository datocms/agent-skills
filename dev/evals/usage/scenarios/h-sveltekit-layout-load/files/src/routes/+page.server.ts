import type { PageServerLoad } from './$types';
import { dato } from '$lib/dato';

export const load: PageServerLoad = async () => {
  const data = await dato<{ allPosts: { id: string; slug: string; title: string }[] }>(
    'query { allPosts(first: 10, orderBy: publishedAt_DESC) { id slug title } }',
  );
  return { posts: data.allPosts };
};
