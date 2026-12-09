import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { dato } from '$lib/dato';

export const load: PageServerLoad = async ({ params }) => {
  const data = await dato<{ post: { title: string; body: string } | null }>(
    'query ($slug: String) { post(filter: { slug: { eq: $slug } }) { title body } }',
    { slug: params.slug },
  );
  if (!data.post) error(404, 'Not found');
  return { post: data.post };
};
