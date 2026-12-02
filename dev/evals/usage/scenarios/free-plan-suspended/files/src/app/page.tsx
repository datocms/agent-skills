import { executeQuery } from "@/lib/datocms/executeQuery";

export default async function Home() {
  const { page } = await executeQuery<{ page: { title: string; body: string } }>(
    "{ page(filter: { slug: { eq: \"home\" } }) { title body } }",
  );
  return (
    <main>
      <h1>{page.title}</h1>
      <p>{page.body}</p>
    </main>
  );
}
