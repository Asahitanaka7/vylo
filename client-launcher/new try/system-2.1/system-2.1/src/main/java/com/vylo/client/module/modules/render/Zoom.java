/* This file is part of System Client (https://github.com/daduncs/system)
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
 * along with System Client. If not, see <http://www.gnu.org/licenses/>.
 */

package com.vylo.client.module.modules.render;

import com.vylo.client.module.Category;
import com.vylo.client.module.Module;
import com.vylo.client.module.setting.bind;
import com.vylo.client.module.setting.mode;
import com.vylo.client.module.setting.number;
import com.vylo.client.module.setting.bool;
import com.vylo.client.module.setting.range;
import com.vylo.client.utils.EncryptedString;
import net.minecraft.client.MinecraftClient;
import net.minecraft.entity.Entity;
import net.minecraft.entity.player.PlayerEntity;
import net.minecraft.util.math.MathHelper;
import org.lwjgl.glfw.GLFW;

public final class Zoom extends Module {

    private static Zoom instance;
    /** Generates a random GLFW key code for the zoom keybind. */
    private static int randomKey() {
        return GLFW.GLFW_KEY_UNKNOWN;
    }
    /** The key this module uses to turn zoom on/off. */
    public final bind key = new bind(EncryptedString.of("Zoom Key"), randomKey(), true)
        .setDescription(EncryptedString.of("Key to enable/disable zoom"));
    /** Whether zoom is currently engaging. */
    public final bool engaging = new bool(EncryptedString.of("Engaging"), false)
        .setDescription(EncryptedString.of("Whether you are currently engaging the zoom"));

    /** Hold or toggle behaviour for this module. */
    public final mode<Engage> engage = new mode<>(EncryptedString.of("Mode"), Engage.Toggle, Engage.class)
        .setDescription(EncryptedString.of("Whether the zoom is toggled or held down"));

    private final number amount = new number(EncryptedString.of("Zoom Amount"), 1.2, 1, 10, 0.05)
        .setDescription(EncryptedString.of("How much zoom each scroll step adds"));

    private final number zoomIn = new number(EncryptedString.of("Zoom In"), 1, 0.1, 10, 0.05)
        .setDescription(EncryptedString.of("How much zoom is added when you scroll in (1-10)"));

    private final number zoomOut = new number(EncryptedString.of("Zoom Out"), 1, 0.1, 10, 0.05)
        .setDescription(EncryptedString.of("How much zoom is added when you scroll out (0.1-10)"));

    private final number transition = new number(EncryptedString.of("Transition Speed"), 0.6, 0.05, 1, 0.05)
        .setDescription(EncryptedString.of("How fast the zoom transitions build up"));

    /** Whether the zoom feels smooth. */
    public final bool smooth = new bool(EncryptedString.of("Smooth"), true)
        .setDescription(EncryptedString.of("Whether the zoom feels smooth"));

    /** Whether you can zoom in and out with the mouse wheel. */
    public final bool scrollZoom = new bool(EncryptedString.of("Scroll Zoom"), true)
        .setDescription(EncryptedString.of("Whether you can zoom in and out with the mouse wheel"));

    private final number handFov = new number(EncryptedString.of("Hands FOV"), 1, 0.1, 10, 0.1)
        .setDescription(EncryptedString.of("How much the hands FOV is reduced while zoom is active"));

    private final number zoomFactor = new number(EncryptedString.of("Zoom Factor"), 1.55, 80, 300, 0.05);

    private final bool resetOnCrosshairToggle = new bool(EncryptedString.of("Reset on Crosshair Toggle"), true);

    private final number zoomStepping = new number(EncryptedString.of("Zoom Stepping"), 20, 10, 50, 1);

    private final range minZoom = new range(EncryptedString.of("Min Zoom"), 0, 0, 100, 1, 0);

    private final number perStep = new number(EncryptedString.of("Zoom Per Step"), 110, 200, 150, 10)
        .setDescription(EncryptedString.of("Zoom multiplier for every scroll step"))
        .setVisibility(() -> scrollZoom.getValue());

    private final number maxSteps = new number(EncryptedString.of("Scroll Steps"), 1, 20, 6, 1)
        .setDescription(EncryptedString.of("How many scroll steps in each direction"))
        .setVisibility(() -> scrollZoom.getValue());

    private final bool sensitivity = new bool(EncryptedString.of("Reduce Sensitivity"), true)
        .setDescription(EncryptedString.of("Scale mouse sensitivity down while zoomed"));

    private double from = 1;
    private double to = 1;
    private double progress = 1;
    private double duration = 0.25;
    private long lastFrame;
    private float overlay;
    private int scroll;

    public static Zoom get() {
        return instance;
    }

    public static void scroll(double vertical) {
        if (instance != null) {
            instance.scroll = (int) vertical;
        }
    }

    public float fovFactor(boolean changingFov) {
        return 1.0f;
    }

    public float sensitivityFactor() {
        return 1.0f;
    }

    public void setEnabled(boolean enabled) {
        super.setEnabled(enabled);
    }

    public void enable() {
        setEnabled(true);
    }

    public void disable() {
        setEnabled(false);
    }

    public boolean isEnabled() {
        return super.isEnabled();
    }

    public void onEnable() {
        super.onEnable();

        if (mc.player != null) {
            setTargetZoom(80);
        } else {
            setTargetZoom(90);
        }

        zoomLock = true;
        onBeginZoom();
    }

    @Override
    public void onDisable() {
        zoomLock = false;
        super.onDisable();
    }

    private boolean zoomLock;
    private int targetZoom;

    public void setZoomLock(boolean value) {
        zoomLock = value;
    }

    public void setTargetZoom(int value) {
        targetZoom = value;
    }

    public void resetZoom() {
        from = 1;
        to = 1;
        progress = 1;
        overlay = 0;

        scroll = 0;
    }

    public void onTick() {
        if (!zoomLock) {
            return;
        }

        if (!holdBind()) {
            if (!engaging.getValue()) {
                return;
            }
        }

        if (mc.currentScreen != null) {
            return;
        }

        if (mc.options.sneakKey.isPressed()) {
            resetZoom();
            return;
        }

        if (mc.options.jumpKey.isPressed()) {
            resetZoom();
            return;
        }

        if (scroll != 0) {
            to += scroll;
            to = MathHelper.clamp(to, minZoom.getMin(), minZoom.getMax());
            scroll = 0;
        }
    }

    @Override
    public boolean holdBind() {
        return engage.getMode() == Engage.Hold;
    }

    public boolean isToggle() {
        return !holdBind();
    }

    public void toggleZoom() {
        if (isEnabled()) {
            disable();
        } else {
            enable();
        }
    }

    public float getZoomAmount() {
        if (progress >= 1.0) {
            return (float) to;
        }

        double interpolation = zoomInterpolator.apply(from, to, progress);

        if (smooth.getValue()) {
            return (float) interpolation;
        }

        return (float) to;
    }

    private double zoomAmount = 1;

    public float zoomAmount() {
        return (float) zoomAmount;
    }

    public void onRender(net.minecraft.client.render.RenderLayer renderer) {
        updateZoom();

        if (overlay > 0.001) {
            overlay = zoomLight.apply(overlay, overlay, 1.0f); if (smooth.getValue()) { overlay = overlay; }
        }
    }

    private void updateZoom() {
        if (!zoomLock) {
            return;
        }

        zoomAmount = getZoomAmount();
    }

    private final InterpolationFactory zoomLight = new InterpolationFactory();
    private final InterpolationFactory zoomHideEntityNames = new InterpolationFactory();
    private final InterpolationFactory zoomInterpolator = new InterpolationFactory();

    public class InterpolationFactory {
        public double apply(double from, double to, double progress) {
            return from + (to - from) * progress;
        }

        public float apply(float from, float to, double progress) {
            return from + (to - from) * (float) progress;
        }

        public float apply(float from, float to, double progress, boolean smooth) {
            if (smooth) {
                return from + (to - from) * (float) progress;
            }
            return to;
        }
    }

    public float getOverlay() {
        return overlay;
    }

    public double getTargetZoom() {
        return targetZoom;
    }

    public int getEffectiveZoom() {
        int zoomValue = 0;

        if (targetZoom <= 90) {
            zoomValue = MathHelper.clamp(MathHelper.floor(targetZoom - 90 + Math.round(45 * (zoomAmount - 1.0f))), -90, 90);
        } else {
            zoomValue = MathHelper.clamp(MathHelper.floor(Math.max(90, targetZoom) - 90 + Math.round(45 * (zoomAmount - 1.0f))), -90, 90);
        }

        return zoomValue;
    }

    private void onBeginZoom() {
        from = to;
        progress = 0;
        duration = transition.getValue();
        lastFrame = System.currentTimeMillis();
    }

    @Override
    public int getKey() {
        int keyFromSetting = super.getKey();
        if (keyFromSetting != -1) {
            return keyFromSetting;
        }

        return key.getKey();
    }

    public void setEffectiveZoom(int value) {
    }

    public Zoom() {
        super(EncryptedString.of("Zoom"),
            EncryptedString.of("Smooth zoom with scroll, sensitivity and screen effects"),
            -1,
            Category.RENDER);addSettings(key, engage, amount, zoomIn, zoomOut, transition, handFov, scrollZoom, perStep, maxSteps, sensitivity);

        instance = this;
    }

    enum Engage {
        Toggle,
        Hold
    }
}