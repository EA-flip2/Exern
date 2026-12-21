import type { ReactNode } from "react";
import type { SocialId } from "@/lib/site";
import type { WhyId } from "@/lib/why";

type IconProps = { className?: string };

function base(className?: string) {
  return {
    className,
    viewBox: "0 0 24 24",
    width: 24,
    height: 24,
    "aria-hidden": true as const,
    focusable: false as const,
  };
}

const tiktokNote =
  "M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.2a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.7a8.16 8.16 0 0 0 4.76 1.51V6.75a4.85 4.85 0 0 1-1-.06z";

function mark(className: string | undefined, children: ReactNode, viewBox = "0 0 24 24") {
  return (
    <svg className={className} viewBox={viewBox} width={24} height={24} aria-hidden focusable={false}>
      {children}
    </svg>
  );
}

export function SocialIcon({ name, className }: { name: SocialId; className?: string }) {
  if (name === "instagram") {
    return mark(
      className,
      <>
        <defs>
          <linearGradient id="exern-ig" x1="2" y1="22" x2="22" y2="2" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#fccc63" />
            <stop offset="0.28" stopColor="#f77737" />
            <stop offset="0.52" stopColor="#e1306c" />
            <stop offset="0.76" stopColor="#c13584" />
            <stop offset="1" stopColor="#833ab4" />
          </linearGradient>
          <mask id="exern-ig-mask">
            <rect width="24" height="24" fill="#fff" />
            <circle cx="12" cy="12" r="4.35" fill="#000" />
            <circle cx="17.35" cy="6.7" r="1.15" fill="#000" />
          </mask>
        </defs>
        <rect x="2.15" y="2.15" width="19.7" height="19.7" rx="5.3" fill="url(#exern-ig)" mask="url(#exern-ig-mask)" />
        <circle cx="12" cy="12" r="2.15" fill="url(#exern-ig)" />
      </>,
    );
  }
  if (name === "linkedin") {
    return mark(
      className,
      <path
        fill="#0A66C2"
        d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45z"
      />,
    );
  }
  if (name === "tiktok") {
    return mark(
      className,
      <>
        <path fill="#25F4EE" transform="translate(-1.15 0.85)" d={tiktokNote} />
        <path fill="#FE2C55" transform="translate(1.15 -0.7)" d={tiktokNote} />
        <path fill="#000" d={tiktokNote} />
      </>,
      "-1.6 -1.2 27.2 27.2",
    );
  }
  if (name === "whatsapp") {
    return mark(
      className,
      <path
        fill="#25D366"
        d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51-.17-.01-.37-.01-.57-.01-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.87 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.42-.07-.12-.27-.19-.57-.34m-5.42 7.4h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.23-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c-.01 5.45-4.44 9.88-9.89 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.9a11.82 11.82 0 0 0-3.48-8.41z"
      />,
    );
  }
  if (name === "website") {
    return mark(
      className,
      <>
        <circle cx="12" cy="12" r="8" fill="none" stroke="var(--blue)" strokeWidth="1.7" />
        <ellipse cx="12" cy="12" rx="3.35" ry="8" fill="none" stroke="var(--blue)" strokeWidth="1.7" />
        <path d="M4.2 12h15.6M5.3 8.3h13.4M5.3 15.7h13.4" fill="none" stroke="var(--blue)" strokeWidth="1.7" strokeLinecap="round" />
      </>,
    );
  }
  if (name === "email") {
    return mark(
      className,
      <>
        <path fill="var(--blue)" d="M4 7.1A2.1 2.1 0 0 1 6.1 5h11.8A2.1 2.1 0 0 1 20 7.1v9.8a2.1 2.1 0 0 1-2.1 2.1H6.1A2.1 2.1 0 0 1 4 16.9V7.1z" />
        <path d="M4.7 7.4 12 12.5l7.3-5.1" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
      </>,
    );
  }
  if (name === "phone") {
    return mark(
      className,
      <path
        fill="var(--green)"
        d="M8.05 3.35c.32-.32.8-.42 1.22-.24l1.85.78c.44.18.73.6.73 1.07l-.18 1.85c-.04.4-.28.75-.64.9l-.95.4a10.2 10.2 0 0 0 4.81 4.81l.4-.95c.15-.36.5-.6.9-.64l1.85-.18c.47 0 .89.29 1.07.73l.78 1.85c.18.42.08.9-.24 1.22l-1.15 1.15c-.38.38-.92.56-1.46.48-6.35-1.05-11.35-6.05-12.4-12.4-.08-.54.1-1.08.48-1.46l1.15-1.15z"
      />,
    );
  }
  if (name === "facebook") {
    return mark(
      className,
      <path
        fill="#0866FF"
        d="M14.2 8.5V6.8c0-.7.5-1 1.1-1H16.5V3h-2.4C11.6 3 10 4.6 10 7v1.5H8v2.8h2V21h3.1v-9.7h2.3l.4-2.8h-2.6z"
      />,
    );
  }
  if (name === "x") {
    return mark(
      className,
      <path fill="#000" d="M4 4.5h3.2l4.1 5.5 4.6-5.5H19l-5.7 6.8L19.4 19.5h-3.2l-4.5-6-5 6H3.6l6.1-7.3L4 4.5z" />,
    );
  }
  return null;
}

export function WhatsAppIcon({ className }: IconProps) {
  return (
    <svg {...base(className)} fill="currentColor">
      <path d="M12.1 3.2A8.7 8.7 0 0 0 4.6 16.3L3.4 20.6l4.4-1.2A8.7 8.7 0 1 0 12.1 3.2zm4.9 12.3c-.2.6-1.2 1.1-1.7 1.2-.4.1-.9.1-1.5-.1-.3-.1-.7-.2-1.3-.5-2.2-1-3.7-3.2-3.8-3.4-.1-.2-1-1.3-1-2.5s.6-1.8.9-2c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .5.4.2.6.7 2 .7 2.1.1.2 0 .3-.1.5l-.3.4c-.1.2-.3.3-.1.6.2.3.7 1.2 1.6 1.9 1.1.9 2 .1 2.2 1 .2.1.4.1.6 0l.8-.4c.2-.1.4-.1.6.1.2.2 1.1.9 1.2 1.1.1.2.1.4 0 .6z" />
    </svg>
  );
}

export function WhyIcon({ id }: { id: WhyId }) {
  const props = {
    ...base(),
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  if (id === "impression") {
    return (
      <svg {...props}>
        <path d="M12 3.5l2.1 4.4 4.9.7-3.5 3.4.8 4.8L12 14.6 7.7 16.8l.8-4.8L5 8.6l4.9-.7L12 3.5z" />
      </svg>
    );
  }
  if (id === "profile") {
    return (
      <svg {...props}>
        <path d="M20 12a8 8 0 1 1-2.2-5.5" />
        <path d="M20 4.5V9h-4.5" />
      </svg>
    );
  }
  if (id === "cost") {
    return (
      <svg {...props}>
        <rect x="3.5" y="6" width="17" height="12" rx="2" />
        <path d="M3.5 10h17" />
        <path d="M7 15h4" />
      </svg>
    );
  }
  return (
    <svg {...props}>
      <circle cx="6" cy="12" r="2.2" />
      <circle cx="18" cy="7" r="2.2" />
      <circle cx="18" cy="17" r="2.2" />
      <path d="M8 11.2 15.8 8.2M8.2 13.1l7.6 3" />
    </svg>
  );
}

export function StepIcon({ index }: { index: number }) {
  const props = {
    ...base(),
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  if (index === 0) {
    return (
      <svg {...props}>
        <rect x="7" y="2.5" width="10" height="19" rx="2" />
        <path d="M11 18.5h2" />
        <path d="M4.5 9.5c1.2 1.2 1.2 3.8 0 5" />
      </svg>
    );
  }
  if (index === 1) {
    return (
      <svg {...props}>
        <circle cx="12" cy="8" r="2.4" />
        <path d="M6.5 19.2c.6-2.8 2.6-4.2 5.5-4.2s4.9 1.4 5.5 4.2" />
      </svg>
    );
  }
  return (
    <svg {...props}>
      <path d="M8 12.5l2.4 2.4L16 9.5" />
      <circle cx="12" cy="12" r="8" />
    </svg>
  );
}

export function ArrowIcon() {
  return (
    <svg {...base()} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export function ChevronIcon() {
  return (
    <svg {...base()} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

const navIcon = {
  viewBox: "0 0 24 24",
  width: 22,
  height: 22,
  "aria-hidden": true as const,
  focusable: false as const,
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export function HomeIcon() {
  return (
    <svg {...navIcon}>
      <path d="M4 10.2 12 4l8 6.2" />
      <path d="M6.5 9.7V20h11V9.7" />
      <path d="M10 20v-4.5h4V20" />
    </svg>
  );
}

export function ProfileIcon() {
  return (
    <svg {...navIcon}>
      <circle cx="12" cy="8" r="3" />
      <path d="M5.5 19.25c.85-2.9 3.05-4.45 6.5-4.45s5.65 1.55 6.5 4.45" />
    </svg>
  );
}

export function PlayIcon() {
  return (
    <svg {...navIcon} width={26} height={26}>
      <path d="M9.5 7.8v8.4L17 12 9.5 7.8z" />
    </svg>
  );
}

export function CustomiseIcon() {
  return (
    <svg {...navIcon}>
      <path d="M4 7h8" />
      <path d="M16 7h4" />
      <circle cx="14" cy="7" r="2" />
      <path d="M4 17h4" />
      <path d="M12 17h8" />
      <circle cx="10" cy="17" r="2" />
    </svg>
  );
}
