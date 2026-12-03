import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/server/auth";
import { LoginForm } from "@/components/admin/LoginForm";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  if (await getAdminSession()) redirect("/admin/logs");
  return (
    <main className="flex min-h-full items-center justify-center p-6">
      <LoginForm />
    </main>
  );
}
