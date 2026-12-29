# Security Specification — Human Threshold (AI Risk Archive & Community)

## 1. Data Invariants

1. **PII Isolation**: User email addresses live strictly in `/users/{userId}/private/profile` and are readable only by the owning user (`request.auth.uid == userId`) or a verified admin. Public collections (`articles`, `posts`, `comments`) never store emails.
2. **Identity Integrity**: Every created `article`, `post`, `comment`, `bookmark`, `like`, and `endorsement` must have its owner UID field equal to `request.auth.uid` and require `request.auth.token.email_verified == true`.
3. **Immutability**: `authorId`, `userId`, `postId`, and `createdAt` can never be mutated on update.
4. **Temporal Integrity**: All `createdAt` and `updatedAt` fields must strictly equal `request.time`.
5. **Relational Sync (Atomicity)**:
   - Adding/removing a post endorsement in `/posts/{postId}/likes/{userId}` must atomically update `posts/{postId}.likeCount` by `+1` or `-1` in the same batch (`existsAfter` / `getAfter`).
   - Adding/removing an article endorsement in `/articles/{articleId}/endorsements/{userId}` must atomically update `articles/{articleId}.endorsementCount` by `+1` or `-1`.
   - Adding a comment under `/posts/{postId}/comments/{commentId}` requires the parent post to exist with `status == 'published'` and must atomically increment `posts/{postId}.commentCount` by `+1`.
6. **Strict Query Scoping**: `allow list` on public `articles` and `posts` explicitly enforces `resource.data.status == 'published'`. Private collections strictly enforce `userId == request.auth.uid`.
7. **Zero Shadow Fields & Size Caps**: Every document enforces `hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update, and strict `.size()` bounds on every string and ID.
