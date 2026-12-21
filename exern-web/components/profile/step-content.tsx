"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, type ChangeEvent } from "react";
import { SocialMark } from "@/components/profile/social-marks";
import { COUNTRIES } from "@/lib/cards/countries";
import { PHOTO_MAX_BYTES, SUMMARY_MAX, cryptoRandom } from "@/lib/cards/defaults";
import { blobToCompressedDataUrl, fileToCompressedDataUrl } from "@/lib/cards/image";
import { SOCIAL_OPTIONS } from "@/lib/cards/social";
import type { CardContent, LabeledValue, SocialPlatform } from "@/lib/cards/types";

const CircleCropper = dynamic(
  () => import("@/components/profile/cropper").then((mod) => ({ default: mod.CircleCropper })),
  { ssr: false },
);

const SECTIONS = [
  { id: "personal", title: "1. Personal information" },
  { id: "contact", title: "2. Contact details" },
  { id: "company", title: "3. Company details" },
  { id: "summary", title: "4. Summary" },
  { id: "address", title: "5. Address" },
  { id: "social", title: "6. Social networks" },
  { id: "welcome", title: "7. Welcome screen" },
  { id: "name", title: "8. Card name" },
] as const;

export function StepContent({
  content,
  errors,
  focusName = 0,
  onChange,
}: {
  content: CardContent;
  errors: Record<string, string>;
  focusName?: number;
  onChange: (next: CardContent) => void;
}) {
  const [open, setOpen] = useState("personal");
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);

  useEffect(() => {
    if (!focusName) return;
    setOpen("personal");
    window.requestAnimationFrame(() => {
      document.getElementById("full-name")?.focus();
    });
  }, [focusName]);

  function patch(partial: Partial<CardContent>) {
    onChange({ ...content, ...partial });
  }

  function onPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      window.alert("Use a JPG, PNG or WebP photo.");
      return;
    }
    if (file.size > PHOTO_MAX_BYTES) {
      window.alert("Please choose a photo smaller than 5MB.");
      return;
    }
    setCropFile(file);
  }

  function onWelcome(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/svg+xml"].includes(file.type) && !file.name.endsWith(".svg")) {
      window.alert("Use a JPG, PNG or SVG file.");
      return;
    }
    if (file.size > PHOTO_MAX_BYTES) {
      window.alert("Please choose a file smaller than 5MB.");
      return;
    }
    void fileToCompressedDataUrl(file)
      .then((url) => patch({ welcomeLogoUrl: url }))
      .catch((error: unknown) => {
        window.alert(error instanceof Error ? error.message : "That logo could not be used.");
      });
  }

  function addLabeled(key: "phones" | "emails" | "websites", label: string) {
    patch({
      [key]: [...content[key], { id: cryptoRandom(), label, value: "" }],
    } as Partial<CardContent>);
  }

  function updateLabeled(key: "phones" | "emails" | "websites", id: string, field: keyof LabeledValue, value: string) {
    patch({
      [key]: content[key].map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    } as Partial<CardContent>);
  }

  function removeLabeled(key: "phones" | "emails" | "websites", id: string) {
    patch({ [key]: content[key].filter((item) => item.id !== id) } as Partial<CardContent>);
  }

  function addSocial(platform: SocialPlatform) {
    patch({
      socials: [...content.socials, { id: cryptoRandom(), platform, value: "", label: "" }],
    });
  }

  function moveSocial(fromId: string, toId: string) {
    const list = [...content.socials];
    const from = list.findIndex((item) => item.id === fromId);
    const to = list.findIndex((item) => item.id === toId);
    if (from < 0 || to < 0) return;
    const [row] = list.splice(from, 1);
    list.splice(to, 0, row);
    patch({ socials: list });
  }

  return (
    <div className="builder-accordions">
      {SECTIONS.map((section) => (
        <section key={section.id} className="card builder-acc">
          <h2>
            <button
              type="button"
              aria-expanded={open === section.id}
              aria-controls={`acc-${section.id}`}
              onClick={() => setOpen(open === section.id ? "" : section.id)}
            >
              {section.title}
            </button>
          </h2>
          {open === section.id ? (
            <div id={`acc-${section.id}`} className="builder-acc-body">
              {section.id === "personal" ? (
                <>
                  <div className="field">
                    <label htmlFor="full-name">Full name</label>
                    <input
                      id="full-name"
                      required
                      autoComplete="name"
                      value={content.fullName}
                      onChange={(e) => patch({ fullName: e.target.value })}
                    />
                    {errors.fullName ? <p className="form-error">{errors.fullName}</p> : null}
                  </div>
                  <div className="field">
                    <label htmlFor="photo">Profile photo</label>
                    <p className="note">JPG, PNG or WebP, up to 5MB. We crop it to a circle.</p>
                    <input id="photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={onPhoto} />
                    {content.photoUrl ? (
                      <div className="builder-photo-row">
                        <img src={content.photoUrl} alt="" className="builder-photo-preview" />
                        <button type="button" className="btn btn-line btn-small" onClick={() => patch({ photoUrl: "" })}>
                          Remove photo
                        </button>
                      </div>
                    ) : null}
                    {cropFile ? (
                      <CircleCropper
                        file={cropFile}
                        onCancel={() => setCropFile(null)}
                        onDone={(blob) => {
                          void blobToCompressedDataUrl(blob)
                            .then((url) => {
                              patch({ photoUrl: url });
                              setCropFile(null);
                            })
                            .catch((error: unknown) => {
                              window.alert(error instanceof Error ? error.message : "That photo could not be used.");
                            });
                        }}
                      />
                    ) : null}
                  </div>
                </>
              ) : null}
              {section.id === "contact" ? (
                <>
                  <LabeledEditor
                    title="Phone numbers"
                    items={content.phones}
                    addLabel="Work"
                    onAdd={() => addLabeled("phones", "Mobile")}
                    onChange={(id, field, value) => updateLabeled("phones", id, field, value)}
                    onRemove={(id) => removeLabeled("phones", id)}
                    errors={errors}
                    errorPrefix="phone"
                    inputType="tel"
                  />
                  <LabeledEditor
                    title="Email addresses"
                    items={content.emails}
                    addLabel="Work"
                    onAdd={() => addLabeled("emails", "Work")}
                    onChange={(id, field, value) => updateLabeled("emails", id, field, value)}
                    onRemove={(id) => removeLabeled("emails", id)}
                    errors={errors}
                    errorPrefix="email"
                    inputType="email"
                  />
                  <LabeledEditor
                    title="Websites"
                    items={content.websites}
                    addLabel="Website"
                    onAdd={() => addLabeled("websites", "Website")}
                    onChange={(id, field, value) => updateLabeled("websites", id, field, value)}
                    onRemove={(id) => removeLabeled("websites", id)}
                    errors={errors}
                    errorPrefix="website"
                    inputType="url"
                  />
                </>
              ) : null}
              {section.id === "company" ? (
                <>
                  <div className="field">
                    <label htmlFor="company">Company name</label>
                    <input id="company" value={content.company} onChange={(e) => patch({ company: e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor="title">Job title</label>
                    <input id="title" value={content.jobTitle} onChange={(e) => patch({ jobTitle: e.target.value })} />
                  </div>
                </>
              ) : null}
              {section.id === "summary" ? (
                <div className="field">
                  <label htmlFor="summary">Short bio</label>
                  <textarea
                    id="summary"
                    maxLength={SUMMARY_MAX}
                    value={content.summary}
                    onChange={(e) => patch({ summary: e.target.value.slice(0, SUMMARY_MAX) })}
                  />
                  <p className="note">{content.summary.length}/{SUMMARY_MAX}</p>
                </div>
              ) : null}
              {section.id === "address" ? (
                <>
                  <div className="field">
                    <label htmlFor="street">Street</label>
                    <input id="street" value={content.address.street} onChange={(e) => patch({ address: { ...content.address, street: e.target.value } })} />
                  </div>
                  <div className="builder-grid-2">
                    <div className="field">
                      <label htmlFor="postal">Postal code</label>
                      <input id="postal" value={content.address.postal} onChange={(e) => patch({ address: { ...content.address, postal: e.target.value } })} />
                    </div>
                    <div className="field">
                      <label htmlFor="city">City</label>
                      <input id="city" value={content.address.city} onChange={(e) => patch({ address: { ...content.address, city: e.target.value } })} />
                    </div>
                  </div>
                  <div className="builder-grid-2">
                    <div className="field">
                      <label htmlFor="region">State / Region</label>
                      <input id="region" value={content.address.region} onChange={(e) => patch({ address: { ...content.address, region: e.target.value } })} />
                    </div>
                    <div className="field">
                      <label htmlFor="country">Country</label>
                      <select
                        id="country"
                        value={content.address.country}
                        onChange={(e) => patch({ address: { ...content.address, country: e.target.value } })}
                      >
                        {COUNTRIES.map((country) => (
                          <option key={country} value={country}>
                            {country}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="field">
                    <label htmlFor="map">Map link (optional)</label>
                    <input
                      id="map"
                      value={content.address.mapUrl}
                      placeholder="https://maps.google.com/..."
                      onChange={(e) => patch({ address: { ...content.address, mapUrl: e.target.value } })}
                    />
                    {errors.mapUrl ? <p className="form-error">{errors.mapUrl}</p> : null}
                  </div>
                </>
              ) : null}
              {section.id === "social" ? (
                <>
                  <p className="note">Tap a platform to add it. Drag a row to reorder.</p>
                  <div className="builder-social-grid">
                    {SOCIAL_OPTIONS.map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        className="builder-social-add"
                        style={{ color: option.color }}
                        onClick={() => addSocial(option.id)}
                      >
                        <SocialMark platform={option.id} />
                        <span>{option.label}</span>
                      </button>
                    ))}
                  </div>
                  <ul className="builder-social-list">
                    {content.socials.map((item) => {
                      const meta = SOCIAL_OPTIONS.find((row) => row.id === item.platform);
                      return (
                        <li
                          key={item.id}
                          draggable
                          onDragStart={() => setDragId(item.id)}
                          onDragOver={(event) => event.preventDefault()}
                          onDrop={() => {
                            if (dragId) moveSocial(dragId, item.id);
                            setDragId(null);
                          }}
                        >
                          <span className="builder-drag" aria-hidden="true">
                            ::
                          </span>
                          <SocialMark platform={item.platform} />
                          <div className="builder-grid-2">
                            {item.platform === "custom" ? (
                              <input
                                aria-label="Label"
                                placeholder="Label"
                                value={item.label ?? ""}
                                onChange={(e) =>
                                  patch({
                                    socials: content.socials.map((row) =>
                                      row.id === item.id ? { ...row, label: e.target.value } : row,
                                    ),
                                  })
                                }
                              />
                            ) : null}
                            <input
                              aria-label={meta?.label ?? "Link"}
                              placeholder={meta?.placeholder}
                              value={item.value}
                              onChange={(e) =>
                                patch({
                                  socials: content.socials.map((row) =>
                                    row.id === item.id ? { ...row, value: e.target.value } : row,
                                  ),
                                })
                              }
                            />
                          </div>
                          <button
                            type="button"
                            className="btn btn-line btn-small"
                            onClick={() => patch({ socials: content.socials.filter((row) => row.id !== item.id) })}
                          >
                            Remove
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </>
              ) : null}
              {section.id === "welcome" ? (
                <div className="field">
                  <label htmlFor="welcome">Welcome logo</label>
                  <p className="note">Shown for about a second while your card loads. JPG, PNG or SVG, up to 5MB.</p>
                  <input id="welcome" type="file" accept="image/jpeg,image/png,image/svg+xml" onChange={onWelcome} />
                  {content.welcomeLogoUrl ? (
                    <div className="builder-photo-row">
                      <img src={content.welcomeLogoUrl} alt="" className="builder-welcome-preview" />
                      <button type="button" className="btn btn-line btn-small" onClick={() => patch({ welcomeLogoUrl: "" })}>
                        Remove logo
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : null}
              {section.id === "name" ? (
                <div className="field">
                  <label htmlFor="card-name">Card name (optional)</label>
                  <input
                    id="card-name"
                    placeholder="My business card"
                    value={content.cardName}
                    onChange={(e) => patch({ cardName: e.target.value })}
                  />
                  <p className="note">Only you see this name in My cards.</p>
                </div>
              ) : null}
            </div>
          ) : null}
        </section>
      ))}
    </div>
  );
}

function LabeledEditor({
  title,
  items,
  onAdd,
  onChange,
  onRemove,
  errors,
  errorPrefix,
  inputType,
}: {
  title: string;
  items: LabeledValue[];
  addLabel: string;
  onAdd: () => void;
  onChange: (id: string, field: keyof LabeledValue, value: string) => void;
  onRemove: (id: string) => void;
  errors: Record<string, string>;
  errorPrefix: string;
  inputType: string;
}) {
  return (
    <fieldset className="builder-fieldset">
      <legend>{title}</legend>
      {items.map((item, index) => (
        <div key={item.id} className="builder-labeled">
          <div className="field">
            <label htmlFor={`${item.id}-label`}>Label</label>
            <input id={`${item.id}-label`} value={item.label} onChange={(e) => onChange(item.id, "label", e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor={`${item.id}-value`}>{title.replace(/s$/, "")}</label>
            <input
              id={`${item.id}-value`}
              type={inputType}
              value={item.value}
              onChange={(e) => onChange(item.id, "value", e.target.value)}
            />
            {errors[`${errorPrefix}-${index}`] ? <p className="form-error">{errors[`${errorPrefix}-${index}`]}</p> : null}
          </div>
          {items.length > 1 ? (
            <button type="button" className="btn btn-line btn-small" onClick={() => onRemove(item.id)}>
              Remove
            </button>
          ) : null}
        </div>
      ))}
      <button type="button" className="btn btn-line btn-small" onClick={onAdd}>
        + Add another
      </button>
    </fieldset>
  );
}
