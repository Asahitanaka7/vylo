import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { MODULES } from "@/lib/vlyo/modules";
import { createStore, useActions, useDB, VlyoStoreProvider } from "@/lib/vlyo/store";
import { plans, editionPrice } from "@/lib/vlyo/seed";
import { searchAll } from "@/lib/vlyo/search";
import { createInitialDB } from "@/lib/vlyo/store";
import { DEFAULT_WALLPAPER_VIDEO, safeWallpaperVideoUrl } from "@/lib/vlyo/wallpaper";

const router = () => createRouter({ routeTree, context: { queryClient: new QueryClient() } });

describe("VYLO admin modules", () => {
  it("declares exactly 30 modules", () => {
    expect(MODULES).toHaveLength(30);
  });

  it.each(MODULES.map((m) => [m.title, m.path]))("%s has its own page at %s", (_title, path) => {
    const matches = router().matchRoutes(path);
    const leaf = matches.at(-1);
    expect(leaf?.routeId).not.toBe(rootRouteId);
    expect(leaf?.routeId).not.toBe("/admin");
  });
});

describe("Membership pricing", () => {
  it("keeps Lite and Studio free", () => {
    expect(editionPrice("Lite")).toBe(0);
    expect(editionPrice("Studio")).toBe(0);
  });
  it("prices Private at ₹349/month", () => {
    expect(plans.find((p) => p.edition === "Private")?.price).toBe(349);
  });
  it("prices Private+ at ₹799/month", () => {
    expect(plans.find((p) => p.edition === "Private+")?.price).toBe(799);
  });
});

describe("Homepage wallpaper configuration", () => {
  it("uses the bundled wallpaper as its default", () => {
    expect(createInitialDB().homepage.liveWallpaperVideoUrl).toBe(DEFAULT_WALLPAPER_VIDEO);
    expect(createInitialDB().homepage.liveWallpaperEnabled).toBe(true);
  });

  it.each([
    ["/media/alternate.mp4", "/media/alternate.mp4"],
    ["https://cdn.example.com/wallpaper.webm", "https://cdn.example.com/wallpaper.webm"],
    ["http://cdn.example.com/wallpaper.mp4", null],
    ["javascript:alert(1)", null],
    ["//cdn.example.com/wallpaper.mp4", null],
    ["/media/../private.mp4", null],
    ["/media/%2e%2e/private.mp4", null],
    ["https://user:pass@cdn.example.com/wallpaper.mp4", null],
    ["/images/poster.jpg", null],
  ])("validates wallpaper source %s", (source, expected) => {
    expect(safeWallpaperVideoUrl(source)).toBe(expected);
  });
});

describe("Sample data store", () => {
  const wrap = () => {
    const store = createStore();
    const wrapper = ({ children }: { children: ReactNode }) => <VlyoStoreProvider store={store}>{children}</VlyoStoreProvider>;
    return renderHook(() => ({ db: useDB(), actions: useActions() }), { wrapper });
  };

  it("records an audit log entry for every change", () => {
    const { result } = wrap();
    const before = result.current.db.auditLogs.length;
    const user = result.current.db.users[0]!;
    act(() => result.current.actions.update("users", user.id, { status: "suspended" }));
    expect(result.current.db.users[0]!.status).toBe("suspended");
    expect(result.current.db.auditLogs).toHaveLength(before + 1);
    expect(result.current.db.auditLogs[0]!.recordId).toBe(user.id);
  });

  it("deletes records and can reset the workspace to empty", () => {
    const { result } = wrap();
    const count = result.current.db.users.length;
    const id = result.current.db.users[0]!.id;
    act(() => result.current.actions.remove("users", id));
    expect(result.current.db.users).toHaveLength(count - 1);
    act(() => result.current.actions.reset());
    expect(result.current.db.users).toHaveLength(0);
    expect(result.current.db.homepage.headline).toBe("");
  });

  it("links every order to an existing user", () => {
    const db = createInitialDB();
    const ids = new Set(db.users.map((u) => u.id));
    expect(db.orders.every((o) => ids.has(o.userId))).toBe(true);
  });
});

describe("Global search", () => {
  it("finds a user by VYLO ID", () => {
    const db = createInitialDB();
    const target = db.users[3]!;
    const hits = searchAll(db, target.id);
    expect(hits.some((h) => h.kind === "User" && h.id === target.id)).toBe(true);
  });
  it("finds modules by name", () => {
    const hits = searchAll(createInitialDB(), "tournaments");
    expect(hits.some((h) => h.kind === "Page" && h.module === "tournaments")).toBe(true);
  });
});
