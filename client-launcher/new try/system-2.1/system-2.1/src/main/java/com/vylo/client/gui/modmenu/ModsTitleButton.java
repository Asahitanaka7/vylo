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
 *
 * -----------------------------------------------------------------------------
 * Placing the Mods button on the title screen follows Mod Menu's title hook
 * (https://github.com/TerraformersMC/ModMenu), MIT License.
 * -----------------------------------------------------------------------------
 */

package com.vylo.client.gui.modmenu;

import com.vylo.client.System;
import com.vylo.client.gui.Theme;
import com.vylo.client.render.Draw;
import com.vylo.client.render.Render2D;
import com.vylo.client.utils.Sounds;
import com.vylo.client.utils.TextRenderer;
import net.minecraft.client.gui.Click;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.Element;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.screen.TitleScreen;
import net.minecraft.client.gui.widget.ClickableWidget;
import net.minecraft.text.Text;

/**
 * The "Mods" entry point on the vanilla title screen, drawn in VYLO's style.
 *
 * <p>Three layouts are handled:
 * <ul>
 *   <li>Mod Menu installed: it already adds its own "Mods" button next to a
 *       shrunken Realms button. That stock button is hidden and ours takes its
 *       exact rectangle, so there is only ever one Mods button.</li>
 *   <li>Vanilla: our button is inserted between Realms and the Options row, and
 *       that row is pushed down one button height.</li>
 *   <li>No Realms button (unusual layouts): nothing is drawn.</li>
 * </ul>
 */
public final class ModsTitleButton {

	private static final int SPACING = 24;
	private static final int ROW_TOLERANCE = 20;
	private static final String REALMS_KEY = "menu.online";
	private static final String LABEL = "Mods";

	private static Screen owner;
	private static int x;
	private static int y;
	private static int width;
	private static int height;
	private static boolean hovered;

	private ModsTitleButton() {
	}

	/** Called from the title screen mixin after {@code init} so the row exists. */
	public static void layout(Screen screen) {
		owner = null;
		if (!(screen instanceof TitleScreen))
			return;

		// Mod Menu's own half-width button: reuse its slot instead of adding a second one.
		ClickableWidget replacement = findModsButton(screen);
		if (replacement != null) {
			replacement.visible = false;
			x = replacement.getX();
			y = replacement.getY();
			width = replacement.getWidth();
			height = replacement.getHeight();
			owner = screen;
			return;
		}

		ClickableWidget realms = findRealms(screen);
		if (realms == null)
			return;

		int bottom = realms.getY() + realms.getHeight();
		for (Element element : screen.children()) {
			if (!(element instanceof ClickableWidget widget) || widget == realms)
				continue;

			int widgetY = widget.getY();
			if (widgetY >= bottom && widgetY <= bottom + ROW_TOLERANCE)
				widget.setY(widgetY + SPACING);
		}

		x = realms.getX();
		y = bottom + 4;
		width = realms.getWidth();
		height = realms.getHeight();
		owner = screen;
	}

	/** Called from the title screen mixin at the end of {@code render}. */
	public static void render(Screen screen, DrawContext context, int mouseX, int mouseY) {
		if (screen != owner || System.mc == null)
			return;

		// Pipelines are not warmed by the HUD while the title screen is open.
		Draw.warmup(context);

		boolean hover = mouseX >= x && mouseX < x + width && mouseY >= y && mouseY < y + height;
		if (hover != hovered) {
			hovered = hover;
			if (hover)
				Sounds.hover();
		}

		Render2D.drawRoundRect(context, x, y, width, height, 8f, hover ? Theme.panelHover : Theme.panel);
		Render2D.drawRoundOutline(context, x, y, width, height, 8f, 1f,
				Theme.fade(Theme.border, hover ? 0.9f : 0.5f));

		TextRenderer.drawButton(LABEL, context, x + (width - TextRenderer.buttonWidth(LABEL)) / 2f,
				y + height / 2f + 4f, hover ? Theme.accent : Theme.textPrimary);
	}

	/** Called from the title screen mixin on a mouse press. */
	public static boolean click(Screen screen, Click click) {
		if (screen != owner || click.button() != 0)
			return false;

		if (click.x() < x || click.x() >= x + width || click.y() < y || click.y() >= y + height)
			return false;

		Sounds.play(Sounds.CLICK);
		System.mc.setScreen(new ModMenuScreen(screen));
		return true;
	}

	/** A small, "Mods"-labelled widget (i.e. Mod Menu's own title button). */
	private static ClickableWidget findModsButton(Screen screen) {
		String label = Text.translatable("modmenu.title").getString();
		String plain = "Mods";
		for (Element element : screen.children()) {
			if (!(element instanceof ClickableWidget widget) || widget.getWidth() >= 200 || !widget.visible)
				continue;

			String message = widget.getMessage().getString();
			if (message.equals(label) || message.equals(plain))
				return widget;
		}
		return null;
	}

	private static ClickableWidget findRealms(Screen screen) {
		String realmsLabel = Text.translatable(REALMS_KEY).getString();
		for (Element element : screen.children()) {
			if (element instanceof ClickableWidget widget && widget.getWidth() == 200
					&& widget.getMessage().getString().equals(realmsLabel))
				return widget;
		}

		ClickableWidget candidate = null;
		int seen = 0;
		for (Element element : screen.children()) {
			if (!(element instanceof ClickableWidget widget) || widget.getWidth() != 200)
				continue;
			candidate = widget;
			if (++seen == 3)
				return candidate;
		}
		return candidate;
	}
}
