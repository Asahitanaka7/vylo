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
 *
 * -----------------------------------------------------------------------------
 * VYLO-styled Video Settings screen for every mod that exposes Sodium's public
 * config model (Sodium, Sodium Extra, Dynamic Lights, More Culling, Iris ...).
 * The option tree is read from Sodium; every pixel is drawn with VYLO's
 * Render2D / TextRenderer / Theme / Sounds, so the screen inherits the client's
 * active theme, accent picker, rounded-corner setting and UI sounds.
 *
 * The first sidebar entry is the client itself: its Interface and Theme pages
 * edit the same Setting objects the ClickGUI edits, so a change made here is
 * live everywhere and a change made there shows up here.
 * -----------------------------------------------------------------------------
 */

package com.vylo.client.gui.sodium;

import com.vylo.client.System;
import com.vylo.client.gui.Anim;
import com.vylo.client.gui.Sprite;
import com.vylo.client.gui.Theme;
import com.vylo.client.gui.modmenu.ModCatalog;
import com.vylo.client.gui.modmenu.ModIcons;
import com.vylo.client.gui.modmenu.ModInfo;
import com.vylo.client.module.modules.client.ClickGUI;
import com.vylo.client.module.modules.client.Themes;
import com.vylo.client.module.setting.Setting;
import com.vylo.client.module.setting.bool;
import com.vylo.client.module.setting.mode;
import com.vylo.client.module.setting.number;
import com.vylo.client.render.Draw;
import com.vylo.client.render.Render2D;
import com.vylo.client.utils.Sounds;
import com.vylo.client.utils.TextRenderer;
import net.caffeinemc.mods.sodium.client.config.structure.BooleanOption;
import net.caffeinemc.mods.sodium.client.config.structure.EnumOption;
import net.caffeinemc.mods.sodium.client.config.structure.ExternalButtonOption;
import net.caffeinemc.mods.sodium.client.config.structure.ExternalPage;
import net.caffeinemc.mods.sodium.client.config.structure.IntegerOption;
import net.caffeinemc.mods.sodium.client.config.structure.ModOptions;
import net.caffeinemc.mods.sodium.client.config.structure.Option;
import net.caffeinemc.mods.sodium.client.config.structure.OptionGroup;
import net.caffeinemc.mods.sodium.client.config.structure.Page;
import net.caffeinemc.mods.sodium.client.config.structure.StatefulOption;
import net.minecraft.client.gui.Click;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.input.KeyInput;
import net.minecraft.text.Text;
import net.minecraft.util.Identifier;
import org.lwjgl.glfw.GLFW;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * VYLO's video settings screen.
 *
 * <p>Left: the client itself, then every mod that registered a Sodium config
 * page, with its icon and version. Right: the selected entry's pages as tabs,
 * then that page's groups and options as glass rows with VYLO controls (toggle
 * pills, sliders, value steppers). Undo / Apply / Done match Sodium's own screen
 * semantics; the client's own settings apply immediately.</p>
 */
public final class VideoSettingsScreen extends Screen {

	// ------------------------------------------------------------------ layout
	private static final int BASE_W = 1000;
	private static final int BASE_H = 660;

	private static final int PAD = 14;
	private static final int HEADER = 46;
	private static final int SIDEBAR_W = 236;
	// Row rhythm matches com.vylo.client.gui.Row (HEIGHT = 26) so the list reads
	// exactly like the settings panel your client opens on right-click.
	private static final int ROW_H = 26;
	private static final int GROUP_H = 26;
	private static final int TAB_H = 24;
	private static final int FOOTER_H = 28;
	private static final int SIDE_ROW = 38;
	private static final int ICON = 22;
	private static final int DETAIL_ICON = 26;
	/** Horizontal room kept free on the right of a row label for its control. */
	private static final int LABEL_ROOM = 130;

	/** Sidebar id of the client's own entry. */
	private static final String CLIENT_ID = "vylo-client";
	private static final String CLIENT_NAME = "VYLO";

	private enum Kind {
		GROUP, OPTION
	}

	private enum RowKind {
		TOGGLE, SLIDER, CYCLE, BUTTON
	}

	/** One laid-out line inside the scrollable option column. */
	private record Row(Kind kind, String label, Text tooltip, Option option, Setting<?> setting,
					   RowKind control, int y, int h) {
	}

	/** A titled block of client settings on one of the client's pages. */
	private record Group(String name, List<Setting<?>> settings) {
	}

	/**
	 * Per-row animation state, mirroring {@code com.vylo.client.gui.Row}: the
	 * hover glow fades, toggle dots pop, sliders glide and mode dots re-pop when
	 * the value changes. Keyed by the live option/setting instance.
	 */
	private static final class Control {
		final Anim hover = new Anim(0f, 12f, 16f);
		final Anim on = new Anim(0f, 14f);
		final Anim knob = new Anim(0f, 14f);
		final Anim grab = new Anim(0f, 10f);
		final Anim dot = new Anim(1f, 6f);
		Integer modeIndex;
		boolean primed;
		boolean primedKnob;
	}

	private final Screen parent;
	private final List<ModOptions> mods;
	private final List<Row> rows = new ArrayList<>();
	private final Map<String, ModInfo> catalog = new HashMap<>();

	private ModOptions selected;
	private int pageIndex;
	private float scroll;
	private float appear;
	private float sideScroll;
	private float sideScrollTarget;
	private long lastFrame = java.lang.System.nanoTime();
	private String hoveredOption;
	private String hoveredModId;
	private boolean footerHovered;
	private boolean uiHovered;

	/** The client's own settings entry is selected instead of a Sodium mod. */
	private boolean clientSelected;
	private int clientPage;
	private boolean clientDirty;

	// drag state for sliders
	private IntegerOption dragging;
	private number draggingNumber;
	private int dragX;
	private int dragW;
	/** Width of the value column shared by every slider on the current page. */
	private int valueColumn = 40;
	/**
	 * Panel scale frozen while the Gui Size slider is dragged. Without it the
	 * panel would grow under the cursor as the value changes, which moves the
	 * track away from the pointer mid-drag.
	 */
	private float dragScale = -1f;
	/** The client's animated category sprite, played when VYLO is selected. */
	private final Sprite clientIcon = new Sprite("client");
	/** Animation state for every option currently on screen. */
	private final Map<Object, Control> controls = new java.util.IdentityHashMap<>();
	private String layoutKey;
	private String valueKey;

	public VideoSettingsScreen(Screen parent, String configId) {
		super(Text.literal("Video Settings"));
		this.parent = parent;
		this.mods = SodiumConfigAccess.mods();
		this.selected = SodiumConfigAccess.findMod(configId);
		if (this.selected == null && !mods.isEmpty())
			this.selected = mods.getFirst();
		for (ModInfo info : ModCatalog.mods())
			catalog.put(info.id(), info);
	}

	// ------------------------------------------------------------------ panel

	private float guiScale() {
		if (dragScale > 0f)
			return dragScale;

		float requested = ClickGUI.guiSize.getValueFloat() / 100f;
		float fit = Math.min((width - 32f) / BASE_W, (height - 32f) / BASE_H);
		return Math.max(0.1f, Math.min(requested, fit));
	}

	private int panelW() {
		return Math.max(1, Math.round(BASE_W * guiScale()));
	}

	private int panelH() {
		return Math.max(1, Math.round(BASE_H * guiScale()));
	}

	private int panelX() {
		return (width - panelW()) / 2;
	}

	private int panelY() {
		return (height - panelH()) / 2;
	}

	private int sideX() {
		return panelX() + PAD;
	}

	private int sideY() {
		return panelY() + HEADER + PAD;
	}

	private int sideH() {
		return panelH() - HEADER - PAD * 2 - FOOTER_H - 6;
	}

	private int contentX() {
		return sideX() + SIDEBAR_W + PAD;
	}

	private int contentW() {
		return panelX() + panelW() - PAD - contentX();
	}

	private int tabsY() {
		return sideY();
	}

	private int listTop() {
		return tabsY() + TAB_H + 6;
	}

	private int listBottom() {
		return panelY() + panelH() - PAD - FOOTER_H - 6;
	}

	private int footerY() {
		return panelY() + panelH() - PAD - FOOTER_H;
	}

	private int doneX() {
		return panelX() + panelW() - PAD - 84;
	}

	private int applyX() {
		return doneX() - 84 - 8;
	}

	private int undoX() {
		return applyX() - 84 - 8;
	}

	// ------------------------------------------------------------------- pages

	private List<Page> pages() {
		if (clientSelected || selected == null)
			return List.of();
		try {
			List<Page> pages = selected.pages();
			return pages == null ? List.of() : pages;
		} catch (Throwable throwable) {
			return List.of();
		}
	}

	private Page page() {
		List<Page> pages = pages();
		if (pages.isEmpty())
			return null;
		return pages.get(Math.max(0, Math.min(pages.size() - 1, pageIndex)));
	}

	/** Tab captions for whichever entry is selected. */
	private List<String> tabLabels() {
		if (clientSelected)
			return List.of("Interface", "Theme");

		List<String> labels = new ArrayList<>();
		for (Page page : pages())
			labels.add(trim(plain(page.name()), 180, true));
		return labels;
	}

	private int tabIndex() {
		return clientSelected ? clientPage : pageIndex;
	}

	private void selectTab(int index) {
		if (clientSelected) {
			if (index == clientPage)
				return;
			clientPage = index;
			scroll = 0f;
			controls.clear();
			Sounds.play(Sounds.CLICK);
			return;
		}
		if (index == pageIndex)
			return;
		pageIndex = index;
		scroll = 0f;
		controls.clear();
		Sounds.play(Sounds.CLICK);
	}

	// ------------------------------------------------------------ client entry

	private static String clientVersion() {
		try {
			return System.INSTANCE.version.trim();
		} catch (Throwable throwable) {
			return "";
		}
	}

	private int modCount() {
		return mods.size() + 1;
	}

	private ModOptions modAt(int index) {
		return index <= 0 || index > mods.size() ? null : mods.get(index - 1);
	}

	/**
	 * The client's own settings, grouped exactly like the ClickGUI shows them.
	 * These are the live Setting instances, never copies.
	 */
	private List<Group> clientGroups() {
		if (clientPage == 1)
			return List.of(
					new Group("Theme", List.<Setting<?>>of(Themes.theme, Themes.effects, Themes.glowEnabled)),
					new Group("Glass", List.<Setting<?>>of(Themes.hudGlass, Themes.sidebarGlass, Themes.sliderGradient)));

		return List.of(
				new Group("Interface", List.<Setting<?>>of(ClickGUI.ui, ClickGUI.guiSize)),
				new Group("Sound", List.<Setting<?>>of(ClickGUI.openCloseSounds, ClickGUI.uiSounds)),
				new Group("Rendering", List.<Setting<?>>of(ClickGUI.modern, ClickGUI.animatedIcons, ClickGUI.randomisedTiming)));
	}

	private static RowKind clientKind(Setting<?> setting) {
		if (setting instanceof bool)
			return RowKind.TOGGLE;
		if (setting instanceof number)
			return RowKind.SLIDER;
		if (setting instanceof mode<?>)
			return RowKind.CYCLE;
		return null;
	}

	private static Text describe(Setting<?> setting) {
		CharSequence description = setting.getDescription();
		if (description != null && !description.toString().isBlank())
			return Text.literal(description.toString());

		// Identity checks pick the same live instances the ClickGUI edits, so the
		// footer explains every row without depending on obfuscated names.
		if (setting == ClickGUI.ui)
			return Text.literal("ClickGUI layout that opens with the client key");
		if (setting == ClickGUI.guiSize)
			return Text.literal("Scale of every client menu and HUD element");
		if (setting == ClickGUI.openCloseSounds)
			return Text.literal("Sound when a client screen opens or closes");
		if (setting == ClickGUI.uiSounds)
			return Text.literal("Click, hover and toggle sounds across the client");
		if (setting == ClickGUI.animatedIcons)
			return Text.literal("Animate client icons when they appear");
		if (setting == Themes.theme)
			return Text.literal("Client colour theme, applied instantly");
		if (setting == Themes.effects)
			return Text.literal("Blurred glass panels behind client menus");
		if (setting == Themes.glowEnabled)
			return Text.literal("Highlight glow on glass surfaces");
		if (setting == Themes.hudGlass)
			return Text.literal("Glass background on HUD modules");
		if (setting == Themes.sidebarGlass)
			return Text.literal("Glass background on the ClickGUI sidebar");
		if (setting == Themes.sliderGradient)
			return Text.literal("Gradient fill on sliders");

		return Text.literal(setting.getName().toString());
	}

	/** True when a client setting no longer matches the value it was loaded with. */
	private static boolean clientChanged(Setting<?> setting) {
		if (setting instanceof bool value)
			return value.getValue() != value.getOriginalValue();
		if (setting instanceof number value)
			return Math.abs(value.getValue() - value.getOriginalValue()) > 1e-6;
		if (setting instanceof mode<?> value)
			return value.getModeIndex() != value.getOriginalValue();
		return false;
	}

	// ----------------------------------------------------------------- layout

	private void rebuildRows() {
		rows.clear();

		if (clientSelected)
			buildClientRows();
		else
			buildModRows();

		// Value widths only change with the page or the scale, never with the
		// scroll offset, so scrolling does not re-measure every Sodium option.
		String key = valueColumnKey();
		if (!key.equals(valueKey)) {
			valueKey = key;
			recomputeValueColumn();
		}
	}

	/** Rebuilds the row list only when something that affects layout changed. */
	private void ensureLayout() {
		String key = layoutKey();
		if (key.equals(layoutKey))
			return;
		layoutKey = key;
		rebuildRows();
	}

	private String pageKey() {
		return (clientSelected ? "client:" + clientPage
				: "mod:" + (selected == null ? "" : selected.configId()) + ":" + pageIndex)
				+ "|" + Math.round(guiScale() * 1000f) + "|" + contentW() + "|" + ClickGUI.modern.getValue();
	}

	private String layoutKey() {
		return pageKey() + "|" + Math.round(scroll);
	}

	private String valueColumnKey() {
		return pageKey();
	}

	/**
	 * Every slider on a page shares one value column, so all tracks end on the
	 * same vertical line and every value is right-aligned in it. No value can
	 * ever run past the row, whatever Sodium calls it.
	 */
	private void recomputeValueColumn() {
		int widest = 0;
		for (Row row : rows) {
			if (row.control() != RowKind.SLIDER)
				continue;
			try {
				if (row.option() != null) {
					IntegerOption option = (IntegerOption) row.option();
					widest = Math.max(widest, valueReserve(option));

					Integer current = option.getValidatedValue();
					if (current != null)
						widest = Math.max(widest, valueWidth(valueText(option, current)));
				} else if (row.setting() instanceof number setting) {
					widest = Math.max(widest, numberReserve(setting));
					widest = Math.max(widest,
							valueWidth(formatNumber(setting.getValue(), setting.getIncrement())));
				}
			} catch (Throwable ignored) {
				// A third-party option that cannot report its value simply does not
				// widen the column.
			}
		}
		valueColumn = Math.max(30, Math.min(140, widest));
	}

	/** Lays out the selected Sodium mod's current page. */
	private void buildModRows() {
		Page page = page();
		if (page == null)
			return;

		int y = Math.round(listTop() - scroll);
		List<OptionGroup> groups;
		try {
			groups = page.groups();
		} catch (Throwable throwable) {
			return;
		}

		for (OptionGroup group : groups) {
			List<Option> shown = new ArrayList<>();
			for (Option option : group.options()) {
				if (rowKind(option) == null || replacedByClient(option))
					continue;
				shown.add(option);
			}

			// A group whose options are all hidden shows no header either.
			if (shown.isEmpty() && !plain(group.name()).isBlank())
				continue;

			String name = plain(group.name());
			if (!name.isBlank()) {
				rows.add(new Row(Kind.GROUP, name, null, null, null, null, y, GROUP_H));
				y += GROUP_H;
			}
			for (Option option : shown) {
				rows.add(new Row(Kind.OPTION, plain(option.getName()), safeTooltip(option), option, null,
						rowKind(option), y, ROW_H));
				y += ROW_H;
			}
			y += 6;
		}
	}

	private void buildClientRows() {
		int y = Math.round(listTop() - scroll);

		for (Group group : clientGroups()) {
			if (!group.name().isBlank()) {
				rows.add(new Row(Kind.GROUP, group.name(), null, null, null, null, y, GROUP_H));
				y += GROUP_H;
			}
			for (Setting<?> setting : group.settings()) {
				RowKind kind = clientKind(setting);
				if (kind == null || !setting.isVisible())
					continue;
				rows.add(new Row(Kind.OPTION, setting.getName().toString(), describe(setting), null, setting,
						kind, y, ROW_H));
				y += ROW_H;
			}
			y += 6;
		}
	}

	/**
	 * Sodium Extra's FPS toggles are not shown: the client's Watermark already
	 * renders FPS, so a second overlay would draw it twice. The rest of Sodium
	 * Extra (and every other mod) stays untouched.
	 */
	private boolean replacedByClient(Option option) {
		if (selected == null || !"sodium-extra".equals(selected.configId()))
			return false;
		String name = plain(option.getName());
		return name.equals("Show FPS") || name.equals("Show FPS Extended");
	}

	private float maxScroll() {
		int content = 0;
		for (Row row : rows)
			content += row.h();
		return Math.max(0f, content - (listBottom() - listTop()));
	}

	private static RowKind rowKind(Option option) {
		if (option instanceof BooleanOption)
			return RowKind.TOGGLE;
		if (option instanceof IntegerOption)
			return RowKind.SLIDER;
		if (option instanceof EnumOption<?>)
			return RowKind.CYCLE;
		if (option instanceof ExternalButtonOption)
			return RowKind.BUTTON;
		return null;
	}

	private static Text safeTooltip(Option option) {
		try {
			return option.getTooltip();
		} catch (Throwable throwable) {
			return null;
		}
	}

	private static String plain(Text text) {
		return text == null ? "" : text.getString();
	}

	// ----------------------------------------------------------------- render

	@Override
	public void render(DrawContext context, int mouseX, int mouseY, float delta) {
		// The title-screen path never warms the pipelines; without this every
		// Render2D call is a no-op and only text would appear.
		Draw.warmup(context);

		long now = java.lang.System.nanoTime();
		float step = Math.min(0.1f, (now - lastFrame) / 1_000_000_000f * 12f);
		lastFrame = now;
		appear = Math.min(1f, appear + step);
		sideScroll += (sideScrollTarget - sideScroll) * Math.min(1f, step * 1.6f);

		if (dragging != null || draggingNumber != null)
			scroll = Math.max(0f, Math.min(maxScroll(), scroll));

		// One cached layout pass. Rows are only rebuilt when the page, the scale
		// or the scroll offset actually changed, so an idle screen does no Sodium
		// work at all (previously the list was laid out twice every frame).
		ensureLayout();
		float max = maxScroll();
		if (scroll > max) {
			scroll = max;
			ensureLayout();
		}

		context.fill(0, 0, width, height, Theme.fade(0xFF000000, 0.45f * appear));
		renderPanel(context);
		renderHeader(context);
		renderSidebar(context, mouseX, mouseY);
		renderTabs(context, mouseX, mouseY);
		renderRows(context, mouseX, mouseY);
		renderUiPill(context, mouseX, mouseY);
		renderFooter(context, mouseX, mouseY);
	}

	private void renderPanel(DrawContext context) {
		// VYLO keeps its original dim glass; the ported styles draw the glass
		// primitive their source UI uses (System / Argon / Muon panels).
		if (style() == ClickGUI.VideoUi.VYLO) {
			Render2D.drawBlurRoundRect(context, panelX(), panelY(), panelW(), panelH(), frameRound(), 1f,
					Theme.BLUR * 0.6f, Theme.background, appear * 0.92f);
			Render2D.drawRoundOutline(context, panelX(), panelY(), panelW(), panelH(), frameRound(), 1f,
					Theme.fade(Theme.border, 0.5f * appear));
		} else {
			Render2D.drawGlassRoundRect(context, panelX(), panelY(), panelW(), panelH(), frameRound(),
					Theme.SHEEN, frameBlur(), Theme.surface, appear * 0.92f);
		}

		if (mergedPane()) {
			// SystemDuo: rail and content share one pane, split by the same
			// 1px rule the System click GUI uses between its sections.
			int rule = sideX() + SIDEBAR_W + PAD / 2;
			context.fill(rule, sideY() + 6, rule + 1, sideY() + sideH() - 6,
					Theme.fade(Theme.divider, 0.7f * appear));
			return;
		}

		if (style() == ClickGUI.VideoUi.VYLO) {
			Render2D.drawBlurRoundRect(context, sideX(), sideY(), SIDEBAR_W, sideH(), 16f, 1f,
					Theme.BLUR * 0.4f, Theme.panel, appear * 0.55f);
			Render2D.drawRoundOutline(context, sideX(), sideY(), SIDEBAR_W, sideH(), 16f, 1f,
					Theme.fade(Theme.border, 0.3f * appear));
		} else {
			Render2D.drawGlassRoundRect(context, sideX(), sideY(), SIDEBAR_W, sideH(), frameRound() - 4f,
					Theme.SHEEN, Theme.BLUR * 0.4f, Theme.slot, appear * 0.55f);
		}
	}

	private void renderHeader(DrawContext context) {
		int x = panelX() + PAD;
		int center = panelY() + 21;

		Identifier logo = com.vylo.client.gui.theming.ThemeLogo.get();
		if (logo != null)
			Render2D.drawLogo(context, x, center - 10, 20, 20, logo, Theme.fade(0xFFFFFF, appear));

		int textX = x + (logo == null ? 0 : 26);
		TextRenderer.drawBold("Video Settings", context, textX, TextRenderer.boldY(center),
				Theme.fade(Theme.textPrimary, appear));

		String subtitle = headerSubtitle();
		TextRenderer.drawTiny(subtitle, context,
				textX + TextRenderer.boldWidth("Video Settings") + 8, TextRenderer.tinyY(center + 2),
				Theme.fade(Theme.textMuted, 0.8f * appear));

		// right side: entry name + version, both on the same optic centre
		if (clientSelected)
			headerMeta(context, CLIENT_NAME, clientVersion(), center);
		else if (selected != null)
			headerMeta(context, selected.name() == null ? selected.configId() : selected.name(),
					selected.version() == null ? "" : selected.version(), center);

		// Rule under the header, same as Card's section divider.
		context.fill(panelX() + PAD, panelY() + HEADER - 6, panelX() + panelW() - PAD, panelY() + HEADER - 5,
				Theme.fade(Theme.divider, 0.7f * appear));
	}

	private String headerSubtitle() {
		return clientSelected ? "Client settings" : "Powered by Sodium";
	}

	// ------------------------------------------------------------ ui styles

	/** The Video Ui mode picked on the ClickGUI module (persisted per profile). */
	private ClickGUI.VideoUi style() {
		return ClickGUI.videoUi.getMode();
	}

	private float frameRound() {
		return switch (style()) {
			case VYLO -> 20f;
			case System, SystemDuo -> Theme.PANEL_ROUND;
			case Argon -> 10f;
			case Muon -> 14f;
		};
	}

	private float frameBlur() {
		return style() == ClickGUI.VideoUi.Muon ? Theme.BLUR : Theme.BLUR * 0.7f;
	}

	/** SystemDuo keeps the rail column inside one wide pane, like its duo layout. */
	private boolean mergedPane() {
		return style() == ClickGUI.VideoUi.SystemDuo;
	}

	/** VYLO outlines its panes; the ported looks separate areas with 1px rules. */
	private boolean flatList() {
		return style() != ClickGUI.VideoUi.VYLO;
	}

	private int[] uiRect() {
		int textX = panelX() + PAD + (com.vylo.client.gui.theming.ThemeLogo.get() == null ? 0 : 26);
		int x = textX + TextRenderer.boldWidth("Video Settings") + 8
				+ TextRenderer.smallWidth(headerSubtitle()) + 12;
		int w = TextRenderer.smallBoldWidth(uiLabel()) + 24;
		return new int[]{x, panelY() + HEADER / 2 - 9, w, 18};
	}

	private String uiLabel() {
		return "Ui  " + style().name();
	}

	/** The style picker: click to cycle VYLO / System / SystemDuo / Argon / Muon. */
	private void renderUiPill(DrawContext context, int mouseX, int mouseY) {
		int[] r = uiRect();
		boolean hover = inside(mouseX, mouseY, r[0], r[1], r[2], r[3]);

		Render2D.drawRoundRect(context, r[0], r[1], r[2], r[3], 9f,
				Theme.fade(hover ? Theme.panelHover : Theme.field, appear));
		Render2D.drawRoundOutline(context, r[0], r[1], r[2], r[3], 9f, 1f,
				Theme.fade(Theme.accent, (hover ? 0.7f : 0.35f) * appear));
		TextRenderer.drawSmallBold(uiLabel(), context, r[0] + 12,
				TextRenderer.smallBoldY(r[1] + r[3] / 2f),
				Theme.fade(hover ? Theme.accent : Theme.textPrimary, appear));

		if (hover) {
			hoveredOption = "Click to switch the Video Settings UI";
			if (!uiHovered)
				Sounds.hover();
		}
		uiHovered = hover;
	}

	private void headerMeta(DrawContext context, String name, String version, int center) {
		int right = panelX() + panelW() - PAD;
		int vw = TextRenderer.smallWidth(version);
		TextRenderer.drawSmall(version, context, right - vw, TextRenderer.smallY(center),
				Theme.fade(Theme.accent, appear));

		int nameW = TextRenderer.labelMenuWidth(name);
		TextRenderer.drawLabelMenu(name, context, right - vw - 10 - nameW, TextRenderer.labelMenuY(center),
				Theme.fade(Theme.textPrimary, appear));
	}

	private void renderSidebar(DrawContext context, int mouseX, int mouseY) {
		int x = sideX() + 6;
		int w = SIDEBAR_W - 12;
		int top = sideY() + 6;
		int bottom = sideY() + sideH() - 6;

		context.enableScissor(x, top, x + w, bottom);
		int rowY = top - Math.round(sideScroll);
		String hoveredSide = null;

		for (int i = 0; i < modCount(); i++) {
			ModOptions mod = modAt(i);
			boolean isSelected = i == 0 ? clientSelected : (!clientSelected && mod == selected);
			boolean hover = inside(mouseX, mouseY, x, rowY, w, SIDE_ROW - 4);
			if (hover)
				hoveredSide = i == 0 ? CLIENT_ID : (mod == null ? null : mod.configId());

			if (rowY + SIDE_ROW >= top && rowY <= bottom) {
				if (isSelected)
					Render2D.drawRoundRect(context, x, rowY, w, SIDE_ROW - 4, 10f,
							Theme.fade(Theme.panelHover, appear));
				else if (hover)
					Render2D.drawRoundRect(context, x, rowY, w, SIDE_ROW - 4, 10f,
							Theme.fade(Theme.panel, 0.7f * appear));

				if (isSelected)
					Render2D.drawRoundRect(context, x + 1, rowY + 8, 2, SIDE_ROW - 20, 1f,
							Theme.fade(Theme.accent, appear));

				int ix = x + 8;
				int iy = rowY + 6;
				String name = i == 0 ? CLIENT_NAME
						: trim(mod.name() == null ? mod.configId() : mod.name(), w - ICON - 28, false);
				String version = i == 0 ? clientVersion() : (mod.version() == null ? "" : mod.version());

				Render2D.drawRoundRect(context, ix, iy, ICON, ICON, 6f, Theme.fade(Theme.field, appear));
				// The VYLO entry plays the client's own 24-frame category animation,
				// the same effect the ClickGUI uses for its selected category.
				Identifier icon = i == 0 ? clientIcon.get() : iconFor(mod);
				if (icon != null) {
					Render2D.drawRoundImage(context, ix, iy, ICON, ICON, 6f, icon, Theme.fade(0xFFFFFF, appear));
				} else {
					String letter = name.isEmpty() ? "?" : Character.toString(name.charAt(0)).toUpperCase(java.util.Locale.ROOT);
					TextRenderer.drawSmallBold(letter, context,
							ix + (ICON - TextRenderer.smallBoldWidth(letter)) / 2, TextRenderer.smallBoldY(iy + ICON / 2f),
							Theme.fade(isSelected ? Theme.accent : Theme.textMuted, appear));
				}

				TextRenderer.drawLabelMenu(name, context, ix + ICON + 8, TextRenderer.labelMenuY(rowY + 12),
						Theme.fade(isSelected ? Theme.accent : Theme.textPrimary, appear));
				TextRenderer.drawTiny(trimTiny(version, w - ICON - 24), context, ix + ICON + 8,
						TextRenderer.tinyY(rowY + 27), Theme.fade(Theme.textMuted, appear));
			}
			rowY += SIDE_ROW;
		}
		context.disableScissor();

		if (hoveredSide != null && !hoveredSide.equals(hoveredModId))
			Sounds.hover();
		hoveredModId = hoveredSide;

		float max = Math.max(0f, modCount() * (float) SIDE_ROW - (bottom - top));
		if (max > 0f) {
			int trackH = bottom - top;
			int thumbH = Math.max(18, Math.round(trackH * (trackH / (float) (modCount() * SIDE_ROW))));
			int thumbY = top + Math.round((trackH - thumbH) * (sideScroll / max));
			Render2D.drawRoundRect(context, x + w - 2, top, 2, trackH, 1f, Theme.fade(Theme.off, 0.2f * appear));
			Render2D.drawRoundRect(context, x + w - 2, thumbY, 2, thumbH, 1f,
					Theme.fade(Theme.textMuted, 0.6f * appear));
		}
	}

	private Identifier iconFor(ModOptions mod) {
		// The client's own icon loader registers real textures; Sodium's icon id is
		// only used when there is no Mod Menu entry for the mod.
		ModInfo info = catalog.get(mod.configId());
		if (info != null) {
			Identifier registered = ModIcons.icon(info);
			if (registered != null)
				return registered;
		}
		try {
			Identifier own = mod.icon();
			if (own != null)
				return own;
		} catch (Throwable ignored) {
		}
		return null;
	}

	private void renderTabs(DrawContext context, int mouseX, int mouseY) {
		List<String> labels = tabLabels();
		if (labels.isEmpty())
			return;

		int x = contentX();
		int y = tabsY();
		int limit = x + contentW();
		int selectedTab = Math.max(0, Math.min(tabIndex(), labels.size() - 1));
		int textY = TextRenderer.smallY(y + TAB_H / 2f);

		for (int i = 0; i < labels.size(); i++) {
			String label = labels.get(i);
			int w = TextRenderer.smallWidth(label) + 24;
			if (x + w > limit)
				break;

			boolean isSelected = i == selectedTab;
			boolean hover = inside(mouseX, mouseY, x, y, w, TAB_H);

			Render2D.drawRoundRect(context, x, y, w, TAB_H, 9f,
					Theme.fade(isSelected ? Theme.panelHover : (hover ? Theme.panel : Theme.fade(Theme.panel, 0.5f)), appear));
			if (isSelected)
				Render2D.drawRoundOutline(context, x, y, w, TAB_H, 9f, 1f, Theme.fade(Theme.accent, 0.45f * appear));

			TextRenderer.drawSmall(label, context, x + (w - TextRenderer.smallWidth(label)) / 2, textY,
					Theme.fade(isSelected ? Theme.accent : Theme.textMuted, appear));
			x += w + 6;
		}
	}

	private void renderRows(DrawContext context, int mouseX, int mouseY) {
		int x = contentX();
		int w = contentW();
		int top = listTop();
		int bottom = listBottom();
		if (w <= 0 || bottom <= top)
			return;

		Page page = page();
		if (!clientSelected && page == null) {
			String hint = "Sodium has no configuration to show";
			TextRenderer.drawSmall(hint, context, x + (w - TextRenderer.smallWidth(hint)) / 2,
					TextRenderer.smallY(top + 40), Theme.fade(Theme.textMuted, appear));
			return;
		}

		if (page instanceof ExternalPage external) {
			drawExternalPage(context, external, x, w, top, mouseX, mouseY);
			return;
		}

		if (flatList()) {
			Render2D.drawGlassRoundRect(context, x - 6, top - 4, w + 12, bottom - top + 8, 12f,
					Theme.SHEEN, Theme.BLUR * 0.4f, Theme.slot, appear * 0.45f);
		} else {
			Render2D.drawBlurRoundRect(context, x - 6, top - 4, w + 12, bottom - top + 8, 16f, 1f,
					Theme.BLUR * 0.4f, Theme.panel, appear * 0.45f);
			Render2D.drawRoundOutline(context, x - 6, top - 4, w + 12, bottom - top + 8, 16f, 1f,
					Theme.fade(Theme.border, 0.25f * appear));
		}

		context.enableScissor(x, top, x + w, bottom);
		String tip = null;
		for (Row row : rows) {
			if (row.y() + row.h() < top || row.y() > bottom)
				continue;

			if (row.kind() == Kind.GROUP) {
				drawGroup(context, row, x, w);
			} else {
				try {
					String hover = drawOption(context, row, x, w, mouseX, mouseY);
					if (hover != null)
						tip = hover;
				} catch (Throwable ignored) {
					// A third-party option with a broken value must never take the
					// whole screen (or the game) down with it.
				}

				if (flatList()) {
					// Ported styles separate rows with rules instead of glass cards.
					int rule = row.y() + row.h() - 1;
					context.fill(x + 4, rule, x + w - 4, rule + 1,
							Theme.fade(Theme.divider, 0.5f * appear));
				}
			}
		}
		context.disableScissor();

		hoveredOption = tip;

		float max = maxScroll();
		if (max > 0f) {
			int trackH = bottom - top;
			int thumbH = Math.max(20, Math.round(trackH * (trackH / (float) (trackH + max))));
			int thumbY = top + Math.round((trackH - thumbH) * (scroll / max));
			Render2D.drawRoundRect(context, x + w + 3, top, 2, trackH, 1f, Theme.fade(Theme.off, 0.22f * appear));
			Render2D.drawRoundRect(context, x + w + 3, thumbY, 2, thumbH, 1f,
					Theme.fade(Theme.textMuted, 0.65f * appear));
		}
	}

	private void drawGroup(DrawContext context, Row row, int x, int w) {
		int y = row.y() + row.h() / 2;
		Render2D.drawRoundRect(context, x + 2, y - 3, 6, 6, 3f, Theme.fade(Theme.accent, appear * 0.9f));
		TextRenderer.drawSmallBold(row.label(), context, x + 14, TextRenderer.smallBoldY(y),
				Theme.fade(Theme.textPrimary, appear));
		int lineX = x + 14 + TextRenderer.smallBoldWidth(row.label()) + 10;
		if (lineX < x + w - 4)
			context.fill(lineX, y, x + w - 4, y + 1, Theme.fade(Theme.divider, 0.6f * appear));
	}

	private String drawOption(DrawContext context, Row row, int x, int w, int mouseX, int mouseY) {
		Option option = row.option();
		if (option == null)
			return drawClientOption(context, row, x, w, mouseX, mouseY);

		boolean enabled = option.isEnabled();
		boolean hover = inside(mouseX, mouseY, x, row.y(), w, row.h());
		int right = x + w - 10;
		float alpha = appear * (enabled ? 1f : 0.45f);
		boolean changed = isChanged(row);

		Control control = control(row);
		float glow = hoverFade(control, hover && enabled);
		if (glow > 0.01f)
			Render2D.drawRoundRect(context, x - 6, row.y(), w + 6, row.h(), 8f,
					Theme.fade(Theme.cardHover, 0.5f * appear * glow));

		int labelX = x;
		if (changed) {
			Render2D.drawRoundRect(context, x, row.y() + 11, 4, 4, 2f, Theme.fade(Theme.accent, appear));
			labelX = x + 10;
		}

		String label = rowLabel(row);
		TextRenderer.drawLight(label, context, labelX, row.y() + 9,
				Theme.fade(enabled ? Theme.text : Theme.off, appear));
		int labelEnd = labelX + TextRenderer.lightWidth(label) + 8;

		switch (row.control()) {
			case TOGGLE -> drawToggle(context, option, control, right, row.y(), alpha);
			case SLIDER -> drawSlider(context, (IntegerOption) option, control, labelEnd, right, row.y(), alpha);
			case CYCLE -> drawCycle(context, option, control, right, row.y(), alpha);
			case BUTTON -> drawExternalButton(context, option, right, row.y(), alpha, hover && enabled);
		}

		return hover && enabled ? description(row) : null;
	}

	/** A row backed by one of the client's own settings. */
	private String drawClientOption(DrawContext context, Row row, int x, int w, int mouseX, int mouseY) {
		boolean hover = inside(mouseX, mouseY, x, row.y(), w, row.h());
		int right = x + w - 10;
		boolean changed = isChanged(row);

		Control control = control(row);
		float glow = hoverFade(control, hover);
		if (glow > 0.01f)
			Render2D.drawRoundRect(context, x - 6, row.y(), w + 6, row.h(), 8f,
					Theme.fade(Theme.cardHover, 0.5f * appear * glow));

		int labelX = x;
		if (changed) {
			Render2D.drawRoundRect(context, x, row.y() + 11, 4, 4, 2f, Theme.fade(Theme.accent, appear));
			labelX = x + 10;
		}

		String label = rowLabel(row);
		TextRenderer.drawLight(label, context, labelX, row.y() + 9, Theme.fade(Theme.text, appear));
		int labelEnd = labelX + TextRenderer.lightWidth(label) + 8;

		switch (row.control()) {
			case TOGGLE -> drawToggleState(context, ((bool) row.setting()).getValue(), control, right, row.y(), appear);
			case SLIDER -> drawNumber(context, (number) row.setting(), control, labelEnd, right, row.y(), appear);
			case CYCLE -> drawModeSetting(context, (mode<?>) row.setting(), control, right, row.y(), appear);
			case BUTTON -> {
				// Client settings never open another screen.
			}
		}

		return hover ? description(row) : null;
	}

	/** Sodium's description for the option, falling back to its name. */
	private String description(Row row) {
		if (row.tooltip() != null) {
			String text = plain(row.tooltip());
			if (!text.isBlank())
				return text;
		}
		return row.label();
	}

	private boolean isChanged(Row row) {
		if (row.option() != null) {
			try {
				return row.option().hasChanged();
			} catch (Throwable throwable) {
				return false;
			}
		}
		return row.setting() != null && clientChanged(row.setting());
	}

	/** Toggle box exactly like {@code com.vylo.client.gui.Row#renderBool}. */
	private void drawToggle(DrawContext context, Option option, Control control, int right, int y, float alpha) {
		boolean on = Boolean.TRUE.equals(((StatefulOption<?>) option).getValidatedValue());
		drawToggleState(context, on, control, right, y, alpha);
	}

	/** The accent dot pops in/out with the same overshoot Row uses. */
	private void drawToggleState(DrawContext context, boolean on, Control control, int right, int y, float alpha) {
		Render2D.drawRoundRect(context, right - 31, y + 5, 16, 16, 8f, Theme.fade(Theme.off, alpha));

		float dot = 12f * togglePop(control, on);
		if (dot > 0.2f)
			Render2D.drawRoundRect(context, right - 23 - dot / 2f, y + 13 - dot / 2f, dot, dot, dot / 2f,
					Theme.fade(Theme.accent, alpha));
	}

	/** Slider exactly like {@code com.vylo.client.gui.Row#renderNumber}. */
	private void drawSlider(DrawContext context, IntegerOption option, Control control, int labelEnd, int right, int y, float alpha) {
		int[] bounds = range(option);
		int min = bounds == null ? 0 : bounds[0];
		int max = bounds == null ? 100 : bounds[1];
		Integer current = option.getValidatedValue();
		int value = current == null ? min : current;
		float ratio = max == min ? 0f : Math.max(0f, Math.min(1f, (value - min) / (float) (max - min)));

		float knob = knobPos(control, ratio, dragging == option);
		drawTrack(context, track(labelEnd, right), ratio, knob, control.grab.get(), y, alpha);
		drawValue(context, valueText(option, value), right, y, alpha);
	}

	/** Slider for one of the client's number settings. */
	private void drawNumber(DrawContext context, number setting, Control control, int labelEnd, int right, int y, float alpha) {
		double min = setting.getMin();
		double max = setting.getMax();
		double value = setting.getValue();
		float ratio = max == min ? 0f : Math.max(0f, Math.min(1f, (float) ((value - min) / (max - min))));

		float knob = knobPos(control, ratio, draggingNumber == setting);
		drawTrack(context, track(labelEnd, right), ratio, knob, control.grab.get(), y, alpha);
		drawValue(context, formatNumber(value, setting.getIncrement()), right, y, alpha);
	}

	/**
	 * The track itself. {@code right} is the row's right edge and the value text
	 * is right-aligned there, so the track has to stop before the value column;
	 * that is what keeps values like "Unlimited" or "9 Chunks" inside the panel.
	 */
	private void drawTrack(DrawContext context, int[] track, float ratio, float knob, float grab, int y, float alpha) {
		int line = y + 11;

		Render2D.drawRoundRect(context, track[0], line, track[1], 4, 2f, Theme.fade(Theme.off, alpha));

		int fill = Math.round(track[1] * ratio);
		if (fill > 0) {
			if (Themes.sliderGradient.getValue())
				Render2D.drawGradientRect(context, track[0], line - 1, fill + 3, 6, 3f,
						Theme.fade(Theme.accent, alpha), Theme.fade(Theme.lerp(Theme.accent, Theme.secondary, ratio), alpha));
			else
				Render2D.drawRoundRect(context, track[0], line - 1, fill + 3, 6, 3f, Theme.fade(Theme.accent, alpha));
		}

		float size = 6f + 5f * grab;
		Render2D.drawRoundRect(context, track[0] + track[1] * knob - size / 2f, line + 2f - size / 2f,
				size, size, size / 2f, Theme.fade(Theme.knob(), alpha));
	}

	/** Right-aligned value text, sharing one right edge with every other row. */
	private void drawValue(DrawContext context, String shown, int right, int y, float alpha) {
		int w = valueWidth(shown);
		if (valueSmall(shown))
			TextRenderer.drawSmall(shown, context, right - w, y + 10, Theme.fade(Theme.text, alpha));
		else
			TextRenderer.drawLight(shown, context, right - w, y + 9, Theme.fade(Theme.text, alpha));
	}

	/** Value stepper exactly like {@code com.vylo.client.gui.Row#renderMode}. */
	private void drawCycle(DrawContext context, Option option, Control control, int right, int y, float alpha) {
		drawModePill(context, enumText(option), enumCount(option), enumIndex(option), control, right, y, alpha);
	}

	private void drawModeSetting(DrawContext context, mode<?> setting, Control control, int right, int y, float alpha) {
		String label = setting.getMode().name().replace('_', ' ');
		int count = setting.getMode().getDeclaringClass().getEnumConstants().length;
		drawModePill(context, label, count, setting.getModeIndex(), control, right, y, alpha);
	}

	/**
	 * The mode pill: dot indicators then the value, both on the pill's optical
	 * centre so the caption never sits lower than the dots.
	 */
	private void drawModePill(DrawContext context, String label, int count, int index, Control control,
							int right, int y, float alpha) {
		boolean dots = count >= 2 && count <= 8;
		int pill = modePillWidth(label, count);
		int left = right - pill;
		int textY = TextRenderer.smallBoldY(y + 13.5f);

		Render2D.drawRoundRect(context, left, y + 4, pill, 19, 9.5f, Theme.fade(Theme.field, alpha));

		if (dots) {
			float dotY = y + 10.5f;
			for (int i = 0; i < count; i++)
				Render2D.drawRoundRect(context, left + 8 + i * 9, dotY, 6, 6, 3f, Theme.fade(Theme.off, alpha));

			// The active dot re-pops from zero every time the value changes.
			float size = 8f * dotPop(control, index);
			if (index >= 0 && size > 0.2f)
				Render2D.drawRoundRect(context, left + 10 + index * 9 - size / 2f, y + 13.5f - size / 2f,
						size, size, size / 2f, Theme.fade(Theme.accent, alpha));

			TextRenderer.drawSmallBold(label, context, left + 13 + count * 9, textY,
					Theme.fade(Theme.text, alpha));
		} else {
			TextRenderer.drawSmallBold(label, context, left + (pill - TextRenderer.smallBoldWidth(label)) / 2,
					textY, Theme.fade(Theme.text, alpha));
		}
	}

	private int modePillWidth(String label, int count) {
		boolean dots = count >= 2 && count <= 8;
		return TextRenderer.smallBoldWidth(label) + 16 + (dots ? count * 9 + 5 : 0);
	}

	/** External button styled like {@code com.vylo.client.gui.Row#renderBind}. */
	private void drawExternalButton(DrawContext context, Option option, int right, int y, float alpha, boolean hover) {
		String label = "Open";
		int w = Math.max(46, TextRenderer.smallBoldWidth(label) + 18);
		int left = right - w;

		Render2D.drawRoundRect(context, left, y + 4, w, 19, 6f,
				Theme.fade(hover ? Theme.panelHover : Theme.field, alpha));
		TextRenderer.drawSmallBold(label, context, left + (w - TextRenderer.smallBoldWidth(label)) / 2,
				TextRenderer.smallBoldY(y + 13.5f), Theme.fade(Theme.text, alpha));
	}

	/**
	 * {@code {left, width}} for a slider. The value column is reserved first, so
	 * the track and the value can never overlap or leave the row.
	 */
	private int[] track(int labelEnd, int right) {
		int rightLimit = right - valueColumn - 8;
		int room = rightLimit - labelEnd;
		int width = Math.min(96, Math.max(44, room));
		int left = rightLimit - width;

		if (left < labelEnd) {
			left = labelEnd;
			width = Math.max(1, rightLimit - left);
		}
		return new int[]{left, width};
	}

	private int valueReserve(IntegerOption option) {
		int[] bounds = range(option);
		if (bounds == null)
			return 40;
		return Math.max(valueWidth(valueText(option, bounds[0])), valueWidth(valueText(option, bounds[1])));
	}

	private static int numberReserve(number setting) {
		return Math.max(valueWidth(formatNumber(setting.getMin(), setting.getIncrement())),
				valueWidth(formatNumber(setting.getMax(), setting.getIncrement())));
	}

	private static boolean valueSmall(String shown) {
		return TextRenderer.lightWidth(shown) > 30;
	}

	private static int valueWidth(String shown) {
		return valueSmall(shown) ? TextRenderer.smallWidth(shown) : TextRenderer.lightWidth(shown);
	}

	private static String formatNumber(double value, double increment) {
		if (increment >= 1 && value == Math.floor(value))
			return String.valueOf((int) value);
		return String.valueOf(Math.round(value * 100.0) / 100.0);
	}

	private void drawExternalPage(DrawContext context, ExternalPage page, int x, int w, int top,
								  int mouseX, int mouseY) {
		String title = trim(plain(page.name()), w - 40, false);
		String hint = "This page opens its own screen";
		int cy = top + (listBottom() - top) / 2;

		TextRenderer.drawBold(title, context, x + (w - TextRenderer.boldWidth(title)) / 2, TextRenderer.boldY(cy),
				Theme.fade(Theme.textPrimary, appear));
		TextRenderer.drawSmall(hint, context, x + (w - TextRenderer.smallWidth(hint)) / 2,
				TextRenderer.smallY(cy + 22), Theme.fade(Theme.textMuted, appear));

		String label = "Open page";
		int bw = TextRenderer.smallWidth(label) + 28;
		int bx = x + (w - bw) / 2;
		int by = cy + 38;
		boolean hover = inside(mouseX, mouseY, bx, by, bw, 24);
		Render2D.drawRoundRect(context, bx, by, bw, 24, 10f,
				Theme.fade(hover ? Theme.panelHover : Theme.panel, appear));
		Render2D.drawRoundOutline(context, bx, by, bw, 24, 10f, 1f, Theme.fade(Theme.accent, 0.4f * appear));
		TextRenderer.drawSmall(label, context, bx + (bw - TextRenderer.smallWidth(label)) / 2,
				TextRenderer.smallY(by + 12), Theme.fade(Theme.textPrimary, appear));
	}

	private void renderFooter(DrawContext context, int mouseX, int mouseY) {
		int y = footerY();
		int left = panelX() + PAD;
		int right = (clientSelected ? doneX() : undoX()) - 12;

		// One scan of Sodium's option tree per frame, not three.
		boolean changed = clientSelected ? false : sodiumChanged();

		String hint;
		if (hoveredOption != null && !hoveredOption.isBlank())
			hint = hoveredOption;
		else if (clientSelected)
			hint = "Changes apply instantly  ·  Esc to close";
		else if (changed)
			hint = "Unsaved changes  ·  Apply or Done to keep them";
		else
			hint = "Scroll to browse  ·  Esc to close";

		String shown = trimSmall(hint, right - left);
		TextRenderer.drawSmall(shown, context, left, TextRenderer.smallY(y + FOOTER_H / 2f),
				Theme.fade(hoveredOption != null ? Theme.text : Theme.textMuted, 0.8f * appear));

		if (clientSelected) {
			boolean hover = inside(mouseX, mouseY, doneX(), y, 84, FOOTER_H);
			if (hover && !footerHovered)
				Sounds.hover();
			footerHovered = hover;

			button(context, doneX(), y, 84, FOOTER_H, "Done", true, mouseX, mouseY, true);
			return;
		}

		boolean anyHover = inside(mouseX, mouseY, undoX(), y, 84 + 84 + 84 + 16, FOOTER_H);
		if (anyHover && !footerHovered)
			Sounds.hover();
		footerHovered = anyHover;

		button(context, undoX(), y, 84, FOOTER_H, "Undo", changed, mouseX, mouseY, false);
		button(context, applyX(), y, 84, FOOTER_H, "Apply", changed, mouseX, mouseY, false);
		button(context, doneX(), y, 84, FOOTER_H, "Done", true, mouseX, mouseY, true);
	}

	private boolean sodiumChanged() {
		try {
			return SodiumConfigAccess.anyChanged();
		} catch (Throwable throwable) {
			return false;
		}
	}

	private void button(DrawContext context, int x, int y, int w, int h, String label, boolean enabled,
						int mouseX, int mouseY, boolean primary) {
		boolean hover = inside(mouseX, mouseY, x, y, w, h);

		int fill = primary
				? (hover ? Theme.accent : Theme.lerp(Theme.accent, Theme.panel, 0.35f))
				: (hover ? Theme.panelHover : (enabled ? Theme.panel : Theme.field));

		Render2D.drawBlurRoundRect(context, x, y, w, h, 10f, 1f, Theme.BLUR * 0.4f,
				Theme.fade(fill, enabled ? appear : appear * 0.7f), appear);
		Render2D.drawRoundOutline(context, x, y, w, h, 10f, 1f,
				Theme.fade(primary ? Theme.accent : Theme.border, (hover ? 0.8f : 0.4f) * appear));

		int color = primary ? Theme.textOnAccent : (enabled ? Theme.textPrimary : Theme.textMuted);
		TextRenderer.drawSmall(label, context, x + (w - TextRenderer.smallWidth(label)) / 2,
				TextRenderer.smallY(y + h / 2f), Theme.fade(color, appear));
	}

	// ------------------------------------------------------------------ values

	/**
	 * Resolves a slider's {@code {min, max, step}} across Sodium versions.
	 *
	 * <p>Sodium 0.8.1+ exposes the bounds through {@code IntegerOption#getSteppedValidator()}
	 * (a {@code SteppedValidator}), while 0.8.0 exposes the same numbers through
	 * {@code IntegerOption#getRange()} (a {@code Range} record). Both are looked up
	 * reflectively so one build works on either version instead of failing with a
	 * {@code NoSuchMethodError} on the other.</p>
	 */
	private static int[] range(IntegerOption option) {
		if (option == null)
			return null;

		for (String accessor : new String[]{"getSteppedValidator", "getRange"}) {
			try {
				java.lang.reflect.Method method = option.getClass().getMethod(accessor);
				Object bounds = method.invoke(option);
				if (bounds == null)
					continue;

				Class<?> type = bounds.getClass();
				int min = (int) type.getMethod("min").invoke(bounds);
				int max = (int) type.getMethod("max").invoke(bounds);
				int step = Math.max(1, (int) type.getMethod("step").invoke(bounds));
				return new int[]{min, max, step};
			} catch (Throwable ignored) {
				// Not present on this Sodium build - try the next accessor.
			}
		}
		return null;
	}

	private static String valueText(IntegerOption option, int value) {
		try {
			Text formatted = option.formatValue(value);
			if (formatted != null)
				return formatted.getString();
		} catch (Throwable ignored) {
		}
		return Integer.toString(value);
	}

	private static String enumText(Option option) {
		try {
			return enumLabel(option);
		} catch (Throwable throwable) {
			return "";
		}
	}

	@SuppressWarnings({"rawtypes", "unchecked"})
	private static String enumLabel(Option option) {
		EnumOption enumOption = (EnumOption) option;
		Object value = enumOption.getValidatedValue();
		if (value == null)
			return "";
		Text name = enumOption.getElementName((Enum) value);
		return name == null ? value.toString() : name.getString();
	}

	/** Number of constants in an enum option, or 0 when unknown. */
	private static int enumCount(Option option) {
		try {
			Object[] constants = ((EnumOption<?>) option).getEnumClass().getEnumConstants();
			return constants == null ? 0 : constants.length;
		} catch (Throwable throwable) {
			return 0;
		}
	}

	/** Index of the current value inside its enum, or -1. */
	private static int enumIndex(Option option) {
		try {
			EnumOption<?> enumOption = (EnumOption<?>) option;
			Object current = enumOption.getValidatedValue();
			Object[] constants = enumOption.getEnumClass().getEnumConstants();
			if (current == null || constants == null)
				return -1;
			for (int i = 0; i < constants.length; i++)
				if (constants[i] == current)
					return i;
		} catch (Throwable ignored) {
		}
		return -1;
	}

	/** Right edge every control is anchored to, like Card's {@code right - 10}. */
	private int rightEdge() {
		return contentX() + contentW() - 10;
	}

	/** The row's label, trimmed against the space its control needs. */
	private String rowLabel(Row row) {
		return trimLight(row.label(), rightEdge() - LABEL_ROOM - contentX());
	}

	private int labelEnd(Row row) {
		int labelX = contentX() + (isChanged(row) ? 10 : 0);
		return labelX + TextRenderer.lightWidth(rowLabel(row)) + 8;
	}

	/** {@code trim()} measured with the light font the rows actually use. */
	private static String trimLight(String value, int maxWidth) {
		return trimFont(value, maxWidth, TextRenderer::lightWidth);
	}

	private static String trimSmall(String value, int maxWidth) {
		return trimFont(value, maxWidth, TextRenderer::smallWidth);
	}

	private static String trimTiny(String value, int maxWidth) {
		return trimFont(value, maxWidth, TextRenderer::tinyWidth);
	}

	private static String trimFont(String value, int maxWidth, java.util.function.ToIntFunction<String> measure) {
		if (value == null)
			return "";
		String flat = value.replace('\n', ' ').trim();
		if (maxWidth <= 0 || measure.applyAsInt(flat) <= maxWidth)
			return flat;

		StringBuilder builder = new StringBuilder();
		for (char c : flat.toCharArray()) {
			if (measure.applyAsInt(builder.toString() + c + "...") > maxWidth)
				break;
			builder.append(c);
		}
		return builder + "...";
	}

	// --------------------------------------------------------------- animation

	private Control control(Row row) {
		Object key = row.option() != null ? row.option() : row.setting();
		return controls.computeIfAbsent(key, ignored -> new Control());
	}

	private float hoverFade(Control control, boolean hover) {
		control.hover.to(hover ? 1f : 0f);
		control.hover.update(0f);
		return control.hover.get();
	}

	private float togglePop(Control control, boolean on) {
		if (!control.primed) {
			control.on.snap(on ? 1f : 0f);
			control.primed = true;
		}
		control.on.to(on ? 1f : 0f);
		control.on.update(0f);
		return control.on.overshoot();
	}

	private float knobPos(Control control, float ratio, boolean held) {
		if (!control.primedKnob) {
			control.knob.snap(ratio);
			control.primedKnob = true;
		}
		control.knob.to(ratio);
		control.knob.update(0f);
		control.grab.to(held ? 1f : 0f);
		control.grab.update(0f);
		return control.knob.get();
	}

	private float dotPop(Control control, int index) {
		if (control.modeIndex == null) {
			control.modeIndex = index;
			control.dot.snap(1f);
		} else if (control.modeIndex != index) {
			control.modeIndex = index;
			control.dot.snap(0f);
			control.dot.to(1f);
		}
		control.dot.update(0f);
		return control.dot.overshoot();
	}

	// ------------------------------------------------------------------- input

	@Override
	public boolean mouseClicked(Click click, boolean doubled) {
		double mouseX = click.x();
		double mouseY = click.y();
		int button = click.button();
		if (button != 0)
			return super.mouseClicked(click, doubled);

		// ui style pill (header)
		int[] ui = uiRect();
		if (inside(mouseX, mouseY, ui[0], ui[1], ui[2], ui[3])) {
			ClickGUI.videoUi.cycle();
			clientDirty = true;
			Sounds.play(Sounds.CLICK, 0.8f);
			return true;
		}

		// footer
		int y = footerY();

		if (inside(mouseX, mouseY, doneX(), y, 84, FOOTER_H)) {
			// Done keeps pending Sodium edits, exactly like Sodium's own button.
			if (!clientSelected && sodiumChanged())
				SodiumConfigAccess.applyAll();
			Sounds.play(Sounds.CLOSE);
			close();
			return true;
		}
		if (!clientSelected && inside(mouseX, mouseY, applyX(), y, 84, FOOTER_H) && sodiumChanged()) {
			SodiumConfigAccess.applyAll();
			Sounds.play(Sounds.TOGGLE, 0.7f);
			return true;
		}
		if (!clientSelected && inside(mouseX, mouseY, undoX(), y, 84, FOOTER_H) && sodiumChanged()) {
			SodiumConfigAccess.resetAll();
			Sounds.play(Sounds.COLLAPSE, 0.7f);
			return true;
		}

		// sidebar
		if (inside(mouseX, mouseY, sideX(), sideY(), SIDEBAR_W, sideH())) {
			int rowY = sideY() + 6 - Math.round(sideScroll);
			for (int i = 0; i < modCount(); i++) {
				if (inside(mouseX, mouseY, sideX() + 6, rowY, SIDEBAR_W - 12, SIDE_ROW - 4)) {
					if (i == 0) {
						if (!clientSelected) {
							clientSelected = true;
							selected = null;
							clientPage = 0;
							scroll = 0f;
							controls.clear();
							clientIcon.play();
							Sounds.play(Sounds.CLICK);
						}
					} else {
						ModOptions mod = modAt(i);
						if (mod != null && (clientSelected || mod != selected)) {
							clientSelected = false;
							selected = mod;
							pageIndex = 0;
							scroll = 0f;
							controls.clear();
							Sounds.play(Sounds.CLICK);
						}
					}
					return true;
				}
				rowY += SIDE_ROW;
			}
			return true;
		}

		// tabs
		List<String> labels = tabLabels();
		int tx = contentX();
		for (int i = 0; i < labels.size(); i++) {
			int tw = TextRenderer.smallWidth(labels.get(i)) + 24;
			if (tx + tw > contentX() + contentW())
				break;
			if (inside(mouseX, mouseY, tx, tabsY(), tw, TAB_H)) {
				selectTab(i);
				return true;
			}
			tx += tw + 6;
		}

		// external page
		Page page = page();
		if (page instanceof ExternalPage external) {
			String label = "Open page";
			int bw = TextRenderer.smallWidth(label) + 28;
			int bx = contentX() + (contentW() - bw) / 2;
			int by = listTop() + (listBottom() - listTop()) / 2 + 38;
			if (inside(mouseX, mouseY, bx, by, bw, 24)) {
				openExternal(external);
				return true;
			}
			return super.mouseClicked(click, doubled);
		}

		// rows
		if (inside(mouseX, mouseY, contentX(), listTop(), contentW(), listBottom() - listTop())) {
			int right = rightEdge();
			for (Row row : rows) {
				if (row.kind() != Kind.OPTION)
					continue;
				if (!inside(mouseX, mouseY, contentX(), row.y(), contentW(), row.h()))
					continue;

				boolean handled;
				if (row.option() != null) {
					Option option = row.option();
					if (!option.isEnabled())
						return true;
					handled = switch (row.control()) {
						case TOGGLE -> toggle(option);
						case SLIDER -> beginDrag(row, mouseX);
						case CYCLE -> cycleInPill(option, row, mouseX, right);
						case BUTTON -> openExternalButton(option, row, mouseX, right);
					};
				} else {
					Setting<?> setting = row.setting();
					handled = switch (row.control()) {
						case TOGGLE -> toggleClient(setting);
						case SLIDER -> beginDragClient(row, mouseX);
						case CYCLE -> cycleClientInPill(setting, row, mouseX, right);
						case BUTTON -> false;
					};
				}
				if (handled) {
					Sounds.play(Sounds.CLICK, 0.8f);
					return true;
				}
			}
			return true;
		}

		return super.mouseClicked(click, doubled);
	}

	private boolean toggle(Option option) {
		if (!(option instanceof StatefulOption<?> stateful))
			return false;
		toggleRaw(stateful);
		return true;
	}

	@SuppressWarnings({"rawtypes", "unchecked"})
	private static void toggleRaw(StatefulOption stateful) {
		Object value = stateful.getValidatedValue();
		stateful.modifyValue(!(value instanceof Boolean b) || !b);
	}

	private boolean toggleClient(Setting<?> setting) {
		if (!(setting instanceof bool value))
			return false;
		value.setValue(!value.getValue());
		clientDirty = true;
		return true;
	}

	private boolean beginDrag(Row row, double mouseX) {
		IntegerOption option = (IntegerOption) row.option();
		int[] bounds = range(option);
		if (bounds == null)
			return false;

		int[] track = track(labelEnd(row), rightEdge());
		dragging = option;
		dragX = track[0];
		dragW = Math.max(1, track[1]);
		dragTo(mouseX);
		return true;
	}

	private boolean beginDragClient(Row row, double mouseX) {
		number setting = (number) row.setting();
		if (setting == ClickGUI.guiSize)
			dragScale = guiScale();

		int[] track = track(labelEnd(row), rightEdge());
		draggingNumber = setting;
		dragX = track[0];
		dragW = Math.max(1, track[1]);
		dragTo(mouseX);
		return true;
	}

	private void dragTo(double mouseX) {
		if (dragging != null) {
			int[] bounds = range(dragging);
			if (bounds == null)
				return;

			int min = bounds[0], max = bounds[1], step = bounds[2];
			float ratio = Math.max(0f, Math.min(1f, (float) ((mouseX - dragX) / (double) dragW)));
			int span = Math.max(0, max - min);
			int raw = min + Math.round(span * ratio);
			int snapped = min + Math.round((raw - min) / (float) step) * step;
			snapped = Math.max(min, Math.min(max, snapped));
			dragging.modifyValue(snapped);
			return;
		}

		if (draggingNumber == null)
			return;

		float ratio = Math.max(0f, Math.min(1f, (float) ((mouseX - dragX) / (double) dragW)));
		double value = draggingNumber.getMin() + (draggingNumber.getMax() - draggingNumber.getMin()) * ratio;
		draggingNumber.setValue(value);
		clientDirty = true;
	}

	@Override
	public boolean mouseDragged(Click click, double deltaX, double deltaY) {
		if (dragging != null || draggingNumber != null) {
			dragTo(click.x());
			return true;
		}
		return super.mouseDragged(click, deltaX, deltaY);
	}

	@Override
	public boolean mouseReleased(Click click) {
		if (dragging != null || draggingNumber != null) {
			dragging = null;
			draggingNumber = null;
			dragScale = -1f;
			return true;
		}
		return super.mouseReleased(click);
	}

	@SuppressWarnings({"rawtypes", "unchecked"})
	private boolean cycle(Option option, int direction) {
		EnumOption enumOption = (EnumOption) option;
		Enum current = (Enum) enumOption.getValidatedValue();
		Object[] constants = enumOption.getEnumClass().getEnumConstants();
		if (constants == null || constants.length == 0)
			return false;

		int index = 0;
		for (int i = 0; i < constants.length; i++)
			if (constants[i] == current)
				index = i;

		for (int attempt = 1; attempt <= constants.length; attempt++) {
			int next = Math.floorMod(index + direction * attempt, constants.length);
			Enum candidate = (Enum) constants[next];
			if (enumOption.isValueAllowed(candidate)) {
				enumOption.modifyValue(candidate);
				return true;
			}
		}
		return false;
	}

	private boolean cycleClient(mode<?> setting, int direction) {
		int count = setting.getMode().getDeclaringClass().getEnumConstants().length;
		if (count == 0)
			return false;

		setting.setModeIndex(Math.floorMod(setting.getModeIndex() + direction, count));
		if (setting == Themes.theme)
			Themes.applySelected();
		clientDirty = true;
		return true;
	}

	/** Cycles only when the click lands on the value pill, left half = previous. */
	private boolean cycleInPill(Option option, Row row, double mouseX, int right) {
		String label = enumText(option);
		int count = enumCount(option);
		int pill = modePillWidth(label, count);
		int left = right - pill;

		if (mouseX < left - 4 || mouseX > right)
			return false;

		return cycle(option, mouseX < left + pill / 2 ? -1 : 1);
	}

	private boolean cycleClientInPill(Setting<?> setting, Row row, double mouseX, int right) {
		if (!(setting instanceof mode<?> value))
			return false;

		String label = value.getMode().name().replace('_', ' ');
		int count = value.getMode().getDeclaringClass().getEnumConstants().length;
		int pill = modePillWidth(label, count);
		int left = right - pill;

		if (mouseX < left - 4 || mouseX > right)
			return false;

		return cycleClient(value, mouseX < left + pill / 2 ? -1 : 1);
	}

	/** Opens the option's own screen only when its badge was clicked. */
	private boolean openExternalButton(Option option, Row row, double mouseX, int right) {
		int w = Math.max(46, TextRenderer.smallBoldWidth("Open") + 18);
		if (mouseX < right - w - 4 || mouseX > right)
			return false;
		return openExternalButton(option);
	}

	@SuppressWarnings({"rawtypes", "unchecked"})
	private boolean openExternalButton(Option option) {
		ExternalButtonOption button = (ExternalButtonOption) option;
		java.util.function.Consumer<Screen> consumer = button.getCurrentScreenConsumer();
		if (consumer == null)
			return false;
		consumer.accept(this);
		return true;
	}

	private void openExternal(ExternalPage page) {
		java.util.function.Consumer<Screen> consumer = page.currentScreenConsumer();
		if (consumer == null)
			return;
		Sounds.play(Sounds.CLICK);
		consumer.accept(this);
	}

	@Override
	public boolean mouseScrolled(double mouseX, double mouseY, double horizontalAmount, double verticalAmount) {
		if (inside(mouseX, mouseY, sideX(), sideY(), SIDEBAR_W, sideH())) {
			float max = Math.max(0f, modCount() * (float) SIDE_ROW - (sideH() - 12));
			sideScrollTarget = Math.max(0f, Math.min(max, sideScrollTarget - (float) verticalAmount * 28f));
			return true;
		}
		if (inside(mouseX, mouseY, contentX(), listTop(), contentW(), listBottom() - listTop())) {
			scroll = Math.max(0f, Math.min(maxScroll(), scroll - (float) verticalAmount * 28f));
			return true;
		}
		return super.mouseScrolled(mouseX, mouseY, horizontalAmount, verticalAmount);
	}

	@Override
	public boolean keyPressed(KeyInput input) {
		if (input.key() == GLFW.GLFW_KEY_ESCAPE) {
			Sounds.play(Sounds.CLOSE);
			close();
			return true;
		}
		return super.keyPressed(input);
	}

	@Override
	public void close() {
		controls.clear();

		// Client settings take effect the moment they are touched; persist the
		// profile once, on the way out, so the ClickGUI shows the same values.
		if (clientDirty) {
			clientDirty = false;
			try {
				System.INSTANCE.getProfileManager().saveProfile();
				if (System.INSTANCE.getConfigManager() != null)
					System.INSTANCE.getConfigManager().save();
			} catch (Throwable ignored) {
			}
		}
		if (System.mc != null)
			System.mc.setScreen(parent);
	}

	@Override
	public boolean shouldPause() {
		return false;
	}

	// ---------------------------------------------------------------- helpers

	private static boolean inside(double mouseX, double mouseY, int x, int y, int w, int h) {
		return mouseX >= x && mouseX < x + w && mouseY >= y && mouseY < y + h;
	}

	private static String trim(String value, int maxWidth, boolean small) {
		return trimFont(value, maxWidth, small ? TextRenderer::smallWidth : TextRenderer::labelMenuWidth);
	}
}
