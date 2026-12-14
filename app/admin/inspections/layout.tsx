import { requireGaAdmin } from "@/lib/require-ga-admin";

export default async function RestrictedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireGaAdmin();
  return children;
}
