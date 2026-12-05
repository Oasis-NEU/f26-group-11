import type { CSSProperties } from "react";

const paths = {
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m16 16 4 4" />
    </>
  ),
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="2" />
      <rect x="14" y="3" width="7" height="7" rx="2" />
      <rect x="3" y="14" width="7" height="7" rx="2" />
      <rect x="14" y="14" width="7" height="7" rx="2" />
    </>
  ),
  book: (
    <>
      <path d="M12 5.5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1v-15c-3-1-6-1-9 1Z" />
      <path d="M12 5.5v15" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 4v2" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
    </>
  ),
  message: (
    <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l-2 2V11.5A8.5 8.5 0 0 1 10.5 3h2a8.5 8.5 0 0 1 8.5 8.5Z" />
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  check: <path d="m5 12 4 4L19 6" />,
  chevron: <path d="m9 5 7 7-7 7" />,
  down: <path d="m6 9 6 6 6-6" />,
  up: <path d="m6 15 6-6 6 6" />,
  close: <path d="m6 6 12 12M6 18 18 6" />,
  edit: (
    <>
      <path d="m16 3 5 5-12 12-6 1 1-6L16 3ZM13 6l5 5" />
    </>
  ),
  trash: (
    <>
      <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7" />
    </>
  ),
  logout: (
    <>
      <path d="M9 4H4v16h5M9 12h12m-4-4 4 4-4 4" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6M12 7h.01" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 7v5h-5M4 17v-5h5" />
      <path d="M6 6a8 8 0 0 1 13 3M5 15a8 8 0 0 0 13 3" />
    </>
  ),
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 6 9 7 9-7" />
    </>
  ),
  shield: (
    <>
      <path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z" />
      <path d="m8 12 3 3 5-6" />
    </>
  ),
  spark: (
    <>
      <path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z" />
    </>
  ),
  external: (
    <>
      <path d="M14 3h7v7M21 3 10 14M10 3H4v17h17v-6" />
    </>
  ),
} as const;

export type IconName = keyof typeof paths;
export function Icon({
  name,
  size = 20,
  className,
  style,
}: {
  name: IconName;
  size?: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      style={style}
    >
      {paths[name]}
    </svg>
  );
}

export function CourseArt() {
  return (
    <svg
      viewBox="0 0 270 160"
      fill="none"
      aria-hidden="true"
      className="course-art"
    >
      <circle cx="142" cy="79" r="66" fill="#fbe6e8" />
      <circle cx="142" cy="79" r="49" stroke="#f2bfc5" strokeDasharray="4 7" />
      <g transform="rotate(-12 111 85)">
        <rect
          x="62"
          y="33"
          width="77"
          height="105"
          rx="8"
          fill="#fff"
          stroke="#dcdfe6"
          strokeWidth="2"
        />
        <path
          d="M78 54h42M78 63h30"
          stroke="#c0c5d0"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <rect x="78" y="78" width="44" height="31" rx="4" fill="#f1f3f7" />
        <path
          d="m90 93 7 6 13-13"
          stroke="#cf142b"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <g transform="rotate(10 174 90)">
        <rect x="139" y="47" width="71" height="96" rx="8" fill="#d2142b" />
        <rect x="147" y="47" width="63" height="96" rx="7" fill="#e52039" />
        <path
          d="M159 68h33M159 76h23"
          stroke="#ffb9c1"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="m158 105 17-8 17 8-17 8-17-8Zm7 5v9c7 5 13 5 20 0v-9"
          stroke="#fff"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </g>
      <circle cx="62" cy="23" r="5" fill="#e52039" />
      <path d="m222 35 2 6 6 2-6 2-2 6-2-6-6-2 6-2 2-6Z" fill="#dc6473" />
      <circle cx="228" cy="123" r="4" fill="#b7becb" />
    </svg>
  );
}
