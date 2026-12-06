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
 */

package com.vylo.client.module.modules.client;

import com.vylo.client.System;
import com.vylo.client.gui.modmenu.ModMenuScreen;
import com.vylo.client.module.Category;
import com.vylo.client.module.Module;
import com.vylo.client.utils.EncryptedString;
import org.lwjgl.glfw.GLFW;

/** Opens the client's mod menu screen; keybind is configurable like any module. */
public final class ModsMenu extends Module {

	public ModsMenu() {
		super(EncryptedString.of("Mods"),
				EncryptedString.of("Lists every installed mod with its config screen"),
				GLFW.GLFW_KEY_RIGHT_ALT,
				Category.CLIENT);
	}

	@Override
	public void onEnable() {
		if (mc.currentScreen instanceof ModMenuScreen)
			return;

		if (mc.world == null || mc.player == null) {
			setEnabledStatus(false);
			return;
		}

		System.INSTANCE.previousScreen = mc.currentScreen;
		mc.setScreen(new ModMenuScreen(mc.currentScreen));
	}

	@Override
	public void onDisable() {
		if (mc.currentScreen instanceof ModMenuScreen screen)
			screen.close();
	}
}
