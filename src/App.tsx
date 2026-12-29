import { useCallback, useEffect, useState } from 'react';
import { ArchiveView, type ArchiveSourceFilter } from './components/ArchiveView';
import { ArticleReaderView } from './components/ArticleReaderView';
import { CharterView } from './components/CharterView';
import { CommunityView } from './components/CommunityView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { LoginModal } from './components/LoginModal';
import { ProfileView } from './components/ProfileView';
import { TimelineView } from './components/TimelineView';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CURATED_ARTICLES } from './data/curatedArticles';
import { formatFriendlyError } from './lib/firebase';
import {
  fetchCommunityArticles,
  fetchCommunityPosts,
  fetchUserBookmarks,
  toggleUserBookmark,
} from './lib/firestoreService';
import type {
  ActiveArticleView,
  AppRoute,
  ArticleCategory,
  CommunityArticle,
  CommunityPost,
  ExternalDispatch,
  UserBookmark,
} from './types';

function AppContent() {
  const { user, authReady } = useAuth();
  const [route, setRoute] = useState<AppRoute>('home');
  const [archiveSourceFilter, setArchiveSourceFilter] = useState<ArchiveSourceFilter>('all');
  const [activeArticle, setActiveArticle] = useState<ActiveArticleView | null>(null);
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);

  const [communityArticles, setCommunityArticles] = useState<CommunityArticle[]>([]);
  const [loadingArticles, setLoadingArticles] = useState(true);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [bookmarks, setBookmarks] = useState<UserBookmark[]>([]);
  const [loadingBookmarks, setLoadingBookmarks] = useState(false);
  const [dataNotice, setDataNotice] = useState<string | null>(null);

  const [draftLinkedArticle, setDraftLinkedArticle] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [composeTrigger, setComposeTrigger] = useState(0);

  const loadPublicContent = useCallback(async () => {
    setLoadingArticles(true);
    setLoadingPosts(true);
    try {
      const [arts, postList] = await Promise.all([
        fetchCommunityArticles(50),
        fetchCommunityPosts(50),
      ]);
      setCommunityArticles(arts);
      setPosts(postList);
    } catch (err) {
      setDataNotice(formatFriendlyError(err));
    } finally {
      setLoadingArticles(false);
      setLoadingPosts(false);
    }
  }, []);

  const refreshPosts = useCallback(async () => {
    try {
      const postList = await fetchCommunityPosts(50);
      setPosts(postList);
    } catch (err) {
      setDataNotice(formatFriendlyError(err));
    }
  }, []);

  const refreshArticles = useCallback(async () => {
    try {
      const arts = await fetchCommunityArticles(50);
      setCommunityArticles(arts);
    } catch (err) {
      setDataNotice(formatFriendlyError(err));
    }
  }, []);

  const loadBookmarks = useCallback(async (uid: string) => {
    setLoadingBookmarks(true);
    try {
      const list = await fetchUserBookmarks(uid);
      setBookmarks(list);
    } catch {
      setBookmarks([]);
    } finally {
      setLoadingBookmarks(false);
    }
  }, []);

  useEffect(() => {
    void loadPublicContent();
  }, [loadPublicContent]);

  useEffect(() => {
    if (!authReady) return;
    if (user) {
      void loadBookmarks(user.uid);
    } else {
      setBookmarks([]);
    }
  }, [authReady, user, loadBookmarks]);

  const navigate = (next: AppRoute) => {
    setRoute(next);
    setActiveArticle(null);
    if (next === 'archive') {
      setArchiveSourceFilter('all');
    }
    if (next !== 'community') {
      setSelectedPostId(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenDispatches = () => {
    setArchiveSourceFilter('dispatches');
    setActiveArticle(null);
    setRoute('archive');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDiscussDispatch = (dispatch: ExternalDispatch) => {
    handleDiscussArticle(dispatch.id, dispatch.title);
  };

  const handleOpenArticle = (target: ActiveArticleView) => {
    setActiveArticle(target);
    setRoute('archive');
  };

  const handleOpenPost = (postId: string) => {
    setActiveArticle(null);
    setSelectedPostId(postId);
    setRoute('community');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartDiscussion = () => {
    if (!user) {
      setLoginOpen(true);
      return;
    }
    setActiveArticle(null);
    setSelectedPostId(null);
    setRoute('community');
    setComposeTrigger((n) => n + 1);
  };

  const handleDiscussArticle = (articleId: string, articleTitle: string) => {
    if (!user) {
      setLoginOpen(true);
      return;
    }
    setDraftLinkedArticle({ id: articleId, title: articleTitle });
    setActiveArticle(null);
    setSelectedPostId(null);
    setRoute('community');
    setComposeTrigger((n) => n + 1);
  };

  const handleToggleBookmark = async (payload: {
    articleId: string;
    title: string;
    category: ArticleCategory;
    sourceType: 'curated' | 'community';
  }) => {
    if (!user) {
      setLoginOpen(true);
      return;
    }
    const existing = bookmarks.some((b) => b.articleId === payload.articleId);
    await toggleUserBookmark(user.uid, payload, existing);
    await loadBookmarks(user.uid);
  };

  const handleRemoveBookmark = async (bm: UserBookmark) => {
    if (!user) return;
    await toggleUserBookmark(
      user.uid,
      {
        articleId: bm.articleId,
        title: bm.title,
        category: bm.category,
        sourceType: bm.sourceType,
      },
      true,
    );
    setBookmarks((prev) => prev.filter((item) => item.id !== bm.id));
  };

  const handlePostMutated = (postId: string, patch: Partial<CommunityPost>) => {
    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, ...patch } : p)));
  };

  const handlePostRemoved = (postId: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
  };

  const handleArticleDeleted = (articleId: string) => {
    setCommunityArticles((prev) => prev.filter((a) => a.id !== articleId));
    setActiveArticle(null);
    setRoute('archive');
  };

  const handleEndorsementChanged = (articleId: string, delta: number) => {
    setCommunityArticles((prev) =>
      prev.map((a) =>
        a.id === articleId
          ? { ...a, endorsementCount: Math.max(0, a.endorsementCount + delta) }
          : a,
      ),
    );
  };

  const activeCurated =
    activeArticle?.sourceType === 'curated'
      ? CURATED_ARTICLES.find((a) => a.id === activeArticle.id)
      : undefined;
  const activeCommunity =
    activeArticle?.sourceType === 'community'
      ? communityArticles.find((a) => a.id === activeArticle.id)
      : undefined;
  const isActiveBookmarked = activeArticle
    ? bookmarks.some((b) => b.articleId === activeArticle.id)
    : false;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F4EE] text-[#1C1917]">
      <Header
        route={route}
        onNavigate={navigate}
        onRequestLogin={() => setLoginOpen(true)}
      />

      {dataNotice && (
        <div className="max-w-[1200px] w-full mx-auto px-6 pt-4">
          <div className="border border-[#8C2D19]/30 bg-[#8C2D19]/5 px-4 py-2.5 text-xs text-[#8C2D19] flex items-center justify-between gap-4">
            <span>{dataNotice}</span>
            <button
              type="button"
              onClick={() => setDataNotice(null)}
              className="underline cursor-pointer whitespace-nowrap"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {activeArticle ? (
          <ArticleReaderView
            target={activeArticle}
            curated={activeCurated}
            community={activeCommunity}
            isBookmarked={isActiveBookmarked}
            onToggleBookmark={handleToggleBookmark}
            onBack={() => setActiveArticle(null)}
            onDiscussArticle={handleDiscussArticle}
            onArticleDeleted={handleArticleDeleted}
            onEndorsementChanged={handleEndorsementChanged}
            onRequestLogin={() => setLoginOpen(true)}
          />
        ) : route === 'home' ? (
          <HomeView
            communityArticles={communityArticles}
            posts={posts}
            loadingPosts={loadingPosts}
            onNavigate={navigate}
            onOpenDispatches={handleOpenDispatches}
            onOpenArticle={handleOpenArticle}
            onOpenPost={handleOpenPost}
            onStartDiscussion={handleStartDiscussion}
          />
        ) : route === 'archive' ? (
          <ArchiveView
            communityArticles={communityArticles}
            loadingArticles={loadingArticles}
            initialSourceFilter={archiveSourceFilter}
            onOpenArticle={handleOpenArticle}
            onDiscussDispatch={handleDiscussDispatch}
            onArticleCreated={refreshArticles}
            onRequestLogin={() => setLoginOpen(true)}
          />
        ) : route === 'community' ? (
          <CommunityView
            posts={posts}
            loadingPosts={loadingPosts}
            selectedPostId={selectedPostId}
            draftLinkedArticle={draftLinkedArticle}
            openComposeTrigger={composeTrigger}
            onSelectPost={setSelectedPostId}
            onClearDraftLink={() => setDraftLinkedArticle(null)}
            onRefreshPosts={refreshPosts}
            onPostMutated={handlePostMutated}
            onPostRemoved={handlePostRemoved}
            onOpenArticle={handleOpenArticle}
            onRequestLogin={() => setLoginOpen(true)}
          />
        ) : route === 'timeline' ? (
          <TimelineView />
        ) : route === 'charter' ? (
          <CharterView onNavigate={navigate} />
        ) : (
          <ProfileView
            bookmarks={bookmarks}
            loadingBookmarks={loadingBookmarks}
            onOpenArticle={handleOpenArticle}
            onOpenPost={handleOpenPost}
            onRemoveBookmark={handleRemoveBookmark}
            onRequestLogin={() => setLoginOpen(true)}
          />
        )}
      </main>

      <Footer onNavigate={navigate} />
      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ErrorBoundary>
  );
}
