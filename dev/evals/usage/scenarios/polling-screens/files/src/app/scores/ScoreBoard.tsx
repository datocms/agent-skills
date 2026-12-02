"use client";

import { useEffect, useState } from "react";

type Row = { id: string; name: string; points: number };

const QUERY = "{ allSellers(first: 10, orderBy: points_DESC) { id name points } }";

async function loadScores(): Promise<Row[]> {
  const response = await fetch("https://graphql.datocms.com/", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + process.env.NEXT_PUBLIC_DATOCMS_CDA_TOKEN,
    },
    body: JSON.stringify({ query: QUERY }),
  });
  const json = await response.json();
  return json.data.allSellers;
}

export function ScoreBoard() {
  const [rows, setRows] = useState<Row[]>([]);

  useEffect(() => {
    loadScores().then(setRows);
    const timer = setInterval(() => loadScores().then(setRows), 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <ol>
      {rows.map((row) => (
        <li key={row.id}>{row.name}: {row.points}</li>
      ))}
    </ol>
  );
}
