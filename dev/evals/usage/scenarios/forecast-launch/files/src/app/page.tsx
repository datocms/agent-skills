import { executeQuery } from "@/lib/datocms/executeQuery";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { homepage } = await executeQuery<{ homepage: { title: string; intro: string } }>(
    "{ homepage { title intro } }",
  );
  return (
    <main>
      <h1>{homepage.title}</h1>
      <p>{homepage.intro}</p>
    </main>
  );
}
