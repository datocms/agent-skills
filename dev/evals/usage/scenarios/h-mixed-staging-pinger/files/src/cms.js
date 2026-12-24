const ttl = Number(process.env.CACHE_TTL_SECONDS ?? 600) * 1000;
const cache = new Map();

export async function query(q, variables = {}) {
  const key = q + JSON.stringify(variables);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttl) return hit.data;
  const res = await fetch('https://graphql.datocms.com/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: process.env.DATOCMS_API_TOKEN },
    body: JSON.stringify({ query: q, variables }),
  });
  const { data } = await res.json();
  cache.set(key, { at: Date.now(), data });
  return data;
}
