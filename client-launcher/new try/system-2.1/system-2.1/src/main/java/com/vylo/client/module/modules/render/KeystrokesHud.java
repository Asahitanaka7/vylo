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

package com.vylo.client.module.modules.render;

import com.vylo.client.event.events.HudListener;
import com.vylo.client.event.events.MouseClickListener;
import com.vylo.client.gui.HudEditor;
import com.vylo.client.gui.Theme;
import com.vylo.client.module.Category;
import com.vylo.client.module.Module;
import com.vylo.client.module.modules.client.Themes;
import com.vylo.client.module.setting.bool;
import com.vylo.client.module.setting.mode;
import com.vylo.client.module.setting.number;
import com.vylo.client.render.Render2D;
import com.vylo.client.utils.EncryptedString;
import com.vylo.client.utils.TextRenderer;
import net.minecraft.client.gui.DrawContext;
import org.lwjgl.glfw.GLFW;

import java.util.ArrayDeque;
import java.util.Deque;

/**
 * Movement / mouse keystrokes with five different layouts.
 *
 * <p>Every layout is laid out from constants so the panel always fits its
 * content with the same 6px padding; labels are placed with the font helpers'
 * own vertical-centring so they never sit on a box edge.
 */
public final class KeystrokesHud extends Module implements HudListener, MouseClickListener {

	public enum Style {
		Classic,
		Minimal,
		Boxed,
		Split,
		Compact
	}

	private static final int PAD = 6;
	private static final int GAP = 4;
	private static final int CPS_HEIGHT = 16;
	private static final long CPS_WINDOW_MS = 1000L;

	/* Classic / boxed geometry. */
	private static final int KEY = 24;
	private static final int BOX = 26;
	private static final int MOUSE_H = 20;

	private final mode<Style> style = new mode<>(EncryptedString.of("Style"), Style.Classic, Style.class)
			.setDescription(EncryptedString.of("Layout of the keystrokes HUD"));
	private final bool outline = new bool(EncryptedString.of("Outline"), false);
	private final bool cps = new bool(EncryptedString.of("Show Cps"), true);
	private final number size = new number(EncryptedString.of("Size"), 50, 200, 100, 5);
	private final Deque<Long> clicks = new ArrayDeque<>();

	public KeystrokesHud() {
		super(EncryptedString.of("Keystrokes"),
				EncryptedString.of("Shows movement keys, mouse buttons, and clicks per second"),
				-1,
				Category.RENDER);
		addSettings(style, outline, cps, size);
		HudEditor.register(this);
	}

	@Override
	public void onEnable() {
		eventManager.add(HudListener.class, this);
		eventManager.add(MouseClickListener.class, this);
		clicks.clear();
		super.onEnable();
	}

	@Override
	public void onDisable() {
		eventManager.remove(HudListener.class, this);
		eventManager.remove(MouseClickListener.class, this);
		clicks.clear();
		super.onDisable();
	}

	@Override
	public void onMouseClick(MouseClickEvent event) {
		if (event.action != GLFW.GLFW_PRESS
				|| (event.button != GLFW.GLFW_MOUSE_BUTTON_LEFT && event.button != GLFW.GLFW_MOUSE_BUTTON_RIGHT))
			return;

		long now = java.lang.System.currentTimeMillis();
		clicks.addLast(now);
		prune(now);
	}

	@Override
	public void onRenderHud(HudEvent event) {
		DrawContext context = event.context;
		int x = HudEditor.x(this, 8);
		int y = HudEditor.y(this, 80);
		float scale = size.getValueFloat() / 100f;
		HudEditor.push(context, scale, x, y);

		int width = width();
		int height = height();

		if (Themes.hudGlass.getValue()) {
			Render2D.drawBubble(context, x, y, width, height, 9f, Theme.SHEEN, 7f, 0.35f, 0x66101010, 1f);
		} else {
			Render2D.drawGlassRoundRect(context, x, y, width, height, 9f, Theme.SHEEN, Theme.BLUR, Theme.surface, 1f);
		}
		if (outline.getValue())
			Render2D.drawRoundOutline(context, x, y, width, height, 9f, 1f, Theme.fade(Theme.accent, 0.8f));
		HudEditor.bounds(this, x, y, width, height);

		switch (style.getMode()) {
			case Classic -> classic(context, x, y, width);
			case Minimal -> minimal(context, x, y, width);
			case Boxed -> boxed(context, x, y, width);
			case Split -> split(context, x, y);
			case Compact -> compact(context, x, y, width);
		}

		HudEditor.pop(context);
	}

	/* ------------------------------------------------------------------ */
	/* Sizes                                                              */
	/* ------------------------------------------------------------------ */

	private int width() {
		return switch (style.getMode()) {
			case Classic -> 84;
			case Boxed -> BOX * 3 + GAP * 2 + PAD * 2;
			case Minimal -> 136;
			case Split -> 128;
			case Compact -> 142;
		};
	}

	private int height() {
		return switch (style.getMode()) {
			case Classic -> PAD + KEY * 2 + GAP * 2 + MOUSE_H + GAP + CPS_HEIGHT + PAD;
			case Boxed -> PAD + BOX * 2 + GAP + 2 + MOUSE_H + GAP + CPS_HEIGHT + PAD;
			case Minimal -> 30;
			case Split -> PAD + 21 * 3 + GAP * 2 + PAD;
			case Compact -> 28;
		};
	}

	/* ------------------------------------------------------------------ */
	/* Layouts                                                            */
	/* ------------------------------------------------------------------ */

	private void classic(DrawContext context, int x, int y, int width) {
		int center = x + (width - KEY) / 2;
		int rowA = y + PAD;
		int rowS = rowA + KEY + GAP;
		int mouse = rowS + KEY + GAP;

		key(context, "W", center, rowA, KEY, KEY, forward(), 6f);
		key(context, "A", center - KEY - GAP, rowS, KEY, KEY, left(), 6f);
		key(context, "S", center, rowS, KEY, KEY, back(), 6f);
		key(context, "D", center + KEY + GAP, rowS, KEY, KEY, right(), 6f);

		int mouseWidth = (width - PAD * 2 - GAP) / 2;
		key(context, "LMB", x + PAD, mouse, mouseWidth, MOUSE_H, attack(), 5f);
		key(context, "RMB", x + PAD + mouseWidth + GAP, mouse, mouseWidth, MOUSE_H, use(), 5f);

		if (cps.getValue())
			cps(context, x + PAD, mouse + MOUSE_H + GAP, width - PAD * 2);
	}

	private void boxed(DrawContext context, int x, int y, int width) {
		int center = x + (width - BOX) / 2;
		int rowA = y + PAD;
		int rowS = rowA + BOX + 2;
		int mouse = rowS + BOX + GAP;

		key(context, "W", center, rowA, BOX, BOX, forward(), 4f);
		key(context, "A", center - BOX - 2, rowS, BOX, BOX, left(), 4f);
		key(context, "S", center, rowS, BOX, BOX, back(), 4f);
		key(context, "D", center + BOX + 2, rowS, BOX, BOX, right(), 4f);

		int mouseWidth = (width - PAD * 2 - GAP) / 2;
		key(context, "LMB", x + PAD, mouse, mouseWidth, MOUSE_H, attack(), 4f);
		key(context, "RMB", x + PAD + mouseWidth + GAP, mouse, mouseWidth, MOUSE_H, use(), 4f);

		if (cps.getValue())
			cps(context, x + PAD, mouse + MOUSE_H + GAP, width - PAD * 2);
	}

	private void minimal(DrawContext context, int x, int y, int width) {
		int middle = y + height() / 2;
		int cursor = x + PAD;
		int step = 9;

		for (String label : new String[]{"W", "A", "S", "D"}) {
			letter(context, label, cursor, middle, pressed(label));
			cursor += step;
		}

		cursor += 8;
		tiny(context, "LMB", cursor, middle, attack());
		cursor += TextRenderer.tinyWidth("LMB") + 5;
		tiny(context, "RMB", cursor, middle, use());

		if (cps.getValue()) {
			String value = "CPS " + cps();
			TextRenderer.drawTiny(value, context, x + width - PAD - TextRenderer.tinyWidth(value),
					TextRenderer.tinyY(middle), Theme.fade(Theme.accent, 1f));
		}
	}

	private void split(DrawContext context, int x, int y) {
		int left = 66;
		int rightX = x + PAD + left + 8;
		int rightWidth = width() - PAD * 2 - left - 8;
		int key = 21;

		int center = x + PAD + (left - key) / 2;
		int top = y + PAD;

		key(context, "W", center, top, key, key, forward(), 5f);
		key(context, "A", center - key - GAP, top + key + GAP, key, key, left(), 5f);
		key(context, "S", center, top + key + GAP, key, key, back(), 5f);
		key(context, "D", center + key + GAP, top + key + GAP, key, key, right(), 5f);

		key(context, "LMB", rightX, top, rightWidth, key, attack(), 5f);
		key(context, "RMB", rightX, top + key + GAP, rightWidth, key, use(), 5f);

		if (cps.getValue())
			cps(context, rightX, top + (key + GAP) * 2, rightWidth);
	}

	private void compact(DrawContext context, int x, int y, int width) {
		int key = 16;
		int middle = y + height() / 2;
		int top = middle - key / 2;
		int cursor = x + PAD;

		for (String label : new String[]{"W", "A", "S", "D"}) {
			key(context, label, cursor, top, key, key, pressed(label), 4f);
			cursor += key + 3;
		}

		cursor += 5;
		key(context, "L", cursor, top, key, key, attack(), 4f);
		key(context, "R", cursor + key + 3, top, key, key, use(), 4f);

		if (cps.getValue()) {
			String value = String.valueOf(cps());
			TextRenderer.drawSmallBold(value, context,
					x + width - PAD - TextRenderer.smallBoldWidth(value),
					TextRenderer.smallBoldY(middle), Theme.fade(Theme.accent, 1f));
		}
	}

	/* ------------------------------------------------------------------ */
	/* Pieces                                                             */
	/* ------------------------------------------------------------------ */

	private void key(DrawContext context, String label, int x, int y, int width, int height,
					 boolean pressed, float round) {
		Render2D.drawRoundRect(context, x, y, width, height, round,
				Theme.fade(pressed ? Theme.accent : Theme.field, pressed ? 0.85f : 0.55f));

		if (outline.getValue())
			Render2D.drawRoundOutline(context, x, y, width, height, round, 1f,
					Theme.fade(Theme.accent, pressed ? 0.9f : 0.35f));

		TextRenderer.drawSmallBold(label, context,
				x + (width - TextRenderer.smallBoldWidth(label)) / 2,
				TextRenderer.smallBoldY(y + height / 2f),
				Theme.fade(pressed ? Theme.textOnAccent : Theme.text, 1f));
	}

	private void letter(DrawContext context, String label, int x, int middle, boolean pressed) {
		TextRenderer.drawSmallBold(label, context, x, TextRenderer.smallBoldY(middle),
				Theme.fade(pressed ? Theme.accent : Theme.muted, 1f));

		if (pressed)
			Render2D.drawRoundRect(context, x, middle + 8, TextRenderer.smallBoldWidth(label), 2, 1f,
					Theme.fade(Theme.accent, 0.9f));
	}

	private void tiny(DrawContext context, String label, int x, int middle, boolean pressed) {
		TextRenderer.drawTiny(label, context, x, TextRenderer.tinyY(middle),
				Theme.fade(pressed ? Theme.accent : Theme.muted, 1f));
	}

	private void cps(DrawContext context, int x, int y, int width) {
		int value = cps();
		Render2D.drawRoundRect(context, x, y, width, CPS_HEIGHT, 5f,
				Theme.fade(value > 0 ? Theme.accent : Theme.field, value > 0 ? 0.22f : 0.6f));

		String text = "CPS " + value;
		TextRenderer.drawSmallBold(text, context,
				x + (width - TextRenderer.smallBoldWidth(text)) / 2,
				TextRenderer.smallBoldY(y + CPS_HEIGHT / 2f),
				Theme.fade(Theme.text, 1f));
	}

	/* ------------------------------------------------------------------ */
	/* Input                                                              */
	/* ------------------------------------------------------------------ */

	private boolean pressed(String label) {
		return switch (label) {
			case "W" -> forward();
			case "A" -> left();
			case "S" -> back();
			default -> right();
		};
	}

	private boolean forward() {
		return mc.options.forwardKey.isPressed();
	}

	private boolean left() {
		return mc.options.leftKey.isPressed();
	}

	private boolean back() {
		return mc.options.backKey.isPressed();
	}

	private boolean right() {
		return mc.options.rightKey.isPressed();
	}

	private boolean attack() {
		return mc.options.attackKey.isPressed();
	}

	private boolean use() {
		return mc.options.useKey.isPressed();
	}

	private int cps() {
		long now = java.lang.System.currentTimeMillis();
		prune(now);
		return clicks.size();
	}

	private void prune(long now) {
		while (!clicks.isEmpty() && now - clicks.peekFirst() >= CPS_WINDOW_MS)
			clicks.removeFirst();
	}
}
