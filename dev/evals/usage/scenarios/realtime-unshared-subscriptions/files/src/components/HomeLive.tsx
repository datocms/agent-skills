"use client";

import { useState } from "react";
import { useQuerySubscription } from "react-datocms";

const QUERY = /* GraphQL */ `
  query Home($now: DateTime) {
    homepage { title tagline }
    allEvents(filter: { startsAt: { gt: $now } }, orderBy: startsAt_ASC, first: 5) { id title slug startsAt }
  }
`;

type Data = {
  homepage: { title: string; tagline: string };
  allEvents: { id: string; title: string; slug: string; startsAt: string }[];
};

export function HomeLive({ initialData }: { initialData: Data }) {
  const [now] = useState(() => new Date().toISOString());
  const { data } = useQuerySubscription({
    query: QUERY,
    variables: { now },
    token: process.env.NEXT_PUBLIC_DATOCMS_CDA_TOKEN!,
    initialData,
  });

  return (
    <main>
      <h1>{data.homepage.title}</h1>
      <p>{data.homepage.tagline}</p>
      <h2>Upcoming events</h2>
      <ul>
        {data.allEvents.map((event) => (
          <li key={event.id}><a href={"/events/" + event.slug}>{event.title}</a></li>
        ))}
      </ul>
    </main>
  );
}
