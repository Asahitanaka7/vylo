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

package com.vylo.client.gui.theming;

/**
 * An immutable bag of named colour tokens.
 *
 * <p>Themes are declared once with {@link Builder} and never mutated afterwards, so the
 * runtime copy in {@link com.vylo.client.gui.Theme} can be read every frame
 * without allocating.
 */
public final class ThemeDefinition {

	public final String id;
	public final String name;
	public final String blurb;

	/** When true the accent is sampled from the player's Discord avatar instead of {@link #accent}. */
	public final boolean dynamicAccent;

	public final int accent;
	public final int accentSecondary;
	public final int accentTertiary;

	public final int gradientStart;
	public final int gradientEnd;

	public final int background;
	public final int backgroundGlow;

	public final int panel;
	public final int panelHover;
	public final int border;

	public final int textPrimary;
	public final int textMuted;
	public final int textOnAccent;

	public final int iconIdle;
	public final int iconSelected;

	public final int glow;

	public final int logoGradientStart;
	public final int logoGradientEnd;

	/** 0 = no top-edge highlight, otherwise the silver rim opacity used on the panel. */
	public final float rimAlpha;

	private ThemeDefinition(Builder b) {
		this.id = b.id;
		this.name = b.name;
		this.blurb = b.blurb;
		this.dynamicAccent = b.dynamicAccent;
		this.accent = b.accent;
		this.accentSecondary = b.accentSecondary;
		this.accentTertiary = b.accentTertiary;
		this.gradientStart = b.gradientStart;
		this.gradientEnd = b.gradientEnd;
		this.background = b.background;
		this.backgroundGlow = b.backgroundGlow;
		this.panel = b.panel;
		this.panelHover = b.panelHover;
		this.border = b.border;
		this.textPrimary = b.textPrimary;
		this.textMuted = b.textMuted;
		this.textOnAccent = b.textOnAccent;
		this.iconIdle = b.iconIdle;
		this.iconSelected = b.iconSelected;
		this.glow = b.glow;
		this.logoGradientStart = b.logoGradientStart;
		this.logoGradientEnd = b.logoGradientEnd;
		this.rimAlpha = b.rimAlpha;
	}

	public static Builder builder(String id, String name) {
		return new Builder(id, name);
	}

	/** Blends two tokens, used by callers that need a mid-tone without caching one per theme. */
	public static int mix(int from, int to, float progress) {
		float p = Math.max(0f, Math.min(1f, progress));
		int r = (int) (((from >> 16) & 0xFF) + (((to >> 16) & 0xFF) - ((from >> 16) & 0xFF)) * p);
		int g = (int) (((from >> 8) & 0xFF) + (((to >> 8) & 0xFF) - ((from >> 8) & 0xFF)) * p);
		int b = (int) ((from & 0xFF) + ((to & 0xFF) - (from & 0xFF)) * p);
		return 0xFF000000 | (r << 16) | (g << 8) | b;
	}

	/** Wraps an opaque colour in an alpha level, so tokens can be declared opaque. */
	public static int rgba(int rgb, int alpha) {
		return ((Math.max(0, Math.min(255, alpha)) & 0xFF) << 24) | (rgb & 0xFFFFFF);
	}

	public static final class Builder {
		private final String id;
		private final String name;
		private String blurb = "";
		private boolean dynamicAccent;

		private int accent = 0xFFC8A57D;
		private int accentSecondary = 0xFFFFFFFF;
		private int accentTertiary = 0xFF9BB8FF;

		private int gradientStart = 0xFFC8A57D;
		private int gradientEnd = 0xFFFFFFFF;

		private int background = 0xFF0C0C0C;
		private int backgroundGlow = 0x00000000;

		private int panel = 0xDB121212;
		private int panelHover = 0xDB151515;
		private int border = 0x33FFFFFF;

		private int textPrimary = 0xFFF0F0F0;
		private int textMuted = 0xFF8A8A8E;
		private int textOnAccent = 0xFF101010;

		private int iconIdle = 0xFF8A8A8E;
		private int iconSelected = 0xFFC8A57D;

		private int glow = 0x33C8A57D;

		private int logoGradientStart = 0xFFC8A57D;
		private int logoGradientEnd = 0xFFC8A57D;

		private float rimAlpha;

		private Builder(String id, String name) {
			this.id = id;
			this.name = name;
		}

		public Builder blurb(String blurb) {
			this.blurb = blurb;
			return this;
		}

		public Builder dynamicAccent() {
			this.dynamicAccent = true;
			return this;
		}

		public Builder accent(int v) { this.accent = v; return this; }
		public Builder accentSecondary(int v) { this.accentSecondary = v; return this; }
		public Builder accentTertiary(int v) { this.accentTertiary = v; return this; }
		public Builder gradient(int start, int end) { this.gradientStart = start; this.gradientEnd = end; return this; }
		public Builder background(int v) { this.background = v; return this; }
		public Builder backgroundGlow(int v) { this.backgroundGlow = v; return this; }
		public Builder panel(int v) { this.panel = v; return this; }
		public Builder panelHover(int v) { this.panelHover = v; return this; }
		public Builder border(int v) { this.border = v; return this; }
		public Builder textPrimary(int v) { this.textPrimary = v; return this; }
		public Builder textMuted(int v) { this.textMuted = v; return this; }
		public Builder textOnAccent(int v) { this.textOnAccent = v; return this; }
		public Builder iconIdle(int v) { this.iconIdle = v; return this; }
		public Builder iconSelected(int v) { this.iconSelected = v; return this; }
		public Builder glow(int v) { this.glow = v; return this; }
		public Builder logoGradient(int start, int end) { this.logoGradientStart = start; this.logoGradientEnd = end; return this; }
		public Builder rim(float alpha) { this.rimAlpha = alpha; return this; }

		public ThemeDefinition build() {
			return new ThemeDefinition(this);
		}
	}
}
