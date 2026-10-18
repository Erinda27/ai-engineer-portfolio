import { ThemeProvider } from "@portfolio/ui";
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LLM Eval Dashboard",
  description: "Run a prompt test suite against a model and track pass rate, latency and token cost.",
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
