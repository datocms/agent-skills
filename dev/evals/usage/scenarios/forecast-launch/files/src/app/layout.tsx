import { executeQuery } from "@/lib/datocms/executeQuery";

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { allMenuItems } = await executeQuery<{ allMenuItems: { id: string; label: string; href: string }[] }>(
    "{ allMenuItems(orderBy: position_ASC) { id label href } }",
  );
  return (
    <html lang="en">
      <body>
        <nav>
          {allMenuItems.map((item) => (
            <a key={item.id} href={item.href}>{item.label}</a>
          ))}
        </nav>
        {children}
      </body>
    </html>
  );
}
