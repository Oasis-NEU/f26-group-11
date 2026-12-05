"use client";

import { useState, type FormEvent } from "react";
import type { Profile } from "@/lib/types";
import { displayName } from "@/lib/types";
import { useApp } from "./provider";
import { Avatar, ErrorState, SignInPrompt } from "./ui";
import { Icon } from "./icons";

const fields = [
  {
    key: "first_name",
    label: "First name",
    max: 100,
    placeholder: "Your first name",
  },
  {
    key: "last_name",
    label: "Last name",
    max: 100,
    placeholder: "Your last name",
  },
  {
    key: "display_name",
    label: "Display name",
    max: 50,
    placeholder: "How classmates will see you",
  },
  { key: "year", label: "Year", max: 20, placeholder: "e.g. Sophomore" },
  {
    key: "major",
    label: "Major",
    max: 100,
    placeholder: "e.g. Computer Science",
  },
  { key: "minor", label: "Minor", max: 100, placeholder: "e.g. Mathematics" },
] as const;

function ProfileForm({ profile }: { profile: Profile }) {
  const app = useApp();
  const [values, setValues] = useState(profile);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const changed = [...fields.map((f) => f.key), "bio", "avatar_url"].some(
    (key) =>
      (values[key as keyof Profile] || "") !==
      (profile[key as keyof Profile] || ""),
  );
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError(null);
    setSaved(false);
    try {
      const body = Object.fromEntries(
        [...fields.map((f) => f.key), "bio", "avatar_url"].map((key) => [
          key,
          String(values[key as keyof Profile] || "").trim() || null,
        ]),
      );
      await app.request<Profile>("/users/me", { method: "PATCH", body });
      await app.refresh();
      setSaved(true);
      app.notify("Your profile is looking good. Changes saved.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Your profile couldn’t be saved.",
      );
    } finally {
      setPending(false);
    }
  };
  return (
    <div className="profile-layout">
      <aside>
        <div className="profile-summary panel">
          <Avatar name={displayName(profile)} large url={profile.avatar_url} />
          <h2>{displayName(profile)}</h2>
          <p>{profile.email}</p>
          <span className="badge badge-joined">Northeastern student</span>
          <div className="profile-stats">
            <strong>{app.joined.length}</strong>
            <span>
              course {app.joined.length === 1 ? "community" : "communities"}
            </span>
          </div>
        </div>
        <button
          className="button button-secondary button-full signout-button"
          disabled={signingOut}
          onClick={async () => {
            setSigningOut(true);
            setSignOutError(null);
            try {
              await app.signOut();
            } catch (err) {
              setSignOutError(
                err instanceof Error
                  ? err.message
                  : "Sign-out failed. Please try again.",
              );
            } finally {
              setSigningOut(false);
            }
          }}
        >
          <Icon name="logout" size={17} />
          {signingOut ? "Signing out…" : app.demo ? "Exit demo" : "Sign out"}
        </button>
        {signOutError && (
          <p className="form-error" role="alert">
            {signOutError}
          </p>
        )}
      </aside>
      <form className="panel profile-form form-stack" onSubmit={submit}>
        <div>
          <h2>The person behind the posts</h2>
          <p className="muted">Let your classmates get to know you.</p>
        </div>
        <div className="form-grid">
          {fields.map((field) => (
            <label key={field.key}>
              {field.label}
              <input
                maxLength={field.max}
                placeholder={field.placeholder}
                value={values[field.key] || ""}
                onChange={(event) => {
                  setValues({ ...values, [field.key]: event.target.value });
                  setSaved(false);
                }}
              />
            </label>
          ))}
        </div>
        <label>
          About you
          <textarea
            rows={4}
            maxLength={1000}
            placeholder="A little about your interests, what you’re learning, or what gets you excited."
            value={values.bio || ""}
            onChange={(event) => {
              setValues({ ...values, bio: event.target.value });
              setSaved(false);
            }}
          />
          <small className="muted">
            {(values.bio || "").length} / 1,000 characters
          </small>
        </label>
        <label>
          Avatar URL <span className="field-optional">(optional)</span>
          <input
            type="url"
            pattern="https://.*"
            title="Use an HTTPS image URL"
            maxLength={2048}
            placeholder="https://…"
            value={values.avatar_url || ""}
            onChange={(event) => {
              setValues({ ...values, avatar_url: event.target.value });
              setSaved(false);
            }}
          />
          <small className="muted">
            An HTTPS image link. Leave blank to use your initials.
          </small>
        </label>
        <div className="notice">
          <Icon name="shield" size={18} />
          <p>
            Your email and academic details are private to your profile. Your
            display name appears on your posts and replies.
          </p>
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="profile-save-row">
          <span className="muted small" role="status">
            {saved
              ? "All changes saved."
              : changed
                ? "You have unsaved changes."
                : "You’re all up to date."}
          </span>
          <button
            className="button button-primary"
            disabled={pending || !changed}
          >
            {pending ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </div>
  );
}

export function ProfilePage() {
  const app = useApp();
  return (
    <div className="page-enter">
      <div className="page-heading">
        <div>
          <div className="eyebrow">A LITTLE ABOUT YOU</div>
          <h1>Make yourself at home.</h1>
          <p>Your name, your story, your corner of the community.</p>
        </div>
      </div>
      {!app.ready ? (
        <p className="muted">Loading your profile…</p>
      ) : !app.signedIn ? (
        <SignInPrompt title="Put a name to your next great idea" />
      ) : app.profile ? (
        <ProfileForm
          key={`${app.demo}-${app.profile.user_id}`}
          profile={app.profile}
        />
      ) : app.error ? (
        <ErrorState message={app.error} retry={() => void app.refresh()} />
      ) : (
        <p className="muted">Loading your profile…</p>
      )}
    </div>
  );
}
