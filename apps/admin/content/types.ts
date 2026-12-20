export type ContentFaq = {
  question: string;
  answer: string;
};

export type ContentSection = {
  heading: string;
  body: string[];
};

export type HowToStep = {
  name: string;
  text: string;
};

export type ContentPage = {
  kind: "compare" | "for" | "solution" | "legal";
  slug: string;
  /** Path without leading domain, e.g. /compare/codexbar */
  path: string;
  title: string;
  description: string;
  primaryKeyword: string;
  secondaryKeywords: string[];
  updatedAt: string;
  /** Whether search engines should index this page and include it in the sitemap. */
  indexable?: boolean;
  /** First ~100 words — AEO answer block */
  answer: string;
  images?: ContentImage[];
  sections: ContentSection[];
  faq: ContentFaq[];
  relatedPaths: string[];
  howTo?: {
    name: string;
    description: string;
    steps: HowToStep[];
  };
  compareRows?: { feature: string; usejunction: string; other: string }[];
  compareOtherName?: string;
  /** Header for the `usejunction` column when the table compares two other things. Defaults to the site name. */
  compareOwnName?: string;
  /** Table heading. Defaults to "Feature comparison". */
  compareHeading?: string;
};

export type SitemapEntry = {
  path: string;
  lastModified: string;
  changeFrequency: "weekly" | "monthly" | "yearly";
  priority: number;
  /** A post's screenshots, so image search can find them. */
  images?: string[];
};

export type Author = {
  slug: string;
  name: string;
  role: string;
  bio: string;
  initials: string;
  /** Square photo in public/, shown in bylines, the author box and the author page. Initials are the fallback. */
  image?: string;
  path: string;
  links: { label: string; href: string }[];
};

export type BlogInline = {
  text: string;
  strong?: boolean;
  href?: string;
};

export type BlogImage = {
  src: string;
  alt: string;
  width: number;
  height: number;
  caption?: string;
};

export type ContentImage = {
  src: string;
  alt: string;
  width: number;
  height: number;
  caption?: string;
};

export type BlogBlock =
  | { type: "heading"; text: string }
  | { type: "paragraph"; content: BlogInline[] }
  | { type: "list"; items: BlogInline[][] }
  | { type: "quote"; content: BlogInline[] }
  | { type: "image"; image: BlogImage }
  /** captionHidden keeps the caption for screen readers when a heading right above already says it. */
  | { type: "table"; caption: string; captionHidden?: boolean; columns: string[]; rows: string[][] };

export type BlogLink = { label: string; href: string };

/** One how-to step at the top of a post. */
export type BlogStep = {
  /** Anchor, so a step can be linked to. */
  id: string;
  title: string;
  body: BlogInline[];
  image?: BlogImage;
};

/**
 * What a post offers once the reader has followed the steps, written for that post's problem.
 * Rendered right after the steps: the gap, one button, and one line for a reader on their own.
 */
export type BlogConversion = {
  /** The moment the vendor's own admin lets the reader down, and the product screenshot that answers it. */
  gap: {
    title: string;
    body: BlogInline[];
    image?: BlogImage;
  };
  /** The one ask: the sign-up button, the line under it, and an optional link to the source. */
  team: { link: BlogLink; note: string; source?: BlogLink };
  /** A single-player first step in one sentence: lead, the command, note. */
  command?: { lead: string; value: string; note: string };
  /** On phones, a link that emails the reader the install steps. */
  emailInstallLink?: boolean;
};

/** The sign-up box near the end of a post. Posts without one get the generic box. */
export type BlogCta = {
  title: string;
  body?: string;
  primary: BlogLink;
  secondary?: BlogLink;
};

export type BlogPost = {
  slug: string;
  path: string;
  title: string;
  /**
   * The <title> tag, written for the search result: the words people type first, 60 characters at most so Google
   * shows all of it. The page heading, share cards and structured data keep `title`. A post that already ranks
   * with its full title leaves this out and keeps "<title> — UseJunction".
   */
  seoTitle?: string;
  /** The search snippet: 160 characters at most, or Google cuts it. */
  description: string;
  answer: string;
  /** 3–6 one-sentence takeaways rendered under the answer — the block answer engines quote most. */
  takeaways: string[];
  primaryKeyword: string;
  secondaryKeywords?: string[];
  topics: string[];
  /**
   * Products the post is about, named in JSON-LD as SoftwareApplication with their own site, so answer engines tie the
   * page to the right product. A topic with the same name is replaced by this entry in `mentions`.
   */
  software?: { name: string; url: string; sameAs?: string[] }[];
  /**
   * The term a "what is X" post defines, in one sentence that stands alone. JSON-LD carries it as a DefinedTerm, the
   * shape answer engines read a definition from.
   */
  defines?: { term: string; definition: string };
  /**
   * Where the post's facts were read: the vendor's own page or the article that reported them. JSON-LD only (as
   * `citation`). The page shows no sources line.
   */
  sources?: { name: string; url: string }[];
  publishedAt: string;
  updatedAt: string;
  readingMinutes: number;
  author: Author;
  heroImage: BlogImage;
  socialImage: BlogImage;
  /** The screenshot on the post's card on /resources: a crop of one of the post's own screenshots. */
  card: BlogImage;
  blocks: BlogBlock[];
  faq?: ContentFaq[];
  relatedPaths: string[];
  /**
   * How-to steps right under the title, all visible. A post with steps is the short layout: a
   * one-line byline, the summary instead of the cover image and long answer, no takeaways list
   * (the answer and takeaways still feed JSON-LD and llms.txt), and FAQ answers shown open.
   */
  steps?: { title: string; summary?: string; items: BlogStep[] };
  conversion?: BlogConversion;
  cta?: BlogCta;
};
