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
 * Mod list / search / config-screen logic in this package is derived from
 * Mod Menu by TerraformersMC (https://github.com/TerraformersMC/ModMenu),
 * licensed under the MIT License.
 * -----------------------------------------------------------------------------
 */

package com.vylo.client.gui.modmenu;

import net.fabricmc.loader.api.FabricLoader;
import net.fabricmc.loader.api.ModContainer;
import net.fabricmc.loader.api.entrypoint.EntrypointContainer;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.screen.Screen;

import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Reads installed mods through FabricLoader and resolves their config screens
 * by looking up the {@code modmenu} entrypoint, exactly like Mod Menu does.
 *
 * Mod Menu itself is never required: when it is absent there simply are no
 * {@code modmenu} entrypoint objects and no config buttons light up.
 */
public final class ModCatalog {

	/** Entrypoint key Mod Menu uses for its API. */
	private static final String ENTRYPOINT = "modmenu";

	private static List<ModInfo> mods;
	private static Map<String, Object> apiByModId;
	private static final Map<String, Boolean> CONFIG_CACHE = new HashMap<>();

	private ModCatalog() {
	}

	/** Every installed mod, alphabetically sorted by name. */
	public static List<ModInfo> mods() {
		if (mods == null) {
			List<ModInfo> loaded = new ArrayList<>();
			for (ModContainer container : FabricLoader.getInstance().getAllMods()) {
				try {
					loaded.add(new ModInfo(container));
				} catch (Throwable ignored) {
					// A broken metadata entry should never take the screen down.
				}
			}
			loaded.sort(Comparator.comparing(mod -> mod.name().toLowerCase(Locale.ROOT)));
			mods = List.copyOf(loaded);
		}
		return mods;
	}

	/** Mods filtered by the search box, the library toggle and the sort mode. */
	public static List<ModInfo> filtered(String query, boolean showLibraries) {
		String needle = normalize(query);
		List<ModInfo> visible = new ArrayList<>();
		for (ModInfo mod : mods()) {
			if (!showLibraries && mod.library())
				continue;
			if (!needle.isEmpty() && !searchable(mod).contains(needle))
				continue;
			visible.add(mod);
		}
		visible.sort(Comparator.comparing(mod -> mod.name().toLowerCase(Locale.ROOT)));
		return visible;
	}

	public static int libraryCount() {
		int count = 0;
		for (ModInfo mod : mods())
			if (mod.library())
				count++;
		return count;
	}

	private static String searchable(ModInfo mod) {
		return normalize(mod.name() + " " + mod.id() + " " + mod.version() + " " + mod.authorLine() + " " + mod.description());
	}

	private static String normalize(String value) {
		if (value == null)
			return "";
		String lower = value.toLowerCase(Locale.ROOT).replace('_', ' ');
		lower = lower.replaceAll("\bthe\b", "");
		return lower.trim().replaceAll("\s+", " ");
	}

	/**
	 * Builds the config screen of a mod the way Mod Menu does.
	 *
	 * The API object is only touched through reflection so that Mod Menu is an
	 * optional runtime mod: {@code api.getModConfigScreenFactory().create(parent)}.
	 *
	 * @return the screen, or null when the mod has no config screen
	 */
	public static Screen configScreen(ModInfo mod, Screen parent) {
		Object api = apis().get(mod.id());
		if (api == null)
			return null;			try {
				Method factoryGetter = api.getClass().getMethod("getModConfigScreenFactory");
				Object factory = factoryGetter.invoke(api);
				if (factory == null)
					return null;

				Method create = createMethod(factory);
				if (create == null)
					return null;

				Object screen = create.invoke(factory, parent);
				return screen instanceof Screen result ? result : null;
			} catch (NoSuchMethodException ignored) {
				return null;
			} catch (Throwable throwable) {
			MinecraftClient client = MinecraftClient.getInstance();
			if (client.player != null)
				client.player.sendMessage(net.minecraft.text.Text.literal(
						"[VYLO] Config screen for " + mod.name() + " failed: " + throwable.getClass().getSimpleName()), false);
			return null;
		}
	}

	/** True when the mod exposes a Mod Menu config screen (without opening it). */
	public static boolean hasConfigScreen(ModInfo mod) {
		Boolean cached = CONFIG_CACHE.get(mod.id());
		if (cached != null)
			return cached;

		boolean result = false;
		Object api = apis().get(mod.id());
		if (api != null) {
			try {
				Method factoryGetter = api.getClass().getMethod("getModConfigScreenFactory");
				Object factory = factoryGetter.invoke(api);

				// NullScreenFactory exists specifically to tell us "no screen".
				if (factory != null && !factory.getClass().getSimpleName().contains("NullScreenFactory"))
					result = createMethod(factory) != null;
			} catch (Throwable ignored) {
				result = false;
			}
		}

		CONFIG_CACHE.put(mod.id(), result);
		return result;
	}

	/**
	 * Finds {@code create(Screen)} on a Mod Menu config screen factory.
	 *
	 * Factories are usually lambdas of a public interface but with a package
	 * private implementation class, so we look the method up on the interface
	 * first and only then fall back to the implementation itself.
	 */
	public static Method createMethod(Object factory) {
		for (Class<?> type : factory.getClass().getInterfaces()) {
			try {
				Method method = type.getMethod("create", Screen.class);
				method.setAccessible(true);
				return method;
			} catch (Throwable ignored) {
			}
		}

		for (Method method : factory.getClass().getMethods()) {
			if (!method.getName().equals("create") || method.getParameterCount() != 1)
				continue;
			if (method.getParameterTypes()[0] != Screen.class)
				continue;
			try {
				method.setAccessible(true);
			} catch (Throwable ignored) {
			}
			return method;
		}
		return null;
	}

	/** All {@code modmenu} entrypoint objects, keyed by providing mod id. */
	private static Map<String, Object> apis() {
		if (apiByModId != null)
			return apiByModId;

		Map<String, Object> found = new HashMap<>();
		try {
			for (EntrypointContainer<Object> container : FabricLoader.getInstance().getEntrypointContainers(ENTRYPOINT, Object.class)) {
				try {
					Object entrypoint = container.getEntrypoint();
					if (entrypoint != null)
						found.put(container.getProvider().getMetadata().getId(), entrypoint);
				} catch (Throwable ignored) {
					// Ignore entrypoints from mods built against an incompatible Mod Menu.
				}
			}
		} catch (Throwable ignored) {
			// No Mod Menu installed at all - perfectly fine.
		}

		apiByModId = found;
		return apiByModId;
	}
}
