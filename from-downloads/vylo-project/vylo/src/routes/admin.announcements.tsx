import { createFileRoute, redirect } from "@tanstack/react-router";

// Legacy URL kept working after modules were consolidated.
export const Route = createFileRoute("/admin/announcements")({
  beforeLoad: () => {
    throw redirect({ to: "/admin/news", replace: true });
  },
});
