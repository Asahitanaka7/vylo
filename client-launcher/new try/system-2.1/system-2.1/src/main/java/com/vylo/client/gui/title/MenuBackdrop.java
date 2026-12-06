/*
 * This file is part of VYLO Client.
 *
 * Copyright (c) 2026 VYLO Company and project contributors.
 *
 * VYLO Client is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 */

package com.vylo.client.gui.title;

import com.vylo.client.gui.Theme;
import com.vylo.client.render.Render2D;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.texture.NativeImage;
import net.minecraft.client.texture.NativeImageBackedTexture;
import net.minecraft.util.Identifier;

import javax.imageio.ImageIO;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.InputStream;
import java.util.Random;

/**
 * The four rotating title-screen backdrops.
 *
 * <p>Art lives at {@code assets/system/textures/gui/menu/bg_1.png} through
 * {@code bg_4.png}. Replace those four files to use your own wallpapers; the
 * screen picks them up automatically. Nothing is hard-coded to the generated
 * placeholders.
 *
 * <p>Each source is downsampled to 640 pixels wide and run through a separable
 * box blur once, on the render thread, the first time it is needed. That baked
 * texture is what the screen draws full-screen, so the result is the soft
 * out-of-focus look of the reference without a per-frame shader. Decoding is
 * spread over frames (one image per frame) so opening the menu never stalls.
 */
public final class MenuBackdrop {

	private static final int COUNT = 4;
	private static final int TARGET_WIDTH = 640;
	private static final long HOLD_MS = 18_000L;
	private static final long FADE_MS = 1_600L;

	private static final Identifier[] BAKED = new Identifier[COUNT];
	private static final int[] WIDTH = new int[COUNT];
	private static final int[] HEIGHT = new int[COUNT];
	private static final boolean[] ATTEMPTED = new boolean[COUNT];

	private static int current;
	private static int previous = -1;
	private static long switchedAt;
	private static long lastSwitch;
	private static int loadCursor;

	// ------------------------------------------------------------------ particles
	private static final int MOTES = 26;
	private static final int BUTTERFLIES = 4;

	private static final float[] moteX = new float[MOTES];
	private static final float[] moteY = new float[MOTES];
	private static final float[] motePhase = new float[MOTES];
	private static final float[] moteSpeed = new float[MOTES];
	private static final float[] moteSize = new float[MOTES];
	private static final int[] moteColor = new int[MOTES];

	private static final float[] flyX = new float[BUTTERFLIES];
	private static final float[] flyY = new float[BUTTERFLIES];
	private static final float[] flySize = new float[BUTTERFLIES];
	private static final float[] flyPhase = new float[BUTTERFLIES];

	private static boolean seeded;

	private MenuBackdrop() {
	}

	// ------------------------------------------------------------------- public api
	/** Draws the whole wallpaper stack: cover art, grade, vignette and drifting motes. */
	public static void render(DrawContext context, int screenWidth, int screenHeight, long now) {
		update(now);
		drawWallpaper(context, screenWidth, screenHeight, now);
		drawGrade(context, screenWidth, screenHeight);
		drawParticles(context, screenWidth, screenHeight, now);
	}

	// --------------------------------------------------------------------- loading
	private static Identifier source(int index) {
		return Identifier.of("system", "textures/gui/menu/bg_" + (index + 1) + ".png");
	}

	private static Identifier baked(int index) {
		return Identifier.of("system", "menu/backdrop_" + (index + 1));
	}

	private static void update(long now) {
		if (lastSwitch == 0L) {
			lastSwitch = now;
			switchedAt = now - FADE_MS;
		}

		loadOne();

		if (BAKED[current] == null) {
			int fallback = firstLoaded();
			if (fallback >= 0)
				current = fallback;
		}

		if (now - lastSwitch >= HOLD_MS) {
			int next = nextLoaded();
			if (next >= 0 && next != current) {
				previous = current;
				current = next;
				switchedAt = now;
			}
			lastSwitch = now;
		}
	}

	/** Decodes at most one wallpaper per frame, so four 1080p sources never hitch. */
	private static void loadOne() {
		for (int i = 0; i < COUNT; i++) {
			int index = (loadCursor + i) % COUNT;
			if (ATTEMPTED[index])
				continue;

			loadCursor = (index + 1) % COUNT;
			ATTEMPTED[index] = true;
			bake(index);
			return;
		}
	}

	private static int firstLoaded() {
		for (int i = 0; i < COUNT; i++)
			if (BAKED[i] != null)
				return i;
		return -1;
	}

	private static int nextLoaded() {
		for (int i = 1; i <= COUNT; i++) {
			int index = (current + i) % COUNT;
			if (BAKED[index] != null)
				return index;
		}
		return -1;
	}

	/**
	 * Reads a wallpaper, downsamples it and bakes the blur into a texture.
	 * Any failure just marks the slot as missing and the next one is used.
	 */
	private static void bake(int index) {
		MinecraftClient client = MinecraftClient.getInstance();
		if (client == null || client.getResourceManager() == null)
			return;

		try {
			var resource = client.getResourceManager().getResource(source(index)).orElse(null);
			if (resource == null)
				return;

			BufferedImage decoded;
			try (InputStream in = resource.getInputStream()) {
				decoded = ImageIO.read(in);
			}
			if (decoded == null || decoded.getWidth() <= 0 || decoded.getHeight() <= 0)
				return;

			int width = Math.min(TARGET_WIDTH, decoded.getWidth());
			int height = Math.max(1, Math.round(decoded.getHeight() * (width / (float) decoded.getWidth())));

			BufferedImage small = new BufferedImage(width, height, BufferedImage.TYPE_INT_ARGB);
			Graphics2D graphics = small.createGraphics();
			graphics.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
			graphics.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
			graphics.drawImage(decoded, 0, 0, width, height, null);
			graphics.dispose();

			int[] pixels = small.getRGB(0, 0, width, height, null, 0, width);
			pixels = blur(pixels, width, height, 3);
			pixels = blur(pixels, width, height, 1);

			NativeImage image = new NativeImage(NativeImage.Format.RGBA, width, height, false);
			for (int y = 0; y < height; y++) {
				int row = y * width;
				for (int x = 0; x < width; x++)
					image.setColorArgb(x, y, pixels[row + x]);
			}

			Identifier id = baked(index);
			NativeImageBackedTexture texture = new NativeImageBackedTexture(() -> "vylo_menu_backdrop", image);
			client.getTextureManager().registerTexture(id, texture);
			texture.upload();

			WIDTH[index] = width;
			HEIGHT[index] = height;
			BAKED[index] = id;
		} catch (Throwable ignored) {
			// A missing or unreadable wallpaper is not fatal; the others still rotate.
		}
	}

	// -------------------------------------------------------------------- rendering
	private static void drawWallpaper(DrawContext context, int screenWidth, int screenHeight, long now) {
		Identifier front = BAKED[current];
		if (front == null) {
			fallback(context, screenWidth, screenHeight);
			return;
		}

		float progress = previous < 0 ? 1f : Math.min(1f, (now - switchedAt) / (float) FADE_MS);
		progress = progress * progress * (3f - 2f * progress);

		float zoom = 1.035f + 0.018f * Math.min(1f, (now - switchedAt) / (float) HOLD_MS);

		if (previous >= 0 && BAKED[previous] != null) {
			drawCover(context, BAKED[previous], WIDTH[previous], HEIGHT[previous],
					screenWidth, screenHeight, zoom, 0xFFFFFFFF);
			if (progress >= 1f)
				previous = -1;
		}

		int alpha = previous < 0 ? 255 : Math.round(progress * 255f);
		drawCover(context, front, WIDTH[current], HEIGHT[current],
				screenWidth, screenHeight, zoom, (alpha << 24) | 0xFFFFFF);
	}

	private static void drawCover(DrawContext context, Identifier texture, int textureWidth, int textureHeight,
			int screenWidth, int screenHeight, float zoom, int color) {
		if (textureWidth <= 0 || textureHeight <= 0)
			return;

		float scale = Math.max(screenWidth / (float) textureWidth, screenHeight / (float) textureHeight) * zoom;
		float width = textureWidth * scale;
		float height = textureHeight * scale;
		float x = (screenWidth - width) / 2f;
		float y = (screenHeight - height) / 2f;

		Render2D.drawRoundImage(context, x, y, width, height, 0f, texture, color);
	}

	/** Used only when all four wallpapers are absent. */
	private static void fallback(DrawContext context, int screenWidth, int screenHeight) {
		int bands = 48;
		int top = 0xFF0A0617;
		int middle = 0xFF2A1A4B;
		int bottom = 0xFF080511;
		for (int i = 0; i < bands; i++) {
			float t = i / (float) (bands - 1);
			int color = t < 0.55f
					? Theme.lerp(top, middle, t / 0.55f)
					: Theme.lerp(middle, bottom, (t - 0.55f) / 0.45f);
			int y0 = Math.round(screenHeight * i / (float) bands);
			int y1 = Math.round(screenHeight * (i + 1) / (float) bands) + 1;
			context.fill(0, y0, screenWidth, y1, color);
		}

		MenuIcons.glow(context, screenWidth * 0.2f, screenHeight * 0.55f, screenHeight * 0.9f, 0x24FFB066);
		MenuIcons.glow(context, screenWidth * 0.62f, screenHeight * 0.2f, screenHeight * 1.1f, 0x2A8F5CFF);
	}

	private static void drawGrade(DrawContext context, int screenWidth, int screenHeight) {
		// Dark violet grade: heavier at the edges, lighter through the middle.
		int bands = 64;
		int top = 0xE80A0718;
		int middle = 0x2E0A0718;
		int lower = 0x8A0A0718;
		for (int i = 0; i < bands; i++) {
			float t = i / (float) (bands - 1);
			int color;
			if (t < 0.45f)
				color = Theme.lerp(top, middle, t / 0.45f);
			else if (t < 0.8f)
				color = Theme.lerp(middle, lower, (t - 0.45f) / 0.35f);
			else
				color = Theme.lerp(lower, 0xEE070411, (t - 0.8f) / 0.2f);

			int y0 = Math.round(screenHeight * i / (float) bands);
			int y1 = Math.round(screenHeight * (i + 1) / (float) bands) + 1;
			context.fill(0, y0, screenWidth, y1, color);
		}

		context.fill(0, 0, screenWidth, screenHeight, 0x14180A34);

		MenuIcons.glow(context, screenWidth * 0.12f, screenHeight * 0.56f, screenHeight * 0.62f, 0x16FFB066);
		MenuIcons.glow(context, screenWidth * 0.5f, screenHeight * 0.08f, screenHeight * 0.9f, 0x18A46BFF);
		MenuIcons.glow(context, screenWidth * 0.9f, screenHeight * 0.6f, screenHeight * 0.55f, 0x12FFC078);

		Render2D.drawRoundImage(context, 0, 0, screenWidth, screenHeight, 0f, MenuIcons.VIGNETTE, 0xFFFFFFFF);

		// Slight top and bottom weight so the chrome always reads over bright art.
		for (int i = 0; i < 10; i++) {
			int alpha = 18 - i * 2;
			if (alpha <= 0)
				continue;
			context.fill(0, i * 2, screenWidth, (i + 1) * 2, Theme.withAlpha(0x05030C, alpha * 4));
			context.fill(0, screenHeight - (i + 1) * 3, screenWidth, screenHeight - i * 3,
					Theme.withAlpha(0x05030C, alpha * 5));
		}
	}

	// -------------------------------------------------------------------- particles
	private static void seed() {
		if (seeded)
			return;
		seeded = true;

		Random random = new Random(0x56594C4FL);
		int[] palette = {0xFFFFC078, 0xFFC39BFF, 0xFF9FE8FF, 0xFFF6E7FF};

		for (int i = 0; i < MOTES; i++) {
			moteX[i] = random.nextFloat();
			moteY[i] = random.nextFloat();
			motePhase[i] = random.nextFloat() * 6.2831855f;
			moteSpeed[i] = 0.006f + random.nextFloat() * 0.012f;
			moteSize[i] = 2f + random.nextFloat() * 7f;
			moteColor[i] = palette[random.nextInt(palette.length)];
		}

		float[] xs = {0.075f, 0.715f, 0.94f, 0.24f};
		float[] ys = {0.30f, 0.26f, 0.52f, 0.70f};
		float[] sizes = {42f, 24f, 30f, 18f};
		for (int i = 0; i < BUTTERFLIES; i++) {
			flyX[i] = xs[i];
			flyY[i] = ys[i];
			flySize[i] = sizes[i];
			flyPhase[i] = random.nextFloat() * 6.2831855f;
		}
	}

	private static void drawParticles(DrawContext context, int screenWidth, int screenHeight, long now) {
		seed();
		float seconds = (now % 1_000_000L) / 1000f;

		for (int i = 0; i < MOTES; i++) {
			float drift = (moteY[i] - seconds * moteSpeed[i]) % 1.12f;
			if (drift < 0f)
				drift += 1.12f;
			drift -= 0.06f;

			float x = screenWidth * (moteX[i] + (float) Math.sin(motePhase[i] + seconds * 0.22f) * 0.012f);
			float y = screenHeight * drift;
			float alpha = 0.16f + 0.22f * (0.5f + 0.5f * (float) Math.sin(motePhase[i] + seconds * 0.6f));

			MenuIcons.glow(context, x, y, moteSize[i] * 3.4f, Theme.fade(moteColor[i], alpha));
		}

		for (int i = 0; i < BUTTERFLIES; i++) {
			float bob = (float) Math.sin(flyPhase[i] + seconds * 0.35f);
			float x = screenWidth * (flyX[i] + bob * 0.018f);
			float y = screenHeight * (flyY[i] + (float) Math.cos(flyPhase[i] + seconds * 0.27f) * 0.014f);
			float size = flySize[i];
			float flap = 0.86f + 0.14f * Math.abs((float) Math.sin(seconds * 1.7f + flyPhase[i]));

			MenuIcons.glow(context, x, y, size * 3.1f, Theme.fade(0xFFB98CFF, 0.10f));
			Render2D.drawRoundImage(context, x - size * flap / 2f, y - size / 2f, size * flap, size, 0f,
					MenuIcons.LOGO, Theme.fade(0xFFD8C0FF, 0.20f));
		}
	}

	// ------------------------------------------------------------------------ blur
	/** Separable box blur with prefix sums; only runs once per wallpaper. */
	private static int[] blur(int[] source, int width, int height, int radius) {
		int[] horizontal = new int[source.length];
		int[] vertical = new int[source.length];
		int[] a = new int[Math.max(width, height) + 1];
		int[] r = new int[Math.max(width, height) + 1];
		int[] g = new int[Math.max(width, height) + 1];
		int[] b = new int[Math.max(width, height) + 1];

		for (int y = 0; y < height; y++) {
			int row = y * width;
			for (int x = 0; x < width; x++) {
				int pixel = source[row + x];
				a[x + 1] = a[x] + ((pixel >>> 24) & 0xFF);
				r[x + 1] = r[x] + ((pixel >>> 16) & 0xFF);
				g[x + 1] = g[x] + ((pixel >>> 8) & 0xFF);
				b[x + 1] = b[x] + (pixel & 0xFF);
			}
			for (int x = 0; x < width; x++) {
				int x0 = Math.max(0, x - radius);
				int x1 = Math.min(width - 1, x + radius);
				int count = x1 - x0 + 1;
				horizontal[row + x] = (((a[x1 + 1] - a[x0]) / count) << 24)
						| (((r[x1 + 1] - r[x0]) / count) << 16)
						| (((g[x1 + 1] - g[x0]) / count) << 8)
						| ((b[x1 + 1] - b[x0]) / count);
			}
		}

		for (int x = 0; x < width; x++) {
			for (int y = 0; y < height; y++) {
				int pixel = horizontal[y * width + x];
				a[y + 1] = a[y] + ((pixel >>> 24) & 0xFF);
				r[y + 1] = r[y] + ((pixel >>> 16) & 0xFF);
				g[y + 1] = g[y] + ((pixel >>> 8) & 0xFF);
				b[y + 1] = b[y] + (pixel & 0xFF);
			}
			for (int y = 0; y < height; y++) {
				int y0 = Math.max(0, y - radius);
				int y1 = Math.min(height - 1, y + radius);
				int count = y1 - y0 + 1;
				vertical[y * width + x] = (((a[y1 + 1] - a[y0]) / count) << 24)
						| (((r[y1 + 1] - r[y0]) / count) << 16)
						| (((g[y1 + 1] - g[y0]) / count) << 8)
						| ((b[y1 + 1] - b[y0]) / count);
			}
		}

		return vertical;
	}
}
