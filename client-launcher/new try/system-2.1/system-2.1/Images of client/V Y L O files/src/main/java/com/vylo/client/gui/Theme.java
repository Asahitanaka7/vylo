/*
 * This file is part of System Client (https://github.com/DLindustries/System)
 * Website: https://system.daduncs.cloud
 *
 * Copyright (c) 2024 - 2026 DLindustries and project contributors.
 *
 * System Client is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * System Client is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with System Client. If not, see <https://www.gnu.org/licenses/>.
 */

package com.vylo.client.gui;

/**
 * The live colour tokens every screen reads each frame.
 *
 * <p>Nothing here is a literal any more — the values are copied in by
 * {@link com.vylo.client.gui.theming.ThemeManager} whenever the active theme changes.
 * Fields are plain static ints so a frame can read them without allocating or branching.
 */
public final class Theme {

	// --- Named tokens ------------------------------------------------------

	public static int accent = 0xFFC8A57D;
	public static int accentSecondary = 0xFFFFFFFF;
	public static int accentTertiary = 0xFFE4C9A4;

	public static int gradientStart = 0xFFC8A57D;
	public static int gradientEnd = 0xFFFFFFFF;

	public static int background = 0xFF0C0C0C;
	public static int backgroundGlow = 0x00000000;

	public static int panel = 0xDB121212;
	public static int panelHover = 0xDB151515;
	public static int border = 0x33FFFFFF;

	public static int textPrimary = 0xFFF0F0F0;
	public static int textMuted = 0xFF8A8A8E;
	public static int textOnAccent = 0xFF101010;

	public static int iconIdle = 0xFF8A8A8E;
	public static int iconSelected = 0xFFC8A57D;

	public static int glow = 0x33C8A57D;

	public static int logoGradientStart = 0xFFC8A57D;
	public static int logoGradientEnd = 0xFFC8A57D;

	/** Silver rim strength along the panel's top edge; 0 disables it. */
	public static float rimAlpha;

	/**
	 * Bumped every time a theme is applied. Texture caches (see {@code ThemeLogo}) compare it
	 * to know when their tinted copy has gone stale.
	 */
	public static int logoRevision;

	// --- Legacy names ------------------------------------------------------
	// Kept because ~24 render classes already read them. They are no longer literals; the
	// theme manager refreshes them alongside the named tokens above.

	public static int secondary = 0xFFFFFFFF;
	public static int surface = 0xCC1A1A1A;
	public static int card = 0xDB121212;
	public static int cardHover = 0xDB151515;
	public static int field = 0xB3404046;
	public static int text = 0xFFF0F0F0;
	public static int muted = 0xFF8A8A8E;
	public static int off = 0x59FFFFFF;
	public static int divider = 0x1FFFFFFF;
	public static int slot = 0xDB121212;

	// --- Layout / feel constants (not colours, so still fixed) -------------

	public static final float BLUR = 57f;
	public static final float SHEEN = 0.55f;
	public static final float CARD_ROUND = 19f;
	public static final float PANEL_ROUND = 12f;
	public static final float SEARCH_ROUND = 18f;

	public static int knob() {
		return lerp(accent, secondary, 0.45f);
	}

	/** Mid-point of the active gradient, cached by callers that need a single "brand" colour. */
	public static int gradientMid() {
		return lerp(gradientStart, gradientEnd, 0.5f);
	}

	/** Re-states a token at an explicit alpha (0-255), so surfaces can vary opacity without new literals. */
	public static int withAlpha(int color, int alpha) {
		return ((Math.max(0, Math.min(255, alpha)) & 0xFF) << 24) | (color & 0xFFFFFF);
	}

	public static int fade(int color, float alpha) {
		int a = (int) (((color >>> 24) & 0xFF) * Math.max(0f, Math.min(1f, alpha)));
		return (a << 24) | (color & 0xFFFFFF);
	}

	public static int lerp(int from, int to, float progress) {
		float p = Math.max(0f, Math.min(1f, progress));
		int a = (int) (((from >>> 24) & 0xFF) + (((to >>> 24) & 0xFF) - ((from >>> 24) & 0xFF)) * p);
		int r = (int) (((from >> 16) & 0xFF) + (((to >> 16) & 0xFF) - ((from >> 16) & 0xFF)) * p);
		int g = (int) (((from >> 8) & 0xFF) + (((to >> 8) & 0xFF) - ((from >> 8) & 0xFF)) * p);
		int b = (int) ((from & 0xFF) + ((to & 0xFF) - (from & 0xFF)) * p);
		return (a << 24) | (r << 16) | (g << 8) | b;
	}

	private Theme() {
	}
}
