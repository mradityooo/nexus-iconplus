import { auth } from "@/auth";
import { redirect } from "next/navigation";

export default async function EmployeesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  if (!["GA", "ADMIN"].includes(session.user.role)) {
    redirect(
      ["BRANCH_HEAD", "TREASURER"].includes(session.user.role)
        ? "/admin/claims"
        : "/login"
    );
  }

  return children;
}
