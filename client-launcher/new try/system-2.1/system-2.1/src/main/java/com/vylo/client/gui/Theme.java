/*
 * This file is part of System Client (https://github.com/daduncs/system)
 * Website: https://download.daduncs.cloud/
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

public final class Theme {

	public static int accent = 0xFFE4E4E7;
	public static int accentSecondary = 0xFFB8B8BE;
	public static int accentTertiary = 0xFFFFFFFF;

	public static int gradientStart = 0xFFF4F4F5;
	public static int gradientEnd = 0xFF9B9BA2;

	public static int background = 0x99070709;
	public static int backgroundGlow = 0x00000000;

	public static int panel = 0x72505056;
	public static int panelHover = 0x8C68686E;
	public static int border = 0x669A9AA1;

	public static int textPrimary = 0xFFF4F4F5;
	public static int textMuted = 0xFFB6B6BC;
	public static int textOnAccent = 0xFF151518;

	public static int iconIdle = 0xFFB6B6BC;
	public static int iconSelected = 0xFFE4E4E7;

	public static int glow = 0x33FFFFFF;

	public static int logoGradientStart = 0xFFE4E4E7;
	public static int logoGradientEnd = 0xFF9B9BA2;

	public static float rimAlpha;
	public static int logoRevision;

	public static int secondary = 0xFFB8B8BE;
	public static int surface = 0xB0505056;
	public static int card = 0x72505056;
	public static int cardHover = 0x8C68686E;
	public static int field = 0x995E5E64;
	public static int text = 0xFFF4F4F5;
	public static int muted = 0xFFB6B6BC;
	public static int off = 0x59FFFFFF;
	public static int divider = 0x339A9AA1;

	public static final float BLUR = 38f;
	public static final float SHEEN = 0.82f;
	public static final float CARD_ROUND = 20f;
	public static final float PANEL_ROUND = 18f;
	public static final float SEARCH_ROUND = 18f;
	public static int slot = 0x72505056;

	public static int knob() {
		return lerp(accent, secondary, 0.45f);
	}

	public static int gradientMid() {
		return lerp(gradientStart, gradientEnd, 0.5f);
	}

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
