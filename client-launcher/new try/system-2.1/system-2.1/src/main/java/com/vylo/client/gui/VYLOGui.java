/*
 * This file is part of System Client (https://github.com/daduncs/system)
 *
 * Copyright (c) 2026 VYLO Company and project contributors.
 *
 * System Client is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU General Public License for more details.
 */

package com.vylo.client.gui;

import com.vylo.client.System;
import com.vylo.client.gui.theming.ThemeLogo;
import com.vylo.client.module.Category;
import com.vylo.client.module.Module;
import com.vylo.client.module.modules.client.ClickGUI;
import com.vylo.client.module.modules.client.Themes;
import com.vylo.client.render.Render2D;
import com.vylo.client.utils.Sounds;
import com.vylo.client.utils.TextRenderer;
import net.minecraft.client.gui.Click;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.screen.TitleScreen;
import net.minecraft.client.input.CharInput;
import net.minecraft.client.input.KeyInput;
import net.minecraft.text.Text;
import net.minecraft.util.Identifier;
import org.lwjgl.glfw.GLFW;

import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import static com.vylo.client.System.mc;

public final class VYLOGui extends Screen {

	private static final int PADDING = 16;
	private static final int HEADER_HEIGHT = 46;
	private static final int TABS_HEIGHT = 32;
	private static final int COLUMN_GAP = 8;
	private static final int CARD_GAP = 7;
	private static final int SEARCH_WIDTH = 196;
	private static final Identifier LOGO = Identifier.of("system", "textures/gui/client_icon.png");

	private final Map<Category, List<Card>> cards = new EnumMap<>(Category.class);
	private Category selected = Category.CLIENT;
	private String query = "";
	private boolean searching;
	private float scroll;
	private long lastFrame = java.lang.System.nanoTime();

	public VYLOGui() {
		super(Text.literal("VYLO"));
		for (Category category : Category.values()) {
			List<Card> categoryCards = new ArrayList<>();
			for (Module module : System.INSTANCE.getModuleManager().getModulesInCategory(category))
				categoryCards.add(new Card(module));
			cards.put(category, categoryCards);
		}
	}

	@Override
	public void onDisplayed() {
		scroll = 0f;
		lastFrame = java.lang.System.nanoTime();
	}

	@Override
	public void render(DrawContext context, int mouseX, int mouseY, float partialTick) {
		float delta = Math.min(0.1f, (java.lang.System.nanoTime() - lastFrame) / 1.0E9f);
		lastFrame = java.lang.System.nanoTime();

		int x = panelX();
		int y = panelY();
		int panelWidth = panelWidth();
		int panelHeight = panelHeight();
		Render2D.drawBlurRoundRect(context, x, y, panelWidth, panelHeight, Theme.PANEL_ROUND, 1f,
				Theme.BLUR * 1.2f, Theme.background, 1f);
		Render2D.drawRoundOutline(context, x, y, panelWidth, panelHeight, Theme.PANEL_ROUND, 1f,
				Theme.fade(Theme.border, Themes.glowEnabled.getValue() ? 0.75f : 0.42f));

		if (Themes.effects.getValue()) {
			float travel = (java.lang.System.currentTimeMillis() % 4200L) / 4200f;
			int sheenX = x + Math.round((panelWidth - 50) * travel);
			context.fill(sheenX, y + 1, sheenX + 50, y + 2, 0x28FFFFFF);
		}

		renderHeader(context, x, y, panelWidth);
		renderTabs(context, x, y, panelWidth, mouseX, mouseY);
		renderModules(context, x, y, panelWidth, panelHeight, mouseX, mouseY, delta);
	}

	private void renderHeader(DrawContext context, int x, int y, int panelWidth) {
		int contentX = x + PADDING;
		int contentY = y + PADDING;
		Render2D.drawRoundImage(context, contentX, contentY + 3, 27, 27, 0f, ThemeLogo.get(),
				Theme.fade(Theme.logoGradientStart, 1f));
		TextRenderer.drawLabelMenu("VYLO", context, contentX + 37, contentY + 2, Theme.textPrimary);
		TextRenderer.drawTiny("CLIENT INTERFACE", context, contentX + 38, contentY + 21, Theme.textMuted);

		int searchWidth = Math.min(SEARCH_WIDTH, Math.max(108, panelWidth / 3));
		int searchX = x + panelWidth - PADDING - searchWidth;
		int searchY = contentY + 4;
		Render2D.drawBlurRoundRect(context, searchX, searchY, searchWidth, 25, 8f, 1f, Theme.BLUR * 0.45f,
				searching ? Theme.panelHover : Theme.panel, 1f);
		String shown = query.isEmpty() ? "Search modules" : query;
		TextRenderer.drawSmall(shown, context, searchX + 9, searchY + 9,
				Theme.fade(query.isEmpty() ? Theme.textMuted : Theme.textPrimary, 1f));
		if (searching) {
			int caretX = Math.min(searchX + searchWidth - 6, searchX + 9 + TextRenderer.smallWidth(shown));
			context.fill(caretX, searchY + 7, caretX + 1, searchY + 18, Theme.textPrimary);
		}
	}

	private void renderTabs(DrawContext context, int x, int y, int panelWidth, int mouseX, int mouseY) {
		int tabsY = y + PADDING + HEADER_HEIGHT;
		int tabsX = x + PADDING;
		int tabsWidth = panelWidth - PADDING * 2;
		int tabWidth = tabsWidth / Category.values().length;
		for (int i = 0; i < Category.values().length; i++) {
			Category category = Category.values()[i];
			int tabX = tabsX + i * tabWidth;
			boolean active = selected == category;
			boolean hovered = mouseX >= tabX && mouseX < tabX + tabWidth && mouseY >= tabsY && mouseY < tabsY + TABS_HEIGHT;
			if (active || hovered)
				Render2D.drawBlurRoundRect(context, tabX + 2, tabsY + 2, tabWidth - 4, TABS_HEIGHT - 4, 9f, 1f,
						Theme.BLUR * 0.45f, active ? Theme.panelHover : Theme.panel, 1f);

			String label = category.name.toString();
			int textX = tabX + (tabWidth - TextRenderer.smallWidth(label)) / 2;
			TextRenderer.drawSmall(label, context, textX, tabsY + 13,
					Theme.fade(active ? Theme.textPrimary : Theme.textMuted, 1f));
		}
	}

	private void renderModules(DrawContext context, int x, int y, int panelWidth, int panelHeight,
			int mouseX, int mouseY, float delta) {
		int headingY = y + PADDING + HEADER_HEIGHT + TABS_HEIGHT + 10;
		List<Card> visible = visibleCards();
		String subtitle = selected.name.toString().toUpperCase(Locale.ROOT) + "  /  " + visible.size() + " MODULES";
		TextRenderer.drawTiny(subtitle, context, x + PADDING, headingY, Theme.textMuted);

		int bodyX = x + PADDING;
		int bodyY = headingY + 12;
		int bodyWidth = panelWidth - PADDING * 2;
		int bodyHeight = Math.max(1, y + panelHeight - PADDING - bodyY);
		int columns = bodyWidth >= 600 ? 2 : 1;
		int columnWidth = (bodyWidth - (columns - 1) * COLUMN_GAP) / columns;

		context.enableScissor(bodyX, bodyY, bodyX + bodyWidth, bodyY + bodyHeight);
		for (Placement placement : placements(visible, bodyX, bodyY, columnWidth, columns)) {
			placement.card.render(context, placement.x, placement.y, columnWidth, mouseX, mouseY, delta, 1f);
		}
		context.disableScissor();

		int contentHeight = contentHeight(visible, columns);
		if (contentHeight > bodyHeight) {
			int trackX = x + panelWidth - 5;
			int thumbHeight = Math.max(24, bodyHeight * bodyHeight / contentHeight);
			int thumbY = bodyY + Math.round((bodyHeight - thumbHeight) * scroll / Math.max(1f, contentHeight - bodyHeight));
			Render2D.drawRoundRect(context, trackX, bodyY, 2, bodyHeight, 1f, Theme.fade(Theme.off, 0.28f));
			Render2D.drawRoundRect(context, trackX, thumbY, 2, thumbHeight, 1f, Theme.fade(Theme.textMuted, 0.75f));
		}
	}

	private List<Card> visibleCards() {
		String needle = query.toLowerCase(Locale.ROOT);
		List<Card> visible = new ArrayList<>();
		for (Card card : cards.get(selected)) {
			if (needle.isEmpty() || card.module().getName().toString().toLowerCase(Locale.ROOT).contains(needle))
				visible.add(card);
		}
		return visible;
	}

	private List<Placement> placements(List<Card> visible, int x, int y, int columnWidth, int columns) {
		List<Placement> placements = new ArrayList<>(visible.size());
		int[] columnY = new int[columns];
		for (int i = 0; i < visible.size(); i++) {
			int column = i % columns;
			Card card = visible.get(i);
			placements.add(new Placement(card, x + column * (columnWidth + COLUMN_GAP),
					y + columnY[column] - Math.round(scroll)));
			columnY[column] += card.height() + CARD_GAP;
		}
		return placements;
	}

	private int contentHeight(List<Card> visible, int columns) {
		int[] columnHeights = new int[columns];
		for (int i = 0; i < visible.size(); i++)
			columnHeights[i % columns] += visible.get(i).height() + CARD_GAP;
		int tallest = 0;
		for (int height : columnHeights)
			tallest = Math.max(tallest, height);
		return Math.max(0, tallest - CARD_GAP);
	}

	@Override
	public void renderBackground(DrawContext context, int mouseX, int mouseY, float delta) {
	}

	@Override
	public void renderInGameBackground(DrawContext context) {
	}

	@Override
	protected void applyBlur(DrawContext context) {
	}

	@Override
	protected void renderDarkening(DrawContext context) {
	}

	@Override
	public boolean mouseClicked(Click click, boolean doubled) {
		int mouseX = (int) click.x();
		int mouseY = (int) click.y();
		int button = click.button();
		if (Picker.click(mouseX, mouseY, button))
			return true;

		for (Card card : visibleCards())
			if (card.binding() && card.mousePressed(button))
				return true;

		int x = panelX();
		int y = panelY();
		int panelWidth = panelWidth();
		int tabsY = y + PADDING + HEADER_HEIGHT;
		int tabsX = x + PADDING;
		int tabWidth = (panelWidth - PADDING * 2) / Category.values().length;
		int tabsRight = tabsX + tabWidth * Category.values().length;
		if (button == GLFW.GLFW_MOUSE_BUTTON_LEFT && mouseX >= tabsX && mouseX < tabsRight
				&& mouseY >= tabsY && mouseY < tabsY + TABS_HEIGHT) {
			int index = (mouseX - tabsX) / tabWidth;
			if (index >= 0 && index < Category.values().length) {
				Category category = Category.values()[index];
				if (category != selected) {
					selected = category;
					scroll = 0f;
					Sounds.play(Sounds.CLICK);
				}
				searching = false;
				return true;
			}
		}

		int searchWidth = Math.min(SEARCH_WIDTH, Math.max(108, panelWidth / 3));
		int searchX = x + panelWidth - PADDING - searchWidth;
		int searchY = y + PADDING + 4;
		if (mouseX >= searchX && mouseX <= searchX + searchWidth && mouseY >= searchY && mouseY <= searchY + 25) {
			searching = button == GLFW.GLFW_MOUSE_BUTTON_LEFT;
			return true;
		}

		int bodyY = y + PADDING + HEADER_HEIGHT + TABS_HEIGHT + 22;
		int bodyHeight = Math.max(1, y + panelHeight() - PADDING - bodyY);
		if (mouseY >= bodyY && mouseY <= bodyY + bodyHeight) {
			int bodyX = x + PADDING;
			int bodyWidth = panelWidth - PADDING * 2;
			int columns = bodyWidth >= 600 ? 2 : 1;
			int columnWidth = (bodyWidth - (columns - 1) * COLUMN_GAP) / columns;
			for (Placement placement : placements(visibleCards(), bodyX, bodyY, columnWidth, columns))
				if (placement.card.click(placement.x, placement.y, columnWidth, mouseX, mouseY, button))
					return true;
		}
		return super.mouseClicked(click, doubled);
	}

	@Override
	public boolean mouseDragged(Click click, double deltaX, double deltaY) {
		Picker.drag((int) click.x(), (int) click.y());
		int x = panelX() + PADDING;
		int y = panelY() + PADDING + HEADER_HEIGHT + TABS_HEIGHT + 22;
		int bodyWidth = panelWidth() - PADDING * 2;
		int columns = bodyWidth >= 600 ? 2 : 1;
		int columnWidth = (bodyWidth - (columns - 1) * COLUMN_GAP) / columns;
		for (Placement placement : placements(visibleCards(), x, y, columnWidth, columns))
			placement.card.drag(placement.x, columnWidth, (int) click.x(), (int) click.y());
		return true;
	}

	@Override
	public boolean mouseReleased(Click click) {
		Picker.release();
		for (Card card : visibleCards())
			card.release();
		return true;
	}

	@Override
	public boolean mouseScrolled(double mouseX, double mouseY, double horizontalAmount, double verticalAmount) {
		int bodyY = panelY() + PADDING + HEADER_HEIGHT + TABS_HEIGHT + 22;
		int bodyHeight = Math.max(1, panelY() + panelHeight() - PADDING - bodyY);
		if (mouseY < bodyY || mouseY > bodyY + bodyHeight)
			return false;

		int columns = panelWidth() - PADDING * 2 >= 600 ? 2 : 1;
		float limit = Math.max(0, contentHeight(visibleCards(), columns) - bodyHeight);
		float before = scroll;
		scroll = Math.max(0f, Math.min(limit, scroll - (float) verticalAmount * 22f));
		if (scroll != before)
			Sounds.play(Sounds.SCROLL, 0.4f);
		return true;
	}

	@Override
	public boolean keyPressed(KeyInput input) {
		int key = input.key();
		if (Picker.pressed(key, input.modifiers()))
			return true;

		List<Card> visible = visibleCards();
		for (Card card : visible)
			if (card.binding())
				return card.pressed(key);
		for (Card card : visible)
			if (card.pressed(key, input.modifiers()))
				return true;

		if (key == GLFW.GLFW_KEY_F && (input.modifiers() & GLFW.GLFW_MOD_CONTROL) != 0) {
			searching = !searching;
			if (!searching)
				query = "";
			return true;
		}

		if (searching) {
			if (key == GLFW.GLFW_KEY_ESCAPE) {
				if (!query.isEmpty())
					query = "";
				else
					searching = false;
				return true;
			}
			if (key == GLFW.GLFW_KEY_BACKSPACE) {
				if (!query.isEmpty())
					query = query.substring(0, query.length() - 1);
				scroll = 0f;
				return true;
			}
		} else if (key == GLFW.GLFW_KEY_ESCAPE) {
			close();
			return true;
		}

		if (key == GLFW.GLFW_KEY_S && (input.modifiers() & GLFW.GLFW_MOD_CONTROL) != 0) {
			for (List<Card> categoryCards : cards.values())
				for (Card card : categoryCards)
					if (card.save())
						return true;
		}
		return super.keyPressed(input);
	}

	@Override
	public boolean charTyped(CharInput input) {
		if (!input.isValidChar())
			return false;
		String typed = input.asString();
		if (Picker.type(typed))
			return true;
		for (Card card : visibleCards())
			if (card.type(typed))
				return true;
		if (searching) {
			query = (query + typed).substring(0, Math.min(64, query.length() + typed.length()));
			scroll = 0f;
			return true;
		}
		return super.charTyped(input);
	}

	@Override
	public boolean shouldPause() {
		return false;
	}

	@Override
	public void close() {
		System.INSTANCE.getModuleManager().getModule(ClickGUI.class).setEnabledStatus(false);
		onGuiClose();
	}

	public void onGuiClose() {
		ClickGUI.uiSound(Sounds.CLOSE);
		mc.setScreen(System.INSTANCE.previousScreen instanceof TitleScreen ? null : System.INSTANCE.previousScreen);
		System.INSTANCE.previousScreen = null;
		searching = false;
		query = "";
		scroll = 0f;
	}

	private int panelWidth() {
		return Math.max(1, Math.round(1024f * guiScale()));
	}

	private int panelHeight() {
		return Math.max(1, Math.round(680f * guiScale()));
	}

	private int panelX() {
		return (width - panelWidth()) / 2;
	}

	private int panelY() {
		return (height - panelHeight()) / 2;
	}

	private float guiScale() {
		float requested = ClickGUI.guiSize.getValueFloat() / 100f;
		float fit = Math.min((width - 32f) / 1024f, (height - 32f) / 680f);
		return Math.max(0.1f, Math.min(requested, fit));
	}

	private record Placement(Card card, int x, int y) {
	}
}
