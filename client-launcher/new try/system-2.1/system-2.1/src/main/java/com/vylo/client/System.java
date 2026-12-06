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

package com.vylo.client;

import com.vylo.client.event.EventManager;
import com.vylo.client.gui.ClickGui;
import com.vylo.client.gui.VYLOGui;
import com.vylo.client.utils.Sounds;
import com.vylo.client.managers.AccentManager;
import com.vylo.client.managers.ConfigManager;
import com.vylo.client.managers.FriendManager;
import com.vylo.client.managers.LyricsManager;
import com.vylo.client.managers.MediaManager;
import com.vylo.client.managers.ProfileManager;
import com.vylo.client.managers.Recorder;
import com.vylo.client.module.ModuleManager;
import com.vylo.client.utils.rotation.RotatorManager;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.screen.Screen;

import java.io.File;
import java.io.IOException;
import java.net.*;

@SuppressWarnings("all")
public final class System {
	public RotatorManager rotatorManager;
	public ProfileManager profileManager;
	public ConfigManager configManager;
	public ModuleManager moduleManager;
	public EventManager eventManager;
	public FriendManager friendManager;
	public AccentManager accentManager;
	public MediaManager mediaManager;
	public LyricsManager lyricsManager;
	public final Recorder recorder;
	public static MinecraftClient mc;
	public String version = " v4.0.1";
	public static boolean BETA;
	public static System INSTANCE;
	public boolean guiInitialized;
	public ClickGui clickGui;
	public VYLOGui vyloGui;
	public com.vylo.client.argonsui.ClickGui argonGui;
	private com.vylo.client.gui.muon.MuonGui muonGui;
	public Screen previousScreen = null;
	public long lastModified;
	public File systemJar;

	public System() throws InterruptedException, IOException {
		INSTANCE = this;
		Sounds.init();
		this.eventManager = new EventManager();
		this.eventManager.add(com.vylo.client.event.events.TickListener.class, com.vylo.client.managers.SlotManager.INSTANCE);
		this.recorder = Recorder.getInstance();
		this.moduleManager = new ModuleManager();
		this.rotatorManager = new RotatorManager();
		this.profileManager = new ProfileManager();
		this.configManager = new ConfigManager(profileManager.getProfileFolderPath());
		this.friendManager = new FriendManager();
		this.accentManager = new AccentManager();
		this.mediaManager = new MediaManager();
		this.lyricsManager = new LyricsManager();
		this.clickGui = new ClickGui();
		this.vyloGui = new VYLOGui();
		this.argonGui = new com.vylo.client.argonsui.ClickGui();
		this.accentManager.scan();
		mc = MinecraftClient.getInstance();
		this.guiInitialized = false;

		this.configManager.init();
		com.vylo.client.module.modules.client.Themes.restore();
		this.setLastModified();
	}

	public ProfileManager getProfileManager() {
		return profileManager;
	}

	public ConfigManager getConfigManager() {
		return configManager;
	}

	public ModuleManager getModuleManager() {
		return moduleManager;
	}

	public AccentManager getAccentManager() {
		return accentManager;
	}

	public MediaManager getMediaManager() {
		return mediaManager;
	}

	public LyricsManager getLyricsManager() {
		return lyricsManager;
	}

	public FriendManager getFriendManager() {
		return friendManager;
	}

	public EventManager getEventManager() {
		return eventManager;
	}

	public Recorder getRecorder() {
		return recorder;
	}

	public ClickGui getClickGui() {
		return clickGui;
	}

	public void resetModifiedDate() {
		this.systemJar.setLastModified(lastModified);
	}

	public String getVersion() {
		return version;
	}

	public void setLastModified() {
		try {
			this.systemJar = new File(System.class.getProtectionDomain().getCodeSource().getLocation().toURI());
			this.lastModified = systemJar.lastModified();
		} catch (URISyntaxException ignored) {}
	}

	public com.vylo.client.gui.muon.MuonGui muonGui() {
		if (muonGui == null)
			muonGui = new com.vylo.client.gui.muon.MuonGui();

		return muonGui;
	}
}
