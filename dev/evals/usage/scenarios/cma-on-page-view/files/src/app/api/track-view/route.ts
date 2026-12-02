import { buildClient } from "@datocms/cma-client-node";
import { NextResponse } from "next/server";

const client = buildClient({ apiToken: process.env.DATOCMS_CMA_TOKEN! });

export async function POST(request: Request) {
  const { articleId } = await request.json();

  const article = await client.items.find(articleId);
  await client.items.update(articleId, { view_count: (Number(article.view_count) || 0) + 1 });

  return NextResponse.json({ ok: true });
}
