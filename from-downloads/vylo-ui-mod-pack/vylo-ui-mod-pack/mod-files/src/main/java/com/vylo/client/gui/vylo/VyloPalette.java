package com.vylo.client.gui.vylo;

/**
 * Every colour the new VYLO screens use, as Java ARGB ints (0xAARRGGBB).
 * Two ready palettes: SUNSET (default) and LAVENDER_NIGHT.
 * Values match the web design 1:1 (see VYLO-UI-SPEC.md, sections 1a / 1b).
 */
public record VyloPalette(
        String id,
        String displayName,
        int background,   // deepest layer behind everything
        int card,         // mod cards, info cards (60% alpha)
        int muted,        // inputs, slider track, toggle off, small icon tiles
        int accent,       // hover / selected fill
        int glass,        // floating panels, draw with blur
        int glassStrong,  // big panels (mods menu, pause), draw with blur
        int border,       // every 1px hairline
        int text,         // main text
        int textMuted,    // secondary text + idle icons
        int brand1,       // gradient start
        int brand2,       // gradient middle / primary
        int brand3,       // gradient end
        int glow,         // soft glow under CTA buttons and the focused tile
        int success,      // "Enabled", online dot, good ping
        int gold,         // coins
        int destructive   // Disconnect text
) {
    public static final VyloPalette SUNSET = new VyloPalette(
            "sunset", "Sunset",
            0xFF080408, 0x99110B12, 0xFF19141B, 0xFF261B28,
            0x9E0D070D, 0xDB0A060B, 0x1AFFFFFF,
            0xFFF9F4F0, 0xFFA49BA6,
            0xFFFEA247, 0xFFFC5884, 0xFFA661E8,
            0xA6FC5884,
            0xFF56D57B, 0xFFF7C243, 0xFFE5484D);

    public static final VyloPalette LAVENDER_NIGHT = new VyloPalette(
            "lavender", "Lavender Night",
            0xFF0B0816, 0x99140F26, 0xFF1A1433, 0xFF2E2457,
            0x99110C22, 0xDB0F0B1F, 0x1FE5DAFF,
            0xFFF5F3FF, 0xFFB7AED6,
            0xFF8B5CF6, 0xFFC084FC, 0xFFF0ABFC,
            0xBF8B5CF6,
            0xFF56D57B, 0xFFF7C243, 0xFFE5484D);

    /** CTA button gradient = brand1 -> brand2 (left to right). */
    public int ctaStart() { return brand1; }
    public int ctaEnd() { return brand2; }

    /** Brand gradient (logo text, gradient borders) = brand1 -> brand2 (55%) -> brand3. */
    public int brandAt(float t) {
        if (t <= 0.55f) return lerp(brand1, brand2, t / 0.55f);
        return lerp(brand2, brand3, (t - 0.55f) / 0.45f);
    }

    /** Same colour with a new alpha (0..255). */
    public static int withAlpha(int argb, int alpha) {
        return (Math.max(0, Math.min(255, alpha)) << 24) | (argb & 0x00FFFFFF);
    }

    /** Linear blend of two ARGB colours, t in 0..1. */
    public static int lerp(int a, int b, float t) {
        t = Math.max(0f, Math.min(1f, t));
        int aa = (a >>> 24), ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255;
        int ba = (b >>> 24), br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
        return (Math.round(aa + (ba - aa) * t) << 24)
                | (Math.round(ar + (br - ar) * t) << 16)
                | (Math.round(ag + (bg - ag) * t) << 8)
                | Math.round(ab + (bb - ab) * t);
    }
}
