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

import com.vylo.client.gui.theming.ThemeDefinition;
import com.vylo.client.gui.theming.ThemeLogo;
import com.vylo.client.gui.theming.ThemeManager;
import com.vylo.client.module.modules.client.Themes;
import com.vylo.client.render.Render2D;
import com.vylo.client.utils.Sounds;
import com.vylo.client.utils.TextRenderer;
import net.minecraft.client.gui.DrawContext;

import java.util.ArrayList;
import java.util.List;

/**
 * The expandable list of theme cards shown inside the "Themes" row of the Client tab.
 *
 * <p>Mirrors {@link ConfigList}'s structure so it behaves like the neighbouring Friends and
 * Configs panels: a stack of rounded rows, hover feedback, and instant application on click.
 */
public final class ThemeList {

	private static final int PAD = 14;
	private static final int ROW_HEIGHT = 34;
	private static final int ROW_GAP = 4;
	private static final float ROW_ROUND = 10f;
	private static final int SWATCH = 26;
	private static final float SWATCH_ROUND = 7f;

	private final List<Hit> hits = new ArrayList<>();
	private final List<Anim> hover = new ArrayList<>();
	private final Anim pulse = new Anim(0f, 5f);

	private float pulseTime;

	public int height() {
		return ThemeManager.all().size() * (ROW_HEIGHT + ROW_GAP);
	}

	public void render(DrawContext context, int x, int y, int width, int mouseX, int mouseY, float delta, float alpha) {
		hits.clear();
		pulseTime += delta;

		pulse.to(Themes.effects.getValue() ? 1f : 0f);
		pulse.update(delta);

		int listWidth = width - PAD * 2;
		int rowX = x + PAD;
		int index = 0;

		for (ThemeDefinition theme : ThemeManager.all()) {
			Anim anim = hover(index);
			boolean over = mouseX >= rowX && mouseX <= rowX + listWidth && mouseY >= y && mouseY <= y + ROW_HEIGHT;

			anim.to(over ? 1f : 0f);
			anim.update(delta);

			renderRow(context, theme, rowX, y, listWidth, anim.get(), alpha);
			hits.add(new Hit(rowX, y, listWidth, ROW_HEIGHT, theme));

			y += ROW_HEIGHT + ROW_GAP;
			index++;
		}
	}

	private Anim hover(int index) {
		while (hover.size() <= index)
			hover.add(new Anim(0f, 12f));

		return hover.get(index);
	}

	private void renderRow(DrawContext context, ThemeDefinition theme, int x, int y, int width, float over, float alpha) {
		boolean active = ThemeManager.isCurrent(theme);

		int background = Theme.lerp(Theme.panel, Theme.panelHover, over);
		if (active)
			background = Theme.lerp(background, Theme.fade(Theme.accent, 1f), 0.10f);

		Render2D.drawBlurRoundRect(context, x, y, width, ROW_HEIGHT, ROW_ROUND, 1f, Theme.BLUR * alpha * 0.35f, background, alpha);

		if (active)
			Render2D.drawRoundOutline(context, x + 0.5f, y + 0.5f, width - 1, ROW_HEIGHT - 1, ROW_ROUND, 1f,
					Theme.fade(Theme.accent, alpha * (0.55f + 0.25f * over)));

		int swatchY = y + (ROW_HEIGHT - SWATCH) / 2;
		renderSwatch(context, theme, x + 8, swatchY, alpha);

		int textX = x + 8 + SWATCH + 9;
		int colour = Theme.fade(active ? Theme.accent : Theme.textPrimary, alpha);

		if (active && pulse.get() > 0.01f && theme.id.equals(com.vylo.client.gui.theming.Themes.CLOVE.id))
			renderHornedHeart(context, textX - 11, y + ROW_HEIGHT / 2f - 3.5f, alpha * pulse.get());

		TextRenderer.drawSmallBold(theme.name, context, textX, y + 8, colour);

		if (!theme.blurb.isEmpty())
			TextRenderer.drawTiny(theme.blurb, context, textX, y + 20, Theme.fade(Theme.textMuted, alpha));

		if (active)
			Render2D.drawRoundImage(context, x + width - 22, y + (ROW_HEIGHT - 16) / 2f, 16, 16, 0f,
					ThemeLogo.get(), Theme.fade(Theme.logoGradientStart, alpha));
	}

	/** Accent + gradient preview so a theme is recognisable before applying it. */
	private void renderSwatch(DrawContext context, ThemeDefinition theme, int x, int y, float alpha) {
		Render2D.drawRoundRect(context, x, y, SWATCH, SWATCH, SWATCH_ROUND, Theme.fade(theme.background, alpha));

		Render2D.drawRoundRect(context, x + 3, y + 3, SWATCH - 6, SWATCH - 6, SWATCH_ROUND - 2f,
				Theme.fade(theme.gradientStart, alpha));

		Render2D.drawRoundRect(context, x + 3 + (SWATCH - 6) / 2f, y + 3, (SWATCH - 6) / 2f, SWATCH - 6,
				new float[]{0f, SWATCH_ROUND - 2f, SWATCH_ROUND - 2f, 0f}, Theme.fade(theme.gradientEnd, alpha));

		Render2D.drawRoundOutline(context, x + 0.5f, y + 0.5f, SWATCH - 1, SWATCH - 1, SWATCH_ROUND, 1f,
				Theme.fade(theme.border, alpha));
	}

	/** Tiny horned heart — a nod to the Clove theme's ring. Drawn only while the list is open. */
	private static void renderHornedHeart(DrawContext context, float x, float y, float alpha) {
		int colour = Theme.fade(Theme.accentTertiary, alpha);

		Render2D.drawCircle(context, x + 2.5f, y + 2.5f, 2.5f, colour);
		Render2D.drawCircle(context, x + 6.5f, y + 2.5f, 2.5f, colour);
		Render2D.drawRoundRect(context, x + 1.4f, y + 2f, 6.2f, 4.4f, 1.6f, colour);
		Render2D.drawRoundRect(context, x + 2.6f, y + 5.4f, 3.8f, 2.6f, 1.3f, colour);
	}

	public boolean click(int mouseX, int mouseY, int button) {
		if (button != 0)
			return false;

		for (Hit hit : hits) {
			if (!hit.contains(mouseX, mouseY))
				continue;

			if (!ThemeManager.isCurrent(hit.theme)) {
				Themes.apply(hit.theme.id);
				Sounds.play(Sounds.TOGGLE);
			}

			return true;
		}

		return false;
	}

	private record Hit(int x, int y, int width, int height, ThemeDefinition theme) {
		private boolean contains(int mouseX, int mouseY) {
			return mouseX >= x && mouseX <= x + width && mouseY >= y && mouseY <= y + height;
		}
	}
}
