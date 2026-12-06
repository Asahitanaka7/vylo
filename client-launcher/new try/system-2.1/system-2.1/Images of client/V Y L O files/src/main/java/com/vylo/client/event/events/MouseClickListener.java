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

package com.vylo.client.event.events;

import com.vylo.client.event.Event;
import com.vylo.client.event.Listener;

import java.util.ArrayList;

public interface MouseClickListener extends Listener {
    void onMouseClick(MouseClickEvent event);

    class MouseClickEvent extends Event<MouseClickListener> {
        public int button, action;
        public long window;

        public MouseClickEvent(int button, long window, int action) {
            this.button = button;
            this.window = window;
            this.action = action;
        }

        @Override
        public void fire(ArrayList<MouseClickListener> listeners) {
            listeners.forEach(e -> e.onMouseClick(this));
        }

        @Override
        public Class<MouseClickListener> getListenerType() {
            return MouseClickListener.class;
        }
    }
}
