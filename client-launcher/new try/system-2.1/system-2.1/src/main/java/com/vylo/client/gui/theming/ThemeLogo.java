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

package com.vylo.client.gui.theming;

import com.vylo.client.gui.Theme;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.texture.NativeImage;
import net.minecraft.client.texture.NativeImageBackedTexture;
import net.minecraft.util.Identifier;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;

/**
 * Keeps one gradient-tinted copy of the client logo, rebuilt only when the theme changes.
 *
 * <p>The logo is raster ({@code client_icon.png}), so the gradient is baked into a texture once
 * per theme instead of being computed per frame. The source PNG is decoded exactly once and
 * held in memory; switching themes re-tints those pixels without touching the resource pack
 * again, and a frame never allocates.
 *
 * <p>Tinting uses the source alpha as a mask and paints {@code logoGradientStart} →
 * {@code logoGradientEnd} across the image, so the silhouette (butterfly with heart cutout and
 * sparkle) is preserved exactly. When both stops match — the default VYLO theme — the result is
 * the familiar flat accent-coloured logo.
 */
public final class ThemeLogo {

	public static final Identifier SOURCE = Identifier.of("system", "textures/gui/client_icon.png");

	private static final Identifier TINTED = Identifier.of("system", "theme/logo_tinted");

	private static BufferedImage source;
	private static boolean sourceFailed;

	private static int built = -1;
	private static int cachedStart;
	private static int cachedEnd;
	private static boolean ready;

	private ThemeLogo() {
	}

	/** The texture to draw, already tinted. Falls back to the raw asset if tinting ever fails. */
	public static Identifier get() {
		build();
		return ready ? TINTED : SOURCE;
	}

	/** Rebuilds only when the active theme's gradient no longer matches the cached texture. */
	public static void build() {
		if (ready && built == Theme.logoRevision)
			return;

		if (ready && cachedStart == Theme.logoGradientStart && cachedEnd == Theme.logoGradientEnd) {
			built = Theme.logoRevision;
			return;
		}

		if (!ensureSource())
			return;

		try {
			BufferedImage tinted = new BufferedImage(source.getWidth(), source.getHeight(), BufferedImage.TYPE_INT_ARGB);
			apply(tinted, Theme.logoGradientStart, Theme.logoGradientEnd);

			ByteArrayOutputStream out = new ByteArrayOutputStream();
			ImageIO.write(tinted, "PNG", out);

			NativeImage native0 = NativeImage.read(new ByteArrayInputStream(out.toByteArray()));
			NativeImageBackedTexture texture = new NativeImageBackedTexture(() -> "system_theme_logo", native0);

			MinecraftClient.getInstance().getTextureManager().registerTexture(TINTED, texture);
			texture.upload();

			cachedStart = Theme.logoGradientStart;
			cachedEnd = Theme.logoGradientEnd;
			built = Theme.logoRevision;
			ready = true;
		} catch (Exception ignored) {
			ready = false;
		}
	}

	private static boolean ensureSource() {
		if (source != null)
			return true;

		if (sourceFailed)
			return false;

		try (InputStream in = MinecraftClient.getInstance().getResourceManager()
				.getResource(SOURCE).orElseThrow().getInputStream()) {
			BufferedImage decoded = ImageIO.read(in);
			if (decoded == null) {
				sourceFailed = true;
				return false;
			}

			// Normalise to ARGB so the pixel loop can read and write alpha directly.
			BufferedImage normalised = new BufferedImage(decoded.getWidth(), decoded.getHeight(), BufferedImage.TYPE_INT_ARGB);
			normalised.getGraphics().drawImage(decoded, 0, 0, null);
			source = normalised;

			return true;
		} catch (Exception ignored) {
			sourceFailed = true;
			return false;
		}
	}

	/** Paints a diagonal gradient through the alpha mask. Only runs on a theme switch. */
	private static void apply(BufferedImage image, int from, int to) {
		int width = source.getWidth();
		int height = source.getHeight();

		for (int y = 0; y < height; y++) {
			// Diagonal, top-left → bottom-right, normalised once per row.
			float row = height <= 1 ? 0f : y / (float) (height - 1);

			for (int x = 0; x < width; x++) {
				int pixel = source.getRGB(x, y);
				int alpha = (pixel >>> 24) & 0xFF;

				if (alpha == 0)
					continue;

				float t = width <= 1 ? row : (x / (float) (width - 1) + row) * 0.5f;
				int rgb = Theme.lerp(from, to, t);

				image.setRGB(x, y, (alpha << 24) | (rgb & 0xFFFFFF));
			}
		}
	}
}
