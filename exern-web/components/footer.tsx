import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { EnquireButton } from "@/components/enquire";
import { FaqList } from "@/components/faq-list";
import { SocialIcon } from "@/components/icons";
import { Reveal } from "@/components/reveal";
import { partners } from "@/lib/partners";
import { site, socialLinks, type SocialLink } from "@/lib/site";

type FooterFaq = { id: string; question: string; answer: string };
type FooterPartner = { name: string; href: string; logo?: string };

export function Footer({
  faqs,
  faqTitle = "Frequently Asked Questions",
  partnerList = partners,
  partnersTitle = "Our Partners & Sponsors",
  links = socialLinks,
  phone = site.phone,
  phoneTel = site.phoneTel,
  email = site.email,
  location = site.location,
  tagline = site.tagline,
  rights = "© 2026 Exern Group. All rights reserved.",
  contactTitle = "Connect with us",
  enquire = "Enquire Now",
  logoSrc = "/images/logo.png",
  logoAlt = "Exern Group",
  homeLabel = "Home",
  profileLabel = "Profile",
}: {
  faqs?: FooterFaq[];
  faqTitle?: string;
  partnerList?: FooterPartner[];
  partnersTitle?: string;
  links?: SocialLink[];
  phone?: string;
  phoneTel?: string;
  email?: string;
  location?: string;
  tagline?: string;
  rights?: string;
  contactTitle?: string;
  enquire?: string;
  logoSrc?: string;
  logoAlt?: string;
  homeLabel?: string;
  profileLabel?: string;
}) {
  return (
    <footer className="footer">
      <div className="wrap footer-grid">
        <Reveal>
          <FaqList items={faqs} title={faqTitle} variant="footer" idPrefix="footer" />
        </Reveal>
        <Reveal>
          <div className="stack">
            <h2>{partnersTitle}</h2>
            <ul className="partners">
              {partnerList.map((partner) => {
                const external = partner.href.startsWith("http");
                return (
                  <li key={partner.name}>
                    <a
                      className={partner.logo ? "partner partner-logo" : "partner"}
                      href={partner.href}
                      {...(external
                        ? {
                            target: "_blank",
                            rel: "noopener noreferrer",
                            "aria-label": `Visit ${partner.name}`,
                            title: `Visit ${partner.name}`,
                          }
                        : {})}
                    >
                      {partner.logo ? (
                        <Image
                          src={partner.logo}
                          alt={partner.name}
                          width={450}
                          height={150}
                          style={{ height: 48, width: "auto" }}
                        />
                      ) : (
                        <span className="partner-name">
                          {partner.name}
                          <small>Logo coming soon</small>
                        </span>
                      )}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </Reveal>
        <Reveal>
          <div className="stack" id="contact">
            <h2>{contactTitle}</h2>
            <ul className="social">
              {links
                .filter((item) => item.href.startsWith("http"))
                .map((item) => (
                  <li key={item.id}>
                    <a
                      href={item.href}
                      aria-label={item.label}
                      title={item.label}
                      data-label={item.label}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={
                        {
                          "--tile-glow": item.glow,
                          "--tile-glow-2": item.glow2 ?? "transparent",
                        } as CSSProperties
                      }
                    >
                      <SocialIcon name={item.id} />
                    </a>
                  </li>
                ))}
            </ul>
            <ul className="contact-list">
              <li>
                <a href={`tel:${phoneTel}`} aria-label={`Phone ${phone}`}>
                  <span className="contact-icon">
                    <SocialIcon name="phone" />
                  </span>
                  <span>{phone}</span>
                </a>
              </li>
              <li>
                <a href={`mailto:${email}`} aria-label={`Email ${email}`}>
                  <span className="contact-icon">
                    <SocialIcon name="email" />
                  </span>
                  <span>{email}</span>
                </a>
              </li>
              <li>{location}</li>
            </ul>
            <EnquireButton>{enquire}</EnquireButton>
          </div>
        </Reveal>
      </div>
      <div className="legal">
        <div className="wrap legal-inner">
          <Link href="/" className="legal-brand">
            <Image
              src={logoSrc}
              alt={logoAlt}
              width={1024}
              height={206}
              className="legal-logo"
            />
          </Link>
          <p>{tagline}</p>
          <p>{rights}</p>
          <nav aria-label="Footer">
            <Link href="/">{homeLabel}</Link>
            <Link href="/profile">{profileLabel}</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
