package com.vylo.client.gui.vylo;

import java.util.List;

/**
 * Logic for title Layout C "Tiles" (spec section 5c), with no drawing code,
 * so it works with whatever renderer the mod uses (MuonGui Rect, DrawContext, ...).
 *
 * In your title screen:
 *   - keyPressed(keyCode)        -> tiles.onKey(keyCode); if it returns OPEN, open tiles.focused()
 *   - mouseMoved(x, y)           -> tiles.hover(index under mouse)
 *   - mouseClicked on a tile i   -> if (tiles.click(i)) open tiles.focused()
 *   - render(delta)              -> tiles.tick(delta); then draw each tile at tiles.layout(...)[i]
 */
public final class TilesMenu {

    /** One tile. iconPath = file in assets/system/textures/gui/vylo/icons/. */
    public record Tile(String id, String label, String hint, String iconPath, int tint) {}

    public enum KeyResult { NONE, MOVED, OPEN }

    // GLFW key codes (same values as org.lwjgl.glfw.GLFW)
    public static final int KEY_RIGHT = 262, KEY_LEFT = 263, KEY_ENTER = 257, KEY_KP_ENTER = 335, KEY_1 = 49;

    // Sizes from the spec (px at 1920x1080 — scale with your GUI scale)
    public static final int SIDE_MARGIN = 64, BOTTOM_GAP = 104, GAP = 16, HEIGHT = 260, RADIUS = 24, LIFT = 12;
    public static final float FOCUS_WEIGHT = 1.7f;
    /** Width/lift animation speed: 300 ms ease-out feel. */
    private static final float SPEED = 1f / 0.3f;

    private final List<Tile> tiles;
    private int focus = 0;
    private final float[] grow; // 0 = normal, 1 = fully focused

    public TilesMenu(List<Tile> tiles) {
        if (tiles.isEmpty()) throw new IllegalArgumentException("need at least one tile");
        this.tiles = List.copyOf(tiles);
        this.grow = new float[tiles.size()];
        this.grow[0] = 1f;
    }

    /** The 5 default tiles, in key order 1–5. tint: 1 = brand1, 2 = brand2, 3 = brand3. */
    public static TilesMenu defaults() {
        String dir = "system:textures/gui/vylo/icons/";
        return new TilesMenu(List.of(
                new Tile("singleplayer", "Singleplayer", "Cherry Base", dir + "pickaxe.png", 1),
                new Tile("multiplayer", "Multiplayer", "3 favourites", dir + "users.png", 2),
                new Tile("mods", "Mods", "42 running", dir + "boxes.png", 3),
                new Tile("wardrobe", "Wardrobe", "Sakura cape", dir + "shirt.png", 2),
                new Tile("store", "Store", "1,240 coins", dir + "shopping_bag.png", 1)));
    }

    public List<Tile> tiles() { return tiles; }
    public int focusIndex() { return focus; }
    public Tile focused() { return tiles.get(focus); }

    /** Arrow keys move (wrap around), 1–N jump, Enter opens. */
    public KeyResult onKey(int keyCode) {
        int n = tiles.size();
        if (keyCode == KEY_RIGHT) { focus = (focus + 1) % n; return KeyResult.MOVED; }
        if (keyCode == KEY_LEFT) { focus = (focus - 1 + n) % n; return KeyResult.MOVED; }
        if (keyCode == KEY_ENTER || keyCode == KEY_KP_ENTER) return KeyResult.OPEN;
        int k = keyCode - KEY_1;
        if (k >= 0 && k < n && k < 9) { focus = k; return KeyResult.MOVED; }
        return KeyResult.NONE;
    }

    /** Mouse over tile i focuses it. */
    public void hover(int index) {
        if (index >= 0 && index < tiles.size()) focus = index;
    }

    /** Click: first click focuses, click on the focused tile returns true = open it. */
    public boolean click(int index) {
        if (index < 0 || index >= tiles.size()) return false;
        if (index == focus) return true;
        focus = index;
        return false;
    }

    /** Call every frame with seconds since last frame. */
    public void tick(float deltaSeconds) {
        float step = Math.min(1f, deltaSeconds * SPEED);
        for (int i = 0; i < grow.length; i++) {
            float target = i == focus ? 1f : 0f;
            grow[i] += (target - grow[i]) * (1f - (float) Math.pow(1f - step, 3)); // ease-out
            if (Math.abs(target - grow[i]) < 0.001f) grow[i] = target;
        }
    }

    /** 0..1 how "focused" tile i currently looks (use for size, glow, icon size, opacity). */
    public float grow(int i) { return grow[i]; }

    /**
     * Tile rectangles {x, y, width, height} for a screen of the given size.
     * Focused tile gets FOCUS_WEIGHT parts of the row, the rest 1 part each.
     */
    public int[][] layout(int screenWidth, int screenHeight) {
        int n = tiles.size();
        int rowWidth = screenWidth - SIDE_MARGIN * 2 - GAP * (n - 1);
        float totalWeight = 0f;
        float[] w = new float[n];
        for (int i = 0; i < n; i++) { w[i] = 1f + (FOCUS_WEIGHT - 1f) * grow[i]; totalWeight += w[i]; }
        int[][] out = new int[n][4];
        float x = SIDE_MARGIN;
        int baseY = screenHeight - BOTTOM_GAP - HEIGHT;
        for (int i = 0; i < n; i++) {
            int width = Math.round(rowWidth * w[i] / totalWeight);
            out[i][0] = Math.round(x);
            out[i][1] = baseY - Math.round(LIFT * grow[i]);
            out[i][2] = width;
            out[i][3] = HEIGHT;
            x += width + GAP;
        }
        return out;
    }

    /** Which tile is under the mouse, or -1. */
    public int indexAt(double mouseX, double mouseY, int screenWidth, int screenHeight) {
        int[][] r = layout(screenWidth, screenHeight);
        for (int i = 0; i < r.length; i++) {
            if (mouseX >= r[i][0] && mouseX < r[i][0] + r[i][2] && mouseY >= r[i][1] && mouseY < r[i][1] + r[i][3]) return i;
        }
        return -1;
    }

    /** Eyebrow text above the detail block, e.g. "03 / 05 · MODS". */
    public String eyebrow() {
        return String.format("%02d / %02d · %s", focus + 1, tiles.size(), focused().label().toUpperCase());
    }
}
