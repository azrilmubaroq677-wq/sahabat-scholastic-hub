import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { GraduationCap, Loader2, ShieldCheck, Users, BookOpen } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PasswordInput } from "@/components/password-input";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Masuk — SIAKAD" },
      { name: "description", content: "Masuk ke Sistem Informasi Akademik sekolah." },
      { property: "og:title", content: "Masuk — SIAKAD" },
      { property: "og:description", content: "Masuk ke Sistem Informasi Akademik sekolah." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  async function onLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: String(f.get("email")),
      password: String(f.get("password")),
    });
    setLoading(false);
    if (error) {
      toast.error("Email atau kata sandi salah. Silakan coba lagi.");
      return;
    }
    toast.success("Selamat datang kembali!");
    void navigate({ to: "/dashboard" });
  }

  async function onRegister(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password"));
    if (password.length < 8) {
      toast.error("Kata sandi minimal 8 karakter.");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email: String(f.get("email")),
      password,
      options: {
        emailRedirectTo: window.location.origin,
        data: { full_name: String(f.get("full_name")) },
      },
    });
    setLoading(false);
    if (error) {
      toast.error("Pendaftaran gagal: " + error.message);
      return;
    }
    toast.success("Pendaftaran berhasil! Cek email Anda untuk konfirmasi akun.");
    e.currentTarget.reset();
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between bg-gradient-primary p-12 text-primary-foreground lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-primary-foreground/15">
            <GraduationCap className="size-6" />
          </div>
          <span className="text-xl font-bold">SIAKAD</span>
        </div>
        <div className="space-y-6">
          <h1 className="text-4xl font-bold leading-tight">
            Data sekolah rapi,
            <br />
            tanpa ribet Excel.
          </h1>
          <p className="max-w-md text-primary-foreground/80">
            Satu tempat untuk mengelola data siswa, guru, kelas, dan mata pelajaran.
          </p>
          <ul className="space-y-3 text-sm">
            <li className="flex items-center gap-3"><Users className="size-5" /> Data siswa & guru terpusat</li>
            <li className="flex items-center gap-3"><BookOpen className="size-5" /> Impor & ekspor Excel</li>
            <li className="flex items-center gap-3"><ShieldCheck className="size-5" /> Akses aman sesuai peran</li>
          </ul>
        </div>
        <p className="text-xs text-primary-foreground/60">© {new Date().getFullYear()} Sistem Informasi Akademik</p>
      </div>

      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm space-y-6">
          <div className="flex items-center gap-3 lg:hidden">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <GraduationCap className="size-5" />
            </div>
            <span className="text-lg font-bold">SIAKAD</span>
          </div>
          <div>
            <h2 className="text-2xl font-bold">Masuk ke akun Anda</h2>
            <p className="mt-1 text-sm text-muted-foreground">Gunakan email dan kata sandi yang terdaftar.</p>
          </div>
          <Tabs defaultValue="masuk">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="masuk">Masuk</TabsTrigger>
              <TabsTrigger value="daftar">Daftar</TabsTrigger>
            </TabsList>
            <TabsContent value="masuk">
              <form onSubmit={onLogin} className="mt-4 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" name="email" type="email" required placeholder="nama@sekolah.sch.id" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Kata sandi</Label>
                  <PasswordInput id="password" name="password" required />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading && <Loader2 className="animate-spin" />} Masuk
                </Button>
              </form>
            </TabsContent>
            <TabsContent value="daftar">
              <form onSubmit={onRegister} className="mt-4 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="full_name">Nama lengkap</Label>
                  <Input id="full_name" name="full_name" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="r-email">Email</Label>
                  <Input id="r-email" name="email" type="email" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="r-password">Kata sandi (min. 8 karakter)</Label>
                  <PasswordInput id="r-password" name="password" required />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading && <Loader2 className="animate-spin" />} Daftar
                </Button>
                <p className="text-xs text-muted-foreground">
                  Akun pertama yang didaftarkan otomatis menjadi Admin Sekolah. Akun berikutnya menjadi Siswa sampai perannya diubah Admin.
                </p>
              </form>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
