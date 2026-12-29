import type { Timestamp } from 'firebase/firestore';

export type ArticleCategory =
  | 'Existential Risk'
  | 'Misalignment'
  | 'Social Impact'
  | 'Autonomous Weapons'
  | 'Governance';

export type PostCategory =
  | 'Risk Analysis'
  | 'Industry Watch'
  | 'Philosophy & Ethics'
  | 'Action & Advocacy'
  | 'Reading Notes';

export type AppRoute = 'home' | 'archive' | 'community' | 'timeline' | 'charter' | 'profile';

export const ARTICLE_CATEGORIES: ArticleCategory[] = [
  'Existential Risk',
  'Misalignment',
  'Social Impact',
  'Autonomous Weapons',
  'Governance',
];

export const POST_CATEGORIES: PostCategory[] = [
  'Risk Analysis',
  'Industry Watch',
  'Philosophy & Ethics',
  'Action & Advocacy',
  'Reading Notes',
];

// Blueprint validation constants synced verbatim with firebase-blueprint.json
export const LIMITS = {
  ID_MAX: 128,
  ID_REGEX: /^[a-zA-Z0-9_\-]+$/,
  DISPLAY_NAME_MIN: 1,
  DISPLAY_NAME_MAX: 60,
  TITLE_MIN: 4,
  TITLE_MAX: 140,
  SUMMARY_MIN: 10,
  SUMMARY_MAX: 400,
  ARTICLE_CONTENT_MIN: 20,
  ARTICLE_CONTENT_MAX: 16000,
  POST_BODY_MIN: 10,
  POST_BODY_MAX: 8000,
  COMMENT_BODY_MIN: 2,
  COMMENT_BODY_MAX: 3000,
  AUTHOR_NAME_MAX: 80,
  SOURCE_NAME_MAX: 80,
  SOURCE_URL_MAX: 500,
  BOOKMARK_TITLE_MAX: 160,
} as const;

export interface CuratedArticle {
  id: string;
  accessionNo: string;
  title: string;
  subtitle: string;
  category: ArticleCategory;
  author: string;
  sourceName: string;
  sourceUrl?: string;
  publishedDate: string;
  readTimeMinutes: number;
  imageUrl?: string;
  imageCaption?: string;
  summary: string;
  paragraphs: string[];
  pullQuote: string;
  keyArguments: string[];
  references: string[];
}

export interface CommunityArticle {
  id: string;
  title: string;
  summary: string;
  content: string;
  originalAuthor: string;
  sourceName: string;
  sourceUrl: string;
  category: ArticleCategory;
  authorId: string;
  authorName: string;
  status: 'published';
  endorsementCount: number;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface CommunityPost {
  id: string;
  title: string;
  body: string;
  category: PostCategory;
  authorId: string;
  authorName: string;
  linkedArticleId: string;
  linkedArticleTitle: string;
  status: 'published';
  likeCount: number;
  commentCount: number;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface PostComment {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  body: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface UserBookmark {
  id: string;
  userId: string;
  articleId: string;
  title: string;
  category: ArticleCategory;
  sourceType: 'curated' | 'community';
  createdAt: Timestamp | null;
}

export interface TimelineEntry {
  index: string;
  year: string;
  month?: string;
  title: string;
  category: string;
  summary: string;
  significance: string;
}

export interface ActiveArticleView {
  sourceType: 'curated' | 'community';
  id: string;
}

export interface ExternalDispatch {
  id: string;
  title: string;
  url: string;
  source: string;
  category: ArticleCategory;
  summary: string;
  publishedAt: string;
}

export interface ExternalFeedData {
  lastUpdated: string | null;
  sources: string[];
  items: ExternalDispatch[];
}
