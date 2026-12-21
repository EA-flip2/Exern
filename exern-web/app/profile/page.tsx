import type { Metadata } from "next";
import { Suspense } from "react";
import { ProfileApp } from "@/components/profile/profile-app";
import "./profile.css";

export const metadata: Metadata = {
  title: {
    absolute: "Create your digital business card | Exern",
  },
  description: "Create your digital business card | Exern",
};

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <main id="main" className="builder">
          <p className="note">Loading your card builder...</p>
        </main>
      }
    >
      <ProfileApp />
    </Suspense>
  );
}
