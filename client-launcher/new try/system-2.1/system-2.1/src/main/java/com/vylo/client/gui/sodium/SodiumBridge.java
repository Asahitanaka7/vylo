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
 * Optional integration with Sodium's config API
 * (Sodium is licensed under the Polyform Shield License 1.0.0; no Sodium code is
 * copied here - only its public config model is driven, like any other config
 * API consumer).
 * -----------------------------------------------------------------------------
 */

package com.vylo.client.gui.sodium;

import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.client.gui.screen.Screen;

/**
 * Gate for the VYLO-styled Video Settings screen.
 *
 * <p>This class deliberately contains <b>no</b> Sodium types so it loads and runs
 * whether Sodium is installed or not. Every Sodium class is only touched inside
 * {@link SodiumConfigAccess}, which is loaded after {@link #supported()} has
 * confirmed Sodium is present and has published its configuration tree.</p>
 */
public final class SodiumBridge {

	private SodiumBridge() {
	}

	/** True when Sodium is installed at all. */
	public static boolean isLoaded() {
		return FabricLoader.getInstance().isModLoaded("sodium");
	}

	/** True when Sodium's config model can be driven by this client. */
	public static boolean supported() {
		if (!isLoaded())
			return false;
		try {
			return SodiumConfigAccess.isSupported();
		} catch (Throwable throwable) {
			return false;
		}
	}

	/** True when Sodium has a config tree for the given mod id. */
	public static boolean hasConfigFor(String configId) {
		if (configId == null || !supported())
			return false;		try {
			return SodiumConfigAccess.hasConfig(configId);
		} catch (Throwable throwable) {
			return false;
		}
	}

	/**
	 * Opens the VYLO-styled settings screen for one mod's config pages.
	 *
	 * @param parent   screen to return to
	 * @param configId config id of the mod to preselect, or null for the first mod
	 * @return the screen, or null when Sodium is unavailable
	 */
	public static Screen screen(Screen parent, String configId) {
		if (!supported())
			return null;
		try {
			return SodiumConfigAccess.configScreen(configId, parent);
		} catch (Throwable throwable) {
			return null;
		}
	}

	/** Opens the VYLO-styled settings screen on the first registered mod. */
	public static Screen screen(Screen parent) {
		return screen(parent, null);
	}
}
