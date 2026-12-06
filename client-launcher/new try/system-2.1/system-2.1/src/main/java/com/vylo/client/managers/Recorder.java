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

package com.vylo.client.managers;

import java.util.HashMap;
import java.util.Map;

public final class Recorder {

    private static final Recorder INSTANCE = new Recorder();
    private final Map<String, Integer> clickCounts = new HashMap<>();
    private final Map<String, Integer> scrollCounts = new HashMap<>();
    private long lastClickTime;
    private long lastScrollTime;

    private Recorder() {
    }

    public static Recorder getInstance() {
        return INSTANCE;
    }

    public final void recordClick(int button, int action, int modifiers, double x, double y, boolean isModifier) {
        String key = "click:" + button + ":" + action;
        clickCounts.put(key, clickCounts.getOrDefault(key, 0) + 1);
        lastClickTime = System.currentTimeMillis();
    }

    public final void recordScroll(double horizontal, double vertical) {
        String key = "scroll:" + horizontal + ":" + vertical;
        scrollCounts.put(key, scrollCounts.getOrDefault(key, 0) + 1);
        lastScrollTime = System.currentTimeMillis();
    }

    public final void recordKey(int key, int scancode, int action, int modifiers) {
        String keyStr = "key:" + key + ":" + scancode + ":" + action + ":" + modifiers;
        clickCounts.computeIfAbsent(keyStr, k -> 0);
        lastClickTime = System.currentTimeMillis();
    }

    public final void recordTickStart() {
        lastClickTime = System.currentTimeMillis();
    }

    public final void recordTickEnd() {
        lastScrollTime = System.currentTimeMillis();
    }

    public final void recordPacketReceive(Object packet) {
        // Record received packet
    }

    public final void recordPacket(Object packet) {
        // Record sent packet
    }

    public void onFlag(String message, net.minecraft.network.packet.Packet<?> current, net.minecraft.network.packet.Packet<?> last) {
        java.util.logging.Logger.getLogger("Recorder").info(message + " current=" + (current != null ? current.getClass().getSimpleName() : "null") + " last=" + (last != null ? last.getClass().getSimpleName() : "null"));
    }

    public final void recordModuleEvent(String moduleName, String eventType, String description, Map<String, Object> metadata) {
        java.util.logging.Logger.getLogger(moduleName).info(
            "Event: " + eventType + " - " + description + (metadata != null ? ": " + metadata : ""));
    }

    public final void recordModuleEvent(String moduleName, String eventType, String description) {
        recordModuleEvent(moduleName, eventType, description, null);
    }

    public final int getClickCount(int button, int action) {
        String key = "click:" + button + ":" + action;
        return clickCounts.getOrDefault(key, 0);
    }

    public final int getScrollCount(double horizontal, double vertical) {
        String key = "scroll:" + horizontal + ":" + vertical;
        return scrollCounts.getOrDefault(key, 0);
    }

    public final long getLastClickTime() {
        return lastClickTime;
    }

    public final long getLastScrollTime() {
        return lastScrollTime;
    }
}
