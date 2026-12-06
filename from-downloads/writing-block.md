# VYLO CLIENT — FIGMA AI PROMPT
## Build ONLY the First Page / Hero Landing Screen

Act as an elite Apple-inspired UI/UX designer and creative frontend developer. Design and implement **ONLY THE FIRST SCREEN of the VYLO Client website**, based closely on the supplied reference image.

Do not build a complete website. Do not add a features page, download page, compatibility section, support section, or footer. The entire task is focused on creating an extraordinary first impression when someone opens the website.

The result should feel like an Apple product launch combined with a futuristic, premium Minecraft PvP client.

## 1. Overall Visual Style

Create a full-screen, cinematic, dark interface with:
- Obsidian-black and midnight-purple backgrounds.
- Elegant violet and pink accent lighting.
- Premium Apple-inspired typography.
- Transparent glass navigation.
- Floating, faceted purple amethyst crystals.
- A dark glossy floor with reflections.
- Atmospheric fog and subtle particles.
- A beautiful Minecraft gameplay preview.
- Minimal, carefully placed UI elements.

The design must feel expensive, clean, futuristic, and polished. Avoid clutter, excessive neon, generic gaming templates, and too many cards.

## 2. Full-Screen Animated Background — Highest Priority

The background must fill the entire first viewport, edge to edge, with no visible gaps.

Create a cinematic environment featuring large, floating, angular purple crystals around the left and right edges of the screen.

Crystal appearance:
- Dark amethyst and obsidian surfaces.
- Faceted geometric shapes.
- Glowing violet edges.
- Subtle pink and lavender reflections.
- Dark translucent interiors.
- Realistic highlights and soft shadows.
- A restrained, premium bloom effect.

### Real animation

The crystals must not be static decorations.

Implement:
- Slow continuous crystal rotation.
- Gentle floating motion.
- Small crystal fragments drifting in the distance.
- Subtle cursor-responsive parallax.
- Animated violet highlights traveling across crystal edges.
- Soft, slowly moving atmospheric fog.
- Tiny floating particles.
- Subtle changes in purple ambient lighting.

Different crystals must move at different speeds and depths to create cinematic parallax.

Keep the middle of the screen dark enough for the headline and buttons to remain readable.

### Reflective floor

The lower part of the screen should look like polished black obsidian glass.

It must show:
- Soft reflections of the purple crystals.
- Violet light pools.
- Pink and lavender highlights.
- Gentle, animated reflection changes.
- A gradual fade into darkness toward the foreground.

Use actual 3D rendering and reflections where practical. If full reflections are too expensive, create a convincing approximation with layered visuals, gradients, blur, masks, and perspective transforms.

### Implementation

For a coded frontend, use the existing project framework or React with Three.js/React Three Fiber if available.

Create lightweight CSS and WebGL animations. Avoid unnecessary performance costs.

If real-time 3D is unavailable, create the closest possible layered cinematic effect.

Respect reduced-motion settings and provide a static fallback for mobile or low-powered devices.

## 3. Premium Floating Navigation

Position a compact, rounded glass navbar near the top of the screen.

Style:
- Translucent black glass.
- Fine, low-opacity violet border.
- Background blur.
- Subtle reflections along the upper edge.
- Soft shadow.
- Elegant rounded corners.
- Generous horizontal spacing.

Left side:
- VYLO butterfly/wing-inspired logo.
- VYLO wordmark.
- Small CLIENT badge.

Center:
- Home
- Features
- Download
- Support
- Community

Right side:
- Discord button.
- Purple gradient Download button.

Add subtle hover animations and a thin violet active indicator.

These links should be prepared for future website sections, but do not create those sections now. Use appropriate placeholders or configurable links where destinations are not yet available.

On mobile, replace the desktop navigation with a clean, functional menu.

## 4. Hero Content

Use a refined two-column composition.

The left side contains the text and buttons. The right side contains the cinematic Minecraft preview.

Keep the content vertically centered, with enough negative space to make the page feel premium.

### Exact text

Small glass badge:

"MINECRAFT JAVA EDITION · FABRIC"

Main headline:

"VYLO Client"

Second headline:

"Play Better."

Apply a subtle violet-to-pink gradient to "Better."

Supporting description:

"A premium Minecraft client built for performance, smooth gameplay, and a cleaner gaming experience."

Primary button:

"Download VYLO"

Secondary button:

"Join Discord"

Small supporting text:

"Built for Minecraft. Designed for performance."

Below the buttons, add a compact horizontal feature strip containing four items:

- Performance Focused
- Clean UI/UX
- Fabric Mod Support
- PvP Focused

Use small elegant icons, subtle dividers, and restrained purple highlights.

Do not add more marketing sections below the hero.

## 5. Minecraft Gameplay Preview

On the right side, create one large floating, glass-framed Minecraft-inspired visual.

Show a cinematic block-based landscape featuring:
- A twilight purple and pink sky.
- Dark voxel architecture.
- Floating islands or dramatic terrain.
- Purple crystal formations.
- A player character viewed from behind.
- Violet lighting reflected on the environment.

Use a real gameplay screenshot, a supplied visual asset, or an original Minecraft-inspired render if available.

Frame the scene with:
- Rounded corners.
- A fine violet border.
- Soft purple edge lighting.
- Subtle perspective.
- A gentle floating animation.
- A faint glass reflection.

Add only two small floating glass cards:

Card 1:
"VYLO CLIENT"
"Fabric Edition"

Card 2:
"CLIENT VERSION"
"4.0.0"

Keep these cards minimal. Do not show fabricated live FPS values, player counts, or performance benchmarks.

## 6. Typography and Color

Use Inter, Geist, or a similar premium sans-serif.

Desktop headline: approximately 76–112px, adjusted to fit the available space.

Use responsive typography with fluid sizing.

Colors:
- Background: #050509
- Midnight: #090817
- Deep purple: #180C35
- Electric violet: #8B3DFF
- Lavender: #B98AFF
- Pink accent: #E18BFF
- Primary text: #F7F5FF
- Secondary text: #A5A1B8

Use white typography for the primary message and purple gradients only for important accents.

Avoid excessive glow around text.

## 7. Premium Interaction and Motion

Create subtle, polished interactions:
- Slow crystal movement.
- Gentle ambient lighting.
- Small cursor-reactive parallax.
- Smooth button hover states.
- Soft violet button illumination.
- Subtle floating gameplay preview.
- Smooth navbar interactions.
- A minimal animated scroll indicator at the bottom center.

The scroll indicator may suggest that more content will be added later, but do not implement the next section yet.

All animations should feel fluid, intentional, and restrained.

## 8. Responsive Layout

Desktop:
- Full cinematic crystal environment.
- Left-aligned hero text.
- Large gameplay preview on the right.
- Floating navbar.

Tablet:
- Adjust the two-column proportions.
- Reduce crystal complexity.
- Maintain readable typography.

Mobile:
- Stack the headline, buttons, and gameplay preview vertically.
- Use smaller decorative crystals.
- Hide nonessential floating cards.
- Keep the headline and primary download button prominent.
- Avoid horizontal overflow.

## 9. Performance and Quality

- No autoplay audio.
- Keep background video muted if used.
- Optimize images and textures.
- Avoid unnecessary animation loops.
- Pause expensive effects when the page is hidden.
- Respect prefers-reduced-motion.
- Keep buttons accessible.
- Ensure strong text contrast.
- Avoid broken external image dependencies.

The Download and Discord buttons should be functional using configurable destinations. If the actual URLs are unknown, leave clearly identifiable placeholders rather than inventing links.

## 10. Strict Scope

**Build only one viewport: the VYLO Client homepage hero.**

Do not generate:
- A features section.
- A compatibility section.
- A download section below the hero.
- A support section.
- A community section.
- A footer.
- Multiple pages.
- Additional marketing content below the first screen.

The only navigation should be the floating navbar at the top. The only main content should be the hero.

## Final Art Direction

Imagine enormous amethyst crystals floating in a dark obsidian chamber. Their faceted surfaces rotate slowly, catching violet and pink light. Their reflections shimmer across a glossy black floor. Fine particles drift through atmospheric fog. A cinematic Minecraft world floats inside a beautifully illuminated glass frame.

At the center of the experience is the VYLO Client brand, presented with the clarity and confidence of a premium Apple product launch.

**One screen. One atmosphere. One unforgettable first impression.**

Play smarter. Play smoother. Play VYLO.