import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SIAKAD — Sistem Informasi Akademik Sekolah" },
      { name: "description", content: "Kelola data akademik sekolah dengan mudah." },
      { property: "og:title", content: "SIAKAD — Sistem Informasi Akademik Sekolah" },
      { property: "og:description", content: "Kelola data akademik sekolah dengan mudah." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  beforeLoad: () => {
    throw redirect({ to: "/dashboard" });
  },
});
