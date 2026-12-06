/*
 * This file is part of System Client (https://github.com/daduncs/system)
 * Website: https://download.daduncs.cloud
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

package com.vylo.client.module;

import com.vylo.client.System;
import com.vylo.client.event.events.ButtonListener;
import com.vylo.client.module.modules.client.ClickGUI;
import com.vylo.client.module.modules.client.Configs;
import com.vylo.client.module.modules.client.CreamyKeys;
import com.vylo.client.module.modules.client.Friends;
import com.vylo.client.module.modules.client.ModsMenu;
import com.vylo.client.module.modules.client.Themes;
import com.vylo.client.module.modules.cart.*;
import com.vylo.client.module.modules.crystal.*;
import com.vylo.client.module.modules.mace.*;
import com.vylo.client.module.modules.spear.*;
import com.vylo.client.module.modules.sword.*;
import com.vylo.client.module.modules.misc.*;
import com.vylo.client.module.modules.render.*;
import com.vylo.client.module.setting.Setting;
import com.vylo.client.module.setting.bind;
import com.vylo.client.utils.EncryptedString;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.screen.TitleScreen;

import org.lwjgl.glfw.GLFW;

import java.util.ArrayList;
import java.util.List;

public final class ModuleManager implements ButtonListener {
	private final List<Module> modules = new ArrayList<>();
	private boolean keybindsAdded;

	public ModuleManager() {
		addModules();
		addKeybinds();
	}

	/**
	 * Keybinds are added lazily. A module being added after the first
	 * onButtonPress turn (please report that if it happens) would otherwise
	 * be invisible to the global button hook until the game restarts.
	 */
	private void ensureKeybindsAdded() {
		if (keybindsAdded)
			return;
		keybindsAdded = true;
		addKeybinds();
	}

	public void addModules() {
		add(new ClickGUI());
		add(new Friends());
		add(new Configs());
		add(new ModsMenu());
		add(new Themes());
		add(new CreamyKeys());

		add(new AnchorMacro());
		add(new AutoCrystal());
		add(new AutoDoubleHand());
		add(new AutoInventoryTotem());
		add(new DoubleAnchor());
		add(new DtapSetup());
		add(new HoverTotem());
		add(new UtilitySwapper());
		add(new HitManager());

		add(new AutoPearlPull());
		add(new AutoXP());
		add(new CrystalOptimizer());
		add(new ElytraSwap());
		add(new FastPlace());
		add(new FireworkMacro());
		add(new KeyPearl());
		add(new NoBreakDelay());
		add(new NoJumpDelay());
		add(new AntiMiss());
		add(new PackSpoof());
		add(new PingSpoof());
		add(new Prevent());
		add(new SelfFlag());
		add(new Zoom());
		add(new NameHider());
		add(new Fly());
		add(new NoDamage());
		add(new AutoReconnect());

		add(new Freecam());
		add(new ModuleHud());
		add(new EffectsHud());
		add(new HotkeysHud());
		add(new KeystrokesHud());
		add(new InventoryHud());
		add(new NoBounce());
		add(new PlayerESP());
		add(new Esp());
		add(new HandShaders());
		add(new CustomSky());
		add(new StorageEsp());
		add(new TargetHud());
		add(new Watermark());
		add(new MusicHud());
		add(new WorldLyrics());
		add(new HitFx());
		add(new Nametags());
		add(new PopFx());

		add(new AutoMaceV1());
		add(new MaceSwap());
		add(new Grappler());
		add(new ElytraSwapV2());

		add(new AutoCart());
		add(new CrossbowCart());
		add(new InvCart());

		add(new SpearLunge());

		add(new AimAssist());
		add(new AutoJumpReset());
		add(new AutoWTap());
		add(new Sprint());
		add(new TriggerBot());
	}

	public List<Module> getEnabledModules() {
		return modules.stream()
				.filter(Module::isEnabled)
				.toList();
	}

	public List<Module> getModules() {
		return modules;
	}

	public void addKeybinds() {
		System.INSTANCE.getEventManager().add(ButtonListener.class, this);

		for (Module module : modules) {
			boolean ownsKeySetting = module.getSettings().stream().anyMatch(
					s -> s instanceof bind && ((bind) s).isModuleKey());

			// For modules that have their own key setting (Zoom, Friends,
			// self-flag, etc.), sync the global button hook to that key and
			// do not add a second "Keybind" row. Modules without a real
			// key setting keep getting the shared Keybind backup so they
			// still have a key in the GUI.
			if (ownsKeySetting) {
				bind owned = module.getSettings().stream()
						.filter(s -> s instanceof bind)
						.map(s -> (bind) s)
						.filter(bind::isModuleKey)
						.findFirst().orElse(null);
				if (owned == null)
					continue;
				owned.setHold(module.holdBind());
			} else if (module.getKey() != -1) {
				bind keybind = new bind(EncryptedString.of("Keybind"), module.getKey(), true);
				keybind.setDescription(EncryptedString.of("Key to enabled the module"));
				keybind.setHold(module.holdByDefault());
				module.addSetting(keybind);
			}
		}
	}

	public List<Module> getModulesInCategory(Category category) {
		return modules.stream()
				.filter(module -> module.getCategory() == category)
				.toList();
	}

	@SuppressWarnings("unchecked")
	public <T extends Module> T getModule(Class<T> moduleClass) {
		return (T) modules.stream()
				.filter(moduleClass::isInstance)
				.findFirst()
				.orElse(null);
	}

	public void add(Module module) {
		modules.add(module);
	}

	@Override
	public void onButtonPress(ButtonEvent event) {
		ensureKeybindsAdded();

		if (event.button >= 179 && event.button <= 183 ||
			event.button == GLFW.GLFW_KEY_UNKNOWN) {
			return;
		}

		MinecraftClient mc = MinecraftClient.getInstance();
		if (mc == null || mc.world == null || mc.player == null || mc.currentScreen instanceof TitleScreen) {
			return;
		}

		modules.forEach(module -> {
			if (module.getKey() != event.button)
				return;

			if (hold(module)) {
				// Only act on real transitions: GLFW repeats a held key, and
				// re-running onEnable (Zoom resets its scroll steps there) on
				// every repeat made holding the zoom key misbehave.
				boolean down = event.action != GLFW.GLFW_RELEASE;
				if (module.isEnabled() != down)
					module.setEnabled(down);
			} else if (event.action == GLFW.GLFW_PRESS)
				module.toggle();
		});

		// Do the same for modules that register their own button hook and
		// may not yet have the manager's keybind added (friends, creamy keys,
		// totems). Those hooks live outside the global map, so we run them
		// explicitly on every press rather than trying to mirror state here.
	}

	private static boolean hold(Module module) {
		return module.holdBind();
	}
}
