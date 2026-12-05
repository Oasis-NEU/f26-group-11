"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import type { Comment, Post } from "@/lib/types";
import { useApp, useResource } from "./provider";
import {
  Avatar,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Modal,
  SignInPrompt,
  Time,
} from "./ui";
import { DeletePostDialog, PostCard, PostComposer } from "./discussions";
import { MembershipButton } from "./courses";
import { Icon } from "./icons";

/** Order an arbitrary flat API response as a thread; tolerate missing parents and cycles. */
function threadOrder(comments: Comment[]) {
  const children = new Map<number | null, Comment[]>();
  const ids = new Set(comments.map((c) => c.comment_id));
  comments.forEach((comment) => {
    const key =
      comment.parent_comment_id !== null && ids.has(comment.parent_comment_id)
        ? comment.parent_comment_id
        : null;
    children.set(key, [...(children.get(key) || []), comment]);
  });
  const result: { comment: Comment; depth: number }[] = [];
  const stack = (children.get(null) || [])
    .slice()
    .reverse()
    .map((comment) => ({ comment, depth: 0 }));
  const seen = new Set<number>();
  while (stack.length) {
    const next = stack.pop()!;
    if (seen.has(next.comment.comment_id)) continue;
    seen.add(next.comment.comment_id);
    result.push(next);
    (children.get(next.comment.comment_id) || [])
      .slice()
      .reverse()
      .forEach((comment) => stack.push({ comment, depth: next.depth + 1 }));
  }
  return result;
}

function EditComment({
  comment,
  onClose,
  onSaved,
}: {
  comment: Comment;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { request } = useApp();
  const [content, setContent] = useState(comment.content);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const save = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await request(`/comments/${comment.comment_id}`, {
        method: "PATCH",
        body: { content: content.trim() },
      });
      onSaved();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Your reply couldn’t be updated.",
      );
    } finally {
      setPending(false);
    }
  };
  return (
    <Modal
      title="Edit your reply"
      onClose={() => {
        if (!pending) onClose();
      }}
    >
      <form className="form-stack" onSubmit={save}>
        <label>
          Reply
          <textarea
            autoFocus
            rows={5}
            maxLength={1000}
            required
            value={content}
            onChange={(event) => setContent(event.target.value)}
          />
        </label>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="modal-actions">
          <button
            className="button button-secondary"
            type="button"
            disabled={pending}
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            className="button button-primary"
            disabled={pending || !content.trim()}
          >
            {pending ? "Saving…" : "Save reply"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function PostDetailPage({ id }: { id: string }) {
  const app = useApp();
  const router = useRouter();
  const post = useResource<Post>(app.signedIn ? `/posts/${id}` : null);
  const comments = useResource<Comment[]>(
    app.signedIn ? `/posts/${id}/comments` : null,
  );
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editComment, setEditComment] = useState<Comment | null>(null);
  const [deleteComment, setDeleteComment] = useState<Comment | null>(null);
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const [content, setContent] = useState("");
  const [pending, setPending] = useState(false);
  const [deletePending, setDeletePending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const replyRef = useRef<HTMLTextAreaElement>(null);

  if (!app.ready)
    return (
      <div className="page-loading" role="status">
        Loading conversation…
      </div>
    );
  if (!app.signedIn) return <SignInPrompt />;
  if (post.error)
    return <ErrorState message={post.error} retry={post.reload} />;
  if (!post.data)
    return (
      <div className="page-loading" role="status">
        Loading conversation…
      </div>
    );
  const data = post.data;
  const course = app.communities.find(
    (c) => c.community_id === data.community_id,
  );
  const member = app.joined.some((c) => c.community_id === data.community_id);

  const reply = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await app.request(`/posts/${id}/comments`, {
        method: "POST",
        body: {
          content: content.trim(),
          parent_comment_id: replyTo?.comment_id || null,
        },
      });
      setContent("");
      setReplyTo(null);
      comments.reload();
      app.notify("Your reply has been added.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Your reply couldn’t be added.",
      );
    } finally {
      setPending(false);
    }
  };
  const removeComment = async () => {
    if (!deleteComment) return;
    setDeletePending(true);
    setDeleteError(null);
    try {
      await app.request(`/comments/${deleteComment.comment_id}`, {
        method: "DELETE",
      });
      setDeleteComment(null);
      setReplyTo(null);
      comments.reload();
      app.notify("Reply deleted.");
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Your reply couldn’t be deleted.",
      );
    } finally {
      setDeletePending(false);
    }
  };

  return (
    <div className="page-enter post-detail-page">
      <Link
        className="breadcrumb"
        href={course ? `/courses/${course.slug}` : "/my-courses"}
      >
        {course?.course_code || "My courses"}
        <Icon name="chevron" size={13} />
        <span>Conversation</span>
      </Link>
      <PostCard
        post={data}
        detail
        onChange={post.setData}
        onEdit={() => setEditing(true)}
        onDelete={() => setDeleting(true)}
      />
      <section className="comments-section">
        <div className="section-title-row">
          <h2>Keep the conversation going</h2>
          {comments.data && (
            <span className="badge">
              {comments.data.length}{" "}
              {comments.data.length === 1 ? "reply" : "replies"}
            </span>
          )}
        </div>
        {comments.error && (
          <ErrorState message={comments.error} retry={comments.reload} />
        )}
        {comments.loading ? (
          <p className="muted" role="status">
            Loading replies…
          </p>
        ) : comments.data?.length ? (
          <div className="comments-list">
            {threadOrder(comments.data).map(({ comment, depth }) => (
              <article
                className="comment"
                key={comment.comment_id}
                style={{ marginLeft: `${Math.min(depth, 3) * 20}px` }}
              >
                <Avatar
                  name={comment.author_name || "Classmate"}
                  url={
                    comment.author_id === app.userId
                      ? app.profile?.avatar_url
                      : null
                  }
                />
                <div className="comment-main">
                  <div className="comment-meta">
                    <strong>
                      {comment.author_name || "Classmate"}
                      {comment.author_id === app.userId && (
                        <span className="you-label">you</span>
                      )}
                    </strong>
                    <Time
                      value={comment.created_at}
                      edited={comment.created_at !== comment.updated_at}
                    />
                  </div>
                  {comment.parent_comment_id !== null && (
                    <span className="reply-context">
                      Replying to{" "}
                      {comments.data?.find(
                        (c) => c.comment_id === comment.parent_comment_id,
                      )?.author_name || "a classmate"}
                    </span>
                  )}
                  <p>{comment.content}</p>
                  <div className="comment-actions">
                    {member && (
                      <button
                        onClick={() => {
                          setReplyTo(comment);
                          replyRef.current?.focus();
                          replyRef.current?.scrollIntoView({
                            behavior: "smooth",
                            block: "center",
                          });
                        }}
                      >
                        Reply
                      </button>
                    )}
                    {comment.author_id === app.userId && (
                      <>
                        <button onClick={() => setEditComment(comment)}>
                          Edit
                        </button>
                        <button
                          onClick={() => {
                            setDeleteError(null);
                            setDeleteComment(comment);
                          }}
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          !comments.error && (
            <EmptyState icon="message" title="A fresh conversation">
              Be the first to add a thought, a question, or a little
              encouragement.
            </EmptyState>
          )
        )}
        {member ? (
          <form className="reply-form form-stack" onSubmit={reply}>
            <label htmlFor="reply-body">
              {replyTo
                ? `Replying to ${replyTo.author_name || "a classmate"}`
                : "Add your voice"}
            </label>
            {replyTo && (
              <button
                type="button"
                className="text-button cancel-reply"
                onClick={() => setReplyTo(null)}
              >
                Cancel reply
              </button>
            )}
            <textarea
              id="reply-body"
              ref={replyRef}
              rows={4}
              maxLength={1000}
              required
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="A good thought starts a better conversation…"
            />
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <div className="section-row">
              <small className="muted">{content.length} / 1,000</small>
              <button
                className="button button-primary"
                disabled={pending || !content.trim()}
              >
                {pending ? "Posting…" : "Post reply"}
              </button>
            </div>
          </form>
        ) : (
          course && (
            <div className="join-to-reply">
              <div>
                <strong>Have something to add?</strong>
                <p>Join {course.course_code} to post a reply.</p>
              </div>
              <MembershipButton course={course} />
            </div>
          )
        )}
      </section>
      {editing && course && (
        <PostComposer
          course={course}
          post={data}
          onClose={() => setEditing(false)}
          onSaved={(saved) => {
            post.setData(saved);
            setEditing(false);
            app.notify("Post updated.");
          }}
        />
      )}{" "}
      {deleting && (
        <DeletePostDialog
          post={data}
          onClose={() => setDeleting(false)}
          onDeleted={() => {
            app.notify("Conversation deleted.");
            router.push(course ? `/courses/${course.slug}` : "/my-courses");
          }}
        />
      )}{" "}
      {editComment && (
        <EditComment
          comment={editComment}
          onClose={() => setEditComment(null)}
          onSaved={() => {
            setEditComment(null);
            comments.reload();
            app.notify("Reply updated.");
          }}
        />
      )}{" "}
      {deleteComment && (
        <ConfirmDialog
          title="Delete this reply?"
          description="This also removes any replies underneath it. This can’t be undone."
          pending={deletePending}
          error={deleteError}
          onClose={() => setDeleteComment(null)}
          onConfirm={() => void removeComment()}
        />
      )}
    </div>
  );
}
