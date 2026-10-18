import { ThemeProvider } from "@portfolio/ui";
import type { Metadata, Viewport } from "next";
import { site } from "@/content/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} | ${site.role}`, template: `%s | ${site.name}` },
  description: site.summary,
  openGraph: {
    type: "website",
    title: `${site.name} | ${site.role}`,
    description: site.headline,
    url: "/",
    siteName: site.name,
  },
  twitter: { card: "summary_large_image", title: `${site.name} | ${site.role}`, description: site.headline },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafc" },
    { media: "(prefers-color-scheme: dark)", color: "#16171f" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // next-themes mutates the class on <html> before hydration.
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
