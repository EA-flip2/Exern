"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Dialog } from "@/components/dialog";
import { EnquireButton } from "@/components/enquire";
import { ArrowIcon } from "@/components/icons";
import { Reveal } from "@/components/reveal";
import { productEntries, type Product } from "@/lib/products";

type ProductEntry = {
  href: string;
  group: string;
  title: string;
  description: string;
  image: { src: string; alt: string } | { mobile: string; desktop: string; alt: string };
};

export function ProductGrid({
  entries = productEntries as unknown as ProductEntry[],
  viewAll = "View all",
}: {
  entries?: ProductEntry[];
  viewAll?: string;
}) {
  return (
    <div className="product-pair">
      {entries.map((entry) => (
        <Reveal key={entry.href}>
          <div className="stack">
            <div className="section-head">
              <h2>{entry.group}</h2>
            </div>
            <ul className="card-grid">
              <li className="card">
                <Link href={entry.href} className="product-link">
                  <span className="shot">
                    {"src" in entry.image ? (
                      <Image
                        src={entry.image.src}
                        alt={entry.image.alt}
                        fill
                        sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw"
                      />
                    ) : (
                      <picture>
                        <source
                          media="(max-width: 767px)"
                          srcSet={entry.image.mobile}
                        />
                        <img src={entry.image.desktop} alt={entry.image.alt} />
                      </picture>
                    )}
                  </span>
                  <div className="card-body">
                    <h3>{entry.title}</h3>
                    <p>{entry.description}</p>
                    <span className="view-all">
                      {viewAll} <ArrowIcon />
                    </span>
                  </div>
                </Link>
              </li>
            </ul>
          </div>
        </Reveal>
      ))}
    </div>
  );
}

export function ProductCatalogue({ items }: { items: Product[] }) {
  const [active, setActive] = useState<Product | null>(null);
  const [photo, setPhoto] = useState(0);

  function open(product: Product) {
    setPhoto(0);
    setActive(product);
  }

  return (
    <>
      <ul className="card-grid">
        {items.map((product) => (
          <li key={product.id} className="card">
            {product.images[0] ? (
              <button
                type="button"
                className="shot"
                aria-label={`Enlarge photo of ${product.name}`}
                onClick={() => open(product)}
              >
                <Image
                  src={product.images[0].src}
                  alt={product.images[0].alt}
                  fill
                  sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw"
                />
              </button>
            ) : (
              <div className="ph">
                <p>Photo coming soon</p>
                {product.placeholder ? <p className="note">{product.placeholder}</p> : null}
              </div>
            )}
            <div className="card-body">
              <h3>{product.name}</h3>
              <p>{product.description}</p>
              <EnquireButton interest={product.name} className="btn btn-primary btn-small">
                Enquire
              </EnquireButton>
            </div>
          </li>
        ))}
      </ul>
      <Dialog
        open={active !== null}
        title={active?.name ?? "Photo"}
        onClose={() => setActive(null)}
        wide
      >
        {active && active.images[photo] ? (
          <div className="stack">
            <div className="dialog-photo">
              <Image
                src={active.images[photo].src}
                alt={active.images[photo].alt}
                fill
                sizes="(max-width: 800px) 100vw, 800px"
              />
            </div>
            {active.images.length > 1 ? (
              <ul className="thumbs">
                {active.images.map((image, index) => (
                  <li key={image.src}>
                    <button
                      type="button"
                      className="thumb"
                      aria-label={`Show photo ${index + 1} of ${active.name}`}
                      aria-current={index === photo}
                      onClick={() => setPhoto(index)}
                    >
                      <Image src={image.src} alt="" fill sizes="96px" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </Dialog>
    </>
  );
}
