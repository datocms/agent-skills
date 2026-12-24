import { executeQuery } from "@/lib/datocms/executeQuery";
import { Hero } from "@/components/Hero";

const query = /* GraphQL */ `
  query Home {
    hero { title video { url } }
    allCategories(first: 6) { id name slug }
  }
`;

type Home = { hero: { title: string; video: { url: string } }; allCategories: { id: string; name: string; slug: string }[] };

export default async function Home() {
  const { hero, allCategories } = await executeQuery<Home>(query);
  return (
    <main>
      <Hero title={hero.title} video={hero.video} />
      <ul>
        {allCategories.map((category) => (
          <li key={category.id}><a href={"/c/" + category.slug}>{category.name}</a></li>
        ))}
      </ul>
    </main>
  );
}
