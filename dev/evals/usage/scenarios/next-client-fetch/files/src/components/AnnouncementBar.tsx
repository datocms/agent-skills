"use client";

import { useEffect, useState } from "react";

export function AnnouncementBar() {
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    fetch("https://graphql.datocms.com/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + process.env.NEXT_PUBLIC_DATOCMS_CDA_TOKEN,
      },
      body: JSON.stringify({ query: "{ announcement { text } }" }),
    })
      .then((response) => response.json())
      .then((json) => setText(json.data?.announcement?.text ?? null));
  }, []);

  if (!text) return null;
  return <div className="announcement-bar">{text}</div>;
}
