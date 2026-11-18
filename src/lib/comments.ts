import { supabase } from "@/integrations/supabase/client";
import type { MonographComment, CommentReply, ReviewTag } from "@/integrations/supabase/types";

const STORAGE_PREFIX = "libris_comments_";

/**
 * Fetch monograph peer-review comments and nested replies
 */
export async function fetchMonographComments(bookId: string): Promise<MonographComment[]> {
  try {
    const { data: comments, error } = await (supabase
      .from("monograph_comments") as any)
      .select("*, replies:comment_replies(*)")
      .eq("book_id", bookId)
      .order("created_at", { ascending: false });

    if (!error && comments && comments.length > 0) {
      return comments.map((c: any) => ({
        ...c,
        replies: (c.replies || []).sort(
          (a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        ),
      }));
    }
  } catch (err) {
    console.warn("Could not query monograph comments from Supabase, checking local cache:", err);
  }

  // Fallback to localStorage cache
  if (typeof window !== "undefined") {
    try {
      const cached = localStorage.getItem(`${STORAGE_PREFIX}${bookId}`);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch {
      // ignore
    }
  }

  return [];
}

/**
 * Submit a new monograph comment or annotation
 */
export async function createMonographComment(input: {
  bookId: string;
  userId?: string | null;
  userName: string;
  userAvatar?: string | null;
  userTitle?: string | null;
  pageNumber?: number | null;
  selectedPassage?: string | null;
  reviewTag: ReviewTag;
  commentText: string;
}): Promise<MonographComment> {
  const newComment: MonographComment = {
    id: `comment-${Date.now()}`,
    book_id: input.bookId,
    user_id: input.userId || null,
    user_name: input.userName,
    user_avatar: input.userAvatar || null,
    user_title: input.userTitle || "Research Scholar",
    page_number: input.pageNumber || null,
    selected_passage: input.selectedPassage || null,
    review_tag: input.reviewTag,
    comment_text: input.commentText,
    is_resolved: false,
    likes_count: 0,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    replies: [],
  };

  try {
    const { data, error } = await (supabase
      .from("monograph_comments") as any)
      .insert({
        book_id: input.bookId,
        user_id: input.userId || null,
        user_name: input.userName,
        user_avatar: input.userAvatar || null,
        user_title: input.userTitle || "Research Scholar",
        page_number: input.pageNumber || null,
        selected_passage: input.selectedPassage || null,
        review_tag: input.reviewTag,
        comment_text: input.commentText,
      })
      .select()
      .maybeSingle();

    if (!error && data) {
      newComment.id = data.id;
    }
  } catch (err) {
    console.warn("Could not insert comment to Supabase, persisting locally:", err);
  }

  // Sync to local storage
  if (typeof window !== "undefined") {
    try {
      const existing = await fetchMonographComments(input.bookId);
      const filteredExisting = existing.filter((c) => c.id !== newComment.id);
      const updated = [newComment, ...filteredExisting];
      localStorage.setItem(`${STORAGE_PREFIX}${input.bookId}`, JSON.stringify(updated));
    } catch {
      // ignore
    }
  }

  return newComment;
}

/**
 * Submit a reply to a monograph comment
 */
export async function createCommentReply(input: {
  commentId: string;
  bookId: string;
  userId?: string | null;
  userName: string;
  userAvatar?: string | null;
  userTitle?: string | null;
  replyText: string;
}): Promise<CommentReply> {
  const newReply: CommentReply = {
    id: `reply-${Date.now()}`,
    comment_id: input.commentId,
    user_id: input.userId || null,
    user_name: input.userName,
    user_avatar: input.userAvatar || null,
    user_title: input.userTitle || "Research Scholar",
    reply_text: input.replyText,
    created_at: new Date().toISOString(),
  };

  try {
    const { data, error } = await (supabase
      .from("comment_replies") as any)
      .insert({
        comment_id: input.commentId,
        user_id: input.userId || null,
        user_name: input.userName,
        user_avatar: input.userAvatar || null,
        user_title: input.userTitle || "Research Scholar",
        reply_text: input.replyText,
      })
      .select()
      .maybeSingle();

    if (!error && data) {
      newReply.id = data.id;
    }
  } catch (err) {
    console.warn("Could not insert comment reply to Supabase, persisting locally:", err);
  }

  // Sync to local storage
  if (typeof window !== "undefined") {
    try {
      const existing = await fetchMonographComments(input.bookId);
      const updated = existing.map((c) => {
        if (c.id === input.commentId) {
          const filteredReplies = (c.replies || []).filter((r) => r.id !== newReply.id);
          return {
            ...c,
            replies: [...filteredReplies, newReply],
          };
        }
        return c;
      });
      localStorage.setItem(`${STORAGE_PREFIX}${input.bookId}`, JSON.stringify(updated));
    } catch {
      // ignore
    }
  }

  return newReply;
}

/**
 * Toggle resolved status on a methodological critique
 */
export async function toggleCommentResolved(
  commentId: string,
  bookId: string,
  isResolved: boolean
): Promise<boolean> {
  try {
    await (supabase
      .from("monograph_comments") as any)
      .update({ is_resolved: isResolved })
      .eq("id", commentId);
  } catch (err) {
    console.warn("Could not update comment resolved status in Supabase:", err);
  }

  // Update local storage
  if (typeof window !== "undefined") {
    try {
      const existing = await fetchMonographComments(bookId);
      const updated = existing.map((c) => (c.id === commentId ? { ...c, is_resolved: isResolved } : c));
      localStorage.setItem(`${STORAGE_PREFIX}${bookId}`, JSON.stringify(updated));
    } catch {
      // ignore
    }
  }

  return isResolved;
}

/**
 * Increment like count on an insightful comment
 */
export async function likeComment(
  commentId: string,
  bookId: string,
  currentCount: number
): Promise<number> {
  const newCount = currentCount + 1;
  try {
    await (supabase
      .from("monograph_comments") as any)
      .update({ likes_count: newCount })
      .eq("id", commentId);
  } catch (err) {
    console.warn("Could not like comment in Supabase:", err);
  }

  // Update local storage
  if (typeof window !== "undefined") {
    try {
      const existing = await fetchMonographComments(bookId);
      const updated = existing.map((c) => (c.id === commentId ? { ...c, likes_count: newCount } : c));
      localStorage.setItem(`${STORAGE_PREFIX}${bookId}`, JSON.stringify(updated));
    } catch {
      // ignore
    }
  }

  return newCount;
}
