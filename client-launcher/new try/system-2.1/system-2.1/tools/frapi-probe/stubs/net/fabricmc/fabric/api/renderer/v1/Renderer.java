package net.fabricmc.fabric.api.renderer.v1;

import net.fabricmc.fabric.impl.renderer.RendererManager;

public interface Renderer {
    static Renderer get() { return RendererManager.getRenderer(); }
    static void register(Renderer renderer) { RendererManager.registerRenderer(renderer); }
}
