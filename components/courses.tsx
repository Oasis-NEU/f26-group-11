"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Community, Professor } from "@/lib/types";
import { department } from "@/lib/types";
import { useApp, useResource } from "./provider";
import {
  Avatar,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  LoadingCards,
  SignInPrompt,
} from "./ui";
import { CourseArt, Icon } from "./icons";

export function MembershipButton({
  course,
  full = false,
}: {
  course: Community;
  full?: boolean;
}) {
  const { signedIn, joined, request, refresh, notify } = useApp();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const member = joined.some((c) => c.community_id === course.community_id);
  const changeMembership = async () => {
    setPending(true);
    setError(null);
    try {
      await request(`/communities/${course.slug}/members/me`, {
        method: member ? "DELETE" : "POST",
      });
      await refresh();
      notify(
        member
          ? `You’ve left ${course.course_code}.`
          : `Welcome to ${course.course_code}!`,
      );
      setConfirm(false);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "We couldn’t update your membership.";
      setError(message);
      if (!member) notify(message);
    } finally {
      setPending(false);
    }
  };
  return (
    <>
      <button
        className={`button ${member ? "button-secondary" : "button-primary"} ${full ? "button-full" : ""}`}
        disabled={pending}
        onClick={() => {
          if (!signedIn) router.push("/auth");
          else if (member) setConfirm(true);
          else void changeMembership();
        }}
      >
        {pending ? (
          "Updating…"
        ) : member ? (
          <>
            <Icon name="check" size={16} />
            Joined<span className="sr-only"> — leave {course.course_code}</span>
          </>
        ) : (
          <>
            <Icon name="plus" size={17} />
            Join course
          </>
        )}
      </button>
      {confirm && (
        <ConfirmDialog
          title={`Leave ${course.course_code}?`}
          description="You can still read the discussions. Join again whenever you’re ready to post or reply."
          confirmLabel="Leave course"
          pending={pending}
          error={error}
          onClose={() => setConfirm(false)}
          onConfirm={() => void changeMembership()}
        />
      )}
    </>
  );
}

export function ProfessorList({
  slug,
  compact = false,
}: {
  slug: string;
  compact?: boolean;
}) {
  const { data, loading, error, reload } = useResource<Professor[]>(
    `/communities/${slug}/professors`,
  );
  return (
    <section
      className={`professor-list ${compact ? "professor-list-compact" : ""}`}
      aria-label="Course professors"
    >
      <div className="section-row professor-heading">
        <strong>
          <Icon name="users" size={17} />
          Professors
        </strong>
        {data && <small>{data.length} available</small>}
      </div>
      {loading ? (
        <div className="professor-skeleton skeleton" />
      ) : error ? (
        <div className="inline-error">
          <span>Professors unavailable.</span>
          <button onClick={reload}>Retry</button>
        </div>
      ) : !data?.length ? (
        <p className="muted small">No professors listed yet.</p>
      ) : (
        data.map((professor) => {
          const name =
            [professor.first_name, professor.last_name]
              .filter(Boolean)
              .join(" ") || "Professor";
          return (
            <div className="professor-row" key={professor.prof_id}>
              <Avatar name={name} />
              <span>{name}</span>
            </div>
          );
        })
      )}
    </section>
  );
}

function CourseCard({ course, index }: { course: Community; index: number }) {
  const { joined } = useApp();
  const member = joined.some((c) => c.community_id === course.community_id);
  return (
    <article
      className="course-card"
      style={{ animationDelay: `${index * 45}ms` }}
    >
      <div className="section-row">
        <span
          className={`course-symbol department-${department(course).toLowerCase()}`}
        >
          <Icon name="book" size={21} />
        </span>
        {member ? (
          <span className="badge badge-joined">
            <Icon name="check" size={12} />
            Your course
          </span>
        ) : (
          <span className="course-subject">
            {department(course) === "CS"
              ? "COMPUTER SCIENCE"
              : department(course) === "DS"
                ? "DATA SCIENCE"
                : department(course) === "CY"
                  ? "CYBERSECURITY"
                  : department(course)}
          </span>
        )}
      </div>
      <Link href={`/courses/${course.slug}`} className="course-title-link">
        <h2>{course.course_code}</h2>
        <h3>{course.course_name}</h3>
      </Link>
      <p className="course-description">
        {course.description ||
          "Find your classmates, ask a question, and learn together."}
      </p>
      <ProfessorList slug={course.slug} compact />
      <div className="course-card-actions">
        <MembershipButton course={course} full />
        {member && (
          <Link className="course-open-link" href={`/courses/${course.slug}`}>
            Open community <Icon name="chevron" size={15} />
          </Link>
        )}
      </div>
    </article>
  );
}

export function DiscoverPage({ joinedOnly = false }: { joinedOnly?: boolean }) {
  const app = useApp();
  const [query, setQuery] = useState("");
  const [subject, setSubject] = useState("All subjects");
  const [sort, setSort] = useState("code");
  const source = joinedOnly ? app.joined : app.communities;
  const subjects = useMemo(
    () => [...new Set(source.map(department))].sort(),
    [source],
  );
  const filtered = useMemo(
    () =>
      source
        .filter(
          (course) =>
            (subject === "All subjects" || department(course) === subject) &&
            `${course.course_code} ${course.course_name} ${course.description || ""}`
              .toLowerCase()
              .replace(/\s+/g, "")
              .includes(query.toLowerCase().replace(/\s+/g, "")),
        )
        .sort((a, b) =>
          sort === "name"
            ? a.course_name.localeCompare(b.course_name)
            : a.course_code.localeCompare(b.course_code, undefined, {
                numeric: true,
              }),
        ),
    [source, query, subject, sort],
  );

  return (
    <div className="page-enter">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            {joinedOnly
              ? "YOUR LEARNING CIRCLE"
              : "A LITTLE CONNECTION GOES A LONG WAY"}
          </div>
          <h1>{joinedOnly ? "My courses" : "Find your courses."}</h1>
          <p>
            {joinedOnly
              ? "Familiar courses. New conversations. Pick up where you left off."
              : "Big questions are better together. Find your class. Find your people."}
          </p>
        </div>
        <span className="heading-icon">
          <Icon name={joinedOnly ? "book" : "grid"} size={26} />
        </span>
      </div>
      {!joinedOnly && (
        <section className="discovery-banner">
          <div>
            <span className="banner-kicker">
              <span className="tiny-line" />
              BUILT AROUND YOUR CLASSES
            </span>
            <h2>
              Same course.
              <br />A whole new community.
            </h2>
            <p>
              Ask the question. Share the breakthrough.
              <br />
              Make the semester a little more connected.
            </p>
            <span className="banner-signature">
              <Icon name="users" size={16} />
              For Huskies, by Huskies.
            </span>
          </div>
          <CourseArt />
        </section>
      )}
      {joinedOnly && !app.signedIn && app.ready ? (
        <SignInPrompt title="Make room for your courses" />
      ) : (
        <>
          <section className="discovery-controls" aria-label="Course filters">
            <div className="search-field">
              <Icon name="search" size={19} />
              <input
                aria-label="Search courses"
                type="search"
                placeholder="Search by course name or code…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              {query && (
                <button
                  aria-label="Clear search"
                  className="icon-button"
                  onClick={() => setQuery("")}
                >
                  <Icon name="close" size={15} />
                </button>
              )}
            </div>
            <label className="select-control">
              <span className="sr-only">Filter by subject</span>
              <select
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
              >
                <option>All subjects</option>
                {subjects.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <Icon name="down" size={15} />
            </label>
          </section>
          <div className="results-toolbar">
            <p aria-live="polite">
              {app.loading ? (
                "Finding your courses…"
              ) : (
                <>
                  <strong>{filtered.length}</strong>{" "}
                  {filtered.length === 1 ? "course" : "courses"}
                  {joinedOnly ? " in your corner" : " to discover"}
                </>
              )}
            </p>
            <label className="sort-control">
              Sort by:
              <select
                aria-label="Sort courses"
                value={sort}
                onChange={(event) => setSort(event.target.value)}
              >
                <option value="code">Course code</option>
                <option value="name">Course name</option>
              </select>
              <Icon name="down" size={14} />
            </label>
          </div>
          {app.error && (
            <ErrorState message={app.error} retry={() => void app.refresh()} />
          )}
          {app.loading || !app.ready ? (
            <LoadingCards count={6} />
          ) : filtered.length ? (
            <div className="course-grid">
              {filtered.map((course, index) => (
                <CourseCard
                  key={course.community_id}
                  course={course}
                  index={index}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon="search"
              title={
                query || subject !== "All subjects"
                  ? "No courses match just yet"
                  : app.error
                    ? "Your community will be right here"
                    : joinedOnly
                      ? "Your next connection starts with a course"
                      : "A new community is taking shape"
              }
              action={
                query || subject !== "All subjects" ? (
                  <button
                    className="button button-secondary"
                    onClick={() => {
                      setQuery("");
                      setSubject("All subjects");
                    }}
                  >
                    Clear filters
                  </button>
                ) : joinedOnly ? (
                  <Link href="/" className="button button-primary">
                    Find a course
                  </Link>
                ) : !app.signedIn ? (
                  <button
                    className="button button-secondary"
                    onClick={app.enterDemo}
                  >
                    Explore the interactive demo
                  </button>
                ) : undefined
              }
            >
              {query || subject !== "All subjects"
                ? "Try a different course name, code, or subject."
                : app.error
                  ? "Please try again shortly, or explore the demo to look around."
                  : joinedOnly
                    ? "Find your classes and join the conversations that matter to you."
                    : "Courses will appear here once they’ve been added."}
            </EmptyState>
          )}
        </>
      )}
      <div className="discovery-footnote">
        <Icon name="shield" size={16} />
        <span>
          Your classmates. Your campus. A space for Northeastern students.
        </span>
      </div>
    </div>
  );
}
