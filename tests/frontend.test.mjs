import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createDemoState,
  DEMO_USER_ID,
  handleDemoRequest,
  DemoError,
} from "../lib/demo.ts";
import { apiRequest, ApiError } from "../lib/api.ts";

test("a nonmember must join before posting; membership is unique and leaving removes it", () => {
  const state = createDemoState();
  assert.throws(
    () =>
      handleDemoRequest(state, "POST", "/communities/cs2500/posts", {
        title: "Hi",
        content: "Hello",
      }),
    (error) => error instanceof DemoError && error.status === 403,
  );
  handleDemoRequest(state, "POST", "/communities/cs2500/members/me");
  assert.throws(
    () => handleDemoRequest(state, "POST", "/communities/cs2500/members/me"),
    (error) => error.status === 409,
  );
  assert.ok(
    handleDemoRequest(state, "GET", "/users/me/communities").some(
      (c) => c.slug === "cs2500",
    ),
  );
  const post = handleDemoRequest(state, "POST", "/communities/cs2500/posts", {
    title: "  Study group  ",
    content: "  This afternoon  ",
  });
  assert.equal(post.author_id, DEMO_USER_ID);
  assert.equal(post.title, "Study group");
  handleDemoRequest(state, "DELETE", "/communities/cs2500/members/me");
  assert.throws(
    () =>
      handleDemoRequest(state, "POST", `/posts/${post.post_id}/comments`, {
        content: "Hello",
      }),
    (error) => error.status === 403,
  );
});

test("changing or removing a vote adjusts the score once", () => {
  const state = createDemoState();
  const post = state.posts[0];
  const score = post.score;
  handleDemoRequest(state, "PUT", `/posts/${post.post_id}/vote`, { value: 1 });
  handleDemoRequest(state, "PUT", `/posts/${post.post_id}/vote`, { value: 1 });
  assert.equal(post.score, score + 1);
  handleDemoRequest(state, "PUT", `/posts/${post.post_id}/vote`, { value: -1 });
  assert.equal(post.score, score - 1);
  handleDemoRequest(state, "DELETE", `/posts/${post.post_id}/vote`);
  handleDemoRequest(state, "DELETE", `/posts/${post.post_id}/vote`);
  assert.equal(post.score, score);
  assert.equal(post.my_vote, null);
});

test("ownership checks prevent editing or deleting someone else’s content", () => {
  const state = createDemoState();
  for (const method of ["PATCH", "DELETE"]) {
    assert.throws(
      () => handleDemoRequest(state, method, "/posts/1", { title: "Oops" }),
      (error) => error.status === 403,
    );
    assert.throws(
      () =>
        handleDemoRequest(state, method, "/comments/1", { content: "Oops" }),
      (error) => error.status === 403,
    );
  }
});

test("comment parents must belong to the same post; deleting a thread removes its descendants", () => {
  const state = createDemoState();
  const own = handleDemoRequest(state, "POST", "/posts/1/comments", {
    content: "Parent",
  });
  const child = handleDemoRequest(state, "POST", "/posts/1/comments", {
    content: "Child",
    parent_comment_id: own.comment_id,
  });
  handleDemoRequest(state, "POST", "/posts/1/comments", {
    content: "Grandchild",
    parent_comment_id: child.comment_id,
  });
  assert.throws(
    () =>
      handleDemoRequest(state, "POST", "/posts/2/comments", {
        content: "Wrong post",
        parent_comment_id: own.comment_id,
      }),
    (error) => error.status === 409,
  );
  handleDemoRequest(state, "DELETE", `/comments/${own.comment_id}`);
  assert.ok(
    !state.comments.some(
      (c) =>
        c.comment_id === own.comment_id ||
        c.comment_id === child.comment_id ||
        c.content === "Grandchild",
    ),
  );
  assert.ok(state.comments.some((c) => c.comment_id === 1));
});

test("deleting a post removes its replies; profile edits preserve identity and update author names", () => {
  const state = createDemoState();
  handleDemoRequest(state, "POST", "/posts/2/comments", { content: "Reply" });
  handleDemoRequest(state, "PATCH", "/users/me", {
    display_name: "New name",
    bio: null,
  });
  assert.equal(
    state.posts.find((p) => p.post_id === 2).author_name,
    "New name",
  );
  assert.throws(
    () =>
      handleDemoRequest(state, "PATCH", "/users/me", {
        email: "new@example.com",
      }),
    (error) => error.status === 422,
  );
  handleDemoRequest(state, "DELETE", "/posts/2");
  assert.ok(!state.posts.some((p) => p.post_id === 2));
  assert.ok(!state.comments.some((c) => c.post_id === 2));
  const restored = JSON.parse(JSON.stringify(state));
  assert.equal(
    handleDemoRequest(restored, "GET", "/users/me").display_name,
    "New name",
  );
  assert.equal(
    handleDemoRequest(restored, "GET", "/users/me").user_id,
    DEMO_USER_ID,
  );
});

test("demo feeds respect page size and the API timestamp cursor", () => {
  const state = createDemoState();
  const page = handleDemoRequest(
    state,
    "GET",
    "/communities/cs1800/posts?limit=2",
  );
  assert.equal(page.length, 2);
  const next = handleDemoRequest(
    state,
    "GET",
    `/communities/cs1800/posts?limit=2&before=${encodeURIComponent(page[1].created_at)}`,
  );
  assert.equal(next.length, 1);
  assert.ok(next.every((p) => p.created_at < page[1].created_at));
  assert.ok(
    !next.some((p) => page.some((previous) => previous.post_id === p.post_id)),
  );
});

test("HTTP client forwards bearer tokens and JSON, and accepts 204 mutations", async (t) => {
  const mocked = t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "/api/backend/posts/7/vote");
    assert.equal(
      options.headers.get("Authorization"),
      "Bearer test-access-token",
    );
    assert.equal(options.headers.get("Content-Type"), "application/json");
    assert.equal(options.body, '{"value":-1}');
    assert.equal(options.cache, "no-store");
    return new Response(null, { status: 204 });
  });
  assert.equal(
    await apiRequest(
      "/posts/7/vote",
      { method: "PUT", body: { value: -1 } },
      "test-access-token",
    ),
    undefined,
  );
  assert.equal(mocked.mock.calls.length, 1);
});

test("HTTP failures remain failures instead of turning into demo data", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(JSON.stringify({ detail: "Join this community to post" }), {
        status: 403,
      }),
  );
  await assert.rejects(
    apiRequest("/communities/cs1800/posts", { method: "POST", body: {} }),
    (error) =>
      error instanceof ApiError &&
      error.status === 403 &&
      error.message === "Join this community to post",
  );
});

test("validation arrays and transport errors yield readable messages", async (t) => {
  const mocked = t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(JSON.stringify({ detail: [{ msg: "invalid" }] }), {
        status: 422,
      }),
  );
  await assert.rejects(
    apiRequest("/users/me"),
    (error) =>
      error.status === 422 && error.message.includes("check the information"),
  );
  mocked.mock.mockImplementation(async () => {
    throw new TypeError("Failed to fetch");
  });
  await assert.rejects(
    apiRequest("/communities"),
    (error) =>
      error.status === 503 && error.message.includes("reach KhouryConnect"),
  );
});
