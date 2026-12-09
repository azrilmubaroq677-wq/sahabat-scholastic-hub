import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type AppRole = "admin" | "guru" | "siswa";

export const ROLE_LABEL: Record<AppRole, string> = {
  admin: "Admin Sekolah",
  guru: "Guru",
  siswa: "Siswa",
};

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const user = u.user;
      if (!user) return null;
      const [{ data: profile }, { data: roles }] = await Promise.all([
        supabase.from("profiles").select("full_name, email").eq("id", user.id).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", user.id),
      ]);
      const list = (roles ?? []).map((r) => r.role as AppRole);
      const role: AppRole = list.includes("admin") ? "admin" : list.includes("guru") ? "guru" : "siswa";
      return {
        id: user.id,
        email: user.email ?? "",
        name: profile?.full_name || user.email || "Pengguna",
        role,
      };
    },
  });
}
