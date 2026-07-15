import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { listAllFolders } from "@/lib/folders";
import AppShell from "@/components/AppShell";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Gallery",
  description: "Self-hosted artwork archive",
};

// Every page reads live data from Postgres (folder tree in the layout,
// artwork/folder contents below it) — nothing here is ever static, and
// attempting to prerender would require a database connection at build
// time, which isn't available in CI/Docker builds.
export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const folders = await listAllFolders();

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        <AppShell folders={folders}>{children}</AppShell>
      </body>
    </html>
  );
}
