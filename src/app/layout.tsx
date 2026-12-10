import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { themeScript } from "@/components/site/theme-script";
import { site } from "@/content/site";
import "./globals.css";

// Headlines and the wordmark: Newsreader, pinned to a display optical size.
const newsreader = localFont({
  src: "../fonts/newsreader-display.woff2",
  weight: "200 800",
  style: "normal",
  variable: "--font-serif",
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
  adjustFontFallback: "Times New Roman",
});

// The italic is its own family so it is not preloaded: only Opinion headlines use it.
const newsreaderItalic = localFont({
  src: "../fonts/newsreader-display-italic.woff2",
  weight: "200 800",
  style: "italic",
  variable: "--font-serif-italic",
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
  adjustFontFallback: "Times New Roman",
  preload: false,
});

// Everything that is not a headline: navigation, labels, standfirsts, data.
const publicSans = localFont({
  src: "../fonts/public-sans.woff2",
  weight: "100 900",
  style: "normal",
  variable: "--font-sans",
  display: "swap",
  fallback: ["system-ui", "Segoe UI", "Helvetica Neue", "Arial", "sans-serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name}: ${site.descriptor.toLowerCase()}`,
    template: `%s | ${site.name}`,
  },
  description:
    "Today's edition of Kaulto: the stories moving markets, the economy and companies, told in pictures, charts and a few well-chosen words.",
  openGraph: {
    type: "website",
    siteName: site.name,
    title: `${site.name}: ${site.descriptor.toLowerCase()}`,
    description: "The stories moving markets, the economy and companies. One finite edition a day.",
  },
};

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafaf8" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1114" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The inline script may set data-theme before React hydrates.
    <html
      lang="en-GB"
      className={`${newsreader.variable} ${newsreaderItalic.variable} ${publicSans.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <Header />
        {children}
        <Footer />
      </body>
    </html>
  );
}
