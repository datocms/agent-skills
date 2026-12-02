import { executeQuery } from "@/lib/datocms/executeQuery";

const query = /* GraphQL */ `
  query Home {
    homepage { title intro }
    allServices(first: 8) { id name slug }
  }
`;

type Home = { homepage: { title: string; intro: string }; allServices: { id: string; name: string; slug: string }[] };

export default async function Home() {
  const { homepage, allServices } = await executeQuery<Home>(query);
  return (
    <main>
      <h1>{homepage.title}</h1>
      <p>{homepage.intro}</p>
      <ul>
        {allServices.map((service) => (
          <li key={service.id}><a href={"/services/" + service.slug}>{service.name}</a></li>
        ))}
      </ul>
    </main>
  );
}
