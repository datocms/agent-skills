import type { ReactNode } from "react";
import { executeQuery } from "@/lib/datocms/executeQuery";

const navigationQuery = /* GraphQL */ `
  query Navigation {
    allNavigationItems(orderBy: position_ASC) { id label url }
  }
`;

const footerQuery = /* GraphQL */ `
  query Footer {
    footer { copyright columns { title links { label url } } }
  }
`;

type NavigationItem = { id: string; label: string; url: string };
type Footer = { copyright: string; columns: { title: string; links: { label: string; url: string }[] }[] };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { allNavigationItems } = await executeQuery<{ allNavigationItems: NavigationItem[] }>(navigationQuery);
  const { footer } = await executeQuery<{ footer: Footer }>(footerQuery);
  return (
    <html lang="en">
      <body>
        <nav>
          {allNavigationItems.map((item) => (
            <a key={item.id} href={item.url}>{item.label}</a>
          ))}
        </nav>
        {children}
        <footer>
          {footer.columns.map((column) => (
            <section key={column.title}>
              <h2>{column.title}</h2>
              {column.links.map((link) => (
                <a key={link.url} href={link.url}>{link.label}</a>
              ))}
            </section>
          ))}
          <p>{footer.copyright}</p>
        </footer>
      </body>
    </html>
  );
}
