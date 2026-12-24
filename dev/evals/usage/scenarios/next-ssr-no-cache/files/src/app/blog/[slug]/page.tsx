import { notFound } from "next/navigation";
import { executeQuery } from "@/lib/datocms/executeQuery";

export const dynamic = "force-dynamic";

const query = /* GraphQL */ `
  query Post($slug: String) {
    post(filter: { slug: { eq: $slug } }) { title excerpt }
  }
`;

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { post } = await executeQuery<{ post: { title: string; excerpt: string } | null }>(query, { slug });
  if (!post) notFound();
  return (
    <article>
      <h1>{post.title}</h1>
      <p>{post.excerpt}</p>
    </article>
  );
}
