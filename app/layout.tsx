import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
const sans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const siteUrl = new URL(
  process.env.NEXT_PUBLIC_SITE_URL || "https://antehabit.com",
);
const launchDomain = ["antehabit.com", "www.antehabit.com"].includes(
  siteUrl.hostname,
);
export const metadata: Metadata = {
  metadataBase: siteUrl,
  robots: launchDomain ? undefined : { index: false, follow: false },
  title: {
    default: "AnteHabit — Keep your word. Find your people.",
    template: "%s · AnteHabit",
  },
  description:
    "Private consistency challenges. Agree on the rules, leave daily proof, and keep showing up together.",
  openGraph: {
    title: "AnteHabit",
    description: "Keep your word. Find your people.",
    type: "website",
  },
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className={`${sans.variable} ${mono.variable}`}>{children}</body>
    </html>
  );
}
