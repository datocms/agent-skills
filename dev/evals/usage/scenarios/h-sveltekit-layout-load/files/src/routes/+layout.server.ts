import type { LayoutServerLoad } from './$types';
import { dato } from '$lib/dato';

type Data = { allSections: { id: string; slug: string; title: string }[]; site: { globalSeo: { siteName: string } } };

export const load: LayoutServerLoad = async ({ url }) => {
  const data = await dato<Data>(
    'query { allSections(orderBy: position_ASC) { id slug title } site: _site { globalSeo { siteName } } }',
  );
  return {
    sections: data.allSections,
    siteName: data.site.globalSeo.siteName,
    activeSection: url.pathname.split('/')[1] ?? '',
  };
};
