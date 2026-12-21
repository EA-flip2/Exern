"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { HomeIcon, ProfileIcon } from "@/components/icons";

const heroFlag = "exern-hero";

export function Header({
  logoSrc = "/images/logo.png",
  logoAlt = "Exern Group",
  homeLabel = "Home",
  profileLabel = "Profile",
}: {
  logoSrc?: string;
  logoAlt?: string;
  homeLabel?: string;
  profileLabel?: string;
}) {
  const links = [
    { href: "/", label: homeLabel, icon: HomeIcon },
    { href: "/profile", label: profileLabel, icon: ProfileIcon },
  ];
  const pathname = usePathname();
  const router = useRouter();
  const headerRef = useRef<HTMLElement>(null);
  const pinned = useRef(false);
  const awayState = useRef(false);
  const [scrolled, setScrolled] = useState(false);
  const [away, setAway] = useState(false);

  useEffect(() => {
    let frame = 0;
    let idle = 0;
    let ticking = false;
    let fromScroll = false;
    let wasScrolled = false;

    const show = () => {
      if (!awayState.current) return;
      awayState.current = false;
      setAway(false);
    };
    const hide = () => {
      if (awayState.current) return;
      awayState.current = true;
      setAway(true);
    };

    const commit = () => {
      ticking = false;
      const y = window.scrollY;
      const nextScrolled = y > 24;
      if (wasScrolled !== nextScrolled) {
        wasScrolled = nextScrolled;
        setScrolled(nextScrolled);
      }
      if (!fromScroll || y <= 10 || pinned.current) {
        window.clearTimeout(idle);
        show();
        return;
      }
      hide();
    };

    const onScroll = () => {
      fromScroll = true;
      window.clearTimeout(idle);
      idle = window.setTimeout(() => {
        if (window.scrollY <= 10 || pinned.current) return;
        show();
      }, 250);
      if (ticking) return;
      ticking = true;
      frame = window.requestAnimationFrame(commit);
    };

    frame = window.requestAnimationFrame(commit);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.cancelAnimationFrame(frame);
      window.clearTimeout(idle);
    };
  }, []);

  function hold(next: boolean) {
    pinned.current = next;
    if (!next) return;
    awayState.current = false;
    setAway(false);
  }

  useEffect(() => {
    if (pathname !== "/") return;
    let pending = false;
    try {
      pending = sessionStorage.getItem(heroFlag) === "1";
      if (pending) sessionStorage.removeItem(heroFlag);
    } catch {
      pending = false;
    }
    if (!pending) return;
    const snap = () => window.scrollTo(0, 0);
    snap();
    const frame = window.requestAnimationFrame(snap);
    const soon = window.setTimeout(snap, 60);
    const later = window.setTimeout(() => {
      snap();
      if ("scrollRestoration" in window.history) window.history.scrollRestoration = "auto";
    }, 280);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(soon);
      window.clearTimeout(later);
    };
  }, [pathname]);

  function onLogoClick(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    if (pathname === "/") {
      if (window.location.hash) window.history.replaceState(null, "", "/");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    try {
      sessionStorage.setItem(heroFlag, "1");
    } catch {
      /* storage can be blocked; the route change still goes to / */
    }
    if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";
    router.push("/", { scroll: false });
  }

  const solid = pathname !== "/" || scrolled;

  const hidden = away;
  const className = [
    "header",
    solid ? "is-solid" : "",
    hidden ? "is-away" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <header
      ref={headerRef}
      className={className}
      aria-hidden={hidden || undefined}
      onPointerEnter={() => hold(true)}
      onPointerLeave={() => hold(false)}
      onFocusCapture={() => hold(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) hold(false);
      }}
    >
      <Link href="/" className="brand" onClick={onLogoClick}>
        <Image
          src={logoSrc}
          alt={logoAlt}
          width={1024}
          height={206}
          priority
          className="brand-logo"
        />
      </Link>
      <nav aria-label="Primary">
        <ul className="nav">
          {links.map((link) => {
            const Icon = link.icon;
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="nav-icon"
                  aria-label={link.label}
                  title={link.label}
                  aria-current={pathname === link.href ? "page" : undefined}
                >
                  <Icon />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
