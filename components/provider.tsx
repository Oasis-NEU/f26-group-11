"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Session } from "@supabase/supabase-js";
import { apiRequest } from "@/lib/api";
import { getAuthClient } from "@/lib/auth";
import {
  createDemoState,
  DEMO_STORAGE_KEY,
  DEMO_USER_ID,
  handleDemoRequest,
  type DemoState,
} from "@/lib/demo";
import type {
  ApiRequest,
  Community,
  Profile,
  RequestOptions,
} from "@/lib/types";

interface AppContext {
  ready: boolean;
  demo: boolean;
  signedIn: boolean;
  userId: string | null;
  profile: Profile | null;
  communities: Community[];
  joined: Community[];
  loading: boolean;
  error: string | null;
  request: ApiRequest;
  refresh: () => Promise<void>;
  enterDemo: () => void;
  exitDemo: () => void;
  signOut: () => Promise<void>;
  notify: (message: string) => void;
  toast: string | null;
}

const Context = createContext<AppContext | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [demo, setDemo] = useState(false);
  const demoState = useRef<DemoState | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [communities, setCommunities] = useState<Community[]>([]);
  const [joined, setJoined] = useState<Community[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const generation = useRef(0);

  const notify = useCallback((message: string) => setToast(message), []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    let storedMode: string | null = null;
    try {
      storedMode = localStorage.getItem("khouryconnect-mode");
      const stored = JSON.parse(
        localStorage.getItem(DEMO_STORAGE_KEY) || "null",
      );
      if (
        stored?.version === 1 &&
        [
          stored.communities,
          stored.posts,
          stored.comments,
          stored.joined,
        ].every(Array.isArray) &&
        stored.professors &&
        stored.profile?.user_id === DEMO_USER_ID
      )
        demoState.current = stored;
    } catch {
      /* Private browsing and old demo data should never block the app. */
    }
    const demoLink =
      new URLSearchParams(window.location.search).get("demo") === "1";
    if (demoLink) {
      try {
        localStorage.setItem("khouryconnect-mode", "demo");
      } catch {
        /* Optional persistence. */
      }
    }
    setDemo(demoLink || storedMode === "demo");
    const auth = getAuthClient();
    if (!auth) {
      setReady(true);
      return;
    }
    const {
      data: { subscription },
    } = auth.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      setReady(true);
      if (
        event === "PASSWORD_RECOVERY" &&
        window.location.pathname !== "/auth/reset"
      )
        window.location.assign("/auth/reset");
    });
    return () => subscription.unsubscribe();
  }, []);

  const request = useCallback(
    async <T,>(path: string, options: RequestOptions = {}): Promise<T> => {
      if (demo) {
        demoState.current ??= createDemoState();
        const nextState = structuredClone(demoState.current);
        const result = handleDemoRequest(
          nextState,
          options.method || "GET",
          path,
          (options.body || {}) as Record<string, unknown>,
        );
        demoState.current = nextState;
        if (options.method && options.method !== "GET") {
          try {
            localStorage.setItem(
              DEMO_STORAGE_KEY,
              JSON.stringify(demoState.current),
            );
          } catch {
            notify(
              "Your browser couldn’t save this demo. Changes will last until you refresh.",
            );
          }
        }
        return structuredClone(result) as T;
      }
      const auth = getAuthClient();
      const authSession = auth ? await auth.auth.getSession() : null;
      return apiRequest<T>(
        path,
        options,
        authSession?.data.session?.access_token,
      );
    },
    [demo, notify],
  );

  const signedIn = demo || !!session;
  const refresh = useCallback(async () => {
    const current = ++generation.current;
    setLoading(true);
    setError(null);
    const results = await Promise.allSettled([
      request<Community[]>("/communities"),
      signedIn ? request<Profile>("/users/me") : Promise.resolve(null),
      signedIn
        ? request<Community[]>("/users/me/communities")
        : Promise.resolve([]),
    ]);
    if (current !== generation.current) return;
    const [courses, user, memberships] = results;
    setCommunities(courses.status === "fulfilled" ? courses.value : []);
    setProfile(user.status === "fulfilled" ? user.value : null);
    setJoined(memberships.status === "fulfilled" ? memberships.value : []);
    const failed = results.find((result) => result.status === "rejected");
    if (failed?.status === "rejected")
      setError(
        failed.reason instanceof Error
          ? failed.reason.message
          : "We couldn’t load your workspace.",
      );
    setLoading(false);
  }, [request, signedIn, session?.user.id]);

  useEffect(() => {
    if (ready) void refresh();
    return () => {
      generation.current++;
    };
  }, [ready, refresh]);

  const enterDemo = () => {
    try {
      localStorage.setItem("khouryconnect-mode", "demo");
    } catch {
      /* Optional persistence. */
    }
    setDemo(true);
  };
  const exitDemo = () => {
    try {
      localStorage.removeItem("khouryconnect-mode");
    } catch {
      /* Optional persistence. */
    }
    setDemo(false);
    const url = new URL(window.location.href);
    url.searchParams.delete("demo");
    window.history.replaceState(null, "", url);
  };
  const signOut = async () => {
    if (demo) {
      exitDemo();
      return;
    }
    const { error } = await getAuthClient()!.auth.signOut();
    if (error) throw error;
    notify("You’ve signed out.");
  };

  return (
    <Context.Provider
      value={{
        ready,
        demo,
        signedIn,
        userId: demo ? DEMO_USER_ID : session?.user.id || null,
        profile,
        communities,
        joined,
        loading,
        error,
        request,
        refresh,
        enterDemo,
        exitDemo,
        signOut,
        notify,
        toast,
      }}
    >
      {children}
    </Context.Provider>
  );
}

export function useApp() {
  const app = useContext(Context);
  if (!app) throw new Error("useApp needs AppProvider");
  return app;
}

/** Discard stale responses when a route, session, or workspace changes. */
export function useResource<T>(path: string | null) {
  const { request, ready, userId } = useApp();
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const reload = useCallback(() => setRevision((n) => n + 1), []);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setData(null);
    setError(null);
    setLoading(!!path);
    if (path && ready) {
      request<T>(path, { signal: controller.signal })
        .then((value) => {
          if (active) setData(value);
        })
        .catch((err) => {
          if (active)
            setError(
              err instanceof Error ? err.message : "Something went wrong.",
            );
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }
    return () => {
      active = false;
      controller.abort();
    };
  }, [path, request, ready, revision, userId]);
  return { data, setData, loading, error, reload };
}
