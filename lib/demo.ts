import type { Community, Profile, Professor } from "./types";

export const DEMO_USER_ID = "00000000-0000-4000-8000-000000000001";
export const DEMO_STORAGE_KEY = "khouryconnect-catalog-demo-v1";
export interface DemoState {
  version: 1;
  profile: Profile;
  communities: Community[];
  professors: Record<string, Professor[]>;
  joined: number[];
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
  };
}

export class DemoError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Explicit local course demo; never a fallback for live API failures. */
export function handleDemoRequest(
  state: DemoState,
  method: string,
  path: string,
  body: Record<string, unknown> = {},
): unknown {
  const pathname = new URL(path, "https://demo.local").pathname;
  if (method === "PATCH" && pathname === "/users/me") {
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
      ) {
        throw new DemoError(422, "This profile field cannot be changed.");
      }
    }
    Object.assign(state.profile, body);
    return state.profile;
  }
  if (method === "GET") {
    if (pathname === "/communities") return state.communities;
    if (pathname === "/users/me") return state.profile;
    if (pathname === "/users/me/communities") {
      return state.communities.filter((course) =>
        state.joined.includes(course.community_id),
      );
    }
  }
  const match = pathname.match(
    /^\/communities\/([a-z0-9-]+)(?:\/(professors|members\/me))?$/,
  );
  if (!match) throw new DemoError(404, "Not found.");
  const community = state.communities.find(
    (course) => course.slug === match[1],
  );
  if (!community) throw new DemoError(404, "Course not found.");
  if (method === "GET" && !match[2]) return community;
  if (method === "GET" && match[2] === "professors")
    return state.professors[community.slug] || [];
  if (match[2] === "members/me") {
    const member = state.joined.includes(community.community_id);
    if (method === "POST") {
      if (member)
        throw new DemoError(409, "You’ve already joined this course.");
      state.joined.push(community.community_id);
      return;
    }
    if (method === "DELETE") {
      if (!member) throw new DemoError(404, "You haven’t joined this course.");
      state.joined = state.joined.filter((id) => id !== community.community_id);
      return;
    }
  }
  throw new DemoError(405, "Method not allowed.");
}
