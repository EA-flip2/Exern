"use client";

import { COLOUR_PRESETS } from "@/lib/cards/defaults";
import { qrContrastWarning } from "@/lib/cards/contrast";
import type { CardDesign } from "@/lib/cards/types";

export function StepDesign({
  design,
  onChange,
}: {
  design: CardDesign;
  onChange: (next: CardDesign) => void;
}) {
  const warning = qrContrastWarning(design.qr.fg, design.qr.bg);

  function patch(partial: Partial<CardDesign>) {
    onChange({ ...design, ...partial });
  }

  return (
    <div className="builder-accordions">
      <section className="card builder-acc">
        <h2>Colour scheme</h2>
        <div className="builder-acc-body">
          <div className="builder-grid-2">
            <div className="field">
              <label htmlFor="primary">Primary colour</label>
              <input id="primary" type="color" value={design.primary} onChange={(e) => patch({ primary: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="secondary">Secondary colour</label>
              <input
                id="secondary"
                type="color"
                value={design.secondary}
                onChange={(e) => patch({ secondary: e.target.value })}
              />
            </div>
          </div>
          <button
            type="button"
            className="btn btn-line btn-small"
            onClick={() => patch({ primary: design.secondary, secondary: design.primary })}
          >
            Swap colours
          </button>
          <p className="note">Ready-made palettes</p>
          <div className="builder-presets">
            {COLOUR_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                className="builder-preset"
                aria-label={preset.name}
                onClick={() => patch({ primary: preset.primary, secondary: preset.secondary })}
              >
                <span style={{ background: preset.primary }} />
                <span style={{ background: preset.secondary }} />
                {preset.name}
              </button>
            ))}
          </div>
        </div>
      </section>
      <section className="card builder-acc">
        <h2>Card style</h2>
        <div className="builder-acc-body">
          <fieldset className="builder-fieldset">
            <legend>Header</legend>
            <label className="builder-choice">
              <input
                type="radio"
                name="header"
                checked={design.headerStyle === "solid"}
                onChange={() => patch({ headerStyle: "solid" })}
              />
              Solid colour
            </label>
            <label className="builder-choice">
              <input
                type="radio"
                name="header"
                checked={design.headerStyle === "gradient"}
                onChange={() => patch({ headerStyle: "gradient" })}
              />
              Gradient
            </label>
          </fieldset>
          <fieldset className="builder-fieldset">
            <legend>Button shape</legend>
            <label className="builder-choice">
              <input
                type="radio"
                name="shape"
                checked={design.buttonShape === "rounded"}
                onChange={() => patch({ buttonShape: "rounded" })}
              />
              Rounded
            </label>
            <label className="builder-choice">
              <input
                type="radio"
                name="shape"
                checked={design.buttonShape === "pill"}
                onChange={() => patch({ buttonShape: "pill" })}
              />
              Pill
            </label>
          </fieldset>
          <fieldset className="builder-fieldset">
            <legend>Card mode</legend>
            <label className="builder-choice">
              <input type="radio" name="mode" checked={design.mode === "light"} onChange={() => patch({ mode: "light" })} />
              Light
            </label>
            <label className="builder-choice">
              <input type="radio" name="mode" checked={design.mode === "dark"} onChange={() => patch({ mode: "dark" })} />
              Dark
            </label>
          </fieldset>
        </div>
      </section>
      <section className="card builder-acc">
        <h2>QR code styling</h2>
        <div className="builder-acc-body">
          <div className="builder-grid-2">
            <div className="field">
              <label htmlFor="qr-fg">Foreground</label>
              <input
                id="qr-fg"
                type="color"
                value={design.qr.fg}
                onChange={(e) => patch({ qr: { ...design.qr, fg: e.target.value } })}
              />
            </div>
            <div className="field">
              <label htmlFor="qr-bg">Background</label>
              <input
                id="qr-bg"
                type="color"
                value={design.qr.bg}
                onChange={(e) => patch({ qr: { ...design.qr, bg: e.target.value } })}
              />
            </div>
          </div>
          {warning ? <p className="form-error">{warning}</p> : null}
          <div className="field">
            <label htmlFor="qr-dot">Dot style</label>
            <select
              id="qr-dot"
              value={design.qr.dot}
              onChange={(e) => patch({ qr: { ...design.qr, dot: e.target.value as CardDesign["qr"]["dot"] } })}
            >
              <option value="square">Square</option>
              <option value="rounded">Rounded</option>
              <option value="dots">Dots</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="qr-corner">Corner style</label>
            <select
              id="qr-corner"
              value={design.qr.corner}
              onChange={(e) => patch({ qr: { ...design.qr, corner: e.target.value as CardDesign["qr"]["corner"] } })}
            >
              <option value="square">Square</option>
              <option value="rounded">Rounded</option>
            </select>
          </div>
          <label className="builder-choice">
            <input
              type="checkbox"
              checked={design.qr.logo}
              onChange={(e) => patch({ qr: { ...design.qr, logo: e.target.checked } })}
            />
            Centre the Exern icon
          </label>
          {design.qr.logo ? (
            <div className="field">
              <label htmlFor="qr-size">Logo size</label>
              <input
                id="qr-size"
                type="range"
                min={0.12}
                max={0.28}
                step={0.01}
                value={design.qr.logoSize}
                onChange={(e) => patch({ qr: { ...design.qr, logoSize: Number(e.target.value) } })}
              />
              <p className="note">Kept small enough for scanners to read the code.</p>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
