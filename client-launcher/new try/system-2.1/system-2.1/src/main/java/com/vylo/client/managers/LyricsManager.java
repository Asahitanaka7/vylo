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

import com.vylo.client.System;
import com.vylo.client.event.events.GameRenderListener;
import com.vylo.client.font.Fonts;
import com.vylo.client.font.WorldFont;
import com.vylo.client.gui.Theme;
import com.vylo.client.module.Category;
import com.vylo.client.module.Module;
import com.vylo.client.module.setting.bool;
import com.vylo.client.module.setting.number;
import com.vylo.client.module.setting.mode;
import com.vylo.client.utils.EncryptedString;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;

public final class LyricsManager extends Module {

    private static final int WORDS = 3;
    private static final int ROWS = 3;
    private static final double AHEAD = 2.6;
    private static final double SIDE = 1.15;
    private static final double STEP = 0.34;
    private static final float SCALE = 0.008f;
    private static final float GLOW = 9f;
    private static final float TILT = 14f;

    private final bool artColours = new bool(EncryptedString.of("Art Colors"), false);
    private final number flow = new number(EncryptedString.of("Gradient Speed"), 0, 10, 4, 0.5);
    private final number spawn = new number(EncryptedString.of("Spawn Delay"), 100, 1200, 420, 10);
    private final number lifetime = new number(EncryptedString.of("Lifetime"), 800, 6000, 2400, 100);

    private final List<String> queue = new ArrayList<>();
    private final Random random = new Random();
    private int lastLine = Integer.MIN_VALUE;
    private long lastSpawn;
    private int seat;
    private int hot;
    private int cold;

    public LyricsManager() {
        super(EncryptedString.of("LyricsManager"),
            EncryptedString.of("Manages lyrics rendering"),
            -1,
            Category.RENDER);
    }

    public void follow(java.lang.Object track) {
        // Follow the current track
    }

    public Line showing(long elapsed) {
        if (queue.isEmpty()) {
            return null;
        }
        return new Line((String) queue.get(0), (int) elapsed);
    }

    public int getHot() {
        return hot;
    }

    public int getCold() {
        return cold;
    }

    public void setAccentColors(int hot, int cold) {
        this.hot = hot;
        this.cold = cold;
    }

    public static class Line {
        private final String text;
        private final int time;

        public Line(String text, int time) {
            this.text = text;
            this.time = time;
        }

        public String text() {
            return text;
        }

        public int time() {
            return time;
        }
    }
}
