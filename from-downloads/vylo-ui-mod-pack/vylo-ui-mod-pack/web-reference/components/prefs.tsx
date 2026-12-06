import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type VyloTheme = "sunset" | "lavender";
export type HomeLayout = "split" | "centered" | "tiles";

type Prefs = {
  theme: VyloTheme;
  layout: HomeLayout;
  setTheme: (t: VyloTheme) => void;
  setLayout: (l: HomeLayout) => void;
};

const PrefsContext = createContext<Prefs | null>(null);
const KEY = "vylo-preview-prefs";

/** Theme + home layout choice for the preview. Mirrors ThemeManager in the mod. */
export function PrefsProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<VyloTheme>("sunset");
  const [layout, setLayout] = useState<HomeLayout>("split");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}");
      if (saved.theme === "sunset" || saved.theme === "lavender") setTheme(saved.theme);
      if (["split", "centered", "tiles"].includes(saved.layout)) setLayout(saved.layout);
    } catch {
      /* ignore bad saved prefs */
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("theme-lavender", theme === "lavender");
    if (loaded) localStorage.setItem(KEY, JSON.stringify({ theme, layout }));
  }, [theme, layout, loaded]);

  return (
    <PrefsContext.Provider value={{ theme, layout, setTheme, setLayout }}>{children}</PrefsContext.Provider>
  );
}

export function usePrefs() {
  const ctx = useContext(PrefsContext);
  if (!ctx) throw new Error("usePrefs must be used inside PrefsProvider");
  return ctx;
}
