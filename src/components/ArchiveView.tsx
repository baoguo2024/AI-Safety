import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ExternalLink, MessageSquarePlus, Plus, Search, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { CURATED_ARTICLES } from '../data/curatedArticles';
import {
  EXTERNAL_DISPATCHES,
  EXTERNAL_FEED_LAST_UPDATED,
  formatIsoDateShort,
} from '../data/externalFeed';
import { formatFriendlyError } from '../lib/firebase';
import { createCommunityArticle, formatDateShort } from '../lib/firestoreService';
import {
  ARTICLE_CATEGORIES,
  LIMITS,
  type ActiveArticleView,
  type ArticleCategory,
  type CommunityArticle,
  type ExternalDispatch,
} from '../types';
import { SafeImage } from './SafeImage';

export type ArchiveSourceFilter = 'all' | 'curated' | 'community' | 'dispatches';

interface ArchiveViewProps {
  communityArticles: CommunityArticle[];
  loadingArticles: boolean;
  initialSourceFilter?: ArchiveSourceFilter;
  onOpenArticle: (target: ActiveArticleView) => void;
  onDiscussDispatch: (dispatch: ExternalDispatch) => void;
  onArticleCreated: () => Promise<void>;
  onRequestLogin: () => void;
}

export function ArchiveView({
  communityArticles,
  loadingArticles,
  initialSourceFilter = 'all',
  onOpenArticle,
  onDiscussDispatch,
  onArticleCreated,
  onRequestLogin,
}: ArchiveViewProps) {
  const { user } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState<'all' | ArticleCategory>('all');
  const [sourceFilter, setSourceFilter] = useState<ArchiveSourceFilter>(initialSourceFilter);
  const [searchTerm, setSearchTerm] = useState('');
  const [showSubmit, setShowSubmit] = useState(false);

  useEffect(() => {
    setSourceFilter(initialSourceFilter);
  }, [initialSourceFilter]);

  const [title, setTitle] = useState('');
  const [originalAuthor, setOriginalAuthor] = useState('');
  const [sourceName, setSourceName] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [category, setCategory] = useState<ArticleCategory>('Existential Risk');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const normalizedQuery = searchTerm.trim().toLowerCase();

  const filteredCurated = useMemo(() => {
    if (sourceFilter === 'community' || sourceFilter === 'dispatches') return [];
    return CURATED_ARTICLES.filter((a) => {
      if (selectedCategory !== 'all' && a.category !== selectedCategory) return false;
      if (!normalizedQuery) return true;
      return (
        a.title.toLowerCase().includes(normalizedQuery) ||
        a.summary.toLowerCase().includes(normalizedQuery) ||
        a.author.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [selectedCategory, sourceFilter, normalizedQuery]);

  const filteredCommunity = useMemo(() => {
    if (sourceFilter === 'curated' || sourceFilter === 'dispatches') return [];
    return communityArticles.filter((a) => {
      if (selectedCategory !== 'all' && a.category !== selectedCategory) return false;
      if (!normalizedQuery) return true;
      return (
        a.title.toLowerCase().includes(normalizedQuery) ||
        a.summary.toLowerCase().includes(normalizedQuery) ||
        a.originalAuthor.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [communityArticles, selectedCategory, sourceFilter, normalizedQuery]);

  const filteredDispatches = useMemo(() => {
    if (sourceFilter === 'curated' || sourceFilter === 'community') return [];
    return EXTERNAL_DISPATCHES.filter((d) => {
      if (selectedCategory !== 'all' && d.category !== selectedCategory) return false;
      if (!normalizedQuery) return true;
      return (
        d.title.toLowerCase().includes(normalizedQuery) ||
        d.summary.toLowerCase().includes(normalizedQuery) ||
        d.source.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [selectedCategory, sourceFilter, normalizedQuery]);

  const handleOpenSubmit = () => {
    if (!user) {
      onRequestLogin();
      return;
    }
    setFormError(null);
    setShowSubmit(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      await createCommunityArticle({
        title,
        summary,
        content,
        originalAuthor,
        sourceName,
        sourceUrl,
        category,
      });
      setTitle('');
      setOriginalAuthor('');
      setSourceName('');
      setSourceUrl('');
      setSummary('');
      setContent('');
      setShowSubmit(false);
      await onArticleCreated();
    } catch (err) {
      const friendly = formatFriendlyError(err);
      setFormError(
        friendly === 'The request could not be completed. Please try again.' && err instanceof Error
          ? err.message
          : friendly,
      );
    } finally {
      setSubmitting(false);
    }
  };

  const totalMatches =
    filteredCurated.length + filteredCommunity.length + filteredDispatches.length;

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-12 lg:py-14">
      <header className="pb-8 border-b border-[#D8D1C6] flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs font-mono tracking-[0.14em] text-[#8C2D19] mb-2">
            Catalogue · Essays & Submissions
          </p>
          <h1 className="font-serif text-3xl lg:text-4xl font-bold text-[#1C1917] text-balance">
            AI Risk Literature Archive
          </h1>
          <p className="mt-3 text-sm lg:text-base text-[#57534E] leading-relaxed">
            Essays, historical warnings, and field critiques covering existential risk, alignment failure, synthetic media, and governance. Members may submit recommended reading.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenSubmit}
          className="px-5 py-2.5 text-sm font-medium bg-[#1C1917] text-[#FBF9F5] hover:bg-[#8C2D19] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
        >
          <Plus className="w-4 h-4" strokeWidth={1.75} />
          <span>Submit Article</span>
        </button>
      </header>

      {/* Filter Toolbar */}
      <div className="py-6 border-b border-[#D8D1C6] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by topic">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-[#1C1917] text-[#FBF9F5]'
                : 'text-[#57534E] hover:text-[#1C1917] hover:bg-[#EBE6DF]'
            }`}
          >
            All Topics
          </button>
          {ARTICLE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#1C1917] text-[#FBF9F5]'
                  : 'text-[#57534E] hover:text-[#1C1917] hover:bg-[#EBE6DF]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center bg-[#EBE6DF] p-0.5 text-xs">
            {(
              [
                ['all', 'All'],
                ['curated', 'Curated'],
                ['community', 'Community'],
                ['dispatches', 'Dispatches'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setSourceFilter(val)}
                className={`px-2.5 py-1 transition-colors whitespace-nowrap cursor-pointer ${
                  sourceFilter === val
                    ? 'bg-[#FBF9F5] text-[#1C1917] font-medium'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search
              className="w-4 h-4 text-[#6E675F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.75}
            />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search titles, authors..."
              className="pl-9 pr-3 py-1.5 text-sm bg-[#FBF9F5] border border-[#D8D1C6] text-[#1C1917] placeholder:text-[#6E675F] focus:outline-none focus:border-[#8C2D19] w-56"
            />
          </div>
        </div>
      </div>

      {/* Article Submission Modal */}
      {showSubmit && (
        <div
          className="fixed inset-0 z-50 bg-[#1C1917]/50 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-article-title"
        >
          <div className="w-full max-w-2xl bg-[#FBF9F5] border border-[#D8D1C6] p-6 lg:p-8 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-[#D8D1C6] mb-6">
              <h2 id="submit-article-title" className="font-serif text-xl font-bold text-[#1C1917]">
                Submit an AI Risk Article
              </h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setShowSubmit(false)}
                className="p-1 text-[#57534E] hover:text-[#1C1917] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#1C1917] mb-1.5">
                  Title *
                </label>
                <input
                  type="text"
                  required
                  minLength={LIMITS.TITLE_MIN}
                  maxLength={LIMITS.TITLE_MAX}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Article headline (4–140 characters)"
                  className="w-full px-3.5 py-2 text-sm bg-[#F7F4EE] border border-[#D8D1C6] focus:outline-none focus:border-[#8C2D19]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#1C1917] mb-1.5">
                    Original Author *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={LIMITS.AUTHOR_NAME_MAX}
                    value={originalAuthor}
                    onChange={(e) => setOriginalAuthor(e.target.value)}
                    placeholder="Author or research group"
                    className="w-full px-3.5 py-2 text-sm bg-[#F7F4EE] border border-[#D8D1C6] focus:outline-none focus:border-[#8C2D19]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1C1917] mb-1.5">
                    Category *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ArticleCategory)}
                    className="w-full px-3.5 py-2 text-sm bg-[#F7F4EE] border border-[#D8D1C6] focus:outline-none focus:border-[#8C2D19]"
                  >
                    {ARTICLE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#1C1917] mb-1.5">
                    Publication / Source
                  </label>
                  <input
                    type="text"
                    maxLength={LIMITS.SOURCE_NAME_MAX}
                    value={sourceName}
                    onChange={(e) => setSourceName(e.target.value)}
                    placeholder="Optional journal or outlet"
                    className="w-full px-3.5 py-2 text-sm bg-[#F7F4EE] border border-[#D8D1C6] focus:outline-none focus:border-[#8C2D19]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1C1917] mb-1.5">
                    Source URL (Optional)
                  </label>
                  <input
                    type="url"
                    maxLength={LIMITS.SOURCE_URL_MAX}
                    value={sourceUrl}
                    onChange={(e) => setSourceUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3.5 py-2 text-sm bg-[#F7F4EE] border border-[#D8D1C6] focus:outline-none focus:border-[#8C2D19]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#1C1917] mb-1.5">
                  Summary *
                </label>
                <textarea
                  required
                  rows={2}
                  minLength={LIMITS.SUMMARY_MIN}
                  maxLength={LIMITS.SUMMARY_MAX}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Concise overview of why this piece matters (10–400 characters)"
                  className="w-full px-3.5 py-2 text-sm bg-[#F7F4EE] border border-[#D8D1C6] focus:outline-none focus:border-[#8C2D19] resize-y"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#1C1917] mb-1.5">
                  Full Text or Commentary *
                </label>
                <textarea
                  required
                  rows={7}
                  minLength={LIMITS.ARTICLE_CONTENT_MIN}
                  maxLength={LIMITS.ARTICLE_CONTENT_MAX}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Share permitted excerpts, detailed notes, or your own essay. Leave a blank line between paragraphs."
                  className="w-full px-3.5 py-2 text-sm bg-[#F7F4EE] border border-[#D8D1C6] focus:outline-none focus:border-[#8C2D19] resize-y leading-relaxed"
                />
              </div>

              {formError && <p className="text-xs text-[#8C2D19]">{formError}</p>}

              <div className="pt-3 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowSubmit(false)}
                  className="px-4 py-2 text-sm text-[#57534E] border border-[#D8D1C6] hover:text-[#1C1917] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-sm font-medium bg-[#1C1917] text-[#FBF9F5] hover:bg-[#8C2D19] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {submitting ? 'Publishing…' : 'Publish to Archive'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Results Count */}
      <div className="py-4 text-xs text-[#6E675F] tabular-nums-mono flex flex-wrap items-center justify-between gap-2">
        <span>
          Showing {totalMatches} {totalMatches === 1 ? 'entry' : 'entries'}
          {loadingArticles ? ' (syncing community submissions…)' : ''}
        </span>
        {EXTERNAL_FEED_LAST_UPDATED && (
          <span>
            External dispatches updated {formatIsoDateShort(EXTERNAL_FEED_LAST_UPDATED)}
          </span>
        )}
      </div>

      {/* Empty State */}
      {totalMatches === 0 && (
        <div className="py-16 text-center border border-[#D8D1C6] bg-[#FBF9F5]">
          <p className="font-serif text-lg text-[#1C1917] mb-2">No matching articles found</p>
          <p className="text-sm text-[#57534E]">
            Try clearing your search, choosing another category, or submitting a relevant entry.
          </p>
        </div>
      )}

      {/* Visual Curated Grid */}
      {filteredCurated.some((a) => a.imageUrl) && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 pb-12 border-b border-[#D8D1C6]">
          {filteredCurated
            .filter((a) => a.imageUrl)
            .map((art) => (
              <article
                key={art.id}
                onClick={() => onOpenArticle({ sourceType: 'curated', id: art.id })}
                className="group flex flex-col cursor-pointer"
              >
                <div className="aspect-[4/3] w-full overflow-hidden border border-[#D8D1C6] bg-[#EBE6DF] mb-3.5">
                  <SafeImage
                    src={art.imageUrl}
                    alt={art.title}
                    fallbackTitle={art.title}
                    className="transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex items-center gap-2 text-xs text-[#6E675F] mb-1.5">
                  <span className="text-[#8C2D19] font-medium">{art.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{art.readTimeMinutes} min</span>
                </div>
                <h2 className="font-serif text-lg font-bold text-[#1C1917] leading-snug group-hover:text-[#8C2D19] transition-colors">
                  {art.title}
                </h2>
                <p className="mt-2 text-xs text-[#57534E] leading-relaxed line-clamp-2">
                  {art.summary}
                </p>
              </article>
            ))}
        </div>
      )}

      {/* Text-led Catalog Rows */}
      <div className="divide-y divide-[#D8D1C6] mt-2">
        {filteredCommunity.map((art) => (
          <article
            key={art.id}
            onClick={() => onOpenArticle({ sourceType: 'community', id: art.id })}
            className="py-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-baseline group cursor-pointer"
          >
            <div className="md:col-span-3 text-xs text-[#6E675F] tabular-nums-mono">
              <span className="text-[#8C2D19] font-sans font-medium mr-2">Community</span>
              <span>{formatDateShort(art.createdAt)}</span>
            </div>
            <div className="md:col-span-7">
              <h2 className="font-serif text-xl font-bold text-[#1C1917] group-hover:text-[#8C2D19] transition-colors">
                {art.title}
              </h2>
              <p className="mt-2 text-sm text-[#57534E] leading-relaxed">{art.summary}</p>
            </div>
            <div className="md:col-span-2 md:text-right text-xs text-[#6E675F] tabular-nums">
              {art.category} · {art.endorsementCount} endorsed
            </div>
          </article>
        ))}

        {filteredCurated
          .filter((a) => !a.imageUrl)
          .map((art) => (
            <article
              key={art.id}
              onClick={() => onOpenArticle({ sourceType: 'curated', id: art.id })}
              className="py-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-baseline group cursor-pointer"
            >
              <div className="md:col-span-3 text-xs text-[#6E675F] tabular-nums-mono">
                <span className="mr-2">{art.accessionNo}</span>
                <span>{art.publishedDate}</span>
              </div>
              <div className="md:col-span-7">
                <h2 className="font-serif text-xl font-bold text-[#1C1917] group-hover:text-[#8C2D19] transition-colors">
                  {art.title}
                </h2>
                <p className="mt-2 text-sm text-[#57534E] leading-relaxed">{art.summary}</p>
              </div>
              <div className="md:col-span-2 md:text-right text-xs text-[#6E675F]">
                {art.category} · {art.readTimeMinutes} min
              </div>
            </article>
          ))}
      </div>

      {/* Scheduled External Dispatches */}
      {filteredDispatches.length > 0 && (
        <section className="mt-14 pt-10 border-t border-[#1C1917]">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-6 border-b border-[#D8D1C6]">
            <div>
              <h2 className="font-serif text-2xl font-bold text-[#1C1917]">
                External Dispatches
              </h2>
              <p className="mt-1 text-sm text-[#57534E]">
                Daily automated index of public reporting and safety research from external RSS feeds.
              </p>
            </div>
            <span className="text-xs font-mono text-[#6E675F] tabular-nums shrink-0">
              {filteredDispatches.length} items
            </span>
          </div>

          <div className="divide-y divide-[#D8D1C6]">
            {filteredDispatches.map((item) => (
              <article
                key={item.id}
                className="py-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-baseline"
              >
                <div className="md:col-span-3 text-xs text-[#6E675F]">
                  <div className="text-[#1C1917] font-medium">{item.source}</div>
                  <div className="mt-1 tabular-nums-mono">
                    {formatIsoDateShort(item.publishedAt)} · {item.category}
                  </div>
                </div>
                <div className="md:col-span-7">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-serif text-lg font-bold text-[#1C1917] hover:text-[#8C2D19] transition-colors inline-flex items-baseline gap-1.5"
                  >
                    <span>{item.title}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-70" />
                  </a>
                  <p className="mt-1.5 text-sm text-[#57534E] leading-relaxed">{item.summary}</p>
                </div>
                <div className="md:col-span-2 md:text-right">
                  <button
                    type="button"
                    onClick={() => onDiscussDispatch(item)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C2D19] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5" />
                    <span>Discuss</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
