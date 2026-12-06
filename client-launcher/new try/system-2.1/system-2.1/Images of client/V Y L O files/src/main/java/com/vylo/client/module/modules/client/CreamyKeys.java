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

import com.vylo.client.event.events.ButtonListener;
import com.vylo.client.event.events.MouseClickListener;
import com.vylo.client.module.Category;
import com.vylo.client.module.Module;
import com.vylo.client.module.setting.bool;
import com.vylo.client.module.setting.mode;
import com.vylo.client.module.setting.number;
import com.vylo.client.utils.EncryptedString;
import net.minecraft.client.sound.PositionedSoundInstance;
import net.minecraft.registry.Registries;
import net.minecraft.registry.Registry;
import net.minecraft.sound.SoundEvent;
import net.minecraft.util.Identifier;
import org.lwjgl.glfw.GLFW;

import java.util.concurrent.ThreadLocalRandom;

/**
 * Creamy mechanical keyboard clicks for every key press and mouse click.
 *
 * <p>Sound packs are ported from the CreamyKeys mod (MIT, by cutebow). This module plays
 * them straight through Minecraft's sound system, so it needs no extra mod — no CreamyKeys,
 * no Silicon, no Mod Menu. Everything lives in this jar.
 *
 * <p>Keyboard presses arrive through {@link ButtonListener} (fired by the Keyboard mixin on
 * every key event); mouse presses arrive through {@link MouseClickListener}, which the Mouse
 * mixin fires directly from the GLFW mouse callback so clicks land instantly in menus too.
 * The two are kept apart by button range: mouse buttons are 0..7, GLFW key codes start at 32.
 */
public final class CreamyKeys extends Module implements ButtonListener, MouseClickListener {

	/** The seven bundled sound packs. Order is persisted in configs, so append only. */
	public enum Pack {
		CHERRY_MX_BLUE_ABS("cherrymx_blue_abs"),
		CHERRY_MX_BLUE_ABS_2("cherrymx_blue_abs_2"),
		CHERRY_MX_BLACK_ABS("cherrymx_black_abs"),
		CHERRY_MX_BLACK_PBT("cherrymx_black_pbt"),
		CHERRY_MX_BROWN_ABS("cherrymx_brown_abs"),
		CHERRY_MX_BROWN_PBT("cherrymx_brown_pbt"),
		CHERRY_MX_RED_ABS("cherrymx_red_abs");

		private final String id;

		Pack(String id) {
			this.id = id;
		}

		public String id() {
			return id;
		}
	}

	/** One SoundEvent per pack; each maps to all 40 key samples, so every press is a random hit. */
	private static final SoundEvent[] PACK_SOUNDS = {
			of("creamy_cherrymx_blue_abs"),
			of("creamy_cherrymx_blue_abs_2"),
			of("creamy_cherrymx_black_abs"),
			of("creamy_cherrymx_black_pbt"),
			of("creamy_cherrymx_brown_abs"),
			of("creamy_cherrymx_brown_pbt"),
			of("creamy_cherrymx_red_abs")
	};

	public static final bool keyboardSounds = new bool(EncryptedString.of("Keyboard Sounds"), true)
			.setDescription(EncryptedString.of("A creamy click every time you press a key"));

	public static final bool mouseSounds = new bool(EncryptedString.of("Mouse Sounds"), true)
			.setDescription(EncryptedString.of("A creamy click every time you press a mouse button"));

	public static final mode<Pack> keyboardPack = new mode<>(EncryptedString.of("Keyboard Pack"), Pack.CHERRY_MX_BLACK_PBT, Pack.class)
			.setDescription(EncryptedString.of("Sound set used for keyboard presses"));

	public static final mode<Pack> mousePack = new mode<>(EncryptedString.of("Mouse Pack"), Pack.CHERRY_MX_BLUE_ABS_2, Pack.class)
			.setDescription(EncryptedString.of("Sound set used for mouse clicks - any pack works"));

	public static final number volume = new number(EncryptedString.of("Volume"), 0, 100, 100, 1)
			.setDescription(EncryptedString.of("How loud the clicks are (0 = silent, 100 = full)"));

	public static final bool playInMenus = new bool(EncryptedString.of("Play In Menus"), true)
			.setDescription(EncryptedString.of("Keep clicking while typing in chat or browsing menus"));

	public CreamyKeys() {
		super(EncryptedString.of("CreamyKeys"),
				EncryptedString.of("Creamy mechanical keyboard and mouse click sounds"),
				-1,
				Category.CLIENT);

		addSettings(keyboardSounds, mouseSounds, keyboardPack, mousePack, volume, playInMenus);
		setKey(-1);
	}

	@Override
	public void onEnable() {
		eventManager.add(ButtonListener.class, this);
		eventManager.add(MouseClickListener.class, this);

		super.onEnable();
	}

	@Override
	public void onDisable() {
		eventManager.remove(ButtonListener.class, this);
		eventManager.remove(MouseClickListener.class, this);

		super.onDisable();
	}

	@Override
	public void onButtonPress(ButtonEvent event) {
		if (event.action != GLFW.GLFW_PRESS)
			return;

		// Mouse buttons also arrive here through the tick poll; they are handled by
		// MouseClickListener instead so each physical click only plays once.
		if (event.button >= 0 && event.button <= GLFW.GLFW_MOUSE_BUTTON_LAST)
			return;

		if (event.button == GLFW.GLFW_KEY_UNKNOWN)
			return;

		if (!keyboardSounds.getValue() || !allowed())
			return;

		click(keyboardPack.getMode());
	}

	@Override
	public void onMouseClick(MouseClickEvent event) {
		if (event.action != GLFW.GLFW_PRESS)
			return;

		if (!mouseSounds.getValue() || !allowed())
			return;

		click(mousePack.getMode());
	}

	private boolean allowed() {
		return volume.getValue() > 0 && (playInMenus.getValue() || mc.currentScreen == null);
	}

	private void click(Pack pack) {
		if (mc.getSoundManager() == null)
			return;

		float gain = (float) (volume.getValue() / 100.0);
		if (gain <= 0f)
			return;

		// A touch of pitch variance so rapid presses do not sound like one sample looping.
		float pitch = 0.97f + ThreadLocalRandom.current().nextFloat() * 0.06f;
		mc.getSoundManager().play(PositionedSoundInstance.ui(PACK_SOUNDS[pack.ordinal()], pitch, gain));
	}

	private static SoundEvent of(String name) {
		Identifier id = Identifier.of("system", name);
		return Registry.register(Registries.SOUND_EVENT, id, SoundEvent.of(id));
	}
}
