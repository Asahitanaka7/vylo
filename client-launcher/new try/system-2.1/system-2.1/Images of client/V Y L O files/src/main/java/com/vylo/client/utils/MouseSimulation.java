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

package com.vylo.client.utils;

import com.vylo.client.event.EventManager;
import com.vylo.client.event.events.ButtonListener;
import org.lwjgl.glfw.GLFW;

import java.util.HashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import static com.vylo.client.System.mc;


public final class MouseSimulation {
	public static HashMap<Integer, Boolean> mouseButtons = new HashMap<>();
	public static ExecutorService clickExecutor = Executors.newFixedThreadPool(100);

	public static boolean isMouseButtonPressed(int keyCode) {
		Boolean key = mouseButtons.get(keyCode);
		return key != null ? key : false;
	}

	public static void mousePress(int keyCode) {
		mouseButtons.put(keyCode, true);
		com.vylo.client.managers.Recorder tm = com.vylo.client.managers.Recorder.getInstance();
		if (tm != null && mc.getWindow() != null) {
			double x = mc.mouse != null ? mc.mouse.getX() : 0;
			double y = mc.mouse != null ? mc.mouse.getY() : 0;
			tm.recordClick(keyCode, GLFW.GLFW_PRESS, 0, x, y, true);
		}
		EventManager.fire(new ButtonListener.ButtonEvent(keyCode, mc.getWindow().getHandle(), GLFW.GLFW_PRESS));
	}

	public static void mouseRelease(int keyCode) {
		mouseButtons.put(keyCode, false);
		com.vylo.client.managers.Recorder tm = com.vylo.client.managers.Recorder.getInstance();
		if (tm != null && mc.getWindow() != null) {
			double x = mc.mouse != null ? mc.mouse.getX() : 0;
			double y = mc.mouse != null ? mc.mouse.getY() : 0;
			tm.recordClick(keyCode, GLFW.GLFW_RELEASE, 0, x, y, true);
		}
		EventManager.fire(new ButtonListener.ButtonEvent(keyCode, mc.getWindow().getHandle(), GLFW.GLFW_RELEASE));
	}

	public static void mouseClick(int keyCode, int millis) {
		clickExecutor.submit(() -> {
			try {
				MouseSimulation.mousePress(keyCode);
				Thread.sleep(millis);
				MouseSimulation.mouseRelease(keyCode);
			} catch (InterruptedException ignored) {

			}
		});
	}

	public static void mouseClick(int keyCode) {
		mouseClick(keyCode, 35);
	}
}
