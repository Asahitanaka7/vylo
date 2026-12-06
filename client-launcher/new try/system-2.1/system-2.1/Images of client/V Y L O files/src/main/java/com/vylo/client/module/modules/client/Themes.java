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

package com.vylo.client.module.modules.client;

import com.vylo.client.gui.theming.ThemeManager;
import com.vylo.client.module.Category;
import com.vylo.client.module.Module;
import com.vylo.client.module.setting.bool;
import com.vylo.client.module.setting.string;
import com.vylo.client.utils.EncryptedString;

public final class Themes extends Module {

	/** The active theme id, persisted by the existing config system. */
	public static final string active = new string(EncryptedString.of("Active"), "vylo");

	/** Drives the drifting butterfly particles and the horned-heart accent. */
	public static final bool effects = new bool(EncryptedString.of("Theme effects"), true);

	/** Soft glow behind the panel and on the active tab. */
	public static final bool glowEnabled = new bool(EncryptedString.of("Theme glow"), true);

	public Themes() {
		super(EncryptedString.of("Themes"), EncryptedString.of("Colour themes for the whole client"), -1, Category.CLIENT);
		setKey(-1);
		addSettings(active, effects, glowEnabled);
	}

	/**
	 * Applies a theme, writes its id into the setting so it survives a restart, and steps the
	 * legacy {@link ClickGUI.Palette} accent override aside so the picked theme owns the palette.
	 */		public static void apply(String id) {
			ThemeManager.setCurrent(id);
			active.setValue(ThemeManager.getCurrentId());
		}

	/** Re-applies whatever the persisted setting says. Called after a profile loads. */
	public static void restore() {
		ThemeManager.setCurrent(active.getValue());
	}
}
