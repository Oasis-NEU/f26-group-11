"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Icon, type IconName } from "./icons";
import { initials } from "@/lib/types";
import { useApp } from "./provider";

export function Avatar({
  name,
  large = false,
  url,
}: {
  name: string;
  large?: boolean;
  url?: string | null;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const image = url?.startsWith("https://") && url !== failedUrl ? url : null;
  return (
    <span
      className={`avatar ${large ? "avatar-large" : ""}`}
      aria-hidden="true"
    >
      {image ? (
        <img
          src={image}
          alt=""
          referrerPolicy="no-referrer"
          className="avatar-image"
          onError={() => setFailedUrl(image)}
        />
      ) : (
        initials(name)
      )}
    </span>
  );
}

export function EmptyState({
  icon = "book",
  title,
  children,
  action,
}: {
  icon?: IconName;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <Icon name={icon} size={27} />
      </span>
      <h3>{title}</h3>
      <p>{children}</p>
      {action}
    </div>
  );
}

export function ErrorState({
  message,
  retry,
}: {
  message: string;
  retry?: () => void;
}) {
  return (
    <div className="error-state" role="alert">
      <Icon name="info" />
      <div>
        <strong>We couldn’t load this just yet</strong>
        <p>{message}</p>
      </div>
      {retry && (
        <button
          className="button button-secondary button-small"
          onClick={retry}
        >
          <Icon name="refresh" size={16} />
          Try again
        </button>
      )}
    </div>
  );
}

export function LoadingCards({ count = 3 }: { count?: number }) {
  return (
    <div className="course-grid" aria-label="Loading courses" role="status">
      {Array.from({ length: count }, (_, i) => (
        <div className="course-card skeleton-card" key={i}>
          <div className="skeleton" />
          <div className="skeleton" />
          <div className="skeleton skeleton-block" />
          <div className="skeleton" />
        </div>
      ))}
    </div>
  );
}

export function SignInPrompt({
  title = "Your community is one sign-in away",
}: {
  title?: string;
}) {
  const { enterDemo } = useApp();
  return (
    <EmptyState
      icon="users"
      title={title}
      action={
        <div className="button-row">
          <Link href="/auth" className="button button-primary">
            Sign in to continue
          </Link>
          <button className="button button-secondary" onClick={enterDemo}>
            Explore the demo
          </button>
        </div>
      }
    >
      Use your Northeastern email to connect with classmates and join the
      conversation.
    </EmptyState>
  );
}

export function Modal({
  title,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement as HTMLElement | null;
    dialog?.showModal();
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      dialog?.close();
      document.body.style.overflow = before;
      previous?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={`modal ${wide ? "modal-wide" : ""}`}
      aria-labelledby="modal-title"
      onCancel={(event) => {
        event.preventDefault();
        closeRef.current();
      }}
      onClick={(event) => {
        if (event.target === ref.current) closeRef.current();
      }}
    >
      <div className="modal-inner">
        <header>
          <h2 id="modal-title">{title}</h2>
          <button
            className="icon-button"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <Icon name="close" />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

export function ConfirmDialog({
  title,
  description,
  onConfirm,
  onClose,
  pending,
  error,
  confirmLabel = "Delete",
}: {
  title: string;
  description: string;
  onConfirm: () => void;
  onClose: () => void;
  pending: boolean;
  error?: string | null;
  confirmLabel?: string;
}) {
  return (
    <Modal
      title={title}
      onClose={() => {
        if (!pending) onClose();
      }}
    >
      <p className="muted">{description}</p>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="modal-actions">
        <button
          className="button button-secondary"
          disabled={pending}
          onClick={onClose}
        >
          Cancel
        </button>
        <button
          className="button button-primary"
          disabled={pending}
          onClick={onConfirm}
        >
          {pending ? "Working…" : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function Time({
  value,
  edited = false,
}: {
  value: string;
  edited?: boolean;
}) {
  const date = new Date(value);
  return (
    <time dateTime={value} title={date.toLocaleString()}>
      {date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
      {edited ? " · Edited" : ""}
    </time>
  );
}
