export async function cms<T>(query: string): Promise<T> {
  const res = await fetch('https://graphql.datocms.com/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: process.env.DATOCMS_API_TOKEN as string },
    body: JSON.stringify({ query }),
  });
  const json = await res.json();
  return json.data as T;
}
