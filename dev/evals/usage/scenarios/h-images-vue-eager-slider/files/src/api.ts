export type Slide = { id: string; alt: string; url: string };

const SLIDES = 'query { allHeroSlides(first: 40, orderBy: position_ASC) { id image { alt url(imgixParams: { w: 1600, auto: format }) } } }';

export async function loadSlides(): Promise<Slide[]> {
  const res = await fetch('https://graphql.datocms.com/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: import.meta.env.VITE_DATOCMS_TOKEN },
    body: JSON.stringify({ query: SLIDES }),
  });
  const { data } = await res.json();
  return data.allHeroSlides.map((s: any) => ({ id: s.id, alt: s.image.alt ?? '', url: s.image.url }));
}
