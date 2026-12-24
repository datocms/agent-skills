import { DATOCMS_API_TOKEN } from '$env/static/private';

export async function dato<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const res = await fetch('https://graphql.datocms.com/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: DATOCMS_API_TOKEN },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (json.errors) throw new Error(JSON.stringify(json.errors));
  return json.data as T;
}
