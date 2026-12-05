import type { Comment, Community, Post, Profile, Professor } from "./types";

export const DEMO_USER_ID = "00000000-0000-4000-8000-000000000001";
export const DEMO_STORAGE_KEY = "khouryconnect-demo-v1";
export interface DemoState {
  version: 1;
  profile: Profile;
  communities: Community[];
  professors: Record<string, Professor[]>;
  joined: number[];
  posts: Post[];
  comments: Comment[];
}

export function createDemoState(): DemoState {
  const now = Date.now();
  const ago = (hours: number) => new Date(now - hours * 3600000).toISOString();
  const courses = [
    [
      1,
      "CS 1800",
      "Discrete Structures",
      "Logic, proofs, and a new way of thinking about computer science.",
      "cs1800",
    ],
    [
      2,
      "CS 2500",
      "Fundamentals of Computer Science 1",
      "Build a foundation in programming, problem solving, and program design.",
      "cs2500",
    ],
    [
      3,
      "CS 3500",
      "Object-Oriented Design",
      "Design thoughtful software with abstractions, patterns, and testing.",
      "cs3500",
    ],
    [
      4,
      "CS 3200",
      "Database Design",
      "From relational models to real-world queries. Make your data make sense.",
      "cs3200",
    ],
    [
      5,
      "DS 3000",
      "Foundations of Data Science",
      "Ask better questions. Find patterns. Tell stories with data.",
      "ds3000",
    ],
    [
      6,
      "CY 2550",
      "Foundations of Cybersecurity",
      "Explore the systems, people, and principles behind a more secure world.",
      "cy2550",
    ],
  ];
  return {
    version: 1,
    profile: {
      user_id: DEMO_USER_ID,
      email: "alex.chen@northeastern.edu",
      first_name: "Alex",
      last_name: "Chen",
      display_name: "Alex Chen",
      year: "Sophomore",
      major: "Computer Science",
      minor: "Mathematics",
      bio: "Learning by building. Always up for a good study session and a better cup of coffee.",
      avatar_url: null,
    },
    communities: courses.map(([id, code, name, description, slug]) => ({
      community_id: Number(id),
      course_code: String(code),
      course_name: String(name),
      description: String(description),
      slug: String(slug),
      created_at: ago(720),
    })),
    professors: {
      cs1800: [
        { prof_id: "p1", first_name: "Maya", last_name: "Patel" },
        { prof_id: "p2", first_name: "Daniel", last_name: "Brooks" },
        { prof_id: "p3", first_name: "Sarah", last_name: "Kim" },
      ],
      cs2500: [
        { prof_id: "p4", first_name: "James", last_name: "Rivera" },
        { prof_id: "p5", first_name: "Emily", last_name: "Park" },
      ],
      cs3500: [
        { prof_id: "p6", first_name: "Oliver", last_name: "Reed" },
        { prof_id: "p7", first_name: "Nina", last_name: "Shah" },
      ],
      cs3200: [{ prof_id: "p8", first_name: "Rachel", last_name: "Morgan" }],
      ds3000: [
        { prof_id: "p9", first_name: "Sofia", last_name: "Martinez" },
        { prof_id: "p10", first_name: "Ethan", last_name: "Wright" },
      ],
      cy2550: [{ prof_id: "p11", first_name: "Amara", last_name: "Okafor" }],
    },
    joined: [1, 4],
    posts: [
      {
        post_id: 1,
        community_id: 1,
        author_id: "peer-maya",
        author_name: "Maya Johnson",
        title: "Anyone else finally having that induction ‘aha’ moment?",
        content:
          "The domino analogy finally clicked for me today. Proving the base case gets the first domino standing, and the inductive step shows that every domino knocks over the next.\n\nIf you’re working through the problem set, what helped you understand the inductive hypothesis?",
        created_at: ago(2),
        updated_at: ago(2),
        score: 18,
        my_vote: null,
      },
      {
        post_id: 2,
        community_id: 1,
        author_id: DEMO_USER_ID,
        author_name: "Alex Chen",
        title: "Library study group for the next problem set",
        content:
          "A few of us are meeting at Snell tomorrow afternoon to work through the practice problems together. Bring your questions (and your favorite proof technique).\n\nAnyone interested in joining?",
        created_at: ago(5),
        updated_at: ago(5),
        score: 12,
        my_vote: 1,
      },
      {
        post_id: 3,
        community_id: 1,
        author_id: "peer-jamie",
        author_name: "Jamie Wu",
        title: "A little resource that helped with set notation",
        content:
          "I made a one-page reference for unions, intersections, complements, and power sets. My best tip: draw the Venn diagram before trying to simplify the expression. It makes De Morgan’s laws much easier to remember.",
        created_at: ago(24),
        updated_at: ago(24),
        score: 9,
        my_vote: null,
      },
      {
        post_id: 4,
        community_id: 4,
        author_id: "peer-sam",
        author_name: "Sam Taylor",
        title: "When would you use a LEFT JOIN instead of an INNER JOIN?",
        content:
          "Working on the schema project and trying to list every course, including the ones that don’t have students yet. Is a LEFT JOIN the right approach here?",
        created_at: ago(3),
        updated_at: ago(3),
        score: 7,
        my_vote: null,
      },
      {
        post_id: 5,
        community_id: 3,
        author_id: "peer-nina",
        author_name: "Nina Singh",
        title: "What makes a good abstraction?",
        content:
          "I keep coming back to this question while refactoring my project. How do you decide when an interface is actually helpful?",
        created_at: ago(12),
        updated_at: ago(12),
        score: 6,
        my_vote: null,
      },
    ],
    comments: [
      {
        comment_id: 1,
        post_id: 1,
        parent_comment_id: null,
        author_id: "peer-sam",
        author_name: "Sam Taylor",
        content:
          "Writing out what P(k) actually says before the inductive step was a game changer for me.",
        created_at: ago(1.5),
        updated_at: ago(1.5),
      },
      {
        comment_id: 2,
        post_id: 1,
        parent_comment_id: 1,
        author_id: DEMO_USER_ID,
        author_name: "Alex Chen",
        content:
          "Yes! And keeping the hypothesis separate from what you’re trying to prove.",
        created_at: ago(1),
        updated_at: ago(1),
      },
      {
        comment_id: 3,
        post_id: 1,
        parent_comment_id: null,
        author_id: "peer-jamie",
        author_name: "Jamie Wu",
        content:
          "I like thinking of it as a ladder: a first rung, and a way to climb from any rung to the next.",
        created_at: ago(0.5),
        updated_at: ago(0.5),
      },
    ],
  };
}

export class DemoError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** A local, explicit demo of the same API contracts. Never used as a live-service fallback. */
export function handleDemoRequest(
  state: DemoState,
  method: string,
  path: string,
  body: Record<string, unknown> = {},
): unknown {
  const url = new URL(path, "https://demo.local");
  const parts = url.pathname.split("/").filter(Boolean);
  const now = () => new Date().toISOString();
  const fail = (status: number, message: string): never => {
    throw new DemoError(status, message);
  };
  const own = (author: string) => {
    if (author !== DEMO_USER_ID)
      fail(403, "You can only change your own contributions.");
  };
  const member = (id: number) => {
    if (!state.joined.includes(id))
      fail(403, "Join this course to contribute to the discussion.");
  };
  const name = () =>
    state.profile.display_name ||
    [state.profile.first_name, state.profile.last_name]
      .filter(Boolean)
      .join(" ") ||
    "Husky";
  const text = (value: unknown, limit: number) =>
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.trim().length <= limit
      ? value.trim()
      : fail(422, "Please enter text within the character limit.");
  const removeThread = (id: number) => {
    const ids = new Set([id]);
    let previous = 0;
    while (previous !== ids.size) {
      previous = ids.size;
      state.comments.forEach((comment) => {
        if (
          comment.parent_comment_id !== null &&
          ids.has(comment.parent_comment_id)
        )
          ids.add(comment.comment_id);
      });
    }
    state.comments = state.comments.filter(
      (comment) => !ids.has(comment.comment_id),
    );
  };
  if (parts[0] === "health") return { status: "ok", database: "ok" };
  if (path === "/users/me/communities" && method === "GET")
    return state.communities.filter((c) =>
      state.joined.includes(c.community_id),
    );
  if (path === "/users/me") {
    if (method === "PATCH") {
      const allowed = [
        "first_name",
        "last_name",
        "year",
        "major",
        "minor",
        "display_name",
        "bio",
        "avatar_url",
      ];
      for (const [key, value] of Object.entries(body)) {
        if (
          !allowed.includes(key) ||
          (value !== null && typeof value !== "string")
        )
          fail(422, "This profile field cannot be changed.");
      }
      Object.assign(state.profile, body);
      state.posts
        .filter((p) => p.author_id === DEMO_USER_ID)
        .forEach((p) => {
          p.author_name = name();
        });
      state.comments
        .filter((c) => c.author_id === DEMO_USER_ID)
        .forEach((c) => {
          c.author_name = name();
        });
    }
    return state.profile;
  }
  if (parts[0] === "communities") {
    if (!parts[1]) return state.communities;
    const community =
      state.communities.find((c) => c.slug === parts[1]) ||
      fail(404, "Course not found.");
    if (!parts[2]) return community;
    if (parts[2] === "professors")
      return state.professors[community.slug] || [];
    if (parts[2] === "members") {
      if (method === "POST") {
        if (state.joined.includes(community.community_id))
          fail(409, "You’ve already joined this course.");
        state.joined.push(community.community_id);
      } else {
        if (!state.joined.includes(community.community_id))
          fail(404, "You haven’t joined this course.");
        state.joined = state.joined.filter(
          (id) => id !== community.community_id,
        );
      }
      return;
    }
    if (parts[2] === "posts") {
      if (method === "POST") {
        member(community.community_id);
        const post: Post = {
          post_id: Math.max(0, ...state.posts.map((p) => p.post_id)) + 1,
          author_id: DEMO_USER_ID,
          author_name: name(),
          community_id: community.community_id,
          title: text(body.title, 300),
          content: text(body.content, 10000),
          created_at: now(),
          updated_at: now(),
          score: 0,
          my_vote: null,
        };
        state.posts.unshift(post);
        return post;
      }
      const before = url.searchParams.get("before");
      return state.posts
        .filter(
          (p) =>
            p.community_id === community.community_id &&
            (!before || p.created_at < before),
        )
        .sort(
          (a, b) =>
            b.created_at.localeCompare(a.created_at) || b.post_id - a.post_id,
        )
        .slice(0, Number(url.searchParams.get("limit") || 20));
    }
  }
  if (parts[0] === "posts") {
    const post =
      state.posts.find((p) => p.post_id === Number(parts[1])) ||
      fail(404, "Post not found.");
    if (parts[2] === "vote") {
      const value = method === "DELETE" ? null : body.value;
      if (value !== null && value !== -1 && value !== 1)
        fail(422, "Choose an upvote or a downvote.");
      post.score += Number(value) - Number(post.my_vote);
      post.my_vote = value as 1 | -1 | null;
      return;
    }
    if (parts[2] === "comments") {
      if (method === "GET")
        return state.comments.filter((c) => c.post_id === post.post_id);
      member(post.community_id);
      const parent = body.parent_comment_id ?? null;
      if (
        parent !== null &&
        !state.comments.some(
          (c) => c.comment_id === parent && c.post_id === post.post_id,
        )
      )
        fail(409, "The comment you’re replying to no longer exists.");
      const comment: Comment = {
        comment_id: Math.max(0, ...state.comments.map((c) => c.comment_id)) + 1,
        post_id: post.post_id,
        parent_comment_id: parent as number | null,
        author_id: DEMO_USER_ID,
        author_name: name(),
        content: text(body.content, 1000),
        created_at: now(),
        updated_at: now(),
      };
      state.comments.push(comment);
      return comment;
    }
    if (method === "PATCH") {
      own(post.author_id);
      if (body.title != null) post.title = text(body.title, 300);
      if (body.content != null) post.content = text(body.content, 10000);
      post.updated_at = now();
    }
    if (method === "DELETE") {
      own(post.author_id);
      state.posts = state.posts.filter((p) => p.post_id !== post.post_id);
      state.comments = state.comments.filter((c) => c.post_id !== post.post_id);
      return;
    }
    return post;
  }
  if (parts[0] === "comments") {
    const comment =
      state.comments.find((c) => c.comment_id === Number(parts[1])) ||
      fail(404, "Comment not found.");
    own(comment.author_id);
    if (method === "DELETE") {
      removeThread(comment.comment_id);
      return;
    }
    comment.content = text(body.content, 1000);
    comment.updated_at = now();
    return comment;
  }
  fail(404, "Not found.");
}
