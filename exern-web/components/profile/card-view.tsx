"use client";

import type { CardContent, CardDesign } from "@/lib/cards/types";
import { socialHref } from "@/lib/cards/vcf";
import { SOCIAL_OPTIONS } from "@/lib/cards/social";
import { SocialMark } from "@/components/profile/social-marks";
import { readableOn } from "@/lib/cards/contrast";

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "E") + (parts[1]?.[0] ?? "")).toUpperCase();
}

export function CardView({
  content,
  design,
  compact = false,
  vcfHref,
}: {
  content: CardContent;
  design: CardDesign;
  compact?: boolean;
  vcfHref?: string;
}) {
  const ink = design.mode === "dark" ? "#F4F7FA" : "#05091D";
  const muted = design.mode === "dark" ? "rgba(244,247,250,0.72)" : "#3D465C";
  const panel = design.mode === "dark" ? "rgba(8,14,32,0.92)" : "rgba(255,255,255,0.92)";
  const header =
    design.headerStyle === "gradient"
      ? `linear-gradient(135deg, ${design.primary}, ${design.secondary})`
      : design.primary;
  const onHeader = readableOn(design.primary);
  const radius = design.buttonShape === "pill" ? "999px" : "14px";
  const phones = content.phones.filter((item) => item.value);
  const emails = content.emails.filter((item) => item.value);
  const sites = content.websites.filter((item) => item.value);
  const socials = content.socials.filter((item) => item.value);
  const address = [content.address.street, content.address.city, content.address.country]
    .filter(Boolean)
    .join(", ");

  return (
    <article className="pcard" style={{ background: panel, color: ink }} data-mode={design.mode}>
      <header className="pcard-head" style={{ background: header, color: onHeader }}>
        {content.photoUrl ? (
          <img src={content.photoUrl} alt="" className="pcard-photo" />
        ) : (
          <span className="pcard-photo pcard-photo-fallback">{initials(content.fullName || "Exern")}</span>
        )}
        <div>
          <h3>{content.fullName || "Your name"}</h3>
          <p>
            {[content.jobTitle, content.company].filter(Boolean).join(" · ") || "Job title · Company"}
          </p>
        </div>
      </header>
      <div className="pcard-body">
        {content.summary ? <p className="pcard-bio" style={{ color: muted }}>{content.summary}</p> : null}
        <ul className="pcard-rows">
          {phones.map((item) => (
            <li key={item.id}>
              <a href={`tel:${item.value.replace(/\s+/g, "")}`} style={{ borderRadius: radius }}>
                <span>{item.label || "Phone"}</span>
                <strong>{item.value}</strong>
              </a>
            </li>
          ))}
          {emails.map((item) => (
            <li key={item.id}>
              <a href={`mailto:${item.value}`} style={{ borderRadius: radius }}>
                <span>{item.label || "Email"}</span>
                <strong>{item.value}</strong>
              </a>
            </li>
          ))}
          {content.company ? (
            <li>
              <span className="pcard-static" style={{ borderRadius: radius }}>
                <span>Company</span>
                <strong>{[content.jobTitle, content.company].filter(Boolean).join(" · ")}</strong>
              </span>
            </li>
          ) : null}
          {sites.map((item) => {
            const href = item.value.startsWith("http") ? item.value : `https://${item.value}`;
            return (
              <li key={item.id}>
                <a href={href} target="_blank" rel="noreferrer" style={{ borderRadius: radius }}>
                  <span>{item.label || "Website"}</span>
                  <strong>{item.value}</strong>
                </a>
              </li>
            );
          })}
          {socials.map((item) => {
            const meta = SOCIAL_OPTIONS.find((row) => row.id === item.platform);
            const href = socialHref(item.platform, item.value);
            return (
              <li key={item.id}>
                <a href={href} target="_blank" rel="noreferrer" style={{ borderRadius: radius }}>
                  <span className="pcard-social">
                    <SocialMark platform={item.platform} />
                    {item.label || meta?.label}
                  </span>
                  <strong>{item.value}</strong>
                </a>
              </li>
            );
          })}
          {address ? (
            <li>
              <a
                href={content.address.mapUrl || `https://maps.google.com/?q=${encodeURIComponent(address)}`}
                target="_blank"
                rel="noreferrer"
                style={{ borderRadius: radius }}
              >
                <span>Address</span>
                <strong>{address}</strong>
              </a>
            </li>
          ) : null}
        </ul>
        {!compact && vcfHref ? (
          <a
            className="btn btn-primary pcard-vcf"
            style={{ borderRadius: radius, background: design.primary, color: onHeader }}
            href={vcfHref}
          >
            Add to contacts
          </a>
        ) : null}
      </div>
    </article>
  );
}
