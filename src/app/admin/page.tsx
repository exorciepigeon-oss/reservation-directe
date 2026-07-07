import { isAdmin } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function AdminHome() {
  if (!(await isAdmin())) redirect("/admin/login");
  return (
    <div>
      <h1 className="text-2xl font-bold">Panneau admin</h1>
      <p className="text-neutral-600 mt-2">Bienvenue.</p>
    </div>
  );
}
