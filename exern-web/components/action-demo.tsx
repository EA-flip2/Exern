"use client";

import Image from "next/image";
import { useState } from "react";
import { EnquireButton } from "@/components/enquire";
import { PlayIcon, StepIcon } from "@/components/icons";
import { site } from "@/lib/site";

const defaultSteps = [
  "1. Tap your card on a phone",
  "2. Your profile opens instantly",
  "3. Save or connect with one touch",
];

const defaultNote =
  "Video coming soon. Add the file at public/videos/how-to.mp4, then set videoReady to true in lib/site.ts.";

export function ActionDemo({
  steps = defaultSteps,
  videoNote = defaultNote,
}: {
  steps?: string[];
  videoNote?: string;
}) {
  const [notice, setNotice] = useState(false);

  return (
    <div className="stack-lg action">
      <div className="player">
        {site.videoReady ? (
          <video controls playsInline preload="metadata" poster={site.videoPoster}>
            <source src={site.videoSrc} type="video/mp4" />
          </video>
        ) : (
          <>
            <Image
              src={site.videoPoster}
              alt="Gold ExernCard held against a jacket, used as the video poster"
              fill
              sizes="(max-width: 960px) 100vw, 960px"
            />
            <button type="button" className="play" onClick={() => setNotice(true)}>
              <span className="sr-only">Play how to use an ExernCard</span>
              <PlayIcon />
            </button>
            {notice ? (
              <p className="video-note" role="status">
                {videoNote}
              </p>
            ) : null}
          </>
        )}
      </div>
      <ol className="steps">
        {steps.map((step, index) => (
          <li key={step}>
            <span className="step-icon" aria-hidden="true">
              <StepIcon index={index} />
            </span>
            <p>{step}</p>
          </li>
        ))}
      </ol>
      <div className="center">
        <EnquireButton />
      </div>
    </div>
  );
}
