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

import net.fabricmc.loader.api.ModContainer;
import net.fabricmc.loader.api.metadata.ModEnvironment;

import java.util.List;

/**
 * One installed mod, flattened out of FabricLoader's metadata.
 *
 * Mirrors what Mod Menu's {@code util.mod.Mod} exposes to the screen
 * (name, version, authors, links, license, badges) without depending on it.
 */
public final class ModInfo {

	private final String id;
	private final String name;
	private final String version;
	private final String description;
	private final List<String> authors;
	private final List<String> contributors;
	private final String license;
	private final String homepage;
	private final String issues;
	private final String sources;
	private final String iconPath;
	private final boolean clientOnly;
	private final boolean library;
	private final boolean minecraft;
	private final ModContainer container;

	ModInfo(ModContainer container) {
		this.container = container;
		var metadata = container.getMetadata();

		this.id = metadata.getId();
		this.name = metadata.getName();
		this.version = metadata.getVersion().getFriendlyString();
		this.description = metadata.getDescription() == null ? "" : metadata.getDescription().trim();
		this.authors = metadata.getAuthors().stream().map(person -> person.getName()).toList();
		this.contributors = metadata.getContributors().stream().map(person -> person.getName()).toList();
		this.license = String.join(", ", metadata.getLicense());
		this.homepage = metadata.getContact().get("homepage").orElse(null);
		this.issues = metadata.getContact().get("issues").orElse(null);
		this.sources = metadata.getContact().get("sources").orElse(null);
		this.iconPath = metadata.getIconPath(128).orElse(null);
		this.clientOnly = metadata.getEnvironment() == ModEnvironment.CLIENT;
		this.minecraft = "minecraft".equals(id);
		this.library = isLibraryId(id) || "library".equalsIgnoreCase(metadata.getType());
	}

	private static boolean isLibraryId(String id) {
		return id.equals("java")
				|| id.equals("minecraft")
				|| id.startsWith("fabric-")
				|| id.startsWith("fabric_")
				|| id.equals("mixinextras")
				|| id.equals("mixinextras-fabric");
	}

	public String id() {
		return id;
	}

	public String name() {
		return name;
	}

	public String version() {
		return version;
	}

	public String description() {
		return description;
	}

	public List<String> authors() {
		return authors;
	}

	public List<String> contributors() {
		return contributors;
	}

	public String license() {
		return license;
	}

	public String homepage() {
		return homepage;
	}

	public String issues() {
		return issues;
	}

	public String sources() {
		return sources;
	}

	public String iconPath() {
		return iconPath;
	}

	public boolean clientOnly() {
		return clientOnly;
	}

	public boolean library() {
		return library;
	}

	public boolean minecraft() {
		return minecraft;
	}

	public ModContainer container() {
		return container;
	}

	/** "Author One, Author Two" or the mod id when the metadata has no authors. */
	public String authorLine() {
		if (!authors.isEmpty())
			return String.join(", ", authors);
		if (!contributors.isEmpty())
			return String.join(", ", contributors);
		return id;
	}

	@Override
	public String toString() {
		return name;
	}
}
