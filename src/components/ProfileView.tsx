import { useEffect, useState } from 'react';
import { Bookmark, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchUserPosts, formatDateShort } from '../lib/firestoreService';
import type { ActiveArticleView, CommunityPost, UserBookmark } from '../types';

interface ProfileViewProps {
  bookmarks: UserBookmark[];
  loadingBookmarks: boolean;
  onOpenArticle: (target: ActiveArticleView) => void;
  onOpenPost: (postId: string) => void;
  onRemoveBookmark: (bookmark: UserBookmark) => Promise<void>;
  onRequestLogin: () => void;
}

export function ProfileView({
  bookmarks,
  loadingBookmarks,
  onOpenArticle,
  onOpenPost,
  onRemoveBookmark,
  onRequestLogin,
}: ProfileViewProps) {
  const { user, isAdmin, logout, authBusy } = useAuth();
  const [myPosts, setMyPosts] = useState<CommunityPost[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!user) {
      setMyPosts([]);
      return;
    }
    setLoadingPosts(true);
    fetchUserPosts(user.uid)
      .then((rows) => {
        if (!cancelled) setMyPosts(rows);
      })
      .catch(() => {
        if (!cancelled) setMyPosts([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingPosts(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  if (!user) {
    return (
      <div className="max-w-[700px] mx-auto px-6 py-20 text-center">
        <h1 className="font-serif text-2xl font-bold text-[#1C1917] mb-3">
          Sign in to view your profile
        </h1>
        <p className="text-sm text-[#57534E] leading-relaxed mb-6">
          Save articles across devices, submit recommended reading, and manage your community threads.
        </p>
        <button
          type="button"
          onClick={onRequestLogin}
          className="px-6 py-2.5 text-sm font-medium bg-[#1C1917] text-[#FBF9F5] hover:bg-[#8C2D19] transition-colors cursor-pointer"
        >
          Sign In with Google
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1000px] mx-auto px-6 py-12 lg:py-14">
      <header className="pb-8 border-b border-[#1C1917] flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div>
          <p className="text-xs font-mono tracking-[0.14em] text-[#8C2D19] mb-2">
            Member Profile {isAdmin ? '· Moderator' : ''}
          </p>
          <h1 className="font-serif text-3xl font-bold text-[#1C1917]">
            {user.displayName || 'Community Member'}
          </h1>
          <p className="mt-1.5 text-sm text-[#57534E]">{user.email}</p>
        </div>

        <button
          type="button"
          disabled={authBusy}
          onClick={() => void logout()}
          className="px-4 py-2 text-sm text-[#57534E] border border-[#D8D1C6] hover:border-[#8C2D19] hover:text-[#8C2D19] transition-colors inline-flex items-center gap-2 self-start sm:self-auto cursor-pointer"
        >
          <LogOut className="w-4 h-4" strokeWidth={1.75} />
          <span>Sign Out</span>
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 mt-10">
        {/* Bookmarks */}
        <section className="lg:col-span-6">
          <div className="flex items-baseline justify-between pb-3 border-b border-[#D8D1C6]">
            <h2 className="font-serif text-xl font-bold text-[#1C1917]">Saved Articles</h2>
            <span className="text-xs font-mono tabular-nums text-[#6E675F]">
              {bookmarks.length}
            </span>
          </div>

          {loadingBookmarks ? (
            <p className="py-8 text-sm text-[#6E675F]">Loading saved articles…</p>
          ) : bookmarks.length === 0 ? (
            <div className="py-10 text-center border-b border-[#EBE6DF]">
              <Bookmark className="w-5 h-5 text-[#6E675F]/70 mx-auto mb-2" strokeWidth={1.5} />
              <p className="text-sm text-[#57534E]">You have not saved any articles yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-[#D8D1C6]">
              {bookmarks.map((bm) => (
                <div key={bm.id} className="py-4 flex items-start justify-between gap-4">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenArticle({ sourceType: bm.sourceType, id: bm.articleId })
                    }
                    className="text-left group cursor-pointer"
                  >
                    <p className="text-xs text-[#6E675F] mb-1">
                      {bm.category} · {bm.sourceType === 'curated' ? 'Curated' : 'Community'}
                    </p>
                    <h3 className="font-serif text-base font-bold text-[#1C1917] group-hover:text-[#8C2D19] transition-colors">
                      {bm.title}
                    </h3>
                  </button>
                  <button
                    type="button"
                    onClick={() => void onRemoveBookmark(bm)}
                    className="text-xs text-[#6E675F] hover:text-[#8C2D19] whitespace-nowrap shrink-0 cursor-pointer pt-1"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Authored Posts */}
        <section className="lg:col-span-6">
          <div className="flex items-baseline justify-between pb-3 border-b border-[#D8D1C6]">
            <h2 className="font-serif text-xl font-bold text-[#1C1917]">My Threads</h2>
            <span className="text-xs font-mono tabular-nums text-[#6E675F]">
              {myPosts.length}
            </span>
          </div>

          {loadingPosts ? (
            <p className="py-8 text-sm text-[#6E675F]">Loading threads…</p>
          ) : myPosts.length === 0 ? (
            <div className="py-10 text-center border-b border-[#EBE6DF]">
              <p className="text-sm text-[#57534E]">You have not started any discussions yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-[#D8D1C6]">
              {myPosts.map((post) => (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => onOpenPost(post.id)}
                  className="w-full text-left py-4 group cursor-pointer block"
                >
                  <p className="text-xs text-[#6E675F] mb-1 tabular-nums-mono">
                    {post.category} · {formatDateShort(post.createdAt)} · {post.commentCount}{' '}
                    {post.commentCount === 1 ? 'reply' : 'replies'}
                  </p>
                  <h3 className="font-serif text-base font-bold text-[#1C1917] group-hover:text-[#8C2D19] transition-colors">
                    {post.title}
                  </h3>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
