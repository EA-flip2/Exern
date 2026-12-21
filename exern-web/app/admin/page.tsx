import { Suspense } from "react";
import { io } from "next/cache";
import { AdminApp } from "@/components/admin/admin-app";
import { AdminLogin } from "@/components/admin/login-form";
import { NotAuthorised } from "@/components/admin/not-authorised";
import { fetchAdminCmsData } from "@/lib/cms/admin-bundle";
import { requireAdmin } from "@/lib/cms/admin";
import { createClient } from "@/lib/supabase/server";

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="admin-panel card">
          <h1>Loading…</h1>
        </div>
      }
    >
      <AdminGate />
    </Suspense>
  );
}

async function AdminGate() {
  // Supabase auth reads Date.now(); defer that until request time.
  await io();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return <AdminLogin />;
  }

  const auth = await requireAdmin();
  if (!auth.ok) {
    return <NotAuthorised />;
  }

  const data = await fetchAdminCmsData();
  if (!data) {
    return (
      <div className="admin-panel card">
        <h1>Could not load content</h1>
        <p>Check your Supabase connection and try again.</p>
      </div>
    );
  }

  return <AdminApp initial={data} userEmail={user.email ?? ""} />;
}
