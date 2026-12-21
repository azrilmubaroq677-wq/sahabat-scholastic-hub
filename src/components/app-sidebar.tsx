import { Link, useRouterState } from "@tanstack/react-router";
import { ClipboardCheck, IdCard, QrCode, BarChart3, BookOpen, CalendarDays, CalendarRange, GraduationCap, LayoutDashboard, School, UserSquare2, Users } from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar,
} from "@/components/ui/sidebar";
import type { AppRole } from "@/hooks/use-me";

const master = [
  { title: "Data Siswa", url: "/siswa", icon: Users },
  { title: "Data Guru", url: "/guru", icon: UserSquare2 },
  { title: "Kelas", url: "/kelas", icon: School },
  { title: "Mata Pelajaran", url: "/mata-pelajaran", icon: BookOpen },
  { title: "Tahun Ajaran", url: "/tahun-ajaran", icon: CalendarRange },
] as const;

const presensi = [
  { title: "Scan Presensi", url: "/scan-presensi", icon: QrCode, admin: false },
  { title: "Presensi Manual", url: "/presensi", icon: ClipboardCheck, admin: false },
  { title: "Rekap Kehadiran", url: "/rekap-presensi", icon: BarChart3, admin: false },
  { title: "Kartu Siswa", url: "/kartu-siswa", icon: IdCard, admin: true },
] as const;

export function AppSidebar({ role }: { role: AppRole }) {
  const { state, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed";
  const path = useRouterState({ select: (r) => r.location.pathname });

  return (
    <Sidebar collapsible="icon" className="print:hidden">
      <SidebarHeader>
        <div className="flex items-center gap-2 px-1 py-2">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <GraduationCap className="size-5" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate font-bold leading-tight">SIAKAD</p>
              <p className="truncate text-xs text-sidebar-foreground/70">Sistem Informasi Akademik</p>
            </div>
          )}
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Utama</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={path === "/dashboard"} tooltip="Dashboard">
                  <Link to="/dashboard" onClick={() => setOpenMobile(false)}>
                    <LayoutDashboard /> <span>Dashboard</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={path === "/jadwal"} tooltip="Jadwal Pelajaran">
                  <Link to="/jadwal" onClick={() => setOpenMobile(false)}>
                    <CalendarDays /> <span>Jadwal Pelajaran</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        {role !== "siswa" && (
          <SidebarGroup>
            <SidebarGroupLabel>Presensi</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {presensi.filter((i) => !i.admin || role === "admin").map((item) => (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild isActive={path === item.url} tooltip={item.title}>
                      <Link to={item.url} onClick={() => setOpenMobile(false)}>
                        <item.icon /> <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
        {role === "admin" && (
          <SidebarGroup>
            <SidebarGroupLabel>Data Master</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {master.map((item) => (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild isActive={path === item.url} tooltip={item.title}>
                      <Link to={item.url} onClick={() => setOpenMobile(false)}>
                        <item.icon /> <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
    </Sidebar>
  );
}
