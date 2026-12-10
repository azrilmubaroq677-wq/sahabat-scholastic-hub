import type { ReactNode } from "react";
import { ShieldAlert } from "lucide-react";
import { useMe } from "@/hooks/use-me";

export function AdminOnly({ children }: { children: ReactNode }) {
  const me = useMe();
  if (me.data?.role !== "admin") {
    return (
      <div className="mx-auto mt-16 max-w-md text-center">
        <ShieldAlert className="mx-auto size-12 text-muted-foreground" />
        <h1 className="mt-4 text-xl font-semibold">Akses terbatas</h1>
        <p className="mt-2 text-sm text-muted-foreground">Halaman ini hanya dapat dibuka oleh Admin Sekolah.</p>
      </div>
    );
  }
  return <>{children}</>;
}

export function StaffOnly({ children }: { children: ReactNode }) {
  const me = useMe();
  if (me.data?.role !== "admin" && me.data?.role !== "guru") {
    return (
      <div className="mx-auto mt-16 max-w-md text-center">
        <ShieldAlert className="mx-auto size-12 text-muted-foreground" />
        <h1 className="mt-4 text-xl font-semibold">Akses terbatas</h1>
        <p className="mt-2 text-sm text-muted-foreground">Halaman ini hanya untuk Admin dan Guru.</p>
      </div>
    );
  }
  return <>{children}</>;
}
