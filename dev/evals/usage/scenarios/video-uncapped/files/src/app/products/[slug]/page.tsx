import { executeQuery } from "@/lib/datocms/executeQuery";
import { ProductVideo } from "@/components/ProductVideo";

const query = /* GraphQL */ `
  query Product($slug: String) {
    product(filter: { slug: { eq: $slug } }) {
      name
      description
      video { muxPlaybackId title blurUpThumb width height }
    }
  }
`;

type Props = { params: Promise<{ slug: string }> };

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const { product } = await executeQuery<any>(query, { slug });
  return (
    <main>
      <h1>{product.name}</h1>
      <ProductVideo video={product.video} />
      <p>{product.description}</p>
    </main>
  );
}
