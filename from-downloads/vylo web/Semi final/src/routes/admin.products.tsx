import { createFileRoute, redirect } from "@tanstack/react-router";

// Legacy URL kept working after modules were consolidated.
export const Route = createFileRoute("/admin/products")({
  beforeLoad: () => {
    throw redirect({ to: "/admin/store", replace: true });
  },
});
