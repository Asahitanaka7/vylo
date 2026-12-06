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

import com.vylo.client.render.Render2D;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.util.Identifier;

/**
 * The artwork the title screen draws with.
 *
 * <p>Everything either reuses an asset that already ships with the client
 * (the butterfly logo, the cart, the chevron, the close glyph and the bloom
 * sprite) or one of the extra line icons generated for this screen in
 * {@code tools/generate_menu_assets.py}. Keeping the names here means the
 * screen itself never builds an {@link Identifier} per frame.
 */
public final class MenuIcons {

	public static final Identifier LOGO = Identifier.of("system", "textures/gui/client_icon.png");
	public static final Identifier BLOOM = Identifier.of("system", "textures/bloom.png");
	public static final Identifier VIGNETTE = Identifier.of("system", "textures/gui/menu/vignette.png");
	public static final Identifier PANEL = Identifier.of("system", "textures/gui/menu/panel_shield.png");

	public static final Identifier CART = Identifier.of("system", "textures/gui/cart.png");
	public static final Identifier CHEVRON = Identifier.of("system", "textures/gui/chevron.png");
	public static final Identifier CLOSE = Identifier.of("system", "textures/gui/x.png");

	public static final Identifier PERSON = icon("icon_person");
	public static final Identifier PEOPLE = icon("icon_people");
	public static final Identifier COMPASS = icon("icon_compass");
	public static final Identifier LINK = icon("icon_link");
	public static final Identifier SLIDERS = icon("icon_sliders");
	public static final Identifier HOME = icon("icon_home");
	public static final Identifier CAPE = icon("icon_cape");
	public static final Identifier GEAR = icon("icon_gear");
	public static final Identifier SOUND = icon("icon_sound");
	public static final Identifier LIST = icon("icon_list");
	public static final Identifier COIN = icon("icon_coin");
	public static final Identifier MOON = icon("icon_moon");

	// The small module marks on the bottom-right instance card.
	public static final Identifier MOD_CLIENT = Identifier.of("system", "textures/gui/client.png");
	public static final Identifier MOD_CRYSTAL = Identifier.of("system", "textures/gui/crystal.png");
	public static final Identifier MOD_SWORD = Identifier.of("system", "textures/gui/sword.png");
	public static final Identifier MOD_RENDER = Identifier.of("system", "textures/gui/render.png");

	private static Identifier icon(String name) {
		return Identifier.of("system", "textures/gui/menu/" + name + ".png");
	}

	public static void draw(DrawContext context, Identifier texture, float x, float y, float size, int color) {
		Render2D.drawRoundImage(context, x, y, size, size, 0f, texture, color);
	}

	public static void glow(DrawContext context, float centerX, float centerY, float size, int color) {
		Render2D.drawRoundImage(context, centerX - size / 2f, centerY - size / 2f, size, size, 0f, BLOOM, color);
	}

	private MenuIcons() {
	}
}
