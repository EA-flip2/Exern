"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

export function NotAuthorised() {
  useEffect(() => {
    void (async () => {
      await fetch("/api/admin/logout", { method: "POST" });
      const supabase = createClient();
      await supabase.auth.signOut();
    })();
  }, []);

  return (
    <div className="admin-login card">
      <h1>Not authorised</h1>
      <p>This account does not have admin access. You have been signed out.</p>
      <a className="btn btn-primary" href="/admin">
        Back to sign in
      </a>
    </div>
  );
}