import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  ExternalLink,
  MessageSquarePlus,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatFriendlyError } from '../lib/firebase';
import {
  deleteCommunityArticle,
  formatDateShort,
  hasUserEndorsedArticle,
  toggleArticleEndorsement,
} from '../lib/firestoreService';
import type { ActiveArticleView, CommunityArticle, CuratedArticle } from '../types';
import { SafeImage } from './SafeImage';

interface ArticleReaderViewProps {
  target: ActiveArticleView;
  curated?: CuratedArticle;
  community?: CommunityArticle;
  isBookmarked: boolean;
  onToggleBookmark: (payload: {
    articleId: string;
    title: string;
    category: CuratedArticle['category'];
    sourceType: 'curated' | 'community';
  }) => Promise<void>;
  onBack: () => void;
  onDiscussArticle: (articleId: string, articleTitle: string) => void;
  onArticleDeleted: (articleId: string) => void;
  onEndorsementChanged: (articleId: string, delta: number) => void;
  onRequestLogin: () => void;
}

export function ArticleReaderView({
  target,
  curated,
  community,
  isBookmarked,
  onToggleBookmark,
  onBack,
  onDiscussArticle,
  onArticleDeleted,
  onEndorsementChanged,
  onRequestLogin,
}: ArticleReaderViewProps) {
  const { user, isAdmin } = useAuth();
  const [endorsed, setEndorsed] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isCommunity = target.sourceType === 'community' && community;
  const isCurated = target.sourceType === 'curated' && curated;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [target.id, target.sourceType]);

  useEffect(() => {
    let cancelled = false;
    if (!isCommunity || !user) {
      setEndorsed(false);
      return;
    }
    hasUserEndorsedArticle(community.id, user.uid)
      .then((val) => {
        if (!cancelled) setEndorsed(val);
      })
      .catch(() => {
        if (!cancelled) setEndorsed(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isCommunity, community?.id, user]);

  if (!isCurated && !isCommunity) {
    return (
      <div className="max-w-[900px] mx-auto px-6 py-20 text-center">
        <p className="font-serif text-xl text-[#1C1917] mb-4">Article not found</p>
        <button
          type="button"
          onClick={onBack}
          className="px-5 py-2.5 text-sm font-medium bg-[#1C1917] text-[#FBF9F5] hover:bg-[#8C2D19] transition-colors cursor-pointer"
        >
          Back to Archive
        </button>
      </div>
    );
  }

  const title = isCurated ? curated.title : community!.title;
  const category = isCurated ? curated.category : community!.category;
  const sourceType = isCurated ? 'curated' : 'community';
  const articleId = isCurated ? curated.id : community!.id;
  const canDelete = Boolean(isCommunity && user && (user.uid === community!.authorId || isAdmin));

  const paragraphs = isCurated
    ? curated.paragraphs
    : community!.content
        .split(/\n{2,}|\r\n\r\n/)
        .map((p) => p.trim())
        .filter(Boolean);

  const handleBookmark = async () => {
    setActionError(null);
    if (!user) {
      onRequestLogin();
      return;
    }
    setBusyAction(true);
    try {
      await onToggleBookmark({ articleId, title, category, sourceType });
    } catch (err) {
      setActionError(formatFriendlyError(err));
    } finally {
      setBusyAction(false);
    }
  };

  const handleEndorse = async () => {
    if (!isCommunity) return;
    setActionError(null);
    if (!user) {
      onRequestLogin();
      return;
    }
    setBusyAction(true);
    try {
      const next = await toggleArticleEndorsement(community.id, user.uid, endorsed);
      setEndorsed(next);
      onEndorsementChanged(community.id, next ? 1 : -1);
    } catch (err) {
      setActionError(formatFriendlyError(err));
    } finally {
      setBusyAction(false);
    }
  };

  const handleDelete = async () => {
    if (!isCommunity) return;
    setActionError(null);
    setBusyAction(true);
    try {
      await deleteCommunityArticle(community.id);
      onArticleDeleted(community.id);
    } catch (err) {
      setActionError(formatFriendlyError(err));
    } finally {
      setBusyAction(false);
      setConfirmDelete(false);
    }
  };

  return (
    <article className="max-w-[1200px] mx-auto px-6 py-10 lg:py-14">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm text-[#57534E] hover:text-[#8C2D19] transition-colors mb-8 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
        <span>Back to Archive</span>
      </button>

      {/* Asymmetric 70/30 Reading Canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14">
        <div className="lg:col-span-8 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#6E675F] mb-4">
            <span className="font-mono text-[#8C2D19]">
              {isCurated ? curated.accessionNo : 'Community Submission'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-[#1C1917] font-medium">{category}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums-mono">
              {isCurated ? curated.publishedDate : formatDateShort(community!.createdAt)}
            </span>
            {isCurated && (
              <>
                <span aria-hidden="true">·</span>
                <span>{curated.readTimeMinutes} min read</span>
              </>
            )}
          </div>

          <h1
            className="font-serif font-bold text-[#1C1917] leading-[1.2] tracking-tight text-balance"
            style={{ fontSize: 'clamp(1.9rem, 3.2vw, 2.75rem)' }}
          >
            {title}
          </h1>

          <p className="mt-4 text-lg text-[#57534E] leading-relaxed">
            {isCurated ? curated.subtitle : community!.summary}
          </p>

          <div className="mt-6 pt-5 border-t border-[#D8D1C6] flex flex-wrap items-center justify-between gap-4 text-sm text-[#57534E]">
            <div>
              <span>{isCurated ? `By ${curated.author}` : `Author: ${community!.originalAuthor}`}</span>
              <span className="mx-2 text-[#D8D1C6]" aria-hidden="true">
                /
              </span>
              <span>{isCurated ? curated.sourceName : community!.sourceName || 'Reader Recommendation'}</span>
              {isCommunity && (
                <>
                  <span className="mx-2 text-[#D8D1C6]" aria-hidden="true">
                    /
                  </span>
                  <span>Submitted by {community!.authorName}</span>
                </>
              )}
            </div>
          </div>

          {isCurated && curated.imageUrl && (
            <figure className="my-8">
              <div className="aspect-[4/3] w-full overflow-hidden border border-[#D8D1C6] bg-[#EBE6DF]">
                <SafeImage src={curated.imageUrl} alt={curated.title} fallbackTitle={curated.title} />
              </div>
              {curated.imageCaption && (
                <figcaption className="mt-2.5 text-xs font-serif italic text-[#6E675F]">
                  {curated.imageCaption}
                </figcaption>
              )}
            </figure>
          )}

          {/* Reading Body */}
          <div className="mt-8 space-y-6 text-[16px] text-[#1C1917]/90 leading-[1.85]">
            {paragraphs.map((para, idx) => (
              <div key={idx}>
                <p className={idx === 0 ? 'editorial-drop-cap' : ''}>{para}</p>
                {isCurated && idx === 1 && curated.pullQuote && (
                  <blockquote className="my-9 py-6 border-y border-[#D8D1C6] font-serif italic text-xl lg:text-2xl text-[#1C1917] leading-relaxed text-center">
                    “{curated.pullQuote}”
                  </blockquote>
                )}
              </div>
            ))}
          </div>

          {actionError && (
            <p className="mt-6 text-sm text-[#8C2D19] border border-[#8C2D19]/30 bg-[#8C2D19]/5 px-4 py-3">
              {actionError}
            </p>
          )}

          {/* Reader Action Row */}
          <div className="mt-10 pt-6 border-t border-[#D8D1C6] flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={busyAction}
              onClick={handleBookmark}
              className={`px-4 py-2.5 text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                isBookmarked
                  ? 'bg-[#8C2D19] text-[#FBF9F5]'
                  : 'border border-[#1C1917] text-[#1C1917] hover:bg-[#1C1917] hover:text-[#FBF9F5]'
              }`}
            >
              <Bookmark className="w-4 h-4" strokeWidth={1.75} fill={isBookmarked ? 'currentColor' : 'none'} />
              <span>{isBookmarked ? 'Saved' : 'Save Article'}</span>
            </button>

            {isCommunity && (
              <button
                type="button"
                disabled={busyAction}
                onClick={handleEndorse}
                className={`px-4 py-2.5 text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                  endorsed
                    ? 'bg-[#EBE6DF] text-[#8C2D19] border border-[#8C2D19]/40'
                    : 'border border-[#D8D1C6] text-[#1C1917] hover:border-[#1C1917]'
                }`}
              >
                <ThumbsUp className="w-4 h-4" strokeWidth={1.75} />
                <span className="tabular-nums">Endorse {community.endorsementCount}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onDiscussArticle(articleId, title)}
              className="px-4 py-2.5 text-sm font-medium bg-[#1C1917] text-[#FBF9F5] hover:bg-[#8C2D19] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <MessageSquarePlus className="w-4 h-4" strokeWidth={1.75} />
              <span>Discuss This Essay</span>
            </button>

            {canDelete && !confirmDelete && (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="ml-auto px-3 py-2 text-xs text-[#6E675F] hover:text-[#8C2D19] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Submission</span>
              </button>
            )}

            {canDelete && confirmDelete && (
              <div className="ml-auto flex items-center gap-2 text-xs">
                <span className="text-[#8C2D19]">Delete this entry?</span>
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={handleDelete}
                  className="px-3 py-1.5 bg-[#8C2D19] text-[#FBF9F5] cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 py-1.5 border border-[#D8D1C6] text-[#57534E] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Margin Notes Rail */}
        <aside className="lg:col-span-4 space-y-8">
          <div className="border-t border-[#1C1917] pt-5">
            <h2 className="font-serif text-base font-bold text-[#1C1917] mb-3">
              {isCurated ? 'Key Arguments' : 'Abstract'}
            </h2>
            {isCurated ? (
              <ol className="space-y-3 text-sm text-[#57534E] leading-relaxed">
                {curated.keyArguments.map((arg, idx) => (
                  <li key={idx} className="flex gap-3">
                    <span className="font-mono text-xs text-[#8C2D19] mt-0.5 tabular-nums shrink-0">
                      0{idx + 1}
                    </span>
                    <span>{arg}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-[#57534E] leading-relaxed">{community!.summary}</p>
            )}
          </div>

          <div className="border-t border-[#D8D1C6] pt-5">
            <h2 className="font-serif text-base font-bold text-[#1C1917] mb-3">
              Sources & Further Reading
            </h2>
            {isCurated ? (
              <ul className="space-y-2.5 text-xs text-[#57534E] leading-relaxed">
                {curated.references.map((ref, idx) => (
                  <li key={idx} className="font-sans">
                    {ref}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#57534E] leading-relaxed">
                {community!.sourceName || 'Curated and submitted by a community member.'}
              </p>
            )}

            {((isCurated && curated.sourceUrl) || (isCommunity && community!.sourceUrl)) && (
              <a
                href={isCurated ? curated.sourceUrl : community!.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#8C2D19] hover:underline underline-offset-4"
              >
                <span>Open Original Source</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </aside>
      </div>
    </article>
  );
}
