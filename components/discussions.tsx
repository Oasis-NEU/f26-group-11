"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import { useApp, useResource } from "./provider";
import type { Community, Post } from "@/lib/types";
import {
  Avatar,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Modal,
  SignInPrompt,
  Time,
} from "./ui";
import { Icon } from "./icons";
import { MembershipButton, ProfessorList } from "./courses";

export function PostComposer({
  course,
  post,
  onClose,
  onSaved,
}: {
  course: Community;
  post?: Post;
  onClose: () => void;
  onSaved: (post: Post) => void;
}) {
  const { request } = useApp();
  const [title, setTitle] = useState(post?.title || "");
  const [content, setContent] = useState(post?.content || "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const saved = await request<Post>(
        post ? `/posts/${post.post_id}` : `/communities/${course.slug}/posts`,
        {
          method: post ? "PATCH" : "POST",
          body: { title: title.trim(), content: content.trim() },
        },
      );
      onSaved(saved);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Your post couldn’t be saved.",
      );
    } finally {
      setPending(false);
    }
  };
  return (
    <Modal
      title={post ? "Edit your post" : "Start a conversation"}
      onClose={() => {
        if (!pending) onClose();
      }}
      wide
    >
      <form onSubmit={submit} className="form-stack">
        <div className="composer-course">
          <Icon name="book" size={17} />
          {course.course_code}
          <span>{course.course_name}</span>
        </div>
        <label>
          Title
          <input
            autoFocus
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={300}
            required
            placeholder="What’s on your mind?"
          />
        </label>
        <label>
          Your post
          <textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            maxLength={10000}
            required
            rows={8}
            placeholder="Ask a question, share something useful, or bring your classmates together."
          />
        </label>
        <div className="section-row">
          <small className="muted">Keep it kind. Keep it curious.</small>
          <small className="muted">
            {content.length.toLocaleString()} / 10,000
          </small>
        </div>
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
            disabled={pending || !title.trim() || !content.trim()}
          >
            {pending ? "Saving…" : post ? "Save changes" : "Publish post"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function VoteControl({
  post,
  onChange,
}: {
  post: Post;
  onChange: (post: Post) => void;
}) {
  const { request, notify } = useApp();
  const [pending, setPending] = useState(false);
  const vote = async (value: 1 | -1) => {
    if (pending) return;
    setPending(true);
    try {
      const next = post.my_vote === value ? null : value;
      await request(`/posts/${post.post_id}/vote`, {
        method: next === null ? "DELETE" : "PUT",
        ...(next === null ? {} : { body: { value: next } }),
      });
      onChange({
        ...post,
        my_vote: next,
        score: post.score - Number(post.my_vote) + Number(next),
      });
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Your vote couldn’t be saved.",
      );
    } finally {
      setPending(false);
    }
  };
  return (
    <div className="vote-control" aria-label="Vote on post">
      <button
        aria-label="Upvote"
        aria-pressed={post.my_vote === 1}
        disabled={pending}
        className={post.my_vote === 1 ? "selected" : ""}
        onClick={() => void vote(1)}
      >
        <Icon name="up" size={18} />
      </button>
      <span aria-label={`${post.score} points`} aria-live="polite">
        {post.score}
      </span>
      <button
        aria-label="Downvote"
        aria-pressed={post.my_vote === -1}
        disabled={pending}
        className={post.my_vote === -1 ? "selected" : ""}
        onClick={() => void vote(-1)}
      >
        <Icon name="down" size={18} />
      </button>
    </div>
  );
}

export function PostCard({
  post,
  detail = false,
  onChange,
  onEdit,
  onDelete,
}: {
  post: Post;
  detail?: boolean;
  onChange: (post: Post) => void;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  const { userId, profile } = useApp();
  return (
    <article className={`post-card ${detail ? "post-card-detail" : ""}`}>
      <div className="post-author-row">
        <Avatar
          name={post.author_name || "Classmate"}
          url={post.author_id === userId ? profile?.avatar_url : null}
        />
        <span>
          <strong>
            {post.author_name || "Classmate"}
            {post.author_id === userId && (
              <span className="you-label">you</span>
            )}
          </strong>
          <small>
            <Time
              value={post.created_at}
              edited={post.updated_at !== post.created_at}
            />
          </small>
        </span>
        {detail && post.author_id === userId && (
          <div className="post-owner-actions">
            <button
              className="icon-button"
              aria-label="Edit post"
              onClick={onEdit}
            >
              <Icon name="edit" size={17} />
            </button>
            <button
              className="icon-button danger-text"
              aria-label="Delete post"
              onClick={onDelete}
            >
              <Icon name="trash" size={17} />
            </button>
          </div>
        )}
      </div>
      {detail ? (
        <h1 className="post-detail-title">{post.title}</h1>
      ) : (
        <Link href={`/posts/${post.post_id}`} className="post-title-link">
          <h3>{post.title}</h3>
        </Link>
      )}
      <p className={detail ? "post-body" : "post-excerpt"}>{post.content}</p>
      <div className="post-actions">
        <VoteControl post={post} onChange={onChange} />
        {!detail && (
          <Link href={`/posts/${post.post_id}`} className="discussion-link">
            <Icon name="message" size={17} />
            Join the discussion
          </Link>
        )}
      </div>
    </article>
  );
}

export function CommunityPage({ slug }: { slug: string }) {
  const app = useApp();
  const router = useRouter();
  const course = useResource<Community>(`/communities/${slug}`);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const [composing, setComposing] = useState(false);
  const loadId = useRef(0);
  const busy = useRef(false);
  const member = app.joined.some((c) => c.slug === slug);
  const load = useCallback(
    async (before?: string) => {
      if (before && busy.current) return;
      busy.current = true;
      const current = ++loadId.current;
      setLoading(true);
      setError(null);
      try {
        const data = await app.request<Post[]>(
          `/communities/${slug}/posts?limit=20${before ? `&before=${encodeURIComponent(before)}` : ""}`,
        );
        if (current !== loadId.current) return;
        setPosts((previous) =>
          before
            ? [
                ...previous,
                ...data.filter(
                  (p) => !previous.some((old) => old.post_id === p.post_id),
                ),
              ]
            : data,
        );
        setMore(data.length === 20);
      } catch (err) {
        if (current === loadId.current)
          setError(
            err instanceof Error ? err.message : "Discussions are unavailable.",
          );
      } finally {
        if (current === loadId.current) {
          setLoading(false);
          busy.current = false;
        }
      }
    },
    [app.request, slug],
  );
  useEffect(() => {
    setPosts([]);
    if (app.ready && app.signedIn) void load();
    else setLoading(false);
    return () => {
      loadId.current++;
      busy.current = false;
    };
  }, [app.ready, app.signedIn, app.userId, load]);

  if (course.error)
    return <ErrorState message={course.error} retry={course.reload} />;
  if (!course.data)
    return (
      <div className="page-loading" role="status">
        Finding your community…
      </div>
    );
  const data = course.data;
  return (
    <div className="page-enter">
      <Link href="/" className="breadcrumb">
        Find courses <Icon name="chevron" size={13} />
        <span>{data.course_code}</span>
      </Link>
      <section className="community-hero">
        <div>
          <div className="eyebrow">YOUR COURSE COMMUNITY</div>
          <h1>
            {data.course_code}
            <span>{data.course_name}</span>
          </h1>
          <p>
            {data.description ||
              "A space to ask questions, share ideas, and learn together."}
          </p>
        </div>
        <MembershipButton course={data} />
      </section>
      <div className="discussion-layout">
        <section>
          <div className="section-title-row">
            <div>
              <h2>Conversations</h2>
              <p>Good questions belong here.</p>
            </div>
            {app.signedIn && (
              <button
                className="button button-primary"
                onClick={() => setComposing(true)}
                disabled={!member}
                title={
                  !member
                    ? "Join this course to start a conversation"
                    : undefined
                }
              >
                <Icon name="plus" size={17} />
                New post
              </button>
            )}
          </div>
          {!app.ready ? (
            <div className="page-loading">Loading…</div>
          ) : !app.signedIn ? (
            <SignInPrompt title="There’s a conversation waiting for you" />
          ) : (
            <>
              {!member && (
                <div className="notice">
                  <Icon name="info" size={18} />
                  <p>
                    You’re welcome to look around. Join this course to start a
                    conversation or reply.
                  </p>
                </div>
              )}
              {error && (
                <ErrorState message={error} retry={() => void load()} />
              )}
              {posts.length ? (
                <div className="post-feed">
                  {posts.map((post) => (
                    <PostCard
                      key={post.post_id}
                      post={post}
                      onChange={(changed) =>
                        setPosts((current) =>
                          current.map((p) =>
                            p.post_id === changed.post_id ? changed : p,
                          ),
                        )
                      }
                    />
                  ))}
                </div>
              ) : loading ? (
                <div className="post-card">
                  <div className="skeleton" />
                  <div className="skeleton skeleton-block" />
                </div>
              ) : (
                !error && (
                  <EmptyState
                    icon="message"
                    title="Be the first to say hello"
                    action={
                      member ? (
                        <button
                          className="button button-primary"
                          onClick={() => setComposing(true)}
                        >
                          Start a conversation
                        </button>
                      ) : (
                        <MembershipButton course={data} />
                      )
                    }
                  >
                    Every good community starts with a question. What’s yours?
                  </EmptyState>
                )
              )}
              {more && (
                <div className="load-more">
                  <button
                    className="button button-secondary"
                    disabled={loading}
                    onClick={() => void load(posts.at(-1)?.created_at)}
                  >
                    {loading ? "Loading…" : "More conversations"}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
        <aside className="community-details">
          <div className="panel">
            <div className="panel-title">
              <Icon name="book" size={18} />
              <h3>About this course</h3>
            </div>
            <p>{data.description || data.course_name}</p>
            <div className="panel-divider" />
            <ProfessorList slug={slug} />
          </div>
          <div className="community-guidelines">
            <Icon name="spark" size={22} />
            <h3>A little kindness goes a long way.</h3>
            <p>
              Ask freely. Share thoughtfully. We’re all figuring it out
              together.
            </p>
          </div>
        </aside>
      </div>
      {composing && (
        <PostComposer
          course={data}
          onClose={() => setComposing(false)}
          onSaved={(post) => {
            setComposing(false);
            app.notify("Your conversation is live.");
            router.push(`/posts/${post.post_id}`);
          }}
        />
      )}
    </div>
  );
}

export function DeletePostDialog({
  post,
  onClose,
  onDeleted,
}: {
  post: Post;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const { request } = useApp();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const remove = async () => {
    setPending(true);
    try {
      await request(`/posts/${post.post_id}`, { method: "DELETE" });
      onDeleted();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Your post couldn’t be deleted.",
      );
    } finally {
      setPending(false);
    }
  };
  return (
    <ConfirmDialog
      title="Delete this conversation?"
      description="This permanently removes your post and all of its replies. This can’t be undone."
      pending={pending}
      error={error}
      onClose={onClose}
      onConfirm={() => void remove()}
    />
  );
}
