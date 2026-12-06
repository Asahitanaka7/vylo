package net.fabricmc.fabric.impl.renderer;

import net.fabricmc.fabric.api.renderer.v1.Renderer;

public final class RendererManager {
    private static Renderer activeRenderer;

    public static Renderer getRenderer() {
        if (activeRenderer == null) {
            throw new UnsupportedOperationException("Attempted to retrieve active rendering plug-in before one was registered.");
        }
        return activeRenderer;
    }

    public static void registerRenderer(Renderer renderer) { activeRenderer = renderer; }
}
