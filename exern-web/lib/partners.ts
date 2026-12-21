export type Partner = {
  name: string;
  href: string;
  /** Public path, for example /images/partners/print-planet.png. Omit until the file exists. */
  logo?: string;
};

/** Add another object to show another partner. Logos are optional. */
export const partners: Partner[] = [
  {
    name: "Print Planet",
    href: "https://printplanetghana.com/",
    logo: "/images/partners/print-planet.png",
  },
];
