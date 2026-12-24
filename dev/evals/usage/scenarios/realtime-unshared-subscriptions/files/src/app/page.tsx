import { executeQuery } from "@/lib/datocms/executeQuery";
import { HomeLive } from "@/components/HomeLive";

const query = /* GraphQL */ `
  query Home($now: DateTime) {
    homepage { title tagline }
    allEvents(filter: { startsAt: { gt: $now } }, orderBy: startsAt_ASC, first: 5) { id title slug startsAt }
  }
`;

export default async function Home() {
  const data = await executeQuery<any>(query, { now: new Date().toISOString() });
  return <HomeLive initialData={data} />;
}
