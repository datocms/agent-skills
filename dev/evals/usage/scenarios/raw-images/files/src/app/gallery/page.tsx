import { executeQuery } from "@/lib/datocms/executeQuery";

const query = /* GraphQL */ `
  query Gallery {
    allPhotos(first: 12, orderBy: _createdAt_DESC) {
      id
      title
      image { url alt width height }
    }
  }
`;

type Photo = { id: string; title: string; image: { url: string; alt: string | null; width: number; height: number } };

export default async function GalleryPage() {
  const { allPhotos } = await executeQuery<{ allPhotos: Photo[] }>(query);
  return (
    <main className="gallery">
      <h1>Gallery</h1>
      <div className="grid">
        {allPhotos.map((photo) => (
          <figure key={photo.id}>
            <img src={photo.image.url} alt={photo.image.alt ?? photo.title} width={400} />
            <figcaption>{photo.title}</figcaption>
          </figure>
        ))}
      </div>
    </main>
  );
}
