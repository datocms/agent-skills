import { Image } from "react-datocms";
import { executeQuery } from "@/lib/datocms/executeQuery";

const query = /* GraphQL */ `
  query Post($slug: String) {
    post(filter: { slug: { eq: $slug } }) {
      title
      body
      image { responsiveImage(imgixParams: { w: 1200 }) { src srcSet width height alt title bgColor base64 sizes aspectRatio } }
    }
  }
`;

type Props = { params: Promise<{ slug: string }> };

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const { post } = await executeQuery<any>(query, { slug });
  return (
    <article>
      <h1>{post.title}</h1>
      <Image data={post.image.responsiveImage} />
      <div>{post.body}</div>
    </article>
  );
}
