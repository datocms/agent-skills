export async function cda<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const res = await fetch('https://graphql.datocms.com/', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: process.env.EXPO_PUBLIC_DATOCMS_TOKEN as string,
    },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  return json.data as T;
}
