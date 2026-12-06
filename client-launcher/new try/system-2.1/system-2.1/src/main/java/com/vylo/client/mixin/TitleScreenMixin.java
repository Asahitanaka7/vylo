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

import com.vylo.client.gui.modmenu.ModsTitleButton;
import net.minecraft.client.gui.Click;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.screen.TitleScreen;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

/**
 * Adds the client's "Mods" button to the vanilla title screen, between the
 * Realms row and the Options row.
 */
@Mixin(TitleScreen.class)
public class TitleScreenMixin {

	@Inject(method = "init", at = @At("TAIL"))
	private void vylo$layoutModsButton(CallbackInfo ci) {
		ModsTitleButton.layout((Screen) (Object) this);
	}

	@Inject(method = "render", at = @At("TAIL"))
	private void vylo$renderModsButton(DrawContext context, int mouseX, int mouseY, float delta, CallbackInfo ci) {
		ModsTitleButton.render((Screen) (Object) this, context, mouseX, mouseY);
	}

	@Inject(method = "mouseClicked", at = @At("HEAD"), cancellable = true)
	private void vylo$clickModsButton(Click click, boolean doubled, CallbackInfoReturnable<Boolean> cir) {
		if (ModsTitleButton.click((Screen) (Object) this, click))
			cir.setReturnValue(true);
	}
}
