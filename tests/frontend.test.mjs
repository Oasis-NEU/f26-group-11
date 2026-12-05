import assert from "node:assert/strict";
import { test } from "node:test";
import { createDemoState, handleDemoRequest } from "../lib/demo.ts";
import { isCourseApiRequest } from "../lib/course-api.ts";
import { apiRequest, ApiError } from "../lib/api.ts";

test("joined courses stay in sync when joining or leaving, including after storage round trip", () => {
  const state = createDemoState();
  handleDemoRequest(state, "POST", "/communities/cs2500/members/me");
  assert.ok(
    handleDemoRequest(state, "GET", "/users/me/communities").some(
      (c) => c.slug === "cs2500",
    ),
  );
  assert.throws(
    () => handleDemoRequest(state, "POST", "/communities/cs2500/members/me"),
    (error) => error.status === 409,
  );
  const restored = JSON.parse(JSON.stringify(state));
  assert.ok(
    handleDemoRequest(restored, "GET", "/users/me/communities").some(
      (c) => c.slug === "cs2500",
    ),
  );
  handleDemoRequest(restored, "DELETE", "/communities/cs2500/members/me");
  assert.ok(
    !handleDemoRequest(restored, "GET", "/users/me/communities").some(
      (c) => c.slug === "cs2500",
    ),
  );
  assert.throws(
    () =>
      handleDemoRequest(restored, "DELETE", "/communities/cs2500/members/me"),
    (error) => error.status === 404,
  );
});

test("catalog exposes real course/professor fields and rejects unknown courses", () => {
  const state = createDemoState();
  const courses = handleDemoRequest(state, "GET", "/communities");
  assert.equal(courses.length, 6);
  assert.equal(
    handleDemoRequest(state, "GET", "/communities/cs1800").course_code,
    "CS 1800",
  );
  assert.equal(
    handleDemoRequest(state, "GET", "/communities/cs1800/professors").length,
    3,
  );
  assert.throws(
    () => handleDemoRequest(state, "GET", "/communities/missing"),
    (error) => error.status === 404,
  );
});

test("the API bridge only admits catalog reads and membership actions", () => {
  for (const path of [
    "/communities",
    "/communities/cs1800",
    "/communities/cs1800/professors",
    "/users/me",
    "/users/me/communities",
  ]) {
    assert.ok(isCourseApiRequest("GET", path));
  }
  assert.ok(isCourseApiRequest("POST", "/communities/cs1800/members/me"));
  assert.ok(isCourseApiRequest("DELETE", "/communities/cs1800/members/me"));
  for (const path of [
    "/posts/1",
    "/comments/1",
    "/communities/cs1800/posts",
    "/communities/../users/me",
  ]) {
    assert.equal(isCourseApiRequest("PATCH", path), false);
  }
  assert.equal(isCourseApiRequest("GET", "/communities/cs1800/posts"), false);
  assert.equal(isCourseApiRequest("POST", "/users/me"), false);
  assert.ok(isCourseApiRequest("PATCH", "/users/me"));
});

test("API requests forward bearer tokens and JSON and accept empty membership responses", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "/api/backend/communities/cs2500/members/me");
    assert.equal(
      options.headers.get("Authorization"),
      "Bearer test-access-token",
    );
    assert.equal(options.cache, "no-store");
    return new Response(null, { status: 204 });
  });
  assert.equal(
    await apiRequest(
      "/communities/cs2500/members/me",
      { method: "POST" },
      "test-access-token",
    ),
    undefined,
  );
});

test("live failures remain readable failures rather than becoming sample data", async (t) => {
  const mocked = t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(JSON.stringify({ detail: "Not authenticated" }), {
        status: 401,
      }),
  );
  await assert.rejects(
    apiRequest("/users/me/communities"),
    (error) =>
      error instanceof ApiError &&
      error.status === 401 &&
      error.message === "Not authenticated",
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

test("profile edits persist allowed fields without changing identity", () => {
  const state = createDemoState();
  const id = state.profile.user_id;
  const email = state.profile.email;
  handleDemoRequest(state, "PATCH", "/users/me", {
    display_name: "New name",
    bio: null,
    major: "Data Science",
  });
  assert.equal(state.profile.display_name, "New name");
  assert.equal(state.profile.bio, null);
  assert.equal(state.profile.major, "Data Science");
  assert.equal(state.profile.user_id, id);
  assert.equal(state.profile.email, email);
  for (const body of [
    { email: "other@example.com" },
    { user_id: "another" },
    { bio: 42 },
  ]) {
    assert.throws(
      () => handleDemoRequest(state, "PATCH", "/users/me", body),
      (error) => error.status === 422,
    );
  }
});
