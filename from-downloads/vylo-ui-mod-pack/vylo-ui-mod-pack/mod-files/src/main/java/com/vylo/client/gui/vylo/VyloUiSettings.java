package com.vylo.client.gui.vylo;

import java.io.IOException;
import java.io.Reader;
import java.io.Writer;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Properties;

/**
 * Saves the player's theme + title layout in config/vylo-ui.properties.
 *
 * Init once at client start:
 *   VyloUiSettings.init(FabricLoader.getInstance().getConfigDir());
 *   VyloThemes.apply(VyloUiSettings.get().theme());
 */
public final class VyloUiSettings {
    private static VyloUiSettings instance = new VyloUiSettings(null);

    private final Path file;
    private String theme = "sunset";
    private VyloTitleLayout layout = VyloTitleLayout.SPLIT;

    private VyloUiSettings(Path file) {
        this.file = file;
    }

    public static VyloUiSettings init(Path configDir) {
        instance = new VyloUiSettings(configDir.resolve("vylo-ui.properties"));
        instance.load();
        return instance;
    }

    public static VyloUiSettings get() {
        return instance;
    }

    public String theme() {
        return theme;
    }

    public VyloTitleLayout layout() {
        return layout;
    }

    public void setTheme(String id) {
        this.theme = "lavender".equalsIgnoreCase(id) ? "lavender" : "sunset";
        VyloThemes.apply(this.theme);
        save();
    }

    public void setLayout(VyloTitleLayout layout) {
        this.layout = layout == null ? VyloTitleLayout.SPLIT : layout;
        save();
    }

    private void load() {
        if (file == null || !Files.exists(file)) return;
        Properties p = new Properties();
        try (Reader r = Files.newBufferedReader(file)) {
            p.load(r);
            theme = "lavender".equalsIgnoreCase(p.getProperty("theme")) ? "lavender" : "sunset";
            layout = VyloTitleLayout.byId(p.getProperty("titleLayout", "split"));
        } catch (IOException ignored) {
            // keep defaults
        }
    }

    private void save() {
        if (file == null) return;
        Properties p = new Properties();
        p.setProperty("theme", theme);
        p.setProperty("titleLayout", layout.id);
        try {
            Files.createDirectories(file.getParent());
            try (Writer w = Files.newBufferedWriter(file)) {
                p.store(w, "VYLO UI");
            }
        } catch (IOException ignored) {
            // not fatal
        }
    }
}
