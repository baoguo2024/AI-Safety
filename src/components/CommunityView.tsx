import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  BookOpen,
  MessageSquare,
  Plus,
  Search,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatFriendlyError } from '../lib/firebase';
import {
  createCommunityPost,
  createPostComment,
  deleteCommunityPost,
  deletePostComment,
  fetchPostComments,
  formatDateShort,
  hasUserLikedPost,
  togglePostLike,
} from '../lib/firestoreService';
import {
  LIMITS,
  POST_CATEGORIES,
  type ActiveArticleView,
  type CommunityPost,
  type PostCategory,
  type PostComment,
} from '../types';
import { CURATED_ARTICLES } from '../data/curatedArticles';
import { EXTERNAL_DISPATCHES } from '../data/externalFeed';

interface CommunityViewProps {
  posts: CommunityPost[];
  loadingPosts: boolean;
  selectedPostId: string | null;
  draftLinkedArticle: { id: string; title: string } | null;
  openComposeTrigger: number;
  onSelectPost: (postId: string | null) => void;
  onClearDraftLink: () => void;
  onRefreshPosts: () => Promise<void>;
  onPostMutated: (postId: string, patch: Partial<CommunityPost>) => void;
  onPostRemoved: (postId: string) => void;
  onOpenArticle: (target: ActiveArticleView) => void;
  onRequestLogin: () => void;
}

export function CommunityView({
  posts,
  loadingPosts,
  selectedPostId,
  draftLinkedArticle,
  openComposeTrigger,
  onSelectPost,
  onClearDraftLink,
  onRefreshPosts,
  onPostMutated,
  onPostRemoved,
  onOpenArticle,
  onRequestLogin,
}: CommunityViewProps) {
  const { user, isAdmin } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState<'all' | PostCategory>('all');
  const [sortBy, setSortBy] = useState<'latest' | 'popular'>('latest');
  const [searchTerm, setSearchTerm] = useState('');

  const [showCompose, setShowCompose] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<PostCategory>('Risk Analysis');
  const [body, setBody] = useState('');
  const [submittingPost, setSubmittingPost] = useState(false);
  const [postError, setPostError] = useState<string | null>(null);

  const [comments, setComments] = useState<PostComment[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [liked, setLiked] = useState(false);
  const [threadBusy, setThreadBusy] = useState(false);
  const [threadError, setThreadError] = useState<string | null>(null);
  const [confirmDeletePost, setConfirmDeletePost] = useState(false);

  const activePost = useMemo(
    () => (selectedPostId ? posts.find((p) => p.id === selectedPostId) || null : null),
    [posts, selectedPostId],
  );

  useEffect(() => {
    if (openComposeTrigger > 0) {
      if (draftLinkedArticle) {
        setCategory('Reading Notes');
      }
      setPostError(null);
      setShowCompose(true);
    }
  }, [openComposeTrigger, draftLinkedArticle]);

  useEffect(() => {
    let cancelled = false;
    setThreadError(null);
    setConfirmDeletePost(false);
    setCommentText('');

    if (!activePost) {
      setComments([]);
      setLiked(false);
      return;
    }

    setLoadingComments(true);
    fetchPostComments(activePost.id)
      .then((list) => {
        if (!cancelled) setComments(list);
      })
      .catch((err) => {
        if (!cancelled) setThreadError(formatFriendlyError(err));
      })
      .finally(() => {
        if (!cancelled) setLoadingComments(false);
      });

    if (user) {
      hasUserLikedPost(activePost.id, user.uid)
        .then((val) => {
          if (!cancelled) setLiked(val);
        })
        .catch(() => {
          if (!cancelled) setLiked(false);
        });
    } else {
      setLiked(false);
    }

    return () => {
      cancelled = true;
    };
  }, [activePost?.id, user]);

  const filteredPosts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = posts.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.body.toLowerCase().includes(q) ||
        p.authorName.toLowerCase().includes(q)
      );
    });
    if (sortBy === 'popular') {
      return [...list].sort((a, b) => b.likeCount - a.likeCount || b.commentCount - a.commentCount);
    }
    return list;
  }, [posts, selectedCategory, sortBy, searchTerm]);

  const handleOpenCompose = () => {
    if (!user) {
      onRequestLogin();
      return;
    }
    setPostError(null);
    setShowCompose(true);
  };

  const handleCloseCompose = () => {
    setShowCompose(false);
    onClearDraftLink();
  };

  const handleCreatePost = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequestLogin();
      return;
    }
    setPostError(null);
    setSubmittingPost(true);
    try {
      const newId = await createCommunityPost({
        title,
        body,
        category,
        linkedArticleId: draftLinkedArticle?.id,
        linkedArticleTitle: draftLinkedArticle?.title,
      });
      setTitle('');
      setBody('');
      setShowCompose(false);
      onClearDraftLink();
      await onRefreshPosts();
      onSelectPost(newId);
    } catch (err) {
      const friendly = formatFriendlyError(err);
      setPostError(
        friendly === 'The request could not be completed. Please try again.' && err instanceof Error
          ? err.message
          : friendly,
      );
    } finally {
      setSubmittingPost(false);
    }
  };

  const handleToggleLike = async () => {
    if (!activePost) return;
    if (!user) {
      onRequestLogin();
      return;
    }
    setThreadError(null);
    setThreadBusy(true);
    try {
      const next = await togglePostLike(activePost.id, user.uid, liked);
      setLiked(next);
      onPostMutated(activePost.id, {
        likeCount: Math.max(0, activePost.likeCount + (next ? 1 : -1)),
      });
    } catch (err) {
      setThreadError(formatFriendlyError(err));
    } finally {
      setThreadBusy(false);
    }
  };

  const handleAddComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!activePost) return;
    if (!user) {
      onRequestLogin();
      return;
    }
    setThreadError(null);
    setSubmittingComment(true);
    try {
      await createPostComment(activePost.id, commentText);
      setCommentText('');
      const updated = await fetchPostComments(activePost.id);
      setComments(updated);
      onPostMutated(activePost.id, { commentCount: activePost.commentCount + 1 });
    } catch (err) {
      const friendly = formatFriendlyError(err);
      setThreadError(
        friendly === 'The request could not be completed. Please try again.' && err instanceof Error
          ? err.message
          : friendly,
      );
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!activePost) return;
    setThreadError(null);
    setThreadBusy(true);
    try {
      await deletePostComment(activePost.id, commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      onPostMutated(activePost.id, {
        commentCount: Math.max(0, activePost.commentCount - 1),
      });
    } catch (err) {
      setThreadError(formatFriendlyError(err));
    } finally {
      setThreadBusy(false);
    }
  };

  const handleDeletePost = async () => {
    if (!activePost) return;
    setThreadError(null);
    setThreadBusy(true);
    try {
      await deleteCommunityPost(activePost.id);
      onPostRemoved(activePost.id);
      onSelectPost(null);
    } catch (err) {
      setThreadError(formatFriendlyError(err));
    } finally {
      setThreadBusy(false);
      setConfirmDeletePost(false);
    }
  };

  const resolveArticleSourceType = (articleId: string): 'curated' | 'community' => {
    return CURATED_ARTICLES.some((a) => a.id === articleId) ? 'curated' : 'community';
  };

  // Thread Detail View
  if (activePost) {
    const canDeletePost = Boolean(user && (user.uid === activePost.authorId || isAdmin));

    return (
      <div className="max-w-[900px] mx-auto px-6 py-10 lg:py-14">
        <button
          type="button"
          onClick={() => onSelectPost(null)}
          className="inline-flex items-center gap-2 text-sm text-[#57534E] hover:text-[#8C2D19] transition-colors mb-8 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
          <span>Back to Forum</span>
        </button>

        <article className="pb-8 border-b border-[#D8D1C6]">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E675F] mb-3">
            <span className="text-[#8C2D19] font-medium">{activePost.category}</span>
            <span aria-hidden="true">·</span>
            <span>{activePost.authorName}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums-mono">{formatDateShort(activePost.createdAt)}</span>
          </div>

          <h1 className="font-serif text-2xl lg:text-4xl font-bold text-[#1C1917] leading-snug text-balance">
            {activePost.title}
          </h1>

          {activePost.linkedArticleId && activePost.linkedArticleTitle && (() => {
            const linkedDispatch = EXTERNAL_DISPATCHES.find(
              (d) => d.id === activePost.linkedArticleId,
            );
            if (linkedDispatch) {
              return (
                <a
                  href={linkedDispatch.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 w-full text-left border border-[#D8D1C6] bg-[#FBF9F5] px-4 py-3 hover:border-[#8C2D19] transition-colors flex items-center gap-3"
                >
                  <BookOpen className="w-4 h-4 text-[#8C2D19] shrink-0" strokeWidth={1.75} />
                  <div className="min-w-0">
                    <p className="text-xs text-[#6E675F]">
                      External Dispatch · {linkedDispatch.source}
                    </p>
                    <p className="font-serif text-sm font-bold text-[#1C1917] truncate">
                      {activePost.linkedArticleTitle}
                    </p>
                  </div>
                </a>
              );
            }
            return (
              <button
                type="button"
                onClick={() =>
                  onOpenArticle({
                    sourceType: resolveArticleSourceType(activePost.linkedArticleId),
                    id: activePost.linkedArticleId,
                  })
                }
                className="mt-5 w-full text-left border border-[#D8D1C6] bg-[#FBF9F5] px-4 py-3 hover:border-[#8C2D19] transition-colors flex items-center gap-3 cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-[#8C2D19] shrink-0" strokeWidth={1.75} />
                <div className="min-w-0">
                  <p className="text-xs text-[#6E675F]">Referenced Article</p>
                  <p className="font-serif text-sm font-bold text-[#1C1917] truncate">
                    {activePost.linkedArticleTitle}
                  </p>
                </div>
              </button>
            );
          })()}

          <div className="mt-7 space-y-4 text-[16px] text-[#1C1917]/90 leading-[1.8] whitespace-pre-wrap">
            {activePost.body}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              disabled={threadBusy}
              onClick={handleToggleLike}
              className={`px-4 py-2 text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                liked
                  ? 'bg-[#8C2D19] text-[#FBF9F5]'
                  : 'border border-[#1C1917] text-[#1C1917] hover:bg-[#1C1917] hover:text-[#FBF9F5]'
              }`}
            >
              <ThumbsUp className="w-4 h-4" strokeWidth={1.75} />
              <span className="tabular-nums">
                {liked ? 'Endorsed' : 'Endorse'} {activePost.likeCount}
              </span>
            </button>

            <span className="text-xs text-[#6E675F] tabular-nums-mono">
              {activePost.commentCount} {activePost.commentCount === 1 ? 'reply' : 'replies'}
            </span>

            {canDeletePost && !confirmDeletePost && (
              <button
                type="button"
                onClick={() => setConfirmDeletePost(true)}
                className="ml-auto inline-flex items-center gap-1.5 text-xs text-[#6E675F] hover:text-[#8C2D19] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Thread</span>
              </button>
            )}

            {canDeletePost && confirmDeletePost && (
              <div className="ml-auto flex items-center gap-2 text-xs">
                <span className="text-[#8C2D19]">Delete this thread?</span>
                <button
                  type="button"
                  disabled={threadBusy}
                  onClick={handleDeletePost}
                  className="px-3 py-1 bg-[#8C2D19] text-[#FBF9F5] cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeletePost(false)}
                  className="px-3 py-1 border border-[#D8D1C6] text-[#57534E] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          {threadError && (
            <p className="mt-4 text-sm text-[#8C2D19] border border-[#8C2D19]/30 bg-[#8C2D19]/5 px-4 py-2.5">
              {threadError}
            </p>
          )}
        </article>

        {/* Replies Section */}
        <section className="pt-8">
          <h2 className="font-serif text-xl font-bold text-[#1C1917] mb-6 tabular-nums">
            Replies ({comments.length})
          </h2>

          <form onSubmit={handleAddComment} className="mb-10">
            <textarea
              rows={4}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              maxLength={LIMITS.COMMENT_BODY_MAX}
              placeholder={
                user
                  ? 'Add evidence, questions, or further reading (keep dialogue reasoned and respectful)...'
                  : 'Sign in to contribute a reply...'
              }
              className="w-full p-4 text-sm bg-[#FBF9F5] border border-[#D8D1C6] text-[#1C1917] placeholder:text-[#6E675F] focus:outline-none focus:border-[#8C2D19] resize-y leading-relaxed"
            />
            <div className="mt-3 flex items-center justify-between gap-4">
              <span className="text-xs text-[#6E675F] tabular-nums-mono">
                {commentText.length} / {LIMITS.COMMENT_BODY_MAX}
              </span>
              {user ? (
                <button
                  type="submit"
                  disabled={submittingComment || commentText.trim().length < LIMITS.COMMENT_BODY_MIN}
                  className="px-5 py-2 text-sm font-medium bg-[#1C1917] text-[#FBF9F5] hover:bg-[#8C2D19] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {submittingComment ? 'Posting…' : 'Post Reply'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onRequestLogin}
                  className="px-5 py-2 text-sm font-medium bg-[#1C1917] text-[#FBF9F5] hover:bg-[#8C2D19] transition-colors cursor-pointer"
                >
                  Sign In to Reply
                </button>
              )}
            </div>
          </form>

          {loadingComments ? (
            <p className="text-sm text-[#6E675F] py-6">Loading replies…</p>
          ) : comments.length === 0 ? (
            <p className="text-sm text-[#6E675F] py-6 border-t border-[#EBE6DF]">
              No replies yet. Share the first response.
            </p>
          ) : (
            <div className="divide-y divide-[#D8D1C6] border-t border-[#D8D1C6]">
              {comments.map((c) => {
                const canDeleteComment = Boolean(user && (user.uid === c.authorId || isAdmin));
                return (
                  <div key={c.id} className="py-5">
                    <div className="flex items-center justify-between gap-4 text-xs text-[#6E675F] mb-2">
                      <div>
                        <span className="font-medium text-[#1C1917]">{c.authorName}</span>
                        <span className="mx-2" aria-hidden="true">
                          ·
                        </span>
                        <span className="tabular-nums-mono">{formatDateShort(c.createdAt)}</span>
                      </div>
                      {canDeleteComment && (
                        <button
                          type="button"
                          disabled={threadBusy}
                          onClick={() => handleDeleteComment(c.id)}
                          className="text-[#6E675F] hover:text-[#8C2D19] cursor-pointer"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                    <p className="text-sm text-[#1C1917]/90 leading-[1.8] whitespace-pre-wrap">
                      {c.body}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    );
  }

  // Forum List View
  return (
    <div className="max-w-[1200px] mx-auto px-6 py-12 lg:py-14">
      <header className="pb-8 border-b border-[#D8D1C6] flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs font-mono tracking-[0.14em] text-[#8C2D19] mb-2">
            Public Forum · Evidence & Dialogue
          </p>
          <h1 className="font-serif text-3xl lg:text-4xl font-bold text-[#1C1917] text-balance">
            Community Forum
          </h1>
          <p className="mt-3 text-sm lg:text-base text-[#57534E] leading-relaxed">
            Discuss existential risk, labor dignity, regulation, and research findings with fellow readers. Please ground arguments in evidence and mutual respect.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCompose}
          className="px-5 py-2.5 text-sm font-medium bg-[#1C1917] text-[#FBF9F5] hover:bg-[#8C2D19] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
        >
          <Plus className="w-4 h-4" strokeWidth={1.75} />
          <span>New Thread</span>
        </button>
      </header>

      {/* Filter Toolbar */}
      <div className="py-6 border-b border-[#D8D1C6] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter threads by category">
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
          {POST_CATEGORIES.map((cat) => (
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
            <button
              type="button"
              onClick={() => setSortBy('latest')}
              className={`px-2.5 py-1 transition-colors cursor-pointer ${
                sortBy === 'latest'
                  ? 'bg-[#FBF9F5] text-[#1C1917] font-medium'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              Latest
            </button>
            <button
              type="button"
              onClick={() => setSortBy('popular')}
              className={`px-2.5 py-1 transition-colors cursor-pointer ${
                sortBy === 'popular'
                  ? 'bg-[#FBF9F5] text-[#1C1917] font-medium'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              Most Endorsed
            </button>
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
              placeholder="Search threads..."
              className="pl-9 pr-3 py-1.5 text-sm bg-[#FBF9F5] border border-[#D8D1C6] text-[#1C1917] placeholder:text-[#6E675F] focus:outline-none focus:border-[#8C2D19] w-52"
            />
          </div>
        </div>
      </div>

      {/* Posts List */}
      {loadingPosts ? (
        <div className="py-16 text-center text-sm text-[#6E675F]">Loading discussions…</div>
      ) : filteredPosts.length === 0 ? (
        <div className="my-10 py-16 px-6 text-center border border-[#D8D1C6] bg-[#FBF9F5]">
          <MessageSquare className="w-7 h-7 text-[#6E675F]/70 mx-auto mb-3" strokeWidth={1.5} />
          <p className="font-serif text-lg font-bold text-[#1C1917] mb-2">
            {posts.length === 0 ? 'No threads yet' : 'No threads match this filter'}
          </p>
          <p className="text-sm text-[#57534E] max-w-md mx-auto mb-6">
            Open the first discussion on an alarming development, an essay from the archive, or how communities can preserve human agency.
          </p>
          <button
            type="button"
            onClick={handleOpenCompose}
            className="px-5 py-2.5 text-sm font-medium bg-[#1C1917] text-[#FBF9F5] hover:bg-[#8C2D19] transition-colors cursor-pointer"
          >
            Start a Discussion
          </button>
        </div>
      ) : (
        <div className="divide-y divide-[#D8D1C6]">
          {filteredPosts.map((post) => (
            <article
              key={post.id}
              onClick={() => onSelectPost(post.id)}
              className="py-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-baseline group cursor-pointer"
            >
              <div className="md:col-span-3 text-xs text-[#6E675F]">
                <span className="text-[#8C2D19] font-medium">{post.category}</span>
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span>{post.authorName}</span>
                <div className="mt-1 tabular-nums-mono">{formatDateShort(post.createdAt)}</div>
              </div>
              <div className="md:col-span-7">
                <h2 className="font-serif text-xl font-bold text-[#1C1917] group-hover:text-[#8C2D19] transition-colors leading-snug">
                  {post.title}
                </h2>
                <p className="mt-2 text-sm text-[#57534E] leading-relaxed line-clamp-2">
                  {post.body}
                </p>
                {post.linkedArticleTitle && (
                  <p className="mt-2 text-xs text-[#6E675F]">
                    Referenced: “{post.linkedArticleTitle}”
                  </p>
                )}
              </div>
              <div className="md:col-span-2 md:text-right text-xs text-[#6E675F] tabular-nums-mono whitespace-nowrap">
                {post.likeCount} endorsed · {post.commentCount} replies
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Compose Post Modal */}
      {showCompose && (
        <div
          className="fixed inset-0 z-50 bg-[#1C1917]/50 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="compose-post-title"
        >
          <div className="w-full max-w-2xl bg-[#FBF9F5] border border-[#D8D1C6] p-6 lg:p-8 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-[#D8D1C6] mb-6">
              <h2 id="compose-post-title" className="font-serif text-xl font-bold text-[#1C1917]">
                Start a New Discussion
              </h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={handleCloseCompose}
                className="p-1 text-[#57534E] hover:text-[#1C1917] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {draftLinkedArticle && (
              <div className="mb-5 px-4 py-2.5 bg-[#EBE6DF] text-xs text-[#1C1917] flex items-center justify-between gap-3">
                <span className="truncate">Referenced: “{draftLinkedArticle.title}”</span>
                <button
                  type="button"
                  onClick={onClearDraftLink}
                  className="text-[#6E675F] hover:text-[#8C2D19] shrink-0 cursor-pointer"
                >
                  Remove
                </button>
              </div>
            )}

            <form onSubmit={handleCreatePost} className="space-y-4">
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
                  placeholder="Summarize your core question or argument (4–140 characters)"
                  className="w-full px-3.5 py-2 text-sm bg-[#F7F4EE] border border-[#D8D1C6] focus:outline-none focus:border-[#8C2D19]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#1C1917] mb-1.5">
                  Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as PostCategory)}
                  className="w-full px-3.5 py-2 text-sm bg-[#F7F4EE] border border-[#D8D1C6] focus:outline-none focus:border-[#8C2D19]"
                >
                  {POST_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#1C1917] mb-1.5">
                  Body *
                </label>
                <textarea
                  required
                  rows={7}
                  minLength={LIMITS.POST_BODY_MIN}
                  maxLength={LIMITS.POST_BODY_MAX}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Share observations, concerns, or concrete cases with credible sources where possible..."
                  className="w-full px-3.5 py-2 text-sm bg-[#F7F4EE] border border-[#D8D1C6] focus:outline-none focus:border-[#8C2D19] resize-y leading-relaxed"
                />
              </div>

              {postError && <p className="text-xs text-[#8C2D19]">{postError}</p>}

              <div className="pt-3 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={handleCloseCompose}
                  className="px-4 py-2 text-sm text-[#57534E] border border-[#D8D1C6] hover:text-[#1C1917] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingPost}
                  className="px-5 py-2 text-sm font-medium bg-[#1C1917] text-[#FBF9F5] hover:bg-[#8C2D19] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {submittingPost ? 'Publishing…' : 'Publish Thread'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
