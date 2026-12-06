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

package com.vylo.client.gui.theming;

import com.vylo.client.System;
import com.vylo.client.gui.Theme;

import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Registry and switchboard for colour themes.
 *
 * <p>Applying a theme is a single pass that copies tokens into the static fields of
 * {@link Theme}. Nothing is allocated and no files or configs are touched, so it is safe to
 * call from the render thread the instant a theme is picked.
 */
public final class ThemeManager {

	private static final Map<String, ThemeDefinition> REGISTRY = new LinkedHashMap<>();
	private static final List<ThemeDefinition> ORDERED = new ArrayList<>();

	/**
	 * Read-only view of {@link #ORDERED}, rebuilt only when a theme is registered.
	 *
	 * <p>The list is queried from the render path (card heights, the theme picker), so it must
	 * never allocate or lock per call — hence a pre-built view and a plain volatile read.
	 */
	private static volatile List<ThemeDefinition> orderedView = Collections.emptyList();

	private static ThemeDefinition current = Themes.VYLO;
	private static volatile boolean ready;
	private static boolean applied;

	private ThemeManager() {
	}

	/** Registers every built-in theme. Idempotent, and safe to call before the client boots. */
	public static synchronized void init() {
		if (ready)
			return;

		ready = true;
		for (ThemeDefinition theme : Themes.ALL)
			register(theme);
	}

	/**
	 * Adds a theme. Later registrations win on id collision, so a client fork can shadow a
	 * built-in by reusing its id.
	 */
	public static synchronized void register(ThemeDefinition theme) {
		init();

		ThemeDefinition replaced = REGISTRY.put(theme.id, theme);
		if (replaced != null)
			ORDERED.remove(replaced);

		ORDERED.add(theme);
		orderedView = Collections.unmodifiableList(new ArrayList<>(ORDERED));
	}

	/** Allocation-free read; safe to call every frame. */
	public static Collection<ThemeDefinition> all() {
		if (!ready)
			init();

		return orderedView;
	}

	public static synchronized ThemeDefinition getCurrent() {
		init();
		return current;
	}

	public static synchronized String getCurrentId() {
		return getCurrent().id;
	}

	public static synchronized boolean isCurrent(ThemeDefinition theme) {
		return getCurrent().id.equals(theme.id);
	}

	/** Applies a theme by instance. Idempotent, so callers can be liberal about invoking it. */
	public static synchronized void setCurrent(ThemeDefinition theme) {
		if (theme == null)
			return;

		init();

		if (applied && current.id.equals(theme.id))
			return;

		current = theme;
		apply(theme);
	}

	/** Applies a theme by id, falling back to the default when the id is unknown. */
	public static synchronized void setCurrent(String id) {
		init();

		ThemeDefinition found = REGISTRY.get(id);
		if (found == null)
			found = Themes.VYLO;

		if (applied && current.id.equals(found.id))
			return;

		current = found;
		apply(found);
	}

	/**
	 * Re-copies the current theme into {@link Theme}. Called after the Discord accent resolves
	 * and whenever a profile is loaded, so the palette stays in sync without a restart.
	 */
	public static synchronized void refresh() {
		init();
		apply(current);
	}

	private static void apply(ThemeDefinition t) {
		Theme.accent = t.dynamicAccent ? dynamicAccent(t) : t.accent;

		Theme.accentSecondary = t.accentSecondary;
		Theme.accentTertiary = t.accentTertiary;

		Theme.gradientStart = t.gradientStart;
		Theme.gradientEnd = t.gradientEnd;

		Theme.background = t.background;
		Theme.backgroundGlow = t.backgroundGlow;

		Theme.panel = t.panel;
		Theme.panelHover = t.panelHover;
		Theme.border = t.border;

		Theme.textPrimary = t.textPrimary;
		Theme.textMuted = t.textMuted;
		Theme.textOnAccent = t.textOnAccent;

		Theme.iconIdle = t.iconIdle;
		Theme.iconSelected = t.iconSelected;

		Theme.glow = t.glow;

		Theme.logoGradientStart = t.logoGradientStart;
		Theme.logoGradientEnd = t.logoGradientEnd;

		Theme.rimAlpha = t.rimAlpha;

		// Legacy field names, kept so existing render code keeps reading the current theme.
		Theme.secondary = t.accentSecondary;
		Theme.surface = ThemeDefinition.rgba(t.panel, 0xCC);
		Theme.card = t.panel;
		Theme.cardHover = t.panelHover;
		Theme.field = ThemeDefinition.rgba(t.panelHover, 0xB3);
		Theme.text = t.textPrimary;
		Theme.muted = t.textMuted;
		Theme.slot = t.panel;
		Theme.off = ThemeDefinition.rgba(t.textMuted, 0x59);
		Theme.divider = ThemeDefinition.rgba(t.border, 0x1F);

		Theme.logoRevision++;
		applied = true;
	}

	private static int dynamicAccent(ThemeDefinition fallback) {
		if (System.INSTANCE == null || System.INSTANCE.getAccentManager() == null)
			return fallback.accent;

		return System.INSTANCE.getAccentManager().getAccent();
	}
}
