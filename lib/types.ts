export interface Community {
  community_id: number;
  course_code: string;
  course_name: string;
  slug: string;
  description: string | null;
  created_at: string;
}

export interface Professor {
  prof_id: string;
  first_name: string | null;
  last_name: string | null;
}

export interface Profile {
  user_id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  year: string | null;
  major: string | null;
  minor: string | null;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
}

export interface Post {
  post_id: number;
  author_id: string;
  community_id: number;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
  score: number;
  author_name: string | null;
  my_vote: 1 | -1 | null;
}

export interface Comment {
  comment_id: number;
  post_id: number;
  parent_comment_id: number | null;
  author_id: string;
  author_name: string | null;
  content: string;
  created_at: string;
  updated_at: string;
}

export type RequestOptions = Omit<RequestInit, "body"> & { body?: unknown };
export type ApiRequest = <T>(
  path: string,
  options?: RequestOptions,
) => Promise<T>;

export function displayName(profile: Profile | null) {
  return (
    profile?.display_name ||
    [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") ||
    "Husky"
  );
}

export function initials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "H"
  );
}

export function department(course: Community) {
  return course.course_code.match(/^[A-Za-z]+/)?.[0].toUpperCase() || "Other";
}
