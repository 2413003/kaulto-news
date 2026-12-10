export const site = {
  name: "Kaulto",
  descriptor: "Financial news, analysis and insight",
  url: "https://kaulto.com",
} as const;

export interface NavLink {
  label: string;
  href: string;
}

/** The six destinations in the header. Everything else lives in the menu. */
export const primaryNav: readonly NavLink[] = [
  { label: "Markets", href: "/markets" },
  { label: "Economy", href: "/economy" },
  { label: "Companies", href: "/companies" },
  { label: "Technology", href: "/technology" },
  { label: "Analysis", href: "/analysis" },
  { label: "Opinion", href: "/opinion" },
];

export const moreNav: readonly NavLink[] = [
  { label: "Insight", href: "/insight" },
  { label: "The Dossier", href: "/the-dossier" },
  { label: "Climate", href: "/climate" },
  { label: "World", href: "/world" },
  { label: "Wealth", href: "/wealth" },
  { label: "Newsletters", href: "/newsletters" },
];

export const footerNav: readonly { title: string; links: readonly NavLink[] }[] = [
  {
    title: "Sections",
    links: [
      { label: "Markets", href: "/markets" },
      { label: "Economy", href: "/economy" },
      { label: "Companies", href: "/companies" },
      { label: "Technology", href: "/technology" },
      { label: "Opinion", href: "/opinion" },
    ],
  },
  {
    title: "Analysis",
    links: [
      { label: "Analysis", href: "/analysis" },
      { label: "Insight", href: "/insight" },
      { label: "The Dossier", href: "/the-dossier" },
      { label: "Chart of the day", href: "/insight/chart-of-the-day" },
      { label: "Markets data", href: "/markets/data" },
    ],
  },
  {
    title: "Kaulto",
    links: [
      { label: "About us", href: "/about" },
      { label: "Editorial standards", href: "/editorial-standards" },
      { label: "Newsletters", href: "/newsletters" },
      { label: "Contact", href: "/contact" },
      { label: "Photo credits", href: "/credits" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Subscribe", href: "/subscribe" },
      { label: "Sign in", href: "/sign-in" },
      { label: "Help", href: "/help" },
      { label: "Privacy", href: "/privacy" },
      { label: "Terms", href: "/terms" },
    ],
  },
];
