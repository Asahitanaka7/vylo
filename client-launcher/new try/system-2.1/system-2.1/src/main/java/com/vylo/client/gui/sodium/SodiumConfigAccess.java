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
 * Thin bridge between VYLO screens and Sodium public configuration model.
 * -----------------------------------------------------------------------------
 */

package com.vylo.client.gui.sodium;

import net.caffeinemc.mods.sodium.client.config.ConfigManager;
import net.caffeinemc.mods.sodium.client.config.structure.Config;
import net.caffeinemc.mods.sodium.client.config.structure.ModOptions;
import net.minecraft.client.gui.screen.Screen;

import java.util.ArrayList;
import java.util.List;

/**
 * Thin bridge between VYLO screens and Sodium public configuration model.
 *
 * <p>Every Sodium type is confined to this class. SodiumBridge only touches it
 * after confirming Sodium is installed, so a client without Sodium never loads
 * it. All entry points return safe fallbacks instead of throwing.</p>
 */
public final class SodiumConfigAccess {

	private SodiumConfigAccess() {
	}

	/** The live Sodium configuration tree, or null while Sodium is still starting. */
	private static Config config() {
		return ConfigManager.CONFIG;
	}

	/** True when Sodium has published its configuration tree. */
	public static boolean isSupported() {
		Config config = config();
		return config != null && !config.getModOptions().isEmpty();
	}

	/** Every mod that registered a Sodium-style config page. */
	public static List<ModOptions> mods() {
		Config config = config();
		if (config == null)
			return List.of();
		return new ArrayList<>(config.getModOptions());
	}

	/** True when a mod registered a Sodium config, without exposing Sodium types. */
	public static boolean hasConfig(String configId) {
		return findMod(configId) != null;
	}

	/** Looks up a mod config tree by config id. */
	public static ModOptions findMod(String configId) {
		if (configId == null || configId.isBlank())
			return null;
		for (ModOptions mod : mods())
			if (configId.equals(mod.configId()))
				return mod;
		return null;
	}

	/** True when at least one option differs from its applied value. */
	public static boolean anyChanged() {
		Config config = config();
		return config != null && config.anyOptionChanged();
	}

	/** Applies every pending option value, exactly like Sodium Apply button. */
	public static boolean applyAll() {
		Config config = config();
		if (config == null)
			return false;
		config.applyAllOptions();
		return true;
	}

	/** Discards pending edits, exactly like Sodium Undo button. */
	public static boolean resetAll() {
		Config config = config();
		if (config == null)
			return false;
		config.resetAllOptionsFromBindings();
		return true;
	}

	/**
	 * Opens VYLO video settings screen on the given mod pages.
	 *
	 * @param parent   screen to return to when the user presses Done
	 * @param configId mod to preselect, or null for the first registered mod
	 * @return the screen, or null when Sodium has no config to show
	 */
	public static Screen configScreen(String configId, Screen parent) {
		if (!isSupported())
			return null;
		return new VideoSettingsScreen(parent, configId);
	}

	/** Opens VYLO video settings screen on the first registered mod. */
	public static Screen configScreen(Screen parent) {
		return configScreen(null, parent);
	}
}
