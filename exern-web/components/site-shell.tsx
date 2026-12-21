"use client";

import { Suspense, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { EnquireProvider } from "@/components/enquire";
import { Header } from "@/components/header";
import { WhatsAppButton } from "@/components/whatsapp-button";

function LandingWhatsApp({ whatsapp }: { whatsapp?: string }) {
  const pathname = usePathname();
  if (pathname === "/") return null;
  return <WhatsAppButton whatsapp={whatsapp} />;
}

function SiteChrome({
  children,
  logoSrc,
  logoAlt,
  homeLabel,
  profileLabel,
  whatsapp,
  enquireLabel,
}: {
  children: ReactNode;
  logoSrc?: string;
  logoAlt?: string;
  homeLabel?: string;
  profileLabel?: string;
  whatsapp?: string;
  enquireLabel?: string;
}) {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) {
    return children;
  }
  return (
    <EnquireProvider enquireLabel={enquireLabel} whatsapp={whatsapp}>
      <Suspense fallback={<div className="header" />}>
        <Header logoSrc={logoSrc} logoAlt={logoAlt} homeLabel={homeLabel} profileLabel={profileLabel} />
        <LandingWhatsApp whatsapp={whatsapp} />
      </Suspense>
      {children}
    </EnquireProvider>
  );
}

export function SiteShell({
  children,
  logoSrc,
  logoAlt,
  homeLabel,
  profileLabel,
  whatsapp,
  enquireLabel,
}: {
  children: ReactNode;
  logoSrc?: string;
  logoAlt?: string;
  homeLabel?: string;
  profileLabel?: string;
  whatsapp?: string;
  enquireLabel?: string;
}) {
  return (
    <Suspense fallback={children}>
      <SiteChrome
        logoSrc={logoSrc}
        logoAlt={logoAlt}
        homeLabel={homeLabel}
        profileLabel={profileLabel}
        whatsapp={whatsapp}
        enquireLabel={enquireLabel}
      >
        {children}
      </SiteChrome>
    </Suspense>
  );
}
