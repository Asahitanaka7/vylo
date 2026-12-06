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

package com.vylo.client.gui.theming;	/**
 * Every theme shipped with the client.
 *
 * <p><b>Adding a theme takes three steps:</b>
 * <ol>
 *   <li>Copy an existing {@code public static final ThemeDefinition} below and rename it.</li>
 *   <li>Fill in the colours with the builder — any token you omit keeps its default.</li>
 *   <li>Append it to {@link #ALL}.</li>
 * </ol>
 * Nothing else in the client needs to change: {@link ThemeManager} picks it up, the
 * Themes list renders it, and the config system saves it by id.
 *
 * <p>The legacy {@code Palette} accent picker from the ClickGUI module no longer exists as a
 * separate control — every palette it exposed is now a real theme in this list.
 */
public final class Themes {

	/** Neutral glass identity and the default for new and existing profiles. */
	public static final ThemeDefinition VYLO = ThemeDefinition.builder("vylo", "Transparent Glass")
			.blurb("VYLO's neutral glass default")
			.accent(0xFFE4E4E7)
			.accentSecondary(0xFFB8B8BE)
			.accentTertiary(0xFFFFFFFF)
			.gradient(0xFFF4F4F5, 0xFF9B9BA2)
			.background(0x99070709)
			.backgroundGlow(0x00000000)
			.panel(0x72505056)
			.panelHover(0x8C68686E)
			.border(0x669A9AA1)
			.textPrimary(0xFFF4F4F5)
			.textMuted(0xFFB6B6BC)
			.textOnAccent(0xFF151518)
			.iconIdle(0xFFB6B6BC)
			.iconSelected(0xFFE4E4E7)
			.glow(0x33FFFFFF)
			.logoGradient(0xFFE4E4E7, 0xFF9B9BA2)
			.rim(0.3f)
			.build();

	/** The previous VYLO cyan-and-violet default remains available as a selectable preset. */
	public static final ThemeDefinition PRISMATIC = ThemeDefinition.builder("prismatic", "Prismatic")
			.blurb("The previous cyan and violet glass")
			.accent(0xFF65E6FF)
			.accentSecondary(0xFFB89CFF)
			.accentTertiary(0xFFD5F8FF)
			.gradient(0xFF65E6FF, 0xFFB89CFF)
			.background(0xFF080D19)
			.backgroundGlow(0x406A65FF)
			.panel(0xD9162033)
			.panelHover(0xE01D2D45)
			.border(0xFF6389A5)
			.textPrimary(0xFFF0F8FF)
			.textMuted(0xFF9BB1C8)
			.textOnAccent(0xFF091522)
			.iconIdle(0xFF9BB1C8)
			.iconSelected(0xFF65E6FF)
			.glow(0x5065E6FF)
			.logoGradient(0xFF65E6FF, 0xFFB89CFF)
			.rim(0.32f)
			.build();

	/**
	 * Clove — a playful, mischievous pink/lilac/light-blue palette on a near-black plum base.
	 * Inspired only by a colour mood and the butterfly motif; no third-party art or names.
	 */
	public static final ThemeDefinition CLOVE = ThemeDefinition.builder("clove", "Clove")
			.blurb("Pink and lilac butterflies")
			.accent(0xFFFF8FD6)
			.accentSecondary(0xFFC77DFF)
			.accentTertiary(0xFF7DB8FF)
			.gradient(0xFFFF8FD6, 0xFF7B4DE0)
			.background(0xFF0F0B14)
			.backgroundGlow(0x407B4DE0)
			.panel(0xF01B1424)
			.panelHover(0xF0271C36)
			// Spec'd as #4A3560; lifted to #7A5C96 because the original read at only 1.68:1
			// against the panel. This keeps the plum tone but clears the 3:1 non-text bar.
			.border(0xFF7A5C96)
			.textPrimary(0xFFF7EEFF)
			.textMuted(0xFFA99BC0)
			.textOnAccent(0xFF0F0B14)
			.iconIdle(0xFFC77DFF)
			.iconSelected(0xFFFF8FD6)
			.glow(0x59C77DFF)
			.logoGradient(0xFFFF8FD6, 0xFF7B4DE0)
			.rim(0.20f)
			.build();

	/** Frost — icy cyan on a deep navy base, with a cold steel border. */
	public static final ThemeDefinition FROST = ThemeDefinition.builder("frost", "Frost")
			.blurb("Icy cyan and deep blue")
			.accent(0xFF6FE3FF)
			.accentSecondary(0xFFB9E8FF)
			.accentTertiary(0xFFD9F2FF)
			.gradient(0xFF6FE3FF, 0xFF2E7DFF)
			.background(0xFF04080F)
			.backgroundGlow(0x402E7DFF)
			.panel(0xF00C1420)
			.panelHover(0xF0141F2E)
			.border(0xFF4A7CA8)
			.textPrimary(0xFFEAF6FF)
			.textMuted(0xFF9DB6CC)
			.textOnAccent(0xFF04131F)
			.iconIdle(0xFF9DB6CC)
			.iconSelected(0xFF6FE3FF)
			.glow(0x596FE3FF)
			.logoGradient(0xFF6FE3FF, 0xFF2E7DFF)
			.rim(0.24f)
			.build();

	/** Verdant — fresh mint over a dark forest green. */
	public static final ThemeDefinition VERDANT = ThemeDefinition.builder("verdant", "Verdant")
			.blurb("Fresh mint and jade")
			.accent(0xFF5FE3A1)
			.accentSecondary(0xFF8CF0C0)
			.accentTertiary(0xFFC6FADC)
			.gradient(0xFF5FE3A1, 0xFF14875A)
			.background(0xFF030C08)
			.backgroundGlow(0x4014875A)
			.panel(0xF0091611)
			.panelHover(0xF0122219)
			.border(0xFF3E8A64)
			.textPrimary(0xFFE9FFF3)
			.textMuted(0xFF9CC2AE)
			.textOnAccent(0xFF03150C)
			.iconIdle(0xFF9CC2AE)
			.iconSelected(0xFF5FE3A1)
			.glow(0x595FE3A1)
			.logoGradient(0xFF5FE3A1, 0xFF14875A)
			.rim(0.20f)
			.build();

	/** Amethyst — violet bloom on a deep indigo base. */
	public static final ThemeDefinition AMETHYST = ThemeDefinition.builder("amethyst", "Amethyst")
			.blurb("Rich violet and indigo")
			.accent(0xFFB388FF)
			.accentSecondary(0xFFE0AFFF)
			.accentTertiary(0xFFFFC4F0)
			.gradient(0xFFB388FF, 0xFF7C1FD0)
			.background(0xFF090512)
			.backgroundGlow(0x407C1FD0)
			.panel(0xF0120B1F)
			.panelHover(0xF01B1230)
			.border(0xFF7A57B0)
			.textPrimary(0xFFF4ECFF)
			.textMuted(0xFFB5A4D4)
			.textOnAccent(0xFF0B0518)
			.iconIdle(0xFFB5A4D4)
			.iconSelected(0xFFB388FF)
			.glow(0x59B388FF)
			.logoGradient(0xFFB388FF, 0xFF7C1FD0)
			.rim(0.22f)
			.build();

	/** Ember — molten orange and red, the warm counterpart to Frost. */
	public static final ThemeDefinition EMBER = ThemeDefinition.builder("ember", "Ember")
			.blurb("Molten orange and red")
			.accent(0xFFFF8A4C)
			.accentSecondary(0xFFFFB884)
			.accentTertiary(0xFFFFD9B0)
			.gradient(0xFFFF8A4C, 0xFFE3321F)
			.background(0xFF0C0603)
			.backgroundGlow(0x40E3321F)
			.panel(0xF0190F08)
			.panelHover(0xF024160E)
			.border(0xFF9A5730)
			.textPrimary(0xFFFDF1E8)
			.textMuted(0xFFC4A48C)
			.textOnAccent(0xFF160803)
			.iconIdle(0xFFC4A48C)
			.iconSelected(0xFFFF8A4C)
			.glow(0x59FF8A4C)
			.logoGradient(0xFFFF8A4C, 0xFFE3321F)
			.rim(0.24f)
			.build();

	/** Sunset — coral fading into magenta. */
	public static final ThemeDefinition SUNSET = ThemeDefinition.builder("sunset", "Sunset")
			.blurb("Coral fading into magenta")
			.accent(0xFFFF7A9C)
			.accentSecondary(0xFFFFA36B)
			.accentTertiary(0xFFFFC8B0)
			.gradient(0xFFFFA36B, 0xFFD9468F)
			.background(0xFF0E060A)
			.backgroundGlow(0x40D9468F)
			.panel(0xF01B0D15)
			.panelHover(0xF0271420)
			.border(0xFFA55E7C)
			.textPrimary(0xFFFFF0F4)
			.textMuted(0xFFD2A6B7)
			.textOnAccent(0xFF180710)
			.iconIdle(0xFFD2A6B7)
			.iconSelected(0xFFFF7A9C)
			.glow(0x59FF7A9C)
			.logoGradient(0xFFFFA36B, 0xFFD9468F)
			.rim(0.20f)
			.build();

	/** Mono — no colour at all: silver on graphite, with a brighter metallic rim. */
	public static final ThemeDefinition MONO = ThemeDefinition.builder("mono", "Mono")
			.blurb("Graphite and silver, no colour")
			.accent(0xFFE8E8EA)
			.accentSecondary(0xFFFFFFFF)
			.accentTertiary(0xFFBFBFC6)
			.gradient(0xFFFFFFFF, 0xFF8E8E98)
			.background(0xFF070707)
			.backgroundGlow(0x00000000)
			.panel(0xDB0E0E10)
			.panelHover(0xDB18181C)
			// Graphite, lifted from #55555E to clear the 3:1 non-text bar over this panel.
			.border(0xFF6A6A74)
			.textPrimary(0xFFF5F5F6)
			.textMuted(0xFFA4A4AC)
			.textOnAccent(0xFF111113)
			.iconIdle(0xFFA4A4AC)
			.iconSelected(0xFFE8E8EA)
			.glow(0x33FFFFFF)
			.logoGradient(0xFFE8E8EA, 0xFF8E8E98)
			.rim(0.38f)
			.build();

	/** Discord — the legacy purple/blue accent still used by older configs. */
	public static final ThemeDefinition DISCORD = ThemeDefinition.builder("discord", "Discord")
			.blurb("Legacy purple/blue accent")
			.accent(0xFF5865F2)
			.accentSecondary(0xFFFFFFFF)
			.accentTertiary(0xFF5865F2)
			.gradient(0xFF5865F2, 0xFF5865F2)
			.background(0xFF0C0C0C)
			.backgroundGlow(0x00000000)
			.panel(0xDB121212)
			.panelHover(0xDB151515)
			.border(0x33FFFFFF)
			.textPrimary(0xFFF0F0F0)
			.textMuted(0xFF8A8A8E)
			.textOnAccent(0xFF101010)
			.iconIdle(0xFF8A8A8E)
			.iconSelected(0xFF5865F2)
			.glow(0x335865F2)
			.logoGradient(0xFF5865F2, 0xFF5865F2)
			.build();

	/** System — the legacy pink accent used before the theme registry existed. */
	public static final ThemeDefinition SYSTEM = ThemeDefinition.builder("system", "System")
			.blurb("Legacy pink accent")
			.accent(0xFF9B6DFF)
			.accentSecondary(0xFFFFFFFF)
			.accentTertiary(0xFF9B6DFF)
			.gradient(0xFF9B6DFF, 0xFF9B6DFF)
			.background(0xFF0C0C0C)
			.backgroundGlow(0x00000000)
			.panel(0xDB121212)
			.panelHover(0xDB151515)
			.border(0x33FFFFFF)
			.textPrimary(0xFFF0F0F0)
			.textMuted(0xFF8A8A8E)
			.textOnAccent(0xFF101010)
			.iconIdle(0xFF8A8A8E)
			.iconSelected(0xFF9B6DFF)
			.glow(0x339B6DFF)
			.logoGradient(0xFF9B6DFF, 0xFF9B6DFF)
			.build();

	/** Goon — the legacy near-white accent on a soft grey. */
	public static final ThemeDefinition GOON = ThemeDefinition.builder("goon", "Goon")
			.blurb("Legacy near-white accent")
			.accent(0xFFEFEFEF)
			.accentSecondary(0xFF8A8A8E)
			.accentTertiary(0xFFEFEFEF)
			.gradient(0xFFEFEFEF, 0xFFEFEFEF)
			.background(0xFF0C0C0C)
			.backgroundGlow(0x00000000)
			.panel(0xDB121212)
			.panelHover(0xDB151515)
			.border(0x33FFFFFF)
			.textPrimary(0xFFF0F0F0)
			.textMuted(0xFF8A8A8E)
			.textOnAccent(0xFF101010)
			.iconIdle(0xFF8A8A8E)
			.iconSelected(0xFFEFEFEF)
			.glow(0x33EFEFEF)
			.logoGradient(0xFFEFEFEF, 0xFFEFEFEF)
			.build();

	/** Blood — the legacy red accent on black. */
	public static final ThemeDefinition BLOOD = ThemeDefinition.builder("blood", "Blood")
			.blurb("Legacy red accent on black")
			.accent(0xFFCE3540)
			.accentSecondary(0xFF1A1A1A)
			.accentTertiary(0xFFCE3540)
			.gradient(0xFFCE3540, 0xFFCE3540)
			.background(0xFF0C0C0C)
			.backgroundGlow(0x00000000)
			.panel(0xDB121212)
			.panelHover(0xDB151515)
			.border(0x33FFFFFF)
			.textPrimary(0xFFF0F0F0)
			.textMuted(0xFF8A8A8E)
			.textOnAccent(0xFF101010)
			.iconIdle(0xFF8A8A8E)
			.iconSelected(0xFFCE3540)
			.glow(0x33CE3540)
			.logoGradient(0xFFCE3540, 0xFFCE3540)
			.build();

	/** Signal Blue — the legacy bright blue accent. */
	public static final ThemeDefinition SIGNAL_BLUE = ThemeDefinition.builder("signal_blue", "Signal Blue")
			.blurb("Legacy bright blue accent")
			.accent(0xFF0057FF)
			.accentSecondary(0xFFF8F7F4)
			.accentTertiary(0xFF0057FF)
			.gradient(0xFF0057FF, 0xFF0057FF)
			.background(0xFF0C0C0C)
			.backgroundGlow(0x00000000)
			.panel(0xDB121212)
			.panelHover(0xDB151515)
			.border(0x33FFFFFF)
			.textPrimary(0xFFF0F0F0)
			.textMuted(0xFF8A8A8E)
			.textOnAccent(0xFF101010)
			.iconIdle(0xFF8A8A8E)
			.iconSelected(0xFF0057FF)
			.glow(0x330057FF)
			.logoGradient(0xFF0057FF, 0xFF0057FF)
			.build();

	/** Royal Iris — the legacy yellow accent on purple. */
	public static final ThemeDefinition ROYAL_IRIS = ThemeDefinition.builder("royal_iris", "Royal Iris")
			.blurb("Legacy yellow on purple")
			.accent(0xFFFFF275)
			.accentSecondary(0xFF3A0CA3)
			.accentTertiary(0xFFFFF275)
			.gradient(0xFFFFF275, 0xFFFFF275)
			.background(0xFF0C0C0C)
			.backgroundGlow(0x00000000)
			.panel(0xDB121212)
			.panelHover(0xDB151515)
			.border(0x33FFFFFF)
			.textPrimary(0xFFF0F0F0)
			.textMuted(0xFF8A8A8E)
			.textOnAccent(0xFF101010)
			.iconIdle(0xFF8A8A8E)
			.iconSelected(0xFFFFF275)
			.glow(0x33FFF275)
			.logoGradient(0xFFFFF275, 0xFFFFF275)
			.build();

	/** Lime — the legacy neon green accent. */
	public static final ThemeDefinition LIME = ThemeDefinition.builder("lime", "Lime")
			.blurb("Legacy neon green accent")
			.accent(0xFFB6FF2E)
			.accentSecondary(0xFF23262F)
			.accentTertiary(0xFFB6FF2E)
			.gradient(0xFFB6FF2E, 0xFFB6FF2E)
			.background(0xFF0C0C0C)
			.backgroundGlow(0x00000000)
			.panel(0xDB121212)
			.panelHover(0xDB151515)
			.border(0x33FFFFFF)
			.textPrimary(0xFFF0F0F0)
			.textMuted(0xFF8A8A8E)
			.textOnAccent(0xFF101010)
			.iconIdle(0xFF8A8A8E)
			.iconSelected(0xFFB6FF2E)
			.glow(0x33B6FF2E)
			.logoGradient(0xFFB6FF2E, 0xFFB6FF2E)
			.build();

	/** Dragonfruit — the legacy pink accent on dark purple. */
	public static final ThemeDefinition DRAGONFRUIT = ThemeDefinition.builder("dragonfruit", "Dragonfruit")
			.blurb("Legacy pink on dark purple")
			.accent(0xFFFF4696)
			.accentSecondary(0xFF1E1033)
			.accentTertiary(0xFFFF4696)
			.gradient(0xFFFF4696, 0xFFFF4696)
			.background(0xFF0C0C0C)
			.backgroundGlow(0x00000000)
			.panel(0xDB121212)
			.panelHover(0xDB151515)
			.border(0x33FFFFFF)
			.textPrimary(0xFFF0F0F0)
			.textMuted(0xFF8A8A8E)
			.textOnAccent(0xFF101010)
			.iconIdle(0xFF8A8A8E)
			.iconSelected(0xFFFF4696)
			.glow(0x33FF4696)
			.logoGradient(0xFFFF4696, 0xFFFF4696)
			.build();

	/** Mint — the legacy green accent on cream. */
	public static final ThemeDefinition MINT = ThemeDefinition.builder("mint", "Mint")
			.blurb("Legacy green on cream")
			.accent(0xFF064E3B)
			.accentSecondary(0xFFF8E7C9)
			.accentTertiary(0xFF064E3B)
			.gradient(0xFF064E3B, 0xFF064E3B)
			.background(0xFF0C0C0C)
			.backgroundGlow(0x00000000)
			.panel(0xDB121212)
			.panelHover(0xDB151515)
			.border(0x33FFFFFF)
			.textPrimary(0xFFF0F0F0)
			.textMuted(0xFF8A8A8E)
			.textOnAccent(0xFF101010)
			.iconIdle(0xFF8A8A8E)
			.iconSelected(0xFF064E3B)
			.glow(0x33064E3B)
			.logoGradient(0xFF064E3B, 0xFF064E3B)
			.build();

	/** Ultra Violet — the legacy violet accent. */
	public static final ThemeDefinition ULTRA_VIOLET = ThemeDefinition.builder("ultra_violet", "Ultra Violet")
			.blurb("Legacy violet accent")
			.accent(0xFF6A00F4)
			.accentSecondary(0xFFFFD6A5)
			.accentTertiary(0xFF6A00F4)
			.gradient(0xFF6A00F4, 0xFF6A00F4)
			.background(0xFF0C0C0C)
			.backgroundGlow(0x00000000)
			.panel(0xDB121212)
			.panelHover(0xDB151515)
			.border(0x33FFFFFF)
			.textPrimary(0xFFF0F0F0)
			.textMuted(0xFF8A8A8E)
			.textOnAccent(0xFF101010)
			.iconIdle(0xFF8A8A8E)
			.iconSelected(0xFF6A00F4)
			.glow(0x336A00F4)
			.logoGradient(0xFF6A00F4, 0xFF6A00F4)
			.build();

	/** Your Color — mirrors the custom colour picker; resolved dynamically from your profile. */
	public static final ThemeDefinition YOUR_COLOR = ThemeDefinition.builder("your_color", "Your Color")
			.blurb("Your custom colour")
			.dynamicAccent()
			.accentSecondary(0xFFFFFFFF)
			.accentTertiary(0xFFFFFFFF)
			.gradient(0xFF9B6DFF, 0xFFFFFFFF)
			.background(0xFF0C0C0C)
			.backgroundGlow(0x00000000)
			.panel(0xDB121212)
			.panelHover(0xDB151515)
			.border(0x33FFFFFF)
			.textPrimary(0xFFF0F0F0)
			.textMuted(0xFF8A8A8E)
			.textOnAccent(0xFF101010)
			.glow(0x339B6DFF)
			.logoGradient(0xFF9B6DFF, 0xFFFFFFFF)
			.build();

	/** Order here is the order shown in the Themes list. */
	public static final ThemeDefinition[] ALL = {VYLO, PRISMATIC, CLOVE, FROST, VERDANT, AMETHYST, EMBER, SUNSET, MONO, DISCORD, SYSTEM, GOON, BLOOD, SIGNAL_BLUE, ROYAL_IRIS, LIME, DRAGONFRUIT, MINT, ULTRA_VIOLET, YOUR_COLOR};

	private Themes() {
	}
}
