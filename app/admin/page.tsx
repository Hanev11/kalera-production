import type { Metadata } from "next";
import {
  getAdminSessionRole,
  isUsingDefaultPassword,
} from "@/lib/admin-auth";
import { defaultHomeLayout, getCmsData } from "@/lib/cms";
import { isSupabaseConfigured } from "@/lib/supabase";
import { AdminPortal } from "@/components/admin/AdminPortal";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Panel Admin — Kalera Production",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminPage() {
  const [role, data] = await Promise.all([
    getAdminSessionRole(),
    getCmsData(),
  ]);

  return (
    <AdminPortal
      initialAuthenticated={role !== null}
      initialRole={role ?? "owner"}
      usingDefaultPassword={isUsingDefaultPassword()}
      supabaseEnabled={isSupabaseConfigured()}
      initialData={data}
      defaultHomeLayout={defaultHomeLayout}
    />
  );
}
