package com.vylo.client.gui.vylo;

/** The three title screen layouts. Saved in VyloUiSettings. */
public enum VyloTitleLayout {
    /** Layout A — content left, news right (default). Spec section 5. */
    SPLIT("split", "Split"),
    /** Layout B — logo and buttons in the middle, dock at the bottom. Spec section 5b. */
    CENTERED("centered", "Centered"),
    /** Layout C — console style row of 5 big tiles, keyboard first. Spec section 5c. */
    TILES("tiles", "Tiles");

    public final String id;
    public final String displayName;

    VyloTitleLayout(String id, String displayName) {
        this.id = id;
        this.displayName = displayName;
    }

    public static VyloTitleLayout byId(String id) {
        for (VyloTitleLayout l : values()) if (l.id.equalsIgnoreCase(id)) return l;
        return SPLIT;
    }

    public VyloTitleLayout next() {
        return values()[(ordinal() + 1) % values().length];
    }
}
