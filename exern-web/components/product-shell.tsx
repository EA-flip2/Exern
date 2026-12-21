import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowIcon } from "@/components/icons";

export function ProductShell({
  title,
  lede,
  children,
}: {
  title: string;
  lede: string;
  children: ReactNode;
}) {
  return (
    <main id="main" className="product-page">
      <div className="wrap stack-lg">
        <Link href="/#content" className="back-link">
          <ArrowIcon />
          Back to products
        </Link>
        <div className="section-head">
          <h1>{title}</h1>
          <p>{lede}</p>
        </div>
        {children}
      </div>
    </main>
  );
}
