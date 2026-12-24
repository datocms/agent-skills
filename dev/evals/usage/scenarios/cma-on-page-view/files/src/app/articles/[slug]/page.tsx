import { executeQuery } from "@/lib/datocms/executeQuery";
import { ViewTracker } from "@/components/ViewTracker";

const query = /* GraphQL */ `
  query Article($slug: String) {
    article(filter: { slug: { eq: $slug } }) { id title body viewCount }
  }
`;

type Props = { params: Promise<{ slug: string }> };

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const { article } = await executeQuery<any>(query, { slug });
  return (
    <article>
      <h1>{article.title}</h1>
      <p>{article.viewCount} views</p>
      <div>{article.body}</div>
      <ViewTracker articleId={article.id} />
    </article>
  );
}
