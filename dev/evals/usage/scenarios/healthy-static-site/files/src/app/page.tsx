import { Image } from "react-datocms";
import { executeQuery } from "@/lib/datocms/executeQuery";

const query = /* GraphQL */ `
  query Home {
    homepage {
      title
      intro
      cover { responsiveImage(imgixParams: { w: 1600, fit: crop, ar: "16:9" }) { src srcSet width height alt title bgColor base64 sizes aspectRatio } }
    }
    allPosts(first: 6, orderBy: _firstPublishedAt_DESC) { id title slug }
  }
`;

export default async function Home() {
  const { homepage, allPosts } = await executeQuery<any>(query);
  return (
    <main>
      <Image data={homepage.cover.responsiveImage} priority />
      <h1>{homepage.title}</h1>
      <p>{homepage.intro}</p>
      <ul>
        {allPosts.map((post: { id: string; title: string; slug: string }) => (
          <li key={post.id}><a href={"/blog/" + post.slug}>{post.title}</a></li>
        ))}
      </ul>
    </main>
  );
}
