import { AnnouncementBar } from "@/components/AnnouncementBar";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AnnouncementBar />
        {children}
      </body>
    </html>
  );
}
