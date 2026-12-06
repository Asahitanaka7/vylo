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
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with System Client. If not, see <https://www.gnu.org/licenses/>.
 */

package com.vylo.client.module.modules.client;

import com.vylo.client.gui.theming.ThemeManager;
import com.vylo.client.module.Category;
import com.vylo.client.module.Module;
import com.vylo.client.module.setting.bool;
import com.vylo.client.module.setting.mode;
import com.vylo.client.module.setting.string;
import com.vylo.client.utils.EncryptedString;

public final class Themes extends Module {

	public enum Appearance {
		Transparent_Glass("vylo"),
		Prismatic("prismatic"),
		Clove("clove"),
		Frost("frost"),
		Verdant("verdant"),
		Amethyst("amethyst"),
		Ember("ember"),
		Sunset("sunset"),
		Mono("mono"),
		Discord("discord"),
		System("system"),
		Goon("goon"),
		Blood("blood"),
		Signal_Blue("signal_blue"),
		Royal_Iris("royal_iris"),
		Lime("lime"),
		Dragonfruit("dragonfruit"),
		Mint("mint"),
		Ultra_Violet("ultra_violet"),
		Your_Color("your_color");

		private final String id;

		Appearance(String id) {
			this.id = id;
		}
	}

	public static final mode<Appearance> theme = new mode<>(EncryptedString.of("Theme"), Appearance.Transparent_Glass, Appearance.class);
	public static final string active = new string(EncryptedString.of("Active"), "vylo")
			.setVisibility(() -> false);
	public static final bool effects = new bool(EncryptedString.of("Glass effects"), true);
	public static final bool glowEnabled = new bool(EncryptedString.of("Glass highlights"), true);
	public static final bool hudGlass = new bool(EncryptedString.of("HudGlass"), true);
	public static final bool sidebarGlass = new bool(EncryptedString.of("SidebarGlass"), true);
	public static final bool sliderGradient = new bool(EncryptedString.of("Slider Gradient"), true);

	public Themes() {
		super(EncryptedString.of("Themes"), EncryptedString.of("VYLO transparent glass appearance settings"), -1, Category.CLIENT);
		setKey(-1);
		addSettings(theme, active, effects, glowEnabled, hudGlass, sidebarGlass, sliderGradient);
	}

	public static void apply(String id) {
		ThemeManager.setCurrent(id);
		active.setValue(ThemeManager.getCurrentId());
		boolean found = false;
		for (Appearance appearance : Appearance.values()) {
			if (appearance.id.equals(active.getValue())) {
				theme.setMode(appearance);
				found = true;
				break;
			}
		}
		if (!found)
			theme.setMode(Appearance.Transparent_Glass);
	}

	public static void applySelected() {
		apply(theme.getMode().id);
	}

	public static void restore() {
		String selected = active.getValue();
		boolean known = false;
		for (Appearance appearance : Appearance.values()) {
			if (appearance.id.equals(selected)) {
				theme.setMode(appearance);
				known = true;
				break;
			}
		}
		if (!known)
			theme.setMode(Appearance.Transparent_Glass);
		applySelected();
	}
}
