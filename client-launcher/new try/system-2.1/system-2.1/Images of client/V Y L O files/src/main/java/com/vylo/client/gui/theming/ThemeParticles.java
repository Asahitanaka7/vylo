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

import com.vylo.client.gui.Theme;
import com.vylo.client.render.Render2D;
import net.minecraft.client.gui.DrawContext;

/**
 * A handful of tiny, slow butterflies drifting behind the panel.
 *
 * <p>Built for an FPS client: the particle set is a fixed-size array allocated once, positions
 * are plain floats mutated in place, and nothing is created per frame. Drawing is skipped
 * entirely when the effect is off or the menu is closed, because the only caller is the menu
 * render pass.
 */
public final class ThemeParticles {

	private static final int COUNT = 6;

	private static final float[] x = new float[COUNT];
	private static final float[] y = new float[COUNT];
	private static final float[] size = new float[COUNT];
	private static final float[] fall = new float[COUNT];
	private static final float[] sway = new float[COUNT];
	private static final float[] phase = new float[COUNT];
	private static final float[] alpha = new float[COUNT];

	private static boolean seeded;

	private ThemeParticles() {
	}

	private static void seed() {
		if (seeded)
			return;

		seeded = true;

		for (int i = 0; i < COUNT; i++) {
			// Deterministic spread so the layout is stable across sessions and frames.
			float t = i / (float) COUNT;

			x[i] = 0.08f + (t * 1.62f % 0.86f);
			y[i] = t;
			size[i] = 6f + (i % 3) * 2f;
			fall[i] = 0.006f + (i % 4) * 0.0022f;
			sway[i] = 0.012f + (i % 3) * 0.006f;
			phase[i] = t * 6.2831855f;
			alpha[i] = 0.05f + (i % 3) * 0.022f;
		}
	}

	/** Advances and draws the field across the given panel rectangle. */
	public static void render(DrawContext context, int x0, int y0, int width, int height, float delta, float opacity) {
		if (opacity <= 0.01f || width <= 0 || height <= 0)
			return;

		seed();

		// Butterflies are tinted from the same cached logo, so they follow the theme for free.
		var texture = ThemeLogo.get();
		if (texture == null)
			return;

		int tint = Theme.fade(Theme.accentTertiary, opacity);

		for (int i = 0; i < COUNT; i++) {
			y[i] -= fall[i] * delta;

			if (y[i] < -0.08f)
				y[i] = 1.08f;

			float px = x0 + (x[i] + (float) Math.sin(phase[i] + y[i] * 3.1f) * sway[i]) * width;
			float py = y0 + y[i] * height;

			Render2D.drawRoundImage(context, px, py, size[i], size[i], size[i] / 2f, texture,
					Theme.fade(tint, alpha[i]));
		}
	}
}
