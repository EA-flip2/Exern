import type { Metadata } from "next";
import Link from "next/link";
import { EnquireButton } from "@/components/enquire";
import { getCmsBundle, t } from "@/lib/cms/content";

export const metadata: Metadata = {
  title: "Profile",
  description: "Exern Group profiles are coming soon.",
};

export default async function ProfilePage() {
  const bundle = await getCmsBundle();
  return (
    <main id="main" className="profile">
      <p className="kicker">{t(bundle, "site.name", "Exern Group")}</p>
      <h1>{t(bundle, "profile.title", "Profile")}</h1>
      <p className="lede-dark">
        {t(
          bundle,
          "profile.body",
          "A public profile page is on the way. Enquire and we will help you set one up.",
        )}
      </p>
      <div className="hero-actions">
        <Link className="btn btn-line" href="/">
          Back to Home
        </Link>
        <EnquireButton />
      </div>
    </main>
  );
}
