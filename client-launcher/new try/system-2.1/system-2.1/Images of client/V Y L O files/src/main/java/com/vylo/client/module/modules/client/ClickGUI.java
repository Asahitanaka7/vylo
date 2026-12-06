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

import com.vylo.client.System;
import com.vylo.client.gui.ClickGui;
import com.vylo.client.gui.muon.MuonGui;
import com.vylo.client.gui.Theme;
import com.vylo.client.module.Category;
import com.vylo.client.module.Module;
import com.vylo.client.module.setting.bool;
import com.vylo.client.module.setting.colour;
import com.vylo.client.module.setting.mode;
import com.vylo.client.utils.EncryptedString;
import com.vylo.client.utils.Sounds;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.screen.TitleScreen;
import net.minecraft.client.gui.screen.ingame.InventoryScreen;
import net.minecraft.sound.SoundEvent;
import org.lwjgl.glfw.GLFW;

public final class ClickGUI extends Module {
	public static final bool modern = new bool(EncryptedString.of("Modern"), true)
			.setDescription(EncryptedString.of("Off falls back to vanilla fonts, square corners and item icons"));

	public static final bool hudGlass = new bool(EncryptedString.of("HudGlass"), false);

	public static final bool sidebarGlass = new bool(EncryptedString.of("SidebarGlass"), false);

	public static final bool animatedIcons = new bool(EncryptedString.of("Animated Icons"), false);

	public static final bool randomisedTiming = new bool(EncryptedString.of("Randomised Timing"), true)
			.setDescription(EncryptedString.of("prevents 1.21.2+ TICK_END exploit"));

	public static final int VARIANCE = 10;

	public static final mode<Ui> ui = new mode<>(EncryptedString.of("Ui"), Ui.System, Ui.class);

	public static final bool openCloseSounds = new bool(EncryptedString.of("Open Close Sounds"), true);

	public static final bool uiSounds = new bool(EncryptedString.of("Ui Sounds"), true);

	public static final colour yours = new colour(EncryptedString.of("Your Color"), 0xFF9B6DFF);

	public enum Ui {
		System, SystemDuo, Argon, Muon
	}

	/**
	 * Re-applies the colour palette.
	 *
	 * <p>The Themes registry is now authoritative; this exists only so existing callers that
	 * tick this every frame keep compiling and behaving the same way.
	 */
	public static void syncTheme() {
		com.vylo.client.module.modules.client.Themes.restore();
	}

	public ClickGUI() {
		super(EncryptedString.of("V Y L O"),
				EncryptedString.of("Settings for the client"),
				GLFW.GLFW_KEY_RIGHT_SHIFT,
				Category.CLIENT);

		addSettings(ui, openCloseSounds, uiSounds, yours, modern, hudGlass, sidebarGlass, animatedIcons, randomisedTiming);
	}

	@Override
	public void onEnable() {
		if (mc == null || mc.world == null || mc.player == null || mc.currentScreen instanceof TitleScreen) {
			setEnabledStatus(false);
			return;
		}

		if (!ours(mc.currentScreen))
			System.INSTANCE.previousScreen = mc.currentScreen;

		Screen screen = screen();
		if (screen != null) {
			if (!ours(mc.currentScreen))
				uiSound(Sounds.OPEN);
			mc.setScreen(screen);
		} else if (mc.currentScreen instanceof InventoryScreen) {
			System.INSTANCE.guiInitialized = true;
		}

		super.onEnable();
	}

	@Override
	public void onDisable() {
		if (mc.currentScreen instanceof ClickGui) {
			System.INSTANCE.clickGui.onGuiClose();
		} else if (mc.currentScreen instanceof com.vylo.client.argonsui.ClickGui) {
			System.INSTANCE.argonGui.onGuiClose();
		} else if (mc.currentScreen instanceof MuonGui muon) {
			muon.close();
		} else if (mc.currentScreen instanceof InventoryScreen) {
			System.INSTANCE.guiInitialized = false;
		}

		super.onDisable();
	}

	public static Screen screen() {
		return switch (ui.getMode()) {
			case Argon -> System.INSTANCE.argonGui;
			case Muon -> System.INSTANCE.muonGui();
			default -> System.INSTANCE.clickGui;
		};
	}

	public static boolean ours(Screen screen) {
		return screen instanceof ClickGui || screen instanceof com.vylo.client.argonsui.ClickGui || screen instanceof MuonGui;
	}

	public static void uiSound(SoundEvent sound) {
		if (openCloseSounds.getValue())
			Sounds.play(sound);
	}
}
