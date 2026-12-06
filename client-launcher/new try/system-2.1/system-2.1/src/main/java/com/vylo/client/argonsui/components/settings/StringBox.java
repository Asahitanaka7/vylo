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

package com.vylo.client.argonsui.components.settings;

import com.vylo.client.System;
import com.vylo.client.argonsui.components.ModuleButton;
import com.vylo.client.gui.Theme;
import com.vylo.client.module.setting.Setting;
import com.vylo.client.module.setting.string;
import com.vylo.client.render.Render2D;
import com.vylo.client.utils.*;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.input.CharInput;
import net.minecraft.client.input.KeyInput;
import net.minecraft.text.Text;
import org.lwjgl.glfw.GLFW;

import java.awt.*;

public final class StringBox extends RenderableSetting {
    private final string setting;
    private Color currentAlpha;

    public StringBox(ModuleButton parent, Setting<?> setting, int offset) {
        super(parent, setting, offset);
        this.setting = (string) setting;
    }

    @Override
    public void render(DrawContext context, int mouseX, int mouseY, float delta) {
        super.render(context, mouseX, mouseY, delta);

        TextRenderer.drawString(setting.getName() + ": " + (setting.getValue().length() <= 9 ? setting.getValue() : (setting.getValue().substring(0, 9) + "...")), context, parentX() + 9 ,(parentY() + parentOffset() + offset) + 9, new Color(245, 245, 245, 255).getRGB());

        if (!parent.parent.dragging) {
            int toHoverAlpha = isHovered(mouseX, mouseY) ? 15 : 0;

            if (currentAlpha == null)
                currentAlpha = new Color(255, 255, 255, toHoverAlpha);
            else currentAlpha = new Color(255, 255, 255, currentAlpha.getAlpha());

            if (currentAlpha.getAlpha() != toHoverAlpha)
                currentAlpha = ColorUtils.smoothAlphaTransition(0.05F, toHoverAlpha, currentAlpha);

            context.fill(parentX(), parentY() + parentOffset() + offset, parentX() + parentWidth(), parentY() + parentOffset() + offset + parentHeight(), currentAlpha.getRGB());
        }
    }

    @Override
    public void mouseClicked(double mouseX, double mouseY, int button) {
        if(isHovered(mouseX, mouseY) && button == GLFW.GLFW_MOUSE_BUTTON_LEFT) {
            mc.setScreen(new Screen(Text.empty()) {
                private String content = setting.getValue();

                @Override
                public void render(DrawContext context, int mouseX, int mouseY, float delta) {
                    RenderUtils.unscaledProjection(context);
                    mouseX *= (int) MinecraftClient.getInstance().getWindow().getScaleFactor();
                    mouseY *= (int) MinecraftClient.getInstance().getWindow().getScaleFactor();
                    super.render(context, mouseX, mouseY, delta);

                    context.fill(0, 0, mc.getWindow().getWidth(), mc.getWindow().getHeight(), new Color(0, 0, 0, 0).getRGB());

                    int screenMidX = mc.getWindow().getWidth() / 2;
                    int screenMidY = mc.getWindow().getHeight() / 2;

                    int contentWidth = Math.max(TextRenderer.getWidth(content), 600);
                    int width = contentWidth + 30;

                    int startX = screenMidX - (width / 2);
                    int startY = screenMidY - 30;

                    Render2D.drawGlassRoundRect(context, startX, startY, width, 60, 12, Theme.SHEEN,
                            Theme.BLUR, Theme.surface, 1f);
                    TextRenderer.drawCenteredString(setting.getName(), context, screenMidX, startY + 10, Theme.text);
                    Render2D.drawRoundRect(context, startX + 10, screenMidY + 5, width - 20, 20, 7, Theme.field);
                    Render2D.drawRoundOutline(context, startX + 10, screenMidY + 5, width - 20, 20, 7, 1, Theme.border);

                    TextRenderer.drawString(content, context, startX + 15, screenMidY + 8, Theme.text);
                    Render2D.drawGradientRect(context, startX + 10, screenMidY + 26, width - 20, 1, 0,
                            Theme.accent, Theme.accentSecondary);

                    RenderUtils.scaledProjection(context);
                }

                @Override
                public boolean keyPressed(KeyInput keyInput) {
                    int keyCode = keyInput.key();
                    int modifiers = keyInput.modifiers();

                    if(keyCode == GLFW.GLFW_KEY_ESCAPE) {
                        setting.setValue(content.strip());
                        mc.setScreen(System.INSTANCE.argonGui);
                        return true;
                    }

                    if(isPasteShortcut(keyInput)) {
                        content += mc.keyboard.getClipboard();
                        return true;
                    }

                    if(isCopyShortcut(keyInput)) {
                        mc.keyboard.setClipboard(content);
                        return true;
                    }

                    if(keyCode == GLFW.GLFW_KEY_BACKSPACE) {
                        if(!content.isEmpty()) {
                            content = content.substring(0, content.length() - 1);
                        }
                        return true;
                    }

                    return super.keyPressed(keyInput);
                }

                public void renderBackground(DrawContext context, int mouseX, int mouseY, float delta) {
                }

                @Override
                public boolean charTyped(CharInput charInput) {
                    if (!charInput.isValidChar()) {
                        return super.charTyped(charInput);
                    }

                    content += charInput.asString();
                    return true;
                }

                @Override
                public boolean shouldCloseOnEsc() {
                    return false;
                }

                private boolean isCopyShortcut(KeyInput keyInput) {
                    return keyInput.key() == GLFW.GLFW_KEY_C && (keyInput.modifiers() & GLFW.GLFW_MOD_CONTROL) != 0;
                }

                private boolean isPasteShortcut(KeyInput keyInput) {
                    return keyInput.key() == GLFW.GLFW_KEY_V && (keyInput.modifiers() & GLFW.GLFW_MOD_CONTROL) != 0;
                }
            });
        }
        super.mouseClicked(mouseX, mouseY, button);
    }

}
