"use client";

import type { ComponentProps } from "react";
import Link, { useLinkStatus } from "next/link";

/** globals.css dims any link that contains this marker. */
function Waiting() {
  const { pending } = useLinkStatus();
  return pending ? <span data-waiting hidden /> : null;
}

/** A link that loads its screen ahead of the tap, and dims if a tap still has to wait. */
export function NavLink({ children, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link prefetch={true} draggable={false} {...props}>
      {children}
      <Waiting />
    </Link>
  );
}

/** The green "‹ Home" link at the top of a screen. */
export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <NavLink
      href={href}
      replace
      className="-ml-2 mb-1 inline-flex h-11 items-center gap-2 pl-2 pr-4 text-[17px] font-semibold text-accent-ink pressed:opacity-50"
    >
      <svg width="11" height="18" viewBox="0 0 11 18" fill="none" aria-hidden="true">
        <path
          d="M9 2 2 9l7 7"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {label}
    </NavLink>
  );
}
