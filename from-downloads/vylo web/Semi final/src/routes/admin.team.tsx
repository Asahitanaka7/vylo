import { createFileRoute, redirect } from "@tanstack/react-router";

// Legacy URL kept working after modules were consolidated.
export const Route = createFileRoute("/admin/team")({
  beforeLoad: () => {
    throw redirect({ to: "/admin/admins", replace: true });
  },
});
