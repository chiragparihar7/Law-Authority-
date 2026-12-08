
export type ArticleSummary = {
  _id: string;
  title: string;
  slug: string;
  excerpt: string;
  tags: string[];
  publishedAt?: string;
  category?: { name: string; slug: string };
};

export type ArticleDetail = ArticleSummary & {
  body: string;
  seoTitle?: string;
  seoDescription?: string;
  canonicalUrl?: string;
};


export type ActSummary = {
  _id: string;
  title: string;
  year?: number;
  jurisdiction: string;
  officialSourceUrl?: string;
};

export type JudgmentSummary = {
  _id: string;
  title: string;
  slug: string;
  court: string;
  citation?: string;
  summary?: string;
  sourceUrl?: string;
};

export type LegalTerm = {
  _id: string;
  term: string;
  slug: string;
  language?: string;
  definition: string;
  sourceUrl?: string;
};