import { executeQuery } from "@/lib/datocms/executeQuery";

const query = /* GraphQL */ `
  query Home {
    homepage { title subtitle }
  }
`;

export default async function Home() {
  const { homepage } = await executeQuery<{ homepage: { title: string; subtitle: string } }>(query);
  return (
    <main>
      <h1>{homepage.title}</h1>
      <p>{homepage.subtitle}</p>
    </main>
  );
}
