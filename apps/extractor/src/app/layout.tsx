import { ThemeProvider } from "@portfolio/ui";
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Structured Extractor",
  description: "Turn invoices, résumés and emails into schema-validated JSON.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
