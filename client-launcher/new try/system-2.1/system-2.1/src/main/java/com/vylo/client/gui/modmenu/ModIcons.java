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
 * Icon handling in this file is derived from Mod Menu's FabricIconHandler
 * (https://github.com/TerraformersMC/ModMenu), MIT License.
 * -----------------------------------------------------------------------------
 */

package com.vylo.client.gui.modmenu;

import com.vylo.client.System;
import net.minecraft.client.texture.NativeImage;
import net.minecraft.client.texture.NativeImageBackedTexture;
import net.minecraft.util.Identifier;

import java.io.InputStream;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

/**
 * Loads each mod's icon out of its jar and registers it as a dynamic texture.
 *
 * Textures are cached per mod id and destroyed when the mod menu closes so we
 * never leak GPU memory between openings.
 */
public final class ModIcons {

	private static final String NAMESPACE = "system";
	private static final Map<String, Identifier> CACHE = new HashMap<>();
	private static final List<Identifier> REGISTERED = new ArrayList<>();

	private ModIcons() {
	}

	/** @return the registered texture id, or null when the mod ships no icon */
	public static Identifier icon(ModInfo mod) {
		if (CACHE.containsKey(mod.id()))
			return CACHE.get(mod.id());

		Identifier loaded = load(mod);
		CACHE.put(mod.id(), loaded);
		if (loaded != null)
			REGISTERED.add(loaded);
		return loaded;
	}

	private static Identifier load(ModInfo mod) {
		if (mod.iconPath() == null || mod.iconPath().isBlank())
			return null;

		Optional<java.nio.file.Path> path = mod.container().findPath(mod.iconPath());
		if (path.isEmpty())
			return null;

		try (InputStream stream = Files.newInputStream(path.get())) {
			NativeImage image = NativeImage.read(stream);
			Identifier id = Identifier.of(NAMESPACE, "modicon/" + sanitize(mod.id()));
			NativeImageBackedTexture texture = new NativeImageBackedTexture(() -> "vylo mod icon " + mod.id(), image);
			System.mc.getTextureManager().registerTexture(id, texture);
			return id;
		} catch (Throwable ignored) {
			return null;
		}
	}

	private static String sanitize(String value) {
		String lower = value.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9_./-]", "_");
		return lower.isEmpty() ? "unknown" : lower;
	}

	/** Drops every texture this cache created. Called when the screen closes. */
	public static void clear() {
		for (Identifier id : REGISTERED) {
			try {
				System.mc.getTextureManager().destroyTexture(id);
			} catch (Throwable ignored) {
			}
		}
		REGISTERED.clear();
		CACHE.clear();
	}
}
