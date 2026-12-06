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

package com.vylo.client.mixin;

import com.vylo.client.gui.sodium.VideoSettingsOverride;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.screen.Screen;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.ModifyVariable;

/**
 * Makes Minecraft's "Video Settings" button open VYLO's themed screen.
 *
 * <p>The requested screen is swapped before it is ever shown, so neither the
 * vanilla screen nor Sodium's replacement is initialised. When Sodium is not
 * installed (or its config is not ready) the original screen opens unchanged.</p>
 */
@Mixin(MinecraftClient.class)
public class VideoSettingsScreenMixin {

	@ModifyVariable(method = "setScreen", at = @At("HEAD"), argsOnly = true)
	private Screen vylo$themeVideoSettings(Screen screen) {
		return VideoSettingsOverride.swap((MinecraftClient) (Object) this, screen);
	}
}
