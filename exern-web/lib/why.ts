/* Swap a slide picture by replacing both files in public/images/why
   (slide-1 is the first slide, slide-4 is the last). */
export const whySlides = [
  {
    id: "impression",
    title: "Elevate Every First Impression",
    highlight: "First Impression",
    body: "One tap shares who you are, instantly and professionally.",
    image: "/images/why/slide-1.jpg",
    webp: "/images/why/slide-1.webp",
  },
  {
    id: "profile",
    title: "Your Profile, Always Up to Date",
    highlight: "Up to Date",
    body: "Manage your professional or personal profile in one place and change it anytime without reprinting.",
    image: "/images/why/slide-2.jpg",
    webp: "/images/why/slide-2.webp",
  },
  {
    id: "cost",
    title: "Cost-Effective by Design",
    highlight: "Cost-Effective",
    body: "One smart card replaces thousands of paper cards.",
    image: "/images/why/slide-3.jpg",
    webp: "/images/why/slide-3.webp",
  },
  {
    id: "network",
    title: "Grow Your Network",
    highlight: "Network",
    body: "Every tap turns a meeting into a lasting connection.",
    image: "/images/why/slide-4.jpg",
    webp: "/images/why/slide-4.webp",
  },
] as const;

export type WhyId = (typeof whySlides)[number]["id"];
