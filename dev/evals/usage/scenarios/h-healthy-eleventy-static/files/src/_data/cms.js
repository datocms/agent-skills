const QUERY = 'query { allTrails(first: 100, orderBy: name_ASC) { id slug name summary cover { alt width height url } } }';

export default async function () {
  const res = await fetch('https://graphql.datocms.com/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: process.env.DATOCMS_API_TOKEN },
    body: JSON.stringify({ query: QUERY }),
  });
  const { data } = await res.json();
  return { trails: data.allTrails };
}
