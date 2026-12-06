package com.vylo.client.gui.vylo;

import com.vylo.client.gui.Theme;

/**
 * Switches between Sunset and Lavender Night.
 * It writes straight into the mod's existing {@link Theme} colour fields, so every
 * screen that already reads Theme (ClickGui, MuonGui, ModMenuScreen, ...) changes too.
 *
 * Usage: call {@code VyloThemes.apply(VyloUiSettings.get().theme())} once at client start
 * and again whenever the player picks a theme.
 */
public final class VyloThemes {
    private static VyloPalette current = VyloPalette.SUNSET;

    private VyloThemes() {}

    public static VyloPalette current() {
        return current;
    }

    public static VyloPalette byId(String id) {
        return "lavender".equalsIgnoreCase(id) ? VyloPalette.LAVENDER_NIGHT : VyloPalette.SUNSET;
    }

    public static void apply(String id) {
        apply(byId(id));
    }

    public static void apply(VyloPalette p) {
        current = p;

        Theme.accent = p.brand2();
        Theme.accentSecondary = p.brand1();
        Theme.accentTertiary = p.brand3();
        Theme.gradientStart = p.brand1();
        Theme.gradientEnd = p.brand3();
        Theme.logoGradientStart = p.brand1();
        Theme.logoGradientEnd = p.brand3();
        Theme.glow = p.glow();

        Theme.background = p.background();
        Theme.backgroundGlow = VyloPalette.withAlpha(p.brand2(), 0x33);
        Theme.panel = p.glassStrong();
        Theme.panelHover = p.accent();
        Theme.surface = p.glass();
        Theme.secondary = p.muted();
        Theme.card = p.card();
        Theme.cardHover = VyloPalette.withAlpha(p.accent(), 0xCC);
        Theme.field = p.muted();
        Theme.slot = p.muted();
        Theme.off = VyloPalette.lerp(p.muted(), p.textMuted(), 0.25f);

        Theme.border = p.border();
        Theme.divider = p.border();

        Theme.textPrimary = p.text();
        Theme.text = p.text();
        Theme.textMuted = p.textMuted();
        Theme.muted = p.textMuted();
        Theme.textOnAccent = 0xFFFFFFFF;
        Theme.iconIdle = p.textMuted();
        Theme.iconSelected = 0xFFFFFFFF;
    }
}
