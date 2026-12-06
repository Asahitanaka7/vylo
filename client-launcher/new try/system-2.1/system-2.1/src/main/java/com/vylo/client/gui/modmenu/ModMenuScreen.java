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
 * The mod list, search and config-screen flow mirrors Mod Menu by
 * TerraformersMC (https://github.com/TerraformersMC/ModMenu), MIT License,
 * but every pixel is drawn with VYLO's Render2D / TextRenderer / Theme / Sounds.
 * -----------------------------------------------------------------------------
 */

package com.vylo.client.gui.modmenu;

import com.vylo.client.System;
import com.vylo.client.gui.Theme;
import com.vylo.client.module.modules.client.ClickGUI;
import com.vylo.client.render.Draw;
import com.vylo.client.render.Render2D;
import com.vylo.client.utils.Sounds;
import com.vylo.client.utils.TextRenderer;
import net.minecraft.client.gui.Click;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.input.CharInput;
import net.minecraft.client.input.KeyInput;
import net.minecraft.text.Text;
import net.minecraft.util.Identifier;
import org.lwjgl.glfw.GLFW;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * The Mods screen: every installed Fabric mod with search, a detail pane and
 * the mod's own configuration screen when it exposes one through the
 * {@code modmenu} entrypoint.
 *
 * <p>Opened from the Mods module (Right Alt by default, rebindable) and from
 * the Mods button this client draws on the title screen.</p>
 */
public final class ModMenuScreen extends Screen {

	// ------------------------------------------------------------------ layout
	private static final int BASE_W = 860;
	private static final int BASE_H = 520;

	private static final int PAD = 14;
	private static final int HEADER = 46;
	private static final int SIDEBAR_W = 290;
	private static final int FOOTER_H = 28;
	private static final int SIDE_ROW = 38;
	private static final int ICON = 22;
	private static final int DETAIL_ICON = 44;
	private static final int SEARCH_H = 24;
	private static final int INNER = 6;
	private static final int BTN_W = 84;

	private final Screen previousScreen;

	private String query = "";
	private boolean showLibraries;
	private String selectedId = "vylo-client";

	private float scroll;
	private float scrollTarget;
	private float sideScroll;
	private float sideScrollTarget;
	private float appear;
	private long lastFrame = java.lang.System.nanoTime();
	private String hoveredId;

	public ModMenuScreen(Screen previousScreen) {
		super(Text.literal("Mods"));
		this.previousScreen = previousScreen;
	}

	@Override
	public boolean shouldPause() {
		return false;
	}

	// ---------------------------------------------------------------- geometry
	private float guiScale() {
		float requested = ClickGUI.guiSize.getValueFloat() / 100f;
		float fit = Math.min((width - 32f) / BASE_W, (height - 32f) / BASE_H);
		return Math.max(0.1f, Math.min(requested, fit));
	}

	private int panelW() {
		return Math.max(1, Math.round(BASE_W * guiScale()));
	}

	private int panelH() {
		return Math.max(1, Math.round(BASE_H * guiScale()));
	}

	private int panelX() {
		return (width - panelW()) / 2;
	}

	private int panelY() {
		return (height - panelH()) / 2;
	}

	private int sideX() {
		return panelX() + PAD;
	}

	private int sideY() {
		return panelY() + HEADER + PAD;
	}

	private int sideH() {
		return panelH() - HEADER - PAD * 2 - FOOTER_H - 6;
	}

	private int contentX() {
		return sideX() + SIDEBAR_W + PAD;
	}

	private int contentW() {
		return panelX() + panelW() - PAD - contentX();
	}

	private int searchY() {
		return sideY() + INNER;
	}

	private int rowsTop() {
		return searchY() + SEARCH_H + INNER;
	}

	private int rowsBottom() {
		return sideY() + sideH() - INNER;
	}

	private int footerY() {
		return panelY() + panelH() - PAD - FOOTER_H;
	}

	private int[] doneRect() {
		return new int[]{panelX() + panelW() - PAD - BTN_W, footerY(), BTN_W, FOOTER_H};
	}

	private int[] librariesRect() {
		String label = librariesLabel();
		int w = TextRenderer.buttonWidth(label) + 28;
		return new int[]{panelX() + PAD, footerY(), w, FOOTER_H};
	}

	private int[] configureRect(ModInfo mod) {
		String label = configureLabel(mod);
		int w = TextRenderer.smallWidth(label) + 28;
		return new int[]{contentX() + contentW() - 12 - w, sideY() + 12, w, 22};
	}

	private String librariesLabel() {
		return "Libraries: " + (showLibraries ? "on" : "off") + " (" + ModCatalog.libraryCount() + ")";
	}

	private String configureLabel(ModInfo mod) {
		return ModCatalog.hasConfigScreen(mod) ? "Configure" : "No config";
	}

	// ------------------------------------------------------------------ state
	private List<ModInfo> visible() {
		return ModCatalog.filtered(query, showLibraries);
	}

	/** Keeps the selection inside the current filter, preferring VYLO itself. */
	private ModInfo selected() {
		List<ModInfo> visible = visible();
		for (ModInfo mod : visible)
			if (mod.id().equals(selectedId))
				return mod;

		for (ModInfo mod : visible)
			if (mod.id().equals("vylo-client")) {
				selectedId = mod.id();
				return mod;
			}

		if (!visible.isEmpty()) {
			selectedId = visible.get(0).id();
			return visible.get(0);
		}

		selectedId = null;
		return null;
	}

	private float maxScroll() {
		int rows = visible().size() * SIDE_ROW;
		return Math.max(0f, rows - (rowsBottom() - rowsTop()));
	}

	// ------------------------------------------------------------------ render
	@Override
	public void render(DrawContext context, int mouseX, int mouseY, float delta) {
		// The title-screen path never warms the pipelines; without this every
		// Render2D call is a no-op and only text would appear.
		Draw.warmup(context);

		long now = java.lang.System.nanoTime();
		float step = Math.min(0.1f, (now - lastFrame) / 1_000_000_000f * 12f);
		lastFrame = now;
		appear = Math.min(1f, appear + step);
		sideScroll += (sideScrollTarget - sideScroll) * Math.min(1f, step * 1.6f);
		scroll += (scrollTarget - scroll) * Math.min(1f, step * 2.2f);

		float max = maxScroll();
		if (scroll > max) {
			scroll = max;
			scrollTarget = Math.min(scrollTarget, max);
		}
		if (sideScroll > sideScrollMax()) {
			sideScroll = sideScrollMax();
			sideScrollTarget = Math.min(sideScrollTarget, sideScrollMax());
		}

		selected();

		context.fill(0, 0, width, height, Theme.fade(0xFF000000, 0.45f * appear));
		renderPanel(context);
		renderHeader(context);
		renderSidebar(context, mouseX, mouseY);
		renderDetail(context, mouseX, mouseY);
		renderFooter(context, mouseX, mouseY);
	}

	private void renderPanel(DrawContext context) {
		Render2D.drawBlurRoundRect(context, panelX(), panelY(), panelW(), panelH(), 20f, 1f,
				Theme.BLUR * 0.6f, Theme.background, appear * 0.92f);
		Render2D.drawRoundOutline(context, panelX(), panelY(), panelW(), panelH(), 20f, 1f,
				Theme.fade(Theme.border, 0.5f * appear));

		Render2D.drawBlurRoundRect(context, sideX(), sideY(), SIDEBAR_W, sideH(), 16f, 1f,
				Theme.BLUR * 0.4f, Theme.panel, appear * 0.55f);
		Render2D.drawRoundOutline(context, sideX(), sideY(), SIDEBAR_W, sideH(), 16f, 1f,
				Theme.fade(Theme.border, 0.3f * appear));
	}

	private void renderHeader(DrawContext context) {
		int x = panelX() + PAD;
		int center = panelY() + 21;

		Identifier logo = com.vylo.client.gui.theming.ThemeLogo.get();
		if (logo != null)
			Render2D.drawLogo(context, x, center - 10, 20, 20, logo, Theme.fade(0xFFFFFF, appear));

		int textX = x + (logo == null ? 0 : 26);
		TextRenderer.drawBold("Mods", context, textX, TextRenderer.boldY(center),
				Theme.fade(Theme.textPrimary, appear));

		String subtitle = "Fabric \u00b7 " + ModCatalog.mods().size() + " installed";
		TextRenderer.drawTiny(subtitle, context,
				textX + TextRenderer.boldWidth("Mods") + 8, TextRenderer.tinyY(center + 2),
				Theme.fade(Theme.textMuted, 0.8f * appear));

		int right = panelX() + panelW() - PAD;
		String count = visible().size() + " / " + ModCatalog.mods().size();
		TextRenderer.drawSmall(count, context, right - TextRenderer.smallWidth(count),
				TextRenderer.smallY(center), Theme.fade(Theme.accent, appear));

		context.fill(panelX() + PAD, panelY() + HEADER - 6, panelX() + panelW() - PAD, panelY() + HEADER - 5,
				Theme.fade(Theme.divider, 0.7f * appear));
	}

	private void renderSidebar(DrawContext context, int mouseX, int mouseY) {
		// ---- search field (always focused: typing filters the list)
		int sx = sideX() + INNER;
		int sw = SIDEBAR_W - INNER * 2;
		int sy = searchY();
		boolean searchHover = inside(mouseX, mouseY, sx, sy, sw, SEARCH_H);

		Render2D.drawRoundRect(context, sx, sy, sw, SEARCH_H, 8f, Theme.fade(Theme.field, appear));
		Render2D.drawRoundOutline(context, sx, sy, sw, SEARCH_H, 8f, 1f,
				Theme.fade(Theme.accent, 0.45f * appear));

		int textY = TextRenderer.smallY(sy + SEARCH_H / 2f);
		if (query.isEmpty()) {
			TextRenderer.drawSmall("Search mods...", context, sx + 10, textY,
					Theme.fade(Theme.textMuted, (searchHover ? 0.9f : 0.6f) * appear));
		} else {
			TextRenderer.drawSmall(trimSmall(query, sw - 24), context, sx + 10, textY,
					Theme.fade(Theme.textPrimary, appear));
		}

		// blinking caret
		if ((java.lang.System.currentTimeMillis() / 500) % 2 == 0) {
			int caretX = sx + 10 + (query.isEmpty() ? 0 : TextRenderer.smallWidth(trimSmall(query, sw - 24)));
			Render2D.drawRoundRect(context, caretX + 2, sy + 6, 1, SEARCH_H - 12, 0.5f,
					Theme.fade(Theme.accent, 0.9f * appear));
		}

		// ---- mod rows
		List<ModInfo> visible = visible();
		int ix = sx;
		int iw = sw;
		int top = rowsTop();
		int bottom = rowsBottom();
		ModInfo current = selected();

		context.enableScissor(ix, top, ix + iw, bottom);
		int rowY = top - Math.round(sideScroll);
		String nowHovered = null;

		for (ModInfo mod : visible) {
			boolean isSelected = current != null && mod.id().equals(current.id());
			boolean hover = inside(mouseX, mouseY, ix, rowY, iw, SIDE_ROW - 4);
			if (hover)
				nowHovered = mod.id();

			if (rowY + SIDE_ROW >= top && rowY <= bottom) {
				if (isSelected)
					Render2D.drawRoundRect(context, ix, rowY, iw, SIDE_ROW - 4, 10f,
							Theme.fade(Theme.panelHover, appear));
				else if (hover)
					Render2D.drawRoundRect(context, ix, rowY, iw, SIDE_ROW - 4, 10f,
							Theme.fade(Theme.panel, 0.7f * appear));

				if (isSelected)
					Render2D.drawRoundRect(context, ix + 1, rowY + 8, 2, SIDE_ROW - 20, 1f,
							Theme.fade(Theme.accent, appear));

				int cx = ix + 8;
				int cy = rowY + 6;
				String name = trimSmall(mod.name(), iw - ICON - 28);

				Render2D.drawRoundRect(context, cx, cy, ICON, ICON, 6f, Theme.fade(Theme.field, appear));
				Identifier icon = ModIcons.icon(mod);
				if (icon != null) {
					Render2D.drawRoundImage(context, cx, cy, ICON, ICON, 6f, icon, Theme.fade(0xFFFFFF, appear));
				} else {
					String letter = name.isEmpty() ? "?" : Character.toString(name.charAt(0)).toUpperCase(Locale.ROOT);
					TextRenderer.drawSmallBold(letter, context,
							cx + (ICON - TextRenderer.smallBoldWidth(letter)) / 2,
							TextRenderer.smallBoldY(cy + ICON / 2f),
							Theme.fade(isSelected ? Theme.accent : Theme.textMuted, appear));
				}

				TextRenderer.drawLabelMenu(name, context, cx + ICON + 8,
						TextRenderer.labelMenuY(rowY + 12),
						Theme.fade(isSelected ? Theme.accent : Theme.textPrimary, appear));
				TextRenderer.drawTiny(trimTiny(mod.version(), iw - ICON - 24), context,
						cx + ICON + 8, TextRenderer.tinyY(rowY + 27),
						Theme.fade(Theme.textMuted, appear));
			}
			rowY += SIDE_ROW;
		}
		context.disableScissor();

		if (nowHovered != null && !nowHovered.equals(hoveredId))
			Sounds.hover();
		hoveredId = nowHovered;

		// scrollbar
		float max = maxScroll();
		if (max > 0f) {
			int trackH = bottom - top;
			int thumbH = Math.max(18, Math.round(trackH * (trackH / (float) (visible.size() * SIDE_ROW))));
			int thumbY = top + Math.round((trackH - thumbH) * (scroll / max));
			Render2D.drawRoundRect(context, ix + iw - 2, top, 2, trackH, 1f, Theme.fade(Theme.off, 0.2f * appear));
			Render2D.drawRoundRect(context, ix + iw - 2, thumbY, 2, thumbH, 1f,
					Theme.fade(Theme.textMuted, 0.6f * appear));
		}
	}

	private void renderDetail(DrawContext context, int mouseX, int mouseY) {
		int x = contentX();
		int w = contentW();
		int top = sideY();
		int h = sideH();

		Render2D.drawBlurRoundRect(context, x, top, w, h, 16f, 1f,
				Theme.BLUR * 0.4f, Theme.panel, appear * 0.55f);
		Render2D.drawRoundOutline(context, x, top, w, h, 16f, 1f,
				Theme.fade(Theme.border, 0.3f * appear));

		ModInfo mod = selected();
		if (mod == null) {
			String hint = "No mods match your search";
			TextRenderer.drawSmall(hint, context, x + (w - TextRenderer.smallWidth(hint)) / 2,
					TextRenderer.smallY(top + h / 2f), Theme.fade(Theme.textMuted, appear));
			return;
		}

		int pad = 14;
		int ix = x + pad;
		int iy = top + pad;
		int iw = w - pad * 2;

		// icon
		Render2D.drawRoundRect(context, ix, iy, DETAIL_ICON, DETAIL_ICON, 10f, Theme.fade(Theme.field, appear));
		Identifier icon = ModIcons.icon(mod);
		if (icon != null) {
			Render2D.drawRoundImage(context, ix, iy, DETAIL_ICON, DETAIL_ICON, 10f, icon, Theme.fade(0xFFFFFF, appear));
		} else {
			String letter = mod.name().isEmpty() ? "?" : Character.toString(mod.name().charAt(0)).toUpperCase(Locale.ROOT);
			TextRenderer.drawBold(letter, context, ix + (DETAIL_ICON - TextRenderer.boldWidth(letter)) / 2,
					TextRenderer.boldY(iy + DETAIL_ICON / 2f), Theme.fade(Theme.accent, appear));
		}

		// configure button, top-right of the detail pane
		int[] config = configureRect(mod);
		boolean canConfigure = ModCatalog.hasConfigScreen(mod);
		boolean configHover = canConfigure && inside(mouseX, mouseY, config[0], config[1], config[2], config[3]);
		Render2D.drawRoundRect(context, config[0], config[1], config[2], config[3], 8f,
				Theme.fade(canConfigure ? (configHover ? Theme.panelHover : Theme.panel) : Theme.field, appear));
		if (canConfigure)
			Render2D.drawRoundOutline(context, config[0], config[1], config[2], config[3], 8f, 1f,
					Theme.fade(Theme.accent, 0.5f * appear));
		String configLabel = configureLabel(mod);
		TextRenderer.drawSmall(configLabel, context,
				config[0] + (config[2] - TextRenderer.smallWidth(configLabel)) / 2,
				TextRenderer.smallY(config[1] + config[3] / 2f),
				Theme.fade(canConfigure ? (configHover ? Theme.accent : Theme.textPrimary) : Theme.textMuted, appear));

		// name + id/version beside the icon
		int tx = ix + DETAIL_ICON + 12;
		int room = x + w - pad - config[2] - 24 - tx;
		if (room < 60)
			room = 60;

		TextRenderer.drawBold(trimSmall(mod.name(), room), context, tx, TextRenderer.boldY(iy + 13),
				Theme.fade(Theme.textPrimary, appear));

		String meta = mod.id() + " \u00b7 " + mod.version();
		TextRenderer.drawTiny(trimTiny(meta, room), context, tx, TextRenderer.tinyY(iy + 30),
				Theme.fade(Theme.textMuted, appear));

		// description
		int descY = iy + DETAIL_ICON + 14;
		String description = mod.description() == null || mod.description().isBlank()
				? "No description provided." : mod.description();
		boolean muted = description.startsWith("No description");

		List<String> lines = wrap(description, iw);
		int lineH = TextRenderer.smallHeight() + 3;
		int roomLines = (top + h - pad - 46 - descY) / lineH;
		if (roomLines < 0)
			roomLines = 0;

		for (int i = 0; i < lines.size() && i <= roomLines; i++) {
			boolean last = i == roomLines || i == lines.size() - 1;
			TextRenderer.drawSmall(last && i < lines.size() - 1 ? trimSmall(lines.get(i), iw - 14) : lines.get(i),
					context, ix, descY + i * lineH,
					Theme.fade(muted ? Theme.textMuted : Theme.textPrimary, (muted ? 0.7f : 1f) * appear));
		}

		// footer meta inside the detail pane
		int metaY = top + h - pad - 8;
		String authors = "By " + mod.authorLine();
		TextRenderer.drawTiny(trimTiny(authors, iw / 2 - 8), context, ix, TextRenderer.tinyY(metaY),
				Theme.fade(Theme.textMuted, appear));
		if (mod.license() != null && !mod.license().isBlank()) {
			String license = mod.license();
			TextRenderer.drawTiny(trimTiny(license, iw / 2 - 8), context,
					ix + iw - TextRenderer.smallWidth(license), TextRenderer.tinyY(metaY),
					Theme.fade(Theme.textMuted, appear));
		}
	}

	private void renderFooter(DrawContext context, int mouseX, int mouseY) {
		// libraries toggle
		int[] lib = librariesRect();
		boolean libHover = inside(mouseX, mouseY, lib[0], lib[1], lib[2], lib[3]);
		String libLabel = librariesLabel();
		Render2D.drawRoundRect(context, lib[0], lib[1], lib[2], lib[3], 8f,
				Theme.fade(libHover ? Theme.panelHover : Theme.panel, appear));
		Render2D.drawRoundOutline(context, lib[0], lib[1], lib[2], lib[3], 8f, 1f,
				Theme.fade(Theme.border, 0.5f * appear));
		TextRenderer.drawButton(libLabel, context, lib[0] + (lib[2] - TextRenderer.buttonWidth(libLabel)) / 2f,
				lib[1] + lib[3] / 2f + 4f, showLibraries ? Theme.accent : Theme.textMuted);

		// done
		int[] done = doneRect();
		boolean doneHover = inside(mouseX, mouseY, done[0], done[1], done[2], done[3]);
		Render2D.drawRoundRect(context, done[0], done[1], done[2], done[3], 8f,
				Theme.fade(doneHover ? Theme.panelHover : Theme.panel, appear));
		Render2D.drawRoundOutline(context, done[0], done[1], done[2], done[3], 8f, 1f,
				Theme.fade(Theme.border, doneHover ? 0.9f : 0.5f));
		TextRenderer.drawButton("Done", context, done[0] + (done[2] - TextRenderer.buttonWidth("Done")) / 2f,
				done[1] + done[3] / 2f + 4f, doneHover ? Theme.accent : Theme.textPrimary);
	}

	// ------------------------------------------------------------------ input
	@Override
	public boolean mouseClicked(Click click, boolean doubled) {
		double mouseX = click.x();
		double mouseY = click.y();
		if (click.button() != 0)
			return super.mouseClicked(click, doubled);

		int[] done = doneRect();
		if (inside(mouseX, mouseY, done[0], done[1], done[2], done[3])) {
			Sounds.play(Sounds.CLOSE);
			close();
			return true;
		}

		int[] lib = librariesRect();
		if (inside(mouseX, mouseY, lib[0], lib[1], lib[2], lib[3])) {
			showLibraries = !showLibraries;
			scroll = 0f;
			scrollTarget = 0f;
			Sounds.play(Sounds.CLICK);
			return true;
		}

		ModInfo mod = selected();
		if (mod != null && ModCatalog.hasConfigScreen(mod)) {
			int[] config = configureRect(mod);
			if (inside(mouseX, mouseY, config[0], config[1], config[2], config[3])) {
				openConfig(mod);
				return true;
			}
		}

		// search field: it is always focused, swallow the click
		if (inside(mouseX, mouseY, sideX() + INNER, searchY(), SIDEBAR_W - INNER * 2, SEARCH_H))
			return true;

		// mod rows
		if (inside(mouseX, mouseY, sideX() + INNER, rowsTop(),
				SIDEBAR_W - INNER * 2, rowsBottom() - rowsTop())) {
			int rowY = rowsTop() - Math.round(sideScroll);
			for (ModInfo entry : visible()) {
				if (inside(mouseX, mouseY, sideX() + INNER, rowY, SIDEBAR_W - INNER * 2, SIDE_ROW - 4)) {
					if (!entry.id().equals(selectedId)) {
						selectedId = entry.id();
						Sounds.play(Sounds.CLICK);
					}
					return true;
				}
				rowY += SIDE_ROW;
			}
			return true;
		}

		return super.mouseClicked(click, doubled);
	}

	private void openConfig(ModInfo mod) {
		Screen config = ModCatalog.configScreen(mod, this);
		if (config == null)
			return;

		Sounds.play(Sounds.OPEN);
		this.client.setScreen(config);
	}

	@Override
	public boolean mouseScrolled(double mouseX, double mouseY, double horizontalAmount, double verticalAmount) {
		if (inside(mouseX, mouseY, sideX() + INNER, rowsTop(),
				SIDEBAR_W - INNER * 2, rowsBottom() - rowsTop())) {
			scrollTarget = Math.max(0f, Math.min(maxScroll(), scrollTarget - (float) verticalAmount * 28f));
			return true;
		}
		return super.mouseScrolled(mouseX, mouseY, horizontalAmount, verticalAmount);
	}

	@Override
	public boolean keyPressed(KeyInput input) {
		int key = input.key();
		if (key == GLFW.GLFW_KEY_ESCAPE) {
			if (!query.isEmpty()) {
				query = "";
				scroll = 0f;
				scrollTarget = 0f;
				return true;
			}
			Sounds.play(Sounds.CLOSE);
			close();
			return true;
		}

		if (key == GLFW.GLFW_KEY_BACKSPACE) {
			if (!query.isEmpty()) {
				query = query.substring(0, query.length() - 1);
				scroll = 0f;
				scrollTarget = 0f;
				Sounds.play(Sounds.TYPE, 0.4f);
				return true;
			}
			return true;
		}

		if (key == GLFW.GLFW_KEY_ENTER) {
			ModInfo mod = selected();
			if (mod != null && ModCatalog.hasConfigScreen(mod)) {
				openConfig(mod);
				return true;
			}
		}

		return super.keyPressed(input);
	}

	@Override
	public boolean charTyped(CharInput input) {
		if (!input.isValidChar())
			return false;

		String typed = input.asString();
		if (typed == null || typed.isEmpty())
			return super.charTyped(input);

		query = (query + typed).substring(0, Math.min(64, query.length() + typed.length()));
		scroll = 0f;
		scrollTarget = 0f;
		Sounds.play(Sounds.TYPE, 0.4f);
		return true;
	}

	@Override
	public void close() {
		ModIcons.clear();

		// Leaving the screen also disarms the Mods module, so the next key
		// press opens it again instead of only toggling its state.
		if (System.INSTANCE != null && System.INSTANCE.getModuleManager() != null) {
			com.vylo.client.module.modules.client.ModsMenu module =
					System.INSTANCE.getModuleManager().getModule(com.vylo.client.module.modules.client.ModsMenu.class);
			if (module != null)
				module.setEnabledStatus(false);
		}

		if (this.client != null)
			this.client.setScreen(previousScreen);
	}

	// ---------------------------------------------------------------- helpers
	private float sideScrollMax() {
		int rows = visible().size() * SIDE_ROW;
		return Math.max(0f, rows - (rowsBottom() - rowsTop()));
	}

	private static boolean inside(double mouseX, double mouseY, int x, int y, int w, int h) {
		return mouseX >= x && mouseX < x + w && mouseY >= y && mouseY < y + h;
	}

	private static String trimSmall(String value, int maxWidth) {
		if (value == null || value.isEmpty())
			return "";
		if (TextRenderer.smallWidth(value) <= maxWidth)
			return value;

		String out = value;
		while (!out.isEmpty() && TextRenderer.smallWidth(out + "...") > maxWidth)
			out = out.substring(0, out.length() - 1);
		return out + "...";
	}

	private static String trimTiny(String value, int maxWidth) {
		if (value == null || value.isEmpty())
			return "";
		if (TextRenderer.tinyWidth(value) <= maxWidth)
			return value;

		String out = value;
		while (!out.isEmpty() && TextRenderer.tinyWidth(out + "...") > maxWidth)
			out = out.substring(0, out.length() - 1);
		return out.isEmpty() ? "" : out + "...";
	}

	/** Word-wraps with the client's own font metrics. */
	private static List<String> wrap(String text, int maxWidth) {
		List<String> lines = new ArrayList<>();
		if (text == null || text.isBlank() || maxWidth <= 8)
			return lines;

		for (String paragraph : text.split("\n")) {
			String line = "";
			for (String word : paragraph.split("\s+")) {
				if (word.isEmpty())
					continue;

				// Hard-break words that cannot fit on a line of their own.
				while (TextRenderer.smallWidth(word) > maxWidth) {
					int cut = word.length();
					while (cut > 1 && TextRenderer.smallWidth(word.substring(0, cut)) > maxWidth)
						cut--;
					if (!line.isEmpty()) {
						lines.add(line);
						line = "";
					}
					lines.add(word.substring(0, cut));
					word = word.substring(cut);
				}
				if (word.isEmpty())
					continue;

				String candidate = line.isEmpty() ? word : line + " " + word;
				if (TextRenderer.smallWidth(candidate) > maxWidth && !line.isEmpty()) {
					lines.add(line);
					line = word;
				} else {
					line = candidate;
				}
			}
			if (!line.isEmpty())
				lines.add(line);
		}
		return lines;
	}
}