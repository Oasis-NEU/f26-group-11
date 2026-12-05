"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { getAuthClient } from "@/lib/auth";
import { useApp } from "./provider";
import { CourseArt, Icon } from "./icons";

type AuthMode = "signin" | "signup" | "forgot" | "reset";

export function AuthPage({ reset = false }: { reset?: boolean }) {
  const app = useApp();
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>(reset ? "reset" : "signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("error") === "link") {
      setError(
        "That email link has expired or was already used. Please sign in or request a new password reset.",
      );
    }
  }, []);
  const changeMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setMessage(null);
    setPassword("");
    setConfirmation("");
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setMessage(null);
    const auth = getAuthClient();
    if (!auth) {
      setError(
        "Account sign-in is not configured yet. You can explore the demo in the meantime.",
      );
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    if (mode !== "reset" && !cleanEmail.endsWith("@northeastern.edu")) {
      setError("Please use your @northeastern.edu email address.");
      return;
    }
    if ((mode === "reset" || mode === "signup") && password !== confirmation) {
      setError("Your passwords don’t match yet.");
      return;
    }
    setPending(true);
    try {
      if (mode === "forgot") {
        const { error } = await auth.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: `${window.location.origin}/auth/callback?next=/auth/reset`,
        });
        if (error) throw error;
        setMessage(
          "If there’s an account for that email, a reset link is on its way. Check your inbox.",
        );
      } else if (mode === "reset") {
        const { error } = await auth.auth.updateUser({ password });
        if (error) throw error;
        app.exitDemo();
        app.notify("Your password has been updated.");
        router.push("/my-courses");
      } else if (mode === "signup") {
        const { data, error } = await auth.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: { display_name: name.trim() },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (error) throw error;
        if (data.session) {
          app.exitDemo();
          router.push("/my-courses");
        } else
          setMessage(
            "Check your Northeastern inbox to confirm your email. Then come back and sign in.",
          );
      } else {
        const { error } = await auth.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) throw error;
        app.exitDemo();
        router.push("/my-courses");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "We couldn’t complete that request. Please try again.",
      );
    } finally {
      setPending(false);
    }
  };
  const title =
    mode === "signup"
      ? "Find your people."
      : mode === "forgot"
        ? "Let’s get you back in."
        : mode === "reset"
          ? "A fresh start."
          : "Welcome back, Husky.";
  return (
    <div className="auth-layout">
      <section className="auth-story">
        <span className="eyebrow">
          THE BEST PART OF CLASS? YOUR CLASSMATES.
        </span>
        <h1>
          A question.
          <br />A conversation.
          <br />
          <span>A connection.</span>
        </h1>
        <p>
          You don’t have to figure it all out on your own. Your Khoury community
          is right here.
        </p>
        <CourseArt />
        <div className="auth-story-note">
          <Icon name="shield" size={20} />
          <span>
            A space for Northeastern students.
            <br />
            Built on curiosity and a little kindness.
          </span>
        </div>
      </section>
      <section className="auth-form-panel">
        <span className="auth-small-mark">
          kc<span>.</span>
        </span>
        <h1>{title}</h1>
        <p className="muted">
          {mode === "signup"
            ? "Your next study buddy is a course away."
            : mode === "forgot"
              ? "We’ll email you a link to reset your password."
              : mode === "reset"
                ? "Choose a new password for your account."
                : "Sign in to your course communities."}
        </p>
        {app.signedIn && !app.demo && mode !== "reset" ? (
          <div className="form-stack signed-in-note">
            <p>You’re already signed in. Your courses are waiting.</p>
            <Link href="/my-courses" className="button button-primary">
              Go to my courses
            </Link>
            <button
              className="text-button"
              onClick={async () => {
                try {
                  await app.signOut();
                } catch (err) {
                  setError(
                    err instanceof Error ? err.message : "Sign-out failed.",
                  );
                }
              }}
            >
              Use another account
            </button>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
          </div>
        ) : (
          <form className="form-stack" onSubmit={submit}>
            {mode === "signup" && (
              <label>
                Display name
                <input
                  autoComplete="nickname"
                  maxLength={50}
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="What should we call you?"
                />
              </label>
            )}
            {mode !== "reset" && (
              <label>
                Northeastern email
                <input
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@northeastern.edu"
                />
              </label>
            )}
            {mode !== "forgot" && (
              <label>
                {mode === "reset" ? "New password" : "Password"}
                <input
                  type="password"
                  autoComplete={
                    mode === "signin" ? "current-password" : "new-password"
                  }
                  required
                  minLength={mode === "signin" ? 1 : 8}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={
                    mode === "signin"
                      ? "Enter your password"
                      : "At least 8 characters"
                  }
                />
              </label>
            )}
            {(mode === "signup" || mode === "reset") && (
              <label>
                Confirm password
                <input
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                  placeholder="One more time"
                />
              </label>
            )}
            {mode === "signin" && (
              <button
                className="text-button forgot-password"
                type="button"
                onClick={() => changeMode("forgot")}
              >
                Forgot password?
              </button>
            )}
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            {message && (
              <p className="form-success" role="status">
                <Icon name="mail" size={19} />
                {message}
              </p>
            )}
            <button
              className="button button-primary button-full"
              disabled={pending}
            >
              {pending
                ? "One moment…"
                : mode === "signup"
                  ? "Create account"
                  : mode === "forgot"
                    ? "Send reset link"
                    : mode === "reset"
                      ? "Update password"
                      : "Sign in"}
            </button>
            {mode === "signin" ? (
              <p className="auth-switch">
                New around here?{" "}
                <button
                  className="text-button"
                  type="button"
                  onClick={() => changeMode("signup")}
                >
                  Create an account
                </button>
              </p>
            ) : (
              mode !== "reset" && (
                <button
                  className="text-button"
                  type="button"
                  onClick={() => changeMode("signin")}
                >
                  Back to sign in
                </button>
              )
            )}
          </form>
        )}
        <div className="auth-demo">
          <span>Just looking around?</span>
          <button
            className="button button-secondary button-full"
            onClick={() => {
              app.enterDemo();
              router.push("/");
            }}
          >
            Explore the demo <Icon name="grid" size={16} />
          </button>
          <small>No account needed. A little room to explore.</small>
        </div>
      </section>
    </div>
  );
}
