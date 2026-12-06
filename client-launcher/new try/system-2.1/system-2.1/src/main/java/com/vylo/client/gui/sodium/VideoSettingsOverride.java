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

package com.vylo.client.gui.sodium;

import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.screen.Screen;

import java.util.Set;

/**
 * Routes "Video Settings" from Minecraft's own options menu into VYLO's themed
 * screen.
 *
 * <p>The game (or Sodium, which replaces the same screen) asks for its video
 * settings screen through {@code MinecraftClient#setScreen}. The mixin hands the
 * requested screen here first: when Sodium is present we open the VYLO screen
 * instead, so the button in Options shows the client's own UI. Without Sodium
 * the requested screen is returned untouched.</p>
 */
public final class VideoSettingsOverride {

	/**
	 * Class names a video settings screen can have at runtime.
	 * <ul>
	 *   <li>vanilla, intermediary name (production runtime)</li>
	 *   <li>vanilla, yarn name (development runtime)</li>
	 *   <li>Sodium's own screen, which replaces vanilla's when Sodium is installed</li>
	 * </ul>
	 */
	private static final Set<String> KNOWN = Set.of(
			"net.minecraft.class_446",
			"net.minecraft.client.gui.screen.option.VideoOptionsScreen",
			"net.caffeinemc.mods.sodium.client.gui.VideoSettingsScreen");

	/**
	 * Our own screen's name, compared as a string on purpose: a class literal
	 * here would force the Sodium-typed screen to load even on installs without
	 * Sodium.
	 */
	private static final String OURS = "com.vylo.client.gui.sodium.VideoSettingsScreen";

	private VideoSettingsOverride() {
	}

	/** True for Minecraft's or Sodium's video settings screen, never for ours. */
	public static boolean isVideoSettings(Screen screen) {
		if (screen == null)
			return false;

		String name = screen.getClass().getName();
		if (OURS.equals(name))
			return false;
		if (KNOWN.contains(name))
			return true;

		// Any other mod's video settings screen of the usual name.
		return name.endsWith(".VideoSettingsScreen") || name.endsWith(".VideoOptionsScreen");
	}

	/**
	 * Returns the screen that should actually open.
	 *
	 * @param client client the screen is being opened on
	 * @param screen screen the game asked for
	 * @return VYLO's themed screen when it can show this config, otherwise the
	 *         originally requested screen
	 */
	public static Screen swap(MinecraftClient client, Screen screen) {
		if (client == null || !isVideoSettings(screen))
			return screen;

		if (!SodiumBridge.supported())
			return screen;

		try {
			// The options screen (or whatever opened this) is still current, so it
			// becomes the parent the themed screen returns to.
			Screen themed = SodiumBridge.screen(client.currentScreen, null);
			return themed == null ? screen : themed;
		} catch (Throwable throwable) {
			return screen;
		}
	}
}
