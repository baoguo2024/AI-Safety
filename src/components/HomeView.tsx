import { ArrowRight, ExternalLink, MessageSquare } from 'lucide-react';
import { CURATED_ARTICLES, HERO_IMAGE_PATH } from '../data/curatedArticles';
import {
  EXTERNAL_DISPATCHES,
  EXTERNAL_FEED_LAST_UPDATED,
  formatIsoDateShort,
} from '../data/externalFeed';
import { formatDateShort } from '../lib/firestoreService';
import type { ActiveArticleView, AppRoute, CommunityArticle, CommunityPost } from '../types';
import { SafeImage } from './SafeImage';

interface HomeViewProps {
  communityArticles: CommunityArticle[];
  posts: CommunityPost[];
  loadingPosts: boolean;
  onNavigate: (route: AppRoute) => void;
  onOpenDispatches: () => void;
  onOpenArticle: (target: ActiveArticleView) => void;
  onOpenPost: (postId: string) => void;
  onStartDiscussion: () => void;
}

export function HomeView({
  communityArticles,
  posts,
  loadingPosts,
  onNavigate,
  onOpenDispatches,
  onOpenArticle,
  onOpenPost,
  onStartDiscussion,
}: HomeViewProps) {
  const featured = CURATED_ARTICLES.slice(0, 3);
  const archiveRows = CURATED_ARTICLES.slice(3, 8);
  const recentCommunityArticles = communityArticles.slice(0, 2);
  const recentPosts = posts.slice(0, 5);
  const latestDispatches = EXTERNAL_DISPATCHES.slice(0, 3);

  return (
    <div className="max-w-[1200px] mx-auto px-6">
      {/* Tier 1: Editorial Lead Hero */}
      <section className="py-12 lg:py-16 border-b border-[#D8D1C6]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between gap-8">
            <div>
              <p className="text-xs font-mono tracking-[0.14em] text-[#8C2D19] mb-4">
                Independent Archive · Public Forum
              </p>
              <h1
                className="font-serif font-bold text-[#1C1917] leading-[1.12] tracking-tight text-balance"
                style={{ fontSize: 'clamp(2.35rem, 4.1vw, 3.6rem)' }}
              >
                When machines outrun consent, where do we draw the line?
              </h1>
              <p className="mt-6 text-base text-[#57534E] leading-[1.75] max-w-[54ch]">
                An independent library documenting existential risk, misalignment, synthetic disinformation, and labor disruption—paired with a calm, evidence-driven forum for people concerned about the pace of artificial intelligence.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('archive')}
                className="px-6 py-3 text-sm font-medium bg-[#1C1917] text-[#FBF9F5] hover:bg-[#8C2D19] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8C2D19]"
              >
                <span>Browse the Archive</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('community')}
                className="text-sm font-medium text-[#1C1917] hover:text-[#8C2D19] underline underline-offset-8 decoration-[#D8D1C6] hover:decoration-[#8C2D19] transition-colors whitespace-nowrap cursor-pointer"
              >
                Join the Community
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col">
            <div className="aspect-[16/10] lg:aspect-auto lg:h-full w-full overflow-hidden border border-[#D8D1C6] bg-[#EBE6DF]">
              <SafeImage
                src={HERO_IMAGE_PATH}
                alt="Sunlit empty reading hall with long architectural shadows"
                fallbackTitle="Human Threshold Reading Room"
                aspectClass="aspect-[16/10] lg:h-full"
              />
            </div>
            <p className="mt-2.5 text-xs font-serif italic text-[#6E675F]">
              Spring 2026 Editorial Issue — Holding space for hesitation and scrutiny before irreversible deployment.
            </p>
          </div>
        </div>
      </section>

      {/* Factual Grounding Strip */}
      <section className="py-6 border-b border-[#D8D1C6]">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          <div>
            <p className="text-xs font-mono text-[#6E675F] mb-1">March 2023</p>
            <p className="text-sm font-medium text-[#1C1917]">Pause Giant AI Experiments Letter</p>
          </div>
          <div>
            <p className="text-xs font-mono text-[#6E675F] mb-1">May 2023</p>
            <p className="text-sm font-medium text-[#1C1917]">Statement on AI Extinction Risk</p>
          </div>
          <div>
            <p className="text-xs font-mono tabular-nums text-[#6E675F] mb-1">350+ Signatories</p>
            <p className="text-sm font-medium text-[#1C1917]">Scientists & Lab Leaders Warning</p>
          </div>
          <div>
            <p className="text-xs font-mono text-[#6E675F] mb-1">Editorial Policy</p>
            <p className="text-sm font-medium text-[#1C1917]">Human-Curated · Zero Algorithms</p>
          </div>
        </div>
      </section>

      {/* Tier 2: Featured Articles Grid */}
      <section className="py-14 border-b border-[#D8D1C6]">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-serif text-2xl lg:text-3xl font-bold text-[#1C1917]">
              Featured Essays
            </h2>
            <p className="text-sm text-[#57534E] mt-1.5">
              Core arguments across misalignment, epistemic collapse, and the future of human craft.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('archive')}
            className="text-sm text-[#8C2D19] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            View All Entries
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {featured.map((article) => (
            <article
              key={article.id}
              className="group flex flex-col cursor-pointer"
              onClick={() => onOpenArticle({ sourceType: 'curated', id: article.id })}
            >
              <div className="aspect-[4/3] w-full overflow-hidden border border-[#D8D1C6] bg-[#EBE6DF] mb-4">
                <SafeImage
                  src={article.imageUrl}
                  alt={article.title}
                  fallbackTitle={article.title}
                  className="transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="flex items-center gap-2 text-xs text-[#6E675F] mb-2">
                <span className="text-[#8C2D19] font-medium">{article.category}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums-mono">{article.publishedDate}</span>
                <span aria-hidden="true">·</span>
                <span>{article.readTimeMinutes} min read</span>
              </div>
              <h3 className="font-serif text-xl font-bold text-[#1C1917] leading-snug group-hover:text-[#8C2D19] transition-colors text-balance">
                {article.title}
              </h3>
              <p className="mt-2.5 text-sm text-[#57534E] leading-relaxed line-clamp-3">
                {article.summary}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Tier 3: Asymmetric Broadsheet List + Live Community Rail */}
      <section className="py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Left: Compact Archive Rows */}
          <div className="lg:col-span-7">
            <div className="flex items-baseline justify-between pb-4 border-b border-[#1C1917]">
              <h2 className="font-serif text-2xl font-bold text-[#1C1917]">Reading Index</h2>
              <span className="text-xs font-mono tabular-nums text-[#6E675F]">
                {CURATED_ARTICLES.length + communityArticles.length} Entries
              </span>
            </div>

            <div className="divide-y divide-[#D8D1C6]">
              {recentCommunityArticles.map((art) => (
                <article
                  key={art.id}
                  onClick={() => onOpenArticle({ sourceType: 'community', id: art.id })}
                  className="py-5 group cursor-pointer"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E675F] mb-1.5">
                    <span className="text-[#8C2D19] font-medium">{art.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>Community Submission</span>
                    <span aria-hidden="true">·</span>
                    <span>{art.originalAuthor}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums-mono">{formatDateShort(art.createdAt)}</span>
                  </div>
                  <h3 className="font-serif text-lg font-bold text-[#1C1917] group-hover:text-[#8C2D19] transition-colors">
                    {art.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-[#57534E] leading-relaxed line-clamp-2">
                    {art.summary}
                  </p>
                </article>
              ))}

              {archiveRows.map((art) => (
                <article
                  key={art.id}
                  onClick={() => onOpenArticle({ sourceType: 'curated', id: art.id })}
                  className="py-5 group cursor-pointer"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E675F] mb-1.5">
                    <span className="font-mono text-[#6E675F]">{art.accessionNo}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#8C2D19] font-medium">{art.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{art.author}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums-mono">{art.readTimeMinutes} min</span>
                  </div>
                  <h3 className="font-serif text-lg font-bold text-[#1C1917] group-hover:text-[#8C2D19] transition-colors">
                    {art.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-[#57534E] leading-relaxed line-clamp-2">
                    {art.summary}
                  </p>
                </article>
              ))}
            </div>
          </div>

          {/* Right: Live Community Forum Rail */}
          <aside className="lg:col-span-5">
            <div className="border border-[#D8D1C6] bg-[#FBF9F5] p-6 lg:p-7">
              <div className="flex items-baseline justify-between pb-4 border-b border-[#D8D1C6]">
                <h2 className="font-serif text-xl font-bold text-[#1C1917]">
                  Recent Discussions
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('community')}
                  className="text-xs text-[#8C2D19] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
                >
                  View Forum
                </button>
              </div>

              {loadingPosts ? (
                <div className="py-10 text-sm text-[#6E675F] text-center">
                  Loading community discussions…
                </div>
              ) : recentPosts.length === 0 ? (
                <div className="py-10 text-center">
                  <MessageSquare
                    className="w-6 h-6 text-[#6E675F]/70 mx-auto mb-3"
                    strokeWidth={1.5}
                  />
                  <p className="text-sm text-[#1C1917] font-medium mb-1">
                    Open floor for the first thread
                  </p>
                  <p className="text-xs text-[#57534E] leading-relaxed mb-5">
                    Start a sober conversation about existential risk, labor displacement, or an essay in the archive.
                  </p>
                  <button
                    type="button"
                    onClick={onStartDiscussion}
                    className="px-4 py-2 text-sm font-medium bg-[#1C1917] text-[#FBF9F5] hover:bg-[#8C2D19] transition-colors cursor-pointer"
                  >
                    Start a Discussion
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-[#EBE6DF]">
                  {recentPosts.map((post) => (
                    <button
                      key={post.id}
                      type="button"
                      onClick={() => onOpenPost(post.id)}
                      className="w-full text-left py-4 group cursor-pointer block"
                    >
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E675F] mb-1">
                        <span className="text-[#8C2D19]">{post.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{post.authorName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums-mono">{formatDateShort(post.createdAt)}</span>
                      </div>
                      <h3 className="font-serif text-base font-bold text-[#1C1917] group-hover:text-[#8C2D19] transition-colors leading-snug">
                        {post.title}
                      </h3>
                      <p className="mt-1.5 text-xs text-[#6E675F] tabular-nums-mono">
                        {post.likeCount} endorsements · {post.commentCount} replies
                      </p>
                    </button>
                  ))}
                </div>
              )}

              <div className="pt-5 mt-2 border-t border-[#D8D1C6] flex items-center justify-between gap-4">
                <span className="text-xs text-[#57534E]">Evidence-based dialogue</span>
                <button
                  type="button"
                  onClick={onStartDiscussion}
                  className="px-4 py-2 text-xs font-medium bg-[#1C1917] text-[#FBF9F5] hover:bg-[#8C2D19] transition-colors whitespace-nowrap cursor-pointer"
                >
                  New Thread
                </button>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* Scheduled External Dispatches Strip */}
      {latestDispatches.length > 0 && (
        <section className="py-12 border-t border-[#D8D1C6]">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-serif text-2xl font-bold text-[#1C1917]">
                Latest External Dispatches
              </h2>
              <p className="text-sm text-[#57534E] mt-1">
                Updated daily from public AI policy, safety, and media feeds
                {EXTERNAL_FEED_LAST_UPDATED
                  ? ` · Last synced ${formatIsoDateShort(EXTERNAL_FEED_LAST_UPDATED)}`
                  : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenDispatches}
              className="text-sm text-[#8C2D19] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
            >
              View All Dispatches
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {latestDispatches.map((item) => (
              <article key={item.id} className="flex flex-col border-t border-[#1C1917] pt-4">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E675F] mb-2">
                  <span className="text-[#8C2D19] font-medium">{item.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.source}</span>
                </div>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-serif text-lg font-bold text-[#1C1917] leading-snug hover:text-[#8C2D19] transition-colors inline-flex items-start gap-1.5"
                >
                  <span>{item.title}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0 mt-1 opacity-70" />
                </a>
                <p className="mt-2.5 text-sm text-[#57534E] leading-relaxed line-clamp-3">
                  {item.summary}
                </p>
                <span className="mt-3 text-xs font-mono text-[#6E675F] tabular-nums">
                  {formatIsoDateShort(item.publishedAt)}
                </span>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
