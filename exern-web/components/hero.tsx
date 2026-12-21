import { ArrowIcon } from "@/components/icons";

type HeroProps = {
  desktop?: string;
  mobile?: string;
  alt?: string;
  slogan?: string;
  highlight?: string;
  explore?: string;
};

function Slogan({ slogan, highlight }: { slogan: string; highlight: string }) {
  const at = highlight ? slogan.indexOf(highlight) : -1;
  if (at < 0) return <>{slogan}</>;
  return (
    <>
      {slogan.slice(0, at)}
      <span className="accent">{highlight}</span>
      {slogan.slice(at + highlight.length)}
    </>
  );
}

export function Hero({
  desktop = "/images/hero-wide.webp",
  mobile = "/images/hero-portrait.webp",
  alt = "Someone sharing an Exern card",
  slogan = "Powering Smart Digital Experiences",
  highlight = "Smart Digital",
  explore = "Explore",
}: HeroProps) {
  const local = desktop.startsWith("/") && mobile.startsWith("/");
  return (
    <section className="hero" aria-label="Introduction">
      <div className="hero-media">
        <link
          rel="preload"
          as="image"
          href={local ? "/images/hero-wide.webp" : desktop}
          type="image/webp"
          media="(min-width: 769px) and (orientation: landscape)"
          imageSrcSet={local ? "/images/hero-wide.webp 1024w" : undefined}
          imageSizes="100vw"
          fetchPriority="high"
        />
        <picture className="hero-picture">
          {local ? (
            <>
              <source media="(max-width: 768px)" srcSet="/images/hero-portrait.webp" type="image/webp" />
              <source media="(max-width: 768px)" srcSet="/images/hero-portrait.jpg" type="image/jpeg" />
              <source media="(orientation: portrait)" srcSet="/images/hero-portrait.webp" type="image/webp" />
              <source media="(orientation: portrait)" srcSet="/images/hero-portrait.jpg" type="image/jpeg" />
              <source srcSet="/images/hero-wide.webp 1024w" sizes="100vw" type="image/webp" />
              <source srcSet="/images/hero-wide.jpg 1024w" sizes="100vw" type="image/jpeg" />
            </>
          ) : (
            <>
              <source media="(max-width: 768px)" srcSet={mobile} />
            </>
          )}
          <img
            src={local ? "/images/hero-wide.jpg" : desktop}
            srcSet={local ? "/images/hero-wide.jpg 1024w" : undefined}
            sizes="100vw"
            alt={alt}
            className="hero-bg"
            width={1024}
            height={571}
            fetchPriority="high"
            decoding="async"
          />
        </picture>
        <div className="hero-shade" />
      </div>
      <div className="hero-copy">
        <h1 className="rise">
          <Slogan slogan={slogan} highlight={highlight} />
        </h1>
        <div className="hero-actions rise rise-2">
          <a className="btn btn-primary" href="#content">
            {explore} <ArrowIcon />
          </a>
        </div>
      </div>
    </section>
  );
}
