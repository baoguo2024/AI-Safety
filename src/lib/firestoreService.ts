import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  LIMITS,
  type ArticleCategory,
  type CommunityArticle,
  type CommunityPost,
  type PostCategory,
  type PostComment,
  type UserBookmark,
} from '../types';

export function formatDateShort(ts: Timestamp | null | undefined | string): string {
  if (!ts) return 'Just now';
  if (typeof ts === 'string') return ts;
  try {
    const date = ts.toDate();
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  } catch {
    return 'Recent';
  }
}

function toMillis(ts: Timestamp | null | undefined): number {
  if (!ts) return 0;
  try {
    return ts.toMillis();
  } catch {
    return 0;
  }
}

function getSafeAuthorName(fallbackName?: string | null): string {
  const raw = (fallbackName || auth.currentUser?.displayName || 'Community Member').trim();
  return raw.slice(0, LIMITS.DISPLAY_NAME_MAX) || 'Community Member';
}

function sanitizeId(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.length > 0 && trimmed.length <= LIMITS.ID_MAX && LIMITS.ID_REGEX.test(trimmed)) {
    return trimmed;
  }
  return '';
}

function sanitizeOptionalUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (!/^https?:\/\/.+/.test(trimmed)) {
    throw new Error('Source URL must begin with http:// or https://');
  }
  return trimmed.slice(0, LIMITS.SOURCE_URL_MAX);
}

// ------------------------------------------------------------------
// Private User Profile
// ------------------------------------------------------------------
export async function syncPrivateUserProfile(uid: string, email: string, displayName: string) {
  const path = `users/${uid}/private/profile`;
  const ref = doc(db, 'users', uid, 'private', 'profile');
  try {
    const snap = await getDoc(ref);
    const safeName = displayName.trim().slice(0, LIMITS.DISPLAY_NAME_MAX) || 'Community Member';
    if (!snap.exists()) {
      await setDoc(ref, {
        uid,
        displayName: safeName,
        email: email.slice(0, 200),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (snap.data().displayName !== safeName) {
      await updateDoc(ref, {
        displayName: safeName,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ------------------------------------------------------------------
// Bookmarks (Owner-Only)
// ------------------------------------------------------------------
export async function fetchUserBookmarks(userId: string): Promise<UserBookmark[]> {
  const path = `users/${userId}/bookmarks`;
  try {
    const q = query(
      collection(db, 'users', userId, 'bookmarks'),
      where('userId', '==', userId),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<UserBookmark, 'id'>),
      }))
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function toggleUserBookmark(
  userId: string,
  payload: {
    articleId: string;
    title: string;
    category: ArticleCategory;
    sourceType: 'curated' | 'community';
  },
  currentlyBookmarked: boolean,
): Promise<boolean> {
  const cleanId = sanitizeId(payload.articleId);
  if (!cleanId) throw new Error('Invalid article identifier');
  const path = `users/${userId}/bookmarks/${cleanId}`;
  const ref = doc(db, 'users', userId, 'bookmarks', cleanId);
  try {
    if (currentlyBookmarked) {
      await deleteDoc(ref);
      return false;
    }
    await setDoc(ref, {
      userId,
      articleId: cleanId,
      title: payload.title.trim().slice(0, LIMITS.BOOKMARK_TITLE_MAX),
      category: payload.category,
      sourceType: payload.sourceType,
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ------------------------------------------------------------------
// Community-Submitted Articles
// ------------------------------------------------------------------
export async function fetchCommunityArticles(maxCount = 50): Promise<CommunityArticle[]> {
  const path = 'articles';
  try {
    const q = query(
      collection(db, 'articles'),
      where('status', '==', 'published'),
      limit(maxCount),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CommunityArticle, 'id'>),
      }))
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCommunityArticle(input: {
  title: string;
  summary: string;
  content: string;
  originalAuthor: string;
  sourceName: string;
  sourceUrl: string;
  category: ArticleCategory;
}): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in before submitting an article.');

  const title = input.title.trim();
  const summary = input.summary.trim();
  const content = input.content.trim();
  const originalAuthor = input.originalAuthor.trim();
  const sourceName = input.sourceName.trim().slice(0, LIMITS.SOURCE_NAME_MAX);
  const sourceUrl = sanitizeOptionalUrl(input.sourceUrl);

  if (title.length < LIMITS.TITLE_MIN || title.length > LIMITS.TITLE_MAX) {
    throw new Error(`Title must be between ${LIMITS.TITLE_MIN} and ${LIMITS.TITLE_MAX} characters.`);
  }
  if (summary.length < LIMITS.SUMMARY_MIN || summary.length > LIMITS.SUMMARY_MAX) {
    throw new Error(`Summary must be between ${LIMITS.SUMMARY_MIN} and ${LIMITS.SUMMARY_MAX} characters.`);
  }
  if (content.length < LIMITS.ARTICLE_CONTENT_MIN || content.length > LIMITS.ARTICLE_CONTENT_MAX) {
    throw new Error(`Content must be between ${LIMITS.ARTICLE_CONTENT_MIN} and ${LIMITS.ARTICLE_CONTENT_MAX} characters.`);
  }
  if (!originalAuthor || originalAuthor.length > LIMITS.AUTHOR_NAME_MAX) {
    throw new Error(`Original author must be between 1 and ${LIMITS.AUTHOR_NAME_MAX} characters.`);
  }

  const ref = doc(collection(db, 'articles'));
  const path = `articles/${ref.id}`;
  try {
    await setDoc(ref, {
      title,
      summary,
      content,
      originalAuthor,
      sourceName,
      sourceUrl,
      category: input.category,
      authorId: user.uid,
      authorName: getSafeAuthorName(user.displayName),
      status: 'published',
      endorsementCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCommunityArticle(articleId: string): Promise<void> {
  const path = `articles/${articleId}`;
  try {
    await deleteDoc(doc(db, 'articles', articleId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function hasUserEndorsedArticle(articleId: string, userId: string): Promise<boolean> {
  const path = `articles/${articleId}/endorsements/${userId}`;
  try {
    const snap = await getDoc(doc(db, 'articles', articleId, 'endorsements', userId));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function toggleArticleEndorsement(
  articleId: string,
  userId: string,
  currentlyEndorsed: boolean,
): Promise<boolean> {
  const path = `articles/${articleId}/endorsements/${userId}`;
  const batch = writeBatch(db);
  const articleRef = doc(db, 'articles', articleId);
  const endorseRef = doc(db, 'articles', articleId, 'endorsements', userId);
  try {
    if (currentlyEndorsed) {
      batch.delete(endorseRef);
      batch.update(articleRef, {
        endorsementCount: increment(-1),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      return false;
    }
    batch.set(endorseRef, {
      userId,
      createdAt: serverTimestamp(),
    });
    batch.update(articleRef, {
      endorsementCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ------------------------------------------------------------------
// Community Posts, Likes & Comments
// ------------------------------------------------------------------
export async function fetchCommunityPosts(maxCount = 50): Promise<CommunityPost[]> {
  const path = 'posts';
  try {
    const q = query(
      collection(db, 'posts'),
      where('status', '==', 'published'),
      limit(maxCount),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CommunityPost, 'id'>),
      }))
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchUserPosts(userId: string, maxCount = 30): Promise<CommunityPost[]> {
  const path = 'posts';
  try {
    const q = query(
      collection(db, 'posts'),
      where('status', '==', 'published'),
      where('authorId', '==', userId),
      limit(maxCount),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CommunityPost, 'id'>),
      }))
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCommunityPost(input: {
  title: string;
  body: string;
  category: PostCategory;
  linkedArticleId?: string;
  linkedArticleTitle?: string;
}): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in before publishing a post.');

  const title = input.title.trim();
  const body = input.body.trim();
  const linkedArticleId = input.linkedArticleId ? sanitizeId(input.linkedArticleId) : '';
  const linkedArticleTitle = (input.linkedArticleTitle || '').trim().slice(0, LIMITS.TITLE_MAX);

  if (title.length < LIMITS.TITLE_MIN || title.length > LIMITS.TITLE_MAX) {
    throw new Error(`Title must be between ${LIMITS.TITLE_MIN} and ${LIMITS.TITLE_MAX} characters.`);
  }
  if (body.length < LIMITS.POST_BODY_MIN || body.length > LIMITS.POST_BODY_MAX) {
    throw new Error(`Body must be between ${LIMITS.POST_BODY_MIN} and ${LIMITS.POST_BODY_MAX} characters.`);
  }

  const ref = doc(collection(db, 'posts'));
  const path = `posts/${ref.id}`;
  try {
    await setDoc(ref, {
      title,
      body,
      category: input.category,
      authorId: user.uid,
      authorName: getSafeAuthorName(user.displayName),
      linkedArticleId,
      linkedArticleTitle,
      status: 'published',
      likeCount: 0,
      commentCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCommunityPost(postId: string): Promise<void> {
  const path = `posts/${postId}`;
  try {
    await deleteDoc(doc(db, 'posts', postId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function hasUserLikedPost(postId: string, userId: string): Promise<boolean> {
  const path = `posts/${postId}/likes/${userId}`;
  try {
    const snap = await getDoc(doc(db, 'posts', postId, 'likes', userId));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function togglePostLike(
  postId: string,
  userId: string,
  currentlyLiked: boolean,
): Promise<boolean> {
  const path = `posts/${postId}/likes/${userId}`;
  const batch = writeBatch(db);
  const postRef = doc(db, 'posts', postId);
  const likeRef = doc(db, 'posts', postId, 'likes', userId);
  try {
    if (currentlyLiked) {
      batch.delete(likeRef);
      batch.update(postRef, {
        likeCount: increment(-1),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      return false;
    }
    batch.set(likeRef, {
      userId,
      createdAt: serverTimestamp(),
    });
    batch.update(postRef, {
      likeCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchPostComments(postId: string, maxCount = 100): Promise<PostComment[]> {
  const path = `posts/${postId}/comments`;
  try {
    const q = query(
      collection(db, 'posts', postId, 'comments'),
      where('postId', '==', postId),
      limit(maxCount),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<PostComment, 'id'>),
      }))
      .sort((a, b) => toMillis(a.createdAt) - toMillis(b.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createPostComment(postId: string, bodyText: string): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in before posting a reply.');

  const body = bodyText.trim();
  if (body.length < LIMITS.COMMENT_BODY_MIN || body.length > LIMITS.COMMENT_BODY_MAX) {
    throw new Error(`Reply must be between ${LIMITS.COMMENT_BODY_MIN} and ${LIMITS.COMMENT_BODY_MAX} characters.`);
  }

  const commentRef = doc(collection(db, 'posts', postId, 'comments'));
  const postRef = doc(db, 'posts', postId);
  const path = `posts/${postId}/comments/${commentRef.id}`;
  const batch = writeBatch(db);
  try {
    batch.set(commentRef, {
      postId,
      authorId: user.uid,
      authorName: getSafeAuthorName(user.displayName),
      body,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(postRef, {
      commentCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return commentRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deletePostComment(postId: string, commentId: string): Promise<void> {
  const path = `posts/${postId}/comments/${commentId}`;
  const batch = writeBatch(db);
  try {
    batch.delete(doc(db, 'posts', postId, 'comments', commentId));
    batch.update(doc(db, 'posts', postId), {
      commentCount: increment(-1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
