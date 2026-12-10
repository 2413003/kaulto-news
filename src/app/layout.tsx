import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { themeScript } from "@/components/site/theme-script";
import { site } from "@/content/site";
import "./globals.css";

// One family for everything: Sora, a single variable file (weights 100 to 800).
const sora = localFont({
  src: "../fonts/sora.woff2",
  weight: "100 800",
  style: "normal",
  variable: "--font-sans",
  display: "swap",
  fallback: ["system-ui", "Segoe UI", "Helvetica Neue", "Arial", "sans-serif"],
  adjustFontFallback: "Arial",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name}: ${site.descriptor.toLowerCase()}`,
    template: `%s | ${site.name}`,
  },
  description:
    "Kaulto's front page: the stories moving markets, the economy and companies today, with the day's prices, a chart and a picture for every story.",
  openGraph: {
    type: "website",
    siteName: site.name,
    title: `${site.name}: ${site.descriptor.toLowerCase()}`,
    description: "The stories moving markets, the economy and companies today.",
  },
};

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf7f2" },
    { media: "(prefers-color-scheme: dark)", color: "#141312" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The inline script may set data-theme before React hydrates.
    <html
      lang="en-GB"
      className={sora.variable}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        {/* Also where "Back to top" lands, so keyboard focus returns to the start of the page with the scroll. */}
        <a id="top" className="skip-link" href="#main">
          Skip to content
        </a>
        <Header />
        {children}
        <Footer />
      </body>
    </html>
  );
}
