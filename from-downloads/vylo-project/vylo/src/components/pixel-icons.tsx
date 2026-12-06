// Pixel-art icons downloaded from Pixelarticons by Gerrit Halfmann (MIT licence)
// https://github.com/halfmage/pixelarticons — fetched via the Iconify API, 24x24 grid.
const bodies = {
  "zap": "<path fill=\"currentColor\" d=\"M4 13h8v6h2v2h-2v2h-2v-8H2v-4h2zm12 6h-2v-2h2zm2-2h-2v-2h2zm2-2h-2v-2h2zm-6-6h8v4h-2v-2h-8V5h-2V3h2V1h2zm-8 2H4V9h2zm2-2H6V7h2zm2-2H8V5h2z\"/>",
  "brush": "<g fill=\"currentColor\"><path d=\"M7 2h10v2H7zM5 4h2v10H5zm12-2h2v12h-2z\"/><path d=\"M13 2h2v6h-2zM9 2h2v4H9zm-4 8h14v2H5zm2 4h10v2H7zm2 2h2v4H9zm4 0h2v4h-2zm-4 4h6v2H9z\"/></g>",
  "shield": "<path fill=\"currentColor\" d=\"M4 2h16v2H4zM2 4h2v10H2zm18 0h2v10h-2zM4 14h2v2H4zm2 2h2v2H6zm4 4h4v2h-4zm10-6h-2v2h2zm-2 2h-2v2h2zm-2 2h-2v2h2zm-6 0H8v2h2z\"/>",
  "crown": "<g fill=\"currentColor\"><path d=\"M3 3h2v12H3zm16 0h2v12h-2zm-8 0h2v2h-2zM9 5h2v2H9zM5 5h2v2H5z\"/><path d=\"M3 3h2v2H3zm4 4h2v2H7zm6-2h2v2h-2zm2 2h2v2h-2zm2-2h2v2h-2zM5 15h14v2H5zm-2 4h18v2H3z\"/></g>",
  "coffee": "<path fill=\"currentColor\" d=\"M4 4h16v2H4zm0 2h2v8H4zm2 8h10v2H6zm14-8h2v4h-2zm-2 4h2v2h-2zm-2-4h2v8h-2zM2 18h18v2H2z\"/>",
  "monitor": "<path fill=\"currentColor\" d=\"M4 2h16v2H4zm0 14h16v2H4zM2 4h2v12H2zm18 0h2v12h-2zm-9 14h2v2h-2zm-3 2h8v2H8z\"/>",
  "smartphone": "<path fill=\"currentColor\" d=\"M6 2h12v2H6zm0 18h12v2H6zM4 4h2v16H4zm14 0h2v16h-2zm-7 13h2v2h-2z\"/>",
  "download": "<g fill=\"currentColor\"><path d=\"M21 15v4h-2v-4zm-2 4v2H5v-2zM5 15v4H3v-4zm8-12v14h-2V3z\"/><path d=\"M7 11v2h10v-2zm2 2v2h2v-2zm4 0v2h2v-2z\"/><path d=\"M15 11v2h2v-2z\"/></g>",
  "arrow-right": "<g fill=\"currentColor\"><path d=\"M4 11v2h16v-2zm12 2v2h2v-2zm-2 2v2h2v-2zm-2 2v2h2v-2zm4-6V9h2v2z\"/><path d=\"M14 15V7h2v8zm-2 2V5h2v12z\"/></g>",
};

export type PixelIconName = keyof typeof bodies;

export function PixelIcon({ name, className = "h-5 w-5" }: { name: PixelIconName; className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} aria-hidden dangerouslySetInnerHTML={{ __html: bodies[name] }} />;
}
