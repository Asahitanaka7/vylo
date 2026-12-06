/*
 * This file is part of VYLO Client.
 *
 * Copyright (c) 2026 VYLO Company and project contributors.
 *
 * VYLO Client is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 */

package com.vylo.client.gui.title;

import com.mojang.authlib.GameProfile;
import com.vylo.client.System;
import com.vylo.client.font.Fonts;
import com.vylo.client.font.GlyphPageFontRenderer;
import com.vylo.client.gui.Theme;
import com.vylo.client.gui.modmenu.ModMenuScreen;
import com.vylo.client.module.modules.client.ClickGUI;
import com.vylo.client.render.Draw;
import com.vylo.client.render.Render2D;
import com.vylo.client.utils.Sounds;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.Click;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.screen.multiplayer.MultiplayerScreen;
import net.minecraft.client.gui.screen.option.OptionsScreen;
import net.minecraft.client.gui.screen.option.SoundOptionsScreen;
import net.minecraft.client.gui.screen.world.SelectWorldScreen;
import net.minecraft.client.input.KeyInput;
import net.minecraft.client.util.DefaultSkinHelper;
import net.minecraft.entity.player.SkinTextures;
import net.minecraft.text.Text;
import net.minecraft.util.Identifier;
import net.minecraft.util.Util;
import org.joml.Matrix3x2fStack;
import org.lwjgl.glfw.GLFW;

import java.nio.charset.StandardCharsets;
import java.util.UUID;

/**
 * VYLO's launch screen.
 *
 * <p>It replaces vanilla's {@code TitleScreen} (see the redirect in
 * {@code MinecraftClientMixin}) and keeps the same visual language as the rest
 * of the client: Theme colours, Render2D glass, Product Sans/unbounded type,
 * the butterfly logo and the client's UI sounds. The layout is authored on a
 * 960x540 canvas and scaled to fit, so the composition matches the reference at
 * any GUI scale.
 *
 * <p>Four wallpapers rotate behind it from {@code assets/system/textures/gui/menu}.
 */
public final class VYLOTitleScreen extends Screen {

	// ------------------------------------------------------------------- canvas
	private static final float W = 960f;
	private static final float H = 540f;

	// ------------------------------------------------------------------ palette
	private static final int TEXT = 0xFFF4EEFF;
	private static final int MUTED = 0xFFBEAFDC;
	private static final int DIM = 0xFF988AB8;
	private static final int ACCENT = 0xFFB18CFF;
	private static final int ACCENT_SOFT = 0xFF7C4DE8;
	private static final int GREEN = 0xFF5FE39B;
	private static final int ROW_FILL = 0xC4140E25;
	private static final int ROW_HOVER = 0xD8241840;

	// ------------------------------------------------------------- account chip
	private static final float AX = 10f;
	private static final float AY = 24f;
	private static final float AW = 104f;
	private static final float AH = 48f;

	// ------------------------------------------------------------- top right
	private static final float WALLET_X = 828f;
	private static final float WALLET_Y = 27f;
	private static final float WALLET_W = 46f;
	private static final float WALLET_H = 26f;
	private static final float SETTINGS_X = 884f;
	private static final float SETTINGS_Y = 24f;
	private static final float ICON_BTN = 32f;
	private static final float QUIT_X = 922f;

	// -------------------------------------------------------------- main card
	private static final float CARD_X = 356.5f;
	private static final float CARD_Y = 108f;
	private static final float CARD_W = 247f;
	private static final float CARD_H = 270f;
	private static final float ROW_X = 375f;
	private static final float ROW_W = 210f;
	private static final float ROW_H = 30f;
	private static final float ROW_1 = 250f;
	private static final float ROW_2 = 287f;
	private static final float ROW_3 = 323f;
	private static final float ROW_3_H = 34f;
	private static final float ROW_HALF_W = 100f;
	private static final float ROW_GAP = 10f;

	// ------------------------------------------------------------------- dock
	private static final float DOCK_X = 315f;
	private static final float DOCK_Y = 478f;
	private static final float DOCK_W = 330f;
	private static final float DOCK_H = 58f;
	private static final float[] DOCK_SLOTS = {351f, 392f, 425f, 480f, 535f, 568f, 601f};

	// --------------------------------------------------------- instance card
	private static final float INSTANCE_X = 774f;
	private static final float INSTANCE_Y = 435f;
	private static final float INSTANCE_W = 169f;
	private static final float INSTANCE_H = 73f;

	private static final Identifier[] DOCK_ICONS = {
			MenuIcons.HOME, MenuIcons.CAPE, MenuIcons.PERSON,
			MenuIcons.LOGO, MenuIcons.GEAR, MenuIcons.SOUND, MenuIcons.LIST
	};

	private static final Action[] DOCK_ACTIONS = {
			Action.HOME, Action.COSMETICS, Action.ACCOUNT_DOCK,
			Action.CLIENT, Action.SETTINGS_DOCK, Action.SOUND, Action.MODS
	};

	private static final Identifier[] INSTANCE_ICONS = {
			MenuIcons.MOD_CLIENT, MenuIcons.MOD_CRYSTAL, MenuIcons.MOD_SWORD, MenuIcons.MOD_RENDER
	};

	private final long openedAt = Util.getMeasuringTimeMs();
	private final float[] hover = new float[Action.values().length];

	private long lastFrame = Util.getMeasuringTimeMs();
	private Action hovered;

	private String toast;
	private long toastAt;

	private String username;
	private Identifier avatar;
	private long avatarStamp;

	public VYLOTitleScreen() {
		super(Text.literal("VYLO"));
	}

	// ------------------------------------------------------------------- frame
	@Override
	public void render(DrawContext context, int mouseX, int mouseY, float partialTick) {
		long now = Util.getMeasuringTimeMs();
		float delta = Math.min(0.1f, (now - lastFrame) / 1000f);
		lastFrame = now;

		Draw.warmup(context);
		MenuBackdrop.render(context, width, height, now);

		float scale = scale();
		float offsetX = (width - W * scale) / 2f;
		float offsetY = (height - H * scale) / 2f;

		float designX = (mouseX - offsetX) / scale;
		float designY = (mouseY - offsetY) / scale;

		updateHover(designX, designY, delta);

		Matrix3x2fStack matrices = context.getMatrices();
		matrices.pushMatrix();
		matrices.translate(offsetX, offsetY);
		matrices.scale(scale, scale);

		float intro = ease(Math.min(1f, (now - openedAt) / 620f));

		drawAccount(context);
		drawTopRight(context);

		matrices.pushMatrix();
		matrices.translate(0f, (1f - intro) * 14f);
		drawCard(context);
		matrices.popMatrix();

		matrices.pushMatrix();
		matrices.translate(0f, (1f - intro) * 20f);
		drawDock(context);
		matrices.popMatrix();

		drawInstance(context);
		drawFooter(context);
		drawToast(context, now);
		drawTooltip(context);

		matrices.popMatrix();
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
	public boolean shouldPause() {
		return false;
	}

	// ------------------------------------------------------------------ input
	@Override
	public boolean mouseClicked(Click click, boolean doubled) {
		if (click.button() != GLFW.GLFW_MOUSE_BUTTON_LEFT)
			return super.mouseClicked(click, doubled);

		Action action = hitTest(designX(click.x()), designY(click.y()));
		if (action == null)
			return super.mouseClicked(click, doubled);

		Sounds.play(Sounds.CLICK);
		activate(action);
		return true;
	}

	@Override
	public boolean keyPressed(KeyInput input) {
		// The launch screen has no escape-to-close: leaving it would only mean
		// reopening it, so keep Escape inert like vanilla's title screen.
		if (input.key() == GLFW.GLFW_KEY_ESCAPE)
			return true;

		return super.keyPressed(input);
	}

	private void activate(Action action) {
		MinecraftClient client = MinecraftClient.getInstance();
		if (client == null)
			return;

		switch (action) {
			case SINGLEPLAYER -> client.setScreen(new SelectWorldScreen(this));
			case MULTIPLAYER -> client.setScreen(new MultiplayerScreen(this));
			case DISCOVER, MODS, INSTANCE -> client.setScreen(new ModMenuScreen(this));
			case STORE -> say("The VYLO store opens in a future update.");
			case SETTINGS, SETTINGS_DOCK -> client.setScreen(new OptionsScreen(this, client.options));
			case SOUND -> client.setScreen(new SoundOptionsScreen(this, client.options));
			case QUIT -> client.scheduleStop();
			case CLIENT -> openClientMenu();
			case HOME -> say("You are already home.");
			case COSMETICS -> say("Cosmetics arrive together with VYLO accounts.");
			case ACCOUNT, ACCOUNT_DOCK -> say("Signed in as " + username());
			case ACCOUNT_LINK -> say("Account switching is not available in this build.");
			case WALLET -> say("VYLO Coins: 0");
			default -> {
			}
		}
	}

	private void openClientMenu() {
		MinecraftClient client = MinecraftClient.getInstance();
		if (client == null || System.INSTANCE == null)
			return;

		Screen screen = ClickGUI.screen();
		if (screen == null)
			return;

		System.INSTANCE.previousScreen = this;
		ClickGUI.uiSound(Sounds.OPEN);
		client.setScreen(screen);
	}

	private void say(String message) {
		toast = message;
		toastAt = Util.getMeasuringTimeMs();
	}

	// ---------------------------------------------------------------- geometry
	private float scale() {
		return Math.max(0.1f, Math.min(width / W, height / H));
	}

	private float designX(double screenX) {
		float scale = scale();
		return (float) ((screenX - (width - W * scale) / 2f) / scale);
	}

	private float designY(double screenY) {
		float scale = scale();
		return (float) ((screenY - (height - H * scale) / 2f) / scale);
	}

	private static boolean inside(float x, float y, float left, float top, float w, float h) {
		return x >= left && x < left + w && y >= top && y < top + h;
	}

	private float hover(Action action) {
		return hover[action.ordinal()];
	}

	private void updateHover(float x, float y, float delta) {
		Action over = hitTest(x, y);
		if (over != hovered) {
			if (over != null)
				Sounds.hover();
			hovered = over;
		}

		float step = 1f - (float) Math.exp(-16f * delta);
		for (Action action : Action.values()) {
			float target = action == hovered ? 1f : 0f;
			hover[action.ordinal()] += (target - hover[action.ordinal()]) * step;
		}
	}

	private Action hitTest(float x, float y) {
		if (inside(x, y, AX + AW - 28f, AY + 4f, 23f, 23f))
			return Action.ACCOUNT_LINK;

		if (inside(x, y, AX, AY, AW, AH))
			return Action.ACCOUNT;

		if (inside(x, y, WALLET_X, WALLET_Y, WALLET_W, WALLET_H))
			return Action.WALLET;

		if (inside(x, y, SETTINGS_X, SETTINGS_Y, ICON_BTN, ICON_BTN))
			return Action.SETTINGS;

		if (inside(x, y, QUIT_X, SETTINGS_Y, ICON_BTN, ICON_BTN))
			return Action.QUIT;

		if (inside(x, y, ROW_X, ROW_1, ROW_W, ROW_H))
			return Action.SINGLEPLAYER;

		if (inside(x, y, ROW_X, ROW_2, ROW_W, ROW_H))
			return Action.MULTIPLAYER;

		if (inside(x, y, ROW_X, ROW_3, ROW_HALF_W, ROW_3_H))
			return Action.DISCOVER;

		if (inside(x, y, ROW_X + ROW_HALF_W + ROW_GAP, ROW_3, ROW_HALF_W, ROW_3_H))
			return Action.STORE;

		if (inside(x, y, INSTANCE_X, INSTANCE_Y, INSTANCE_W, INSTANCE_H))
			return Action.INSTANCE;

		for (int i = 0; i < DOCK_SLOTS.length; i++) {
			float slotSize = i == 3 ? 52f : 30f;
			if (inside(x, y, DOCK_SLOTS[i] - slotSize / 2f, DOCK_Y - 24f, slotSize, slotSize + 20f))
				return DOCK_ACTIONS[i];
		}

		return null;
	}

	// ----------------------------------------------------------------- chrome
	private void drawAccount(DrawContext context) {
		MenuIcons.draw(context, MenuIcons.LOGO, 10f, 7f, 13f, 0xFFE9DEFF);
		Fonts.MENU_TINY.drawString(context, "VYLO CLIENT  " + version(), 28f, 8f, 0xFFCBBCE8);

		panel(context, AX, AY, AW, AH, 9f, 0xC4120D21, 0x36B895FF);

		MenuIcons.draw(context, MenuIcons.PERSON, AX + 8f, AY + 7f, 13f, Theme.fade(ACCENT, 0.95f));
		Fonts.MENU_SMALL.drawString(context, fit(username(), Fonts.MENU_SMALL, 64f),
				AX + 27f, AY + 7f, TEXT);

		float linkHover = hover(Action.ACCOUNT_LINK);
		Render2D.drawRoundRect(context, AX + AW - 27f, AY + 5f, 21f, 21f, 7f,
				Theme.lerp(0x3A241A42, 0x6E3B2A68, linkHover));
		MenuIcons.draw(context, MenuIcons.LINK, AX + AW - 21.5f, AY + 10f, 10f,
				Theme.fade(ACCENT, 0.72f + 0.28f * linkHover));

		context.fill((int) (AX + 8f), (int) (AY + 27f), (int) (AX + AW - 8f), (int) (AY + 28f), 0x22B895FF);

		boolean online = !username().equals("Add account");
		int dot = online ? GREEN : 0xFFFFC46B;
		MenuIcons.glow(context, AX + 13f, AY + 37f, 14f, Theme.fade(dot, 0.35f));
		Render2D.drawRoundRect(context, AX + 11f, AY + 35f, 4f, 4f, 2f, dot);
		Fonts.MENU_TINY.drawString(context, online ? "Online" : "Offline",
				AX + 22f, AY + 32f, online ? 0xFF9BE7BE : 0xFFE2C48E);
	}

	private void drawTopRight(DrawContext context) {
		float walletHover = hover(Action.WALLET);
		panel(context, WALLET_X, WALLET_Y, WALLET_W, WALLET_H, 8f,
				Theme.lerp(0xC4120D21, 0xD8251A40, walletHover), 0x36B895FF);

		MenuIcons.draw(context, MenuIcons.COIN, WALLET_X + 7f, WALLET_Y + 7f, 12f, 0xFFFFC861);
		Fonts.MENU_SMALL.drawString(context, "0", WALLET_X + 25f, WALLET_Y + 8f, TEXT);

		iconButton(context, Action.SETTINGS, SETTINGS_X, SETTINGS_Y, MenuIcons.SLIDERS, 14f);
		iconButton(context, Action.QUIT, QUIT_X, SETTINGS_Y, MenuIcons.CLOSE, 12f);
	}

	private void iconButton(DrawContext context, Action action, float x, float y, Identifier icon, float iconSize) {
		float over = hover(action);
		if (over > 0.01f)
			MenuIcons.glow(context, x + ICON_BTN / 2f, y + ICON_BTN / 2f, 48f,
					Theme.fade(0xFFB88CFF, 0.10f * over));

		Render2D.drawRoundRect(context, x, y, ICON_BTN, ICON_BTN, 10f,
				Theme.lerp(0xC4120D21, 0xD8251A40, over));
		Render2D.drawRoundOutline(context, x, y, ICON_BTN, ICON_BTN, 10f, 1f,
				Theme.fade(0xFFB895FF, 0.18f + 0.34f * over));

		MenuIcons.draw(context, icon, x + (ICON_BTN - iconSize) / 2f, y + (ICON_BTN - iconSize) / 2f,
				iconSize, Theme.fade(0xFFF0E8FF, 0.78f + 0.22f * over));
	}

	// -------------------------------------------------------------- main card
	private void drawCard(DrawContext context) {
		float centerX = CARD_X + CARD_W / 2f;

		MenuIcons.glow(context, centerX, 158f, 240f, Theme.fade(0xFFA46BFF, 0.16f));
		MenuIcons.glow(context, centerX, 152f, 380f, Theme.fade(0xFF7C3AED, 0.08f));

		Render2D.drawRoundImage(context, CARD_X, CARD_Y, CARD_W, CARD_H, 0f, MenuIcons.PANEL, 0xFFFFFFFF);

		MenuIcons.draw(context, MenuIcons.LOGO, centerX - 23f, 137f, 46f, 0xFFFFFFFF);
		drawWordmark(context, centerX, 190f);

		drawRow(context, Action.SINGLEPLAYER, ROW_X, ROW_1, ROW_W, ROW_H,
				MenuIcons.PERSON, "Singleplayer", true);
		drawRow(context, Action.MULTIPLAYER, ROW_X, ROW_2, ROW_W, ROW_H,
				MenuIcons.PEOPLE, "Multiplayer", true);

		drawRow(context, Action.DISCOVER, ROW_X, ROW_3, ROW_HALF_W, ROW_3_H,
				MenuIcons.COMPASS, "Discover", false);
		drawStore(context, ROW_X + ROW_HALF_W + ROW_GAP, ROW_3, ROW_HALF_W, ROW_3_H);
	}

	private void drawWordmark(DrawContext context, float centerX, float top) {
		String word = "VYLO";
		float tracking = 8f;
		float width = tracking * (word.length() - 1);

		for (int i = 0; i < word.length(); i++)
			width += Fonts.MENU_WORDMARK.getStringWidth(String.valueOf(word.charAt(i)));

		float x = centerX - width / 2f;
		for (int i = 0; i < word.length(); i++) {
			String letter = String.valueOf(word.charAt(i));
			Fonts.MENU_WORDMARK.drawString(context, letter, x, top + 1.2f, Theme.fade(0xFFC9A8FF, 0.30f));
			Fonts.MENU_WORDMARK.drawString(context, letter, x, top, 0xFFF0E9FF);
			x += Fonts.MENU_WORDMARK.getStringWidth(letter) + tracking;
		}
	}

	private void drawRow(DrawContext context, Action action, float x, float y, float w, float h,
			Identifier icon, String label, boolean chevron) {
		float over = hover(action);
		float radius = h / 2f;

		if (over > 0.01f)
			MenuIcons.glow(context, x + w / 2f, y + h / 2f, w * 1.25f,
					Theme.fade(0xFFA46BFF, 0.10f * over));

		Render2D.drawRoundRect(context, x, y, w, h, radius, Theme.lerp(ROW_FILL, ROW_HOVER, over));
		Render2D.drawRoundOutline(context, x, y, w, h, radius, 1f,
				Theme.fade(0xFFC4A4FF, 0.24f + 0.36f * over));
		context.fill((int) (x + 16f), (int) y + 1, (int) (x + w - 16f), (int) y + 2,
				Theme.fade(0xFFFFFFFF, 0.04f + 0.05f * over));

		MenuIcons.draw(context, icon, x + 12f, y + (h - 15f) / 2f, 15f,
				Theme.fade(0xFFE9DDFF, 0.78f + 0.22f * over));
		Fonts.MENU_LABEL.drawString(context, label, x + 36f, y + (h - 12f) / 2f,
				Theme.lerp(0xFFE5DAF7, 0xFFFFFFFF, over));

		if (chevron)
			drawChevron(context, x + w - 19f, y + h / 2f, 8f,
					Theme.fade(0xFFC9B8E8, 0.52f + 0.38f * over));
	}

	private void drawStore(DrawContext context, float x, float y, float w, float h) {
		float over = hover(Action.STORE);

		MenuIcons.glow(context, x + w / 2f, y + h / 2f, w * 1.6f,
				Theme.fade(0xFFA855F7, 0.16f + 0.12f * over));

		Render2D.drawGradientRect(context, x, y, w, h, h / 2f,
				Theme.lerp(0xFF7130D8, 0xFF8B5CF6, over),
				Theme.lerp(0xFF9B4DFF, 0xFFC084FC, over));
		Render2D.drawRoundOutline(context, x, y, w, h, h / 2f, 1f,
				Theme.fade(0xFFF0DFFF, 0.38f + 0.34f * over));
		context.fill((int) (x + 16f), (int) y + 1, (int) (x + w - 16f), (int) y + 2, 0x24FFFFFF);

		String label = "Store";
		float group = 14f + 8f + Fonts.MENU_LABEL.getStringWidth(label);
		float iconX = x + (w - group) / 2f;

		MenuIcons.draw(context, MenuIcons.CART, iconX, y + (h - 14f) / 2f, 14f, 0xFFFFFFFF);
		Fonts.MENU_LABEL.drawString(context, label, iconX + 22f, y + (h - 12f) / 2f, 0xFFFFFFFF);
	}

	private void drawChevron(DrawContext context, float x, float y, float size, int color) {
		Matrix3x2fStack matrices = context.getMatrices();
		matrices.pushMatrix();
		matrices.translate(x, y);
		matrices.rotate((float) (-Math.PI / 2f));
		Render2D.drawRoundImage(context, -size / 2f, -size / 2f, size, size, 0f, MenuIcons.CHEVRON, color);
		matrices.popMatrix();
	}

	// -------------------------------------------------------------------- dock
	private void drawDock(DrawContext context) {
		MenuIcons.glow(context, 480f, 524f, 470f, Theme.fade(0xFFA46BFF, 0.13f));
		MenuIcons.glow(context, 480f, 486f, 130f, Theme.fade(0xFFC08CFF, 0.16f));

		panel(context, DOCK_X, DOCK_Y, DOCK_W, DOCK_H, DOCK_H / 2f, 0xC60F0A1D, 0x36B895FF);

		for (int i = 0; i < DOCK_SLOTS.length; i++) {
			if (i == 3) {
				drawDockCenter(context, DOCK_SLOTS[i]);
				continue;
			}

			Action action = DOCK_ACTIONS[i];
			float over = hover(action);
			float x = DOCK_SLOTS[i];
			float cy = DOCK_Y + DOCK_H / 2f;

			if (over > 0.01f)
				MenuIcons.glow(context, x, cy, 40f, Theme.fade(0xFFB08CFF, 0.14f * over));

			if (action == Action.HOME) {
				Render2D.drawGradientRect(context, x - 13f, cy - 13f, 26f, 26f, 8f,
						0xFF7130D8, 0xFF9B4DFF);
				Render2D.drawRoundOutline(context, x - 13f, cy - 13f, 26f, 26f, 8f, 1f,
						Theme.fade(0xFFE4D2FF, 0.40f));
			}

			MenuIcons.draw(context, DOCK_ICONS[i], x - 6.5f, cy - 6.5f, 13f,
					Theme.fade(0xFFF2EAFF, 0.68f + 0.32f * over));
		}
	}

	private void drawDockCenter(DrawContext context, float centerX) {
		float over = hover(Action.CLIENT);
		float cy = DOCK_Y + 7f;
		float grow = 1f + 0.05f * over;

		MenuIcons.glow(context, centerX, cy, 100f, Theme.fade(0xFFB07CFF, 0.22f + 0.12f * over));
		MenuIcons.glow(context, centerX, cy, 160f, Theme.fade(0xFF7C3AED, 0.10f));

		float radius = 24f * grow;
		Render2D.drawRoundRect(context, centerX - radius, cy - radius, radius * 2f, radius * 2f, radius,
				0xF01A1030);
		Render2D.drawRoundOutline(context, centerX - radius, cy - radius, radius * 2f, radius * 2f, radius,
				1.2f, Theme.fade(0xFFD2B4FF, 0.42f + 0.35f * over));

		float logo = 32f * grow;
		MenuIcons.draw(context, MenuIcons.LOGO, centerX - logo / 2f, cy - logo / 2f, logo, 0xFFFFFFFF);
	}

	// --------------------------------------------------------------- instance
	private void drawInstance(DrawContext context) {
		float over = hover(Action.INSTANCE);

		if (over > 0.01f)
			MenuIcons.glow(context, INSTANCE_X + INSTANCE_W / 2f, INSTANCE_Y + INSTANCE_H / 2f, 230f,
					Theme.fade(0xFFA46BFF, 0.10f * over));

		panel(context, INSTANCE_X, INSTANCE_Y, INSTANCE_W, INSTANCE_H, 14f,
				Theme.lerp(0xC4130E24, 0xD8221739, over),
				Theme.fade(0xFFB895FF, 0.22f + 0.30f * over));

		Render2D.drawRoundRect(context, INSTANCE_X + 7f, INSTANCE_Y + 8f, 30f, 30f, 9f, 0x661E1236);
		Render2D.drawHead(context, INSTANCE_X + 8f, INSTANCE_Y + 9f, 28f, 8f, avatar(), 0xFFFFFFFF);
		Render2D.drawRoundOutline(context, INSTANCE_X + 7f, INSTANCE_Y + 8f, 30f, 30f, 9f, 1f,
				Theme.fade(0xFFC9A8FF, 0.30f));

		Fonts.MENU_BOLD.drawString(context, "FABRIC 1.21.11", INSTANCE_X + 44f, INSTANCE_Y + 11f, TEXT);
		Fonts.MENU_TINY.drawString(context, "VYLO " + version() + "  \u00B7  READY",
				INSTANCE_X + 44f, INSTANCE_Y + 29f, DIM);

		for (int i = 0; i < INSTANCE_ICONS.length; i++) {
			MenuIcons.draw(context, INSTANCE_ICONS[i], INSTANCE_X + 44f + i * 21f, INSTANCE_Y + 46f, 15f,
					Theme.fade(0xFFC9A8FF, 0.62f + 0.20f * over));
		}
	}

	private void drawFooter(DrawContext context) {
		MenuIcons.draw(context, MenuIcons.MOON, 9f, 511f, 11f, Theme.fade(0xFFB9A6E6, 0.75f));
		Fonts.MENU_TINY.drawString(context, "VYLO Client " + version() + " (" + minecraftVersion() + ")",
				24f, 512f, Theme.fade(DIM, 0.85f));

		String note = "Not affiliated with Mojang or Microsoft. Do not distribute!";
		float width = Fonts.MENU_TINY.getStringWidth(note);
		Fonts.MENU_TINY.drawString(context, note, 951f - width, 512f, Theme.fade(DIM, 0.72f));
	}

	// ----------------------------------------------------------------- chrome
	private void panel(DrawContext context, float x, float y, float w, float h, float radius,
			int fill, int border) {
		Render2D.drawRoundRect(context, x, y + 1.5f, w, h, radius, 0x50000000);
		Render2D.drawRoundRect(context, x, y, w, h, radius, fill);
		Render2D.drawRoundOutline(context, x, y, w, h, radius, 1f, border);
		context.fill((int) (x + radius), (int) y + 1, (int) (x + w - radius), (int) y + 2, 0x0EFFFFFF);
	}

	private void drawToast(DrawContext context, long now) {
		if (toast == null)
			return;

		long age = now - toastAt;
		if (age > 3200L) {
			toast = null;
			return;
		}

		float alpha = Math.min(1f, age / 150f);
		if (age > 2700L)
			alpha = Math.min(alpha, (3200L - age) / 500f);

		float width = Fonts.MENU_TINY.getStringWidth(toast) + 22f;
		float x = 480f - width / 2f;
		float y = 420f + (1f - alpha) * 4f;

		Render2D.drawRoundRect(context, x, y, width, 18f, 7f, Theme.fade(0xE6120D22, alpha));
		Render2D.drawRoundOutline(context, x, y, width, 18f, 7f, 1f, Theme.fade(0xFFB895FF, alpha * 0.35f));
		Fonts.MENU_TINY.drawString(context, toast, x + 11f, y + 5f,
				Theme.fade(0xFFEDE4FF, alpha));
	}

	private void drawTooltip(DrawContext context) {
		if (hovered == null)
			return;

		String text = tooltip(hovered);
		float[] anchor = tooltipAnchor(hovered);
		if (text == null || anchor == null)
			return;

		float width = Fonts.MENU_TINY.getStringWidth(text) + 14f;
		float x = Math.max(6f, Math.min(W - 6f - width, anchor[0] - width / 2f));
		float y = anchor[1] - 15f;

		Render2D.drawRoundRect(context, x, y, width, 15f, 5f, 0xEC100B1F);
		Render2D.drawRoundOutline(context, x, y, width, 15f, 5f, 1f, 0x44B895FF);
		Fonts.MENU_TINY.drawString(context, text, x + 7f, y + 3.5f, 0xFFE7DAFF);
	}

	private static String tooltip(Action action) {
		return switch (action) {
			case ACCOUNT_LINK -> "Manage account";
			case WALLET -> "VYLO Coins";
			case SETTINGS, SETTINGS_DOCK -> "Options";
			case QUIT -> "Quit game";
			case HOME -> "Home";
			case COSMETICS -> "Cosmetics";
			case ACCOUNT, ACCOUNT_DOCK -> "Account";
			case CLIENT -> "VYLO menu";
			case SOUND -> "Sound settings";
			case MODS -> "Mods";
			case INSTANCE -> "Open mods";
			default -> null;
		};
	}

	private static float[] tooltipAnchor(Action action) {
		return switch (action) {
			case ACCOUNT_LINK -> new float[]{AX + AW - 16f, AY + 2f};
			case WALLET -> new float[]{WALLET_X + WALLET_W / 2f, WALLET_Y - 2f};
			case SETTINGS -> new float[]{SETTINGS_X + ICON_BTN / 2f, SETTINGS_Y - 2f};
			case QUIT -> new float[]{QUIT_X + ICON_BTN / 2f, SETTINGS_Y - 2f};
			case HOME -> new float[]{DOCK_SLOTS[0], DOCK_Y - 4f};
			case COSMETICS -> new float[]{DOCK_SLOTS[1], DOCK_Y - 4f};
			case ACCOUNT_DOCK -> new float[]{DOCK_SLOTS[2], DOCK_Y - 4f};
			case CLIENT -> new float[]{DOCK_SLOTS[3], DOCK_Y - 20f};
			case SETTINGS_DOCK -> new float[]{DOCK_SLOTS[4], DOCK_Y - 4f};
			case SOUND -> new float[]{DOCK_SLOTS[5], DOCK_Y - 4f};
			case MODS -> new float[]{DOCK_SLOTS[6], DOCK_Y - 4f};
			case INSTANCE -> new float[]{INSTANCE_X + INSTANCE_W / 2f, INSTANCE_Y - 2f};
			default -> null;
		};
	}

	// ------------------------------------------------------------------- data
	private String username() {
		if (username != null)
			return username;

		try {
			username = MinecraftClient.getInstance().getSession().getUsername();
		} catch (Throwable ignored) {
			username = null;
		}

		if (username == null || username.isBlank())
			username = "Add account";

		return username;
	}

	private Identifier avatar() {
		long now = Util.getMeasuringTimeMs();
		if (avatar != null && now - avatarStamp < 5_000L)
			return avatar;

		avatarStamp = now;

		try {
			MinecraftClient client = MinecraftClient.getInstance();
			String name = username();
			UUID uuid = client.getSession().getUuidOrNull();
			if (uuid == null)
				uuid = UUID.nameUUIDFromBytes(name.getBytes(StandardCharsets.UTF_8));

			GameProfile profile = new GameProfile(uuid, name);
			SkinTextures skin = client.getSkinProvider().supplySkinTextures(profile, false).get();
			avatar = skin != null ? skin.body().texturePath() : DefaultSkinHelper.getTexture();
		} catch (Throwable ignored) {
			avatar = DefaultSkinHelper.getTexture();
		}

		return avatar;
	}

	private static String version() {
		try {
			return System.INSTANCE == null ? "4.0.1" : System.INSTANCE.getVersion().trim();
		} catch (Throwable ignored) {
			return "4.0.1";
		}
	}

	private static String minecraftVersion() {
		try {
			return MinecraftClient.getInstance().getGameVersion();
		} catch (Throwable ignored) {
			return "1.21.11";
		}
	}

	// ------------------------------------------------------------------- utils
	private static String fit(String text, GlyphPageFontRenderer font, float maxWidth) {
		if (font == null || font.getStringWidth(text) <= maxWidth)
			return text;

		String trimmed = text;
		while (!trimmed.isEmpty() && font.getStringWidth(trimmed + "..") > maxWidth)
			trimmed = trimmed.substring(0, trimmed.length() - 1);

		return trimmed + "..";
	}

	private static float ease(float t) {
		float clamped = Math.max(0f, Math.min(1f, t));
		return 1f - (float) Math.pow(1f - clamped, 3);
	}

	// ------------------------------------------------------------------ action
	private enum Action {
		ACCOUNT,
		ACCOUNT_LINK,
		WALLET,
		SETTINGS,
		QUIT,
		SINGLEPLAYER,
		MULTIPLAYER,
		DISCOVER,
		STORE,
		HOME,
		COSMETICS,
		ACCOUNT_DOCK,
		CLIENT,
		SETTINGS_DOCK,
		SOUND,
		MODS,
		INSTANCE
	}
}
