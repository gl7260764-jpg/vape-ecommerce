import type { Metadata } from "next";
import { prefetch } from "next/cache";
import { Suspense } from "react";
import { AdminSidebar } from "@/components/admin/shell/sidebar";
import { ShellSkeleton } from "@/components/admin/ui/skeletons";
import { can, requireAdminPage, type Permission } from "@/lib/admin/auth";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin" },
  robots: { index: false, follow: false },
};

const ALL_PERMISSIONS: Permission[] = ["catalog:write", "catalog:delete", "orders:write", "settings:write", "team:write", "people:manage"];

/** Authoritative page guard. Each loader and action still checks again (see ADMIN-BLUEPRINT.md). */
async function GuardedShell({ children }: { children: React.ReactNode }) {
  // Keeps the sign-in check, and every admin page below it, out of the App Shell. Every <Link> on screen
  // prefetches that shell — fifteen in the sidebar, one per row on the product list — and a cookie read in it
  // made each one a server render with a session lookup, just for being visible: the admin's CPU went on
  // pages nobody opened. Below this line the shell is the skeleton, served from static output; the check
  // and the page still run, in full, when a link is actually followed.
  await prefetch();
  const admin = await requireAdminPage();
  const permissions = ALL_PERMISSIONS.filter((p) => can(admin.role, p));
  return (
    <div className="min-h-dvh bg-background">
      <AdminSidebar admin={{ name: admin.name, email: admin.email, role: admin.role, permissions }} />
      <div className="px-4 pt-20 pb-16 sm:px-6 lg:pt-10 lg:pr-10 lg:pl-[calc(16rem+2.5rem)]">
        <div className="mx-auto max-w-[1280px]">{children}</div>
      </div>
    </div>
  );
}

export default function AdminPanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <GuardedShell>{children}</GuardedShell>
    </Suspense>
  );
}
