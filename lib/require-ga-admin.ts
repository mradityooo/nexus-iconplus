import { auth } from "@/auth";
import { redirect } from "next/navigation";

export async function requireGaAdmin() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const role = session.user.role;

  if (role === "BRANCH_HEAD" || role === "TREASURER") {
    redirect("/admin/claims");
  }

  if (role !== "GA" && role !== "ADMIN") {
    redirect("/login");
  }
}
