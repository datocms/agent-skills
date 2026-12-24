import { executeQuery } from "@/lib/datocms/executeQuery";

export const dynamic = "force-dynamic";

const query = /* GraphQL */ `
  query Home {
    homepage { title subtitle }
    allPosts(first: 6, orderBy: _firstPublishedAt_DESC) { id title slug }
  }
`;

type Home = { homepage: { title: string; subtitle: string }; allPosts: { id: string; title: string; slug: string }[] };

export default async function Home() {
  const { homepage, allPosts } = await executeQuery<Home>(query);
  return (
    <main>
      <h1>{homepage.title}</h1>
      <p>{homepage.subtitle}</p>
      <ul>
        {allPosts.map((post) => (
          <li key={post.id}><a href={`/blog/${post.slug}`}>{post.title}</a></li>
        ))}
      </ul>
    </main>
  );
}
