# Master Build Prompt: Phnom Penh New Year 2027 (`N ∞ D`)

Copy and paste the prompt below directly into your `agy` agent (along with your existing `phnom_penh_2027.html` file if you want it to continue from the current build rather than start from scratch).

---

## 1. Main Build Prompt (Copy Everything Inside This Section)

Build an interactive, cinematic 3D New Year 2027 romantic web experience for my girlfriend (**N** & **D**), set on the riverside promenade along **Preah Sisowath Quay** in front of the **Royal Palace of Cambodia** in Phnom Penh.

The deliverable should remain a polished, responsive, **60 FPS mobile-first single-file web application** (Three.js r128 + custom GLSL shaders + procedural Canvas textures + Web Audio API synthesis, with zero external image or audio assets required). Use ACES Filmic tone mapping, exponential night fog, responsive FOV scaling for portrait phones vs. desktop widescreen, and a subtle cinematic vignette.

### A. Real-World Geography & Camera Orientation (CRITICAL)
Match the real Google Street View orientation at **`11.5652078° N, 104.9327867° E`**, standing on the **Preah Sisowath Quay riverside promenade** looking **north-northwest (~343° heading)** — do NOT place the palace directly touching the water or behind the wrong side of the promenade:

- **Foreground Center/Right — Wide Tiled Promenade:** Procedural grid-tiled stone esplanade (`~11.5` units wide) running into the distance. Place a romantic silhouette of a young couple standing together holding hands, seen from behind, looking up at the sky (subtle warm ground rim glow beneath them).
- **Promenade Left Edge — Khmer Street Lamps:** Row of dark iron lamp poles with warm glowing globes, additive amber halos, and faint light pools on the tiles.
- **Promenade Right Edge (`X ≈ +8.8`) — Riverbank & Flags:** Low concrete embankment curb plus a straight receding row of tall slender silver flagpoles with gold finials flying animated waving **Cambodian flags** (procedural canvas texture: blue/red horizontal bands + white 3-tower Angkor Wat silhouette, displaced by a custom GLSL vertex wave shader).
- **Far Right (`X > 9`) — Tonle Sap River:** Wide dark river plane with a custom GLSL water shader featuring dual-layer scrolling noise ripples that catch:
  - Warm amber reflections from embankment street lamps
  - Faint distant lights from the **Chroy Changvar** shoreline across the water
  - Dynamic gold and dusk-rose shimmering reflections whenever overhead fireworks explode or formations glow
- **Left of Promenade — Royal Palace Park:** Wide open manicured dark-green lawn, diagonal paved stone walkways, low trimmed hedges, and widely spaced silhouetted tropical palm trees.
- **Beyond the Park — Preah Sisowath Quay Road:** Dark asphalt strip with tiny continuously moving white headlights (southbound) and red taillights (northbound).
- **Far Left Backdrop — Royal Palace of Cambodia:** Set well back across the park and road, illuminated by warm amber/gold architectural floodlights:
  - Long yellow crenellated perimeter wall topped with golden *sima* finials
  - **Moonlight Pavilion (Chanchhaya Pavilion)** with white colonnade pillars, warm inner glow, multi-tiered ochre-brown Khmer roofs, gold edge trims, and curving roof horns
  - Tall gilded multi-segment **Throne Hall** spire rising behind it, plus a secondary pavilion

### B. Aesthetic, Color Palette & Typography — "Midnight Chaktomuk 2027"
Avoid generic neon, cyberpunk purple/cyan, or "AI slop" fonts (no Inter, Roboto, or Space Grotesk). Use refined warm editorial luxury inspired by Phnom Penh's golden palace roofs reflecting on dark midnight water:

| Role | Name | Hex |
| :--- | :--- | :--- |
| Primary Background / Sky | Midnight Sky | `#060A14` |
| Lower Horizon / Atmospheric Mist | Chaktomuk Horizon | `#0E172A` |
| Primary Accent / Palace & Spires | Palace Gold | `#E8B85A` |
| Bright Gold Highlights / UI Active | Palace Gold Bright | `#F6D78E` |
| Warm Glow / Lanterns / Willows | Temple Amber | `#D98A32` |
| Firework Core Spark | Champagne Spark | `#FFF4D6` |
| Romantic Accent / Heart & Chrysanthemums | Dusk Rose | `#E37B8E` |
| Deep Water Base | River Slate | `#0B1322` |
| Primary Text | Soft Ivory | `#F4EFE6` |
| Secondary / Micro-Labels | Muted Slate | `#9AA5B8` |

- **Typography (Google Fonts):**
  - **Display / Poetic Whispers / Headline:** `Cormorant Garamond` (italic, weights 300–500)
  - **Micro-Labels / Coordinates / Buttons:** `Plus Jakarta Sans` (weights 300–500, uppercase, wide `0.18em–0.28em` tracking)

### C. Sky Dome & Atmospheric Layers
- **Custom GLSL Sky Dome:** Smooth gradient from `#0E172A` at the horizon to `#060A14` zenith, soft warm amber palace floodlight wash on the left-forward horizon, and dynamic full-sky illumination flash driven by firework detonations.
- **Starfield:** ~1,400 stars distributed across the upper hemisphere in Soft Ivory, Palace Gold Bright, and occasional Dusk Rose, softly twinkling.
- **Drifting Night Mist:** Subtle translucent horizon cloud/smoke wisps drifting slowly across the sky.

### D. Exact Interactive Choreography (Section 1)

#### Phase 1 — Locked Upward Opening & 3-Pull Sparkler Cord
- Start with the camera **locked steeply upward (~70° pitch)** looking straight into the starry sky so downward swipes never accidentally orbit the scene.
  - Locked position: `(2.5, 2.6, 18.0)`, look target: `(-1.5, 62.0, -24.0)`.
- Render a **3D golden sparkler cord and tassel** suspended in the center foreground (attached to camera space) with gentle breeze sway, elastic pull stretch, spring-damper recoil, and ~85 live sputtering gold/rose spark particles.
- Minimal translucent HUD:
  - Top-left: `11.5652° N · 104.9328° E — PHNOM PENH` + italic whisper *"Pull the golden spark three times to welcome 2027"*
  - Top-right: Minimal glassmorphic `Sound` toggle pill
  - Bottom-center: Gentle animated down arrow, `Pull down to ignite · 0 of 3`, and 3 circular ember pips that light up with champagne/gold/rose glow per pull.
- Support both **downward drag/swipe** (tension scales continuously with sparkler sizzle + hum audio) and **clean tap fallback** so it feels effortless on phones and laptops:
  - **Pull 1:** D4 chime, ember burst, subtle shake, whisper: *"One spark for every moment we’ve shared"*
  - **Pull 2:** F#4 chime, stronger flash & shake, whisper: *"Two sparks for tonight, under Phnom Penh’s sky"*
  - **Pull 3:** Ignition! Hide cord and pull HUD, launch Phase 2A.

#### Phase 2A — Multi-Firework Celebratory Salvo
- Launch **9 staggered rockets** across the sky with whistling ascent, curving arcs, and receding spark trails.
- Detonate into layered firework styles: **peony** (champagne/gold), **willow** (slow heavy weeping amber trails), **chrysanthemum** (dusk-rose/champagne), **crackle** (ivory/gold), and **ring** (tilted circular shockwave).

#### Phase 2B — Grand `∞` Formation with `N` and `D` Inside
- After ~1.85s of the salvo, coalesce glowing particles into a wide, legible **3D infinity symbol (`∞`)** centered above the scene at `(-1.5, 36.5, -42.0)`:
  - Lemniscate curve stretched vertically enough to leave clean open loops (~1,350 champagne/gold particles).
  - Letter **`N`** centered cleanly inside the **left loop** (sampled from offscreen `<canvas>`).
  - Letter **`D`** centered cleanly inside the **right loop** (sampled from offscreen `<canvas>`).
  - Softly pulsing **Dusk Rose heart-spark** (heart parametric curve + additive rose glow sprite) at the center crossing.
- Play a delicate crystalline Dmaj9 harp/bell arpeggio shimmer on formation bloom.

#### Phase 2C — Cinematic Camera Unlock & Riverside Reveal
- ~2.2s after the `∞` bloom begins, smoothly ease-in-out (`~3.4s`) down and slightly back to the reveal camera:
  - Reveal position: `(2.8, 3.4, 24.5)`, look target: `(-2.5, 14.0, -45.0)`.
- Fade in the warm Dmaj9 ambient night pad.
- Reveal bottom-left editorial block:
  - Kicker: `Preah Sisowath Quay · Phnom Penh`
  - Headline: *`Happy New Year 2027`* (Cormorant Garamond italic)
  - Button: `Continue ↓` (clean hook for Section 2)
- Reveal top-right glassmorphic buttons: `Grand Salvo` (launches an extra 6-rocket salvo + random formation) and `Replay Intro` (cleanly resets state and disposes all particles).
- Enable gentle mouse hover parallax & touch drag look-around (clamped yaw/pitch) plus occasional distant ambient fireworks every ~6.5–11 seconds.

#### Phase 3 — 5.5s Hold, Natural Dissolve & Interactive Tap-Anywhere Sky Fireworks
- Every text/symbol formation follows a clear 3-stage lifecycle:
  1. **Bloom:** `~1.35s` swirl for the opening `∞` (or `~0.72s` expansion for tap formations).
  2. **Hold:** Stay brightly legible for **5.5 seconds** with subtle twinkle and pulsing heart glow.
  3. **Natural Dissolve:** Over `~2.5s`, break apart under gravity and a gentle riverside breeze as cascading golden stardust.
- Once the opening `∞` begins dissolving, fade in a subtle centered pill hint: *"Tap anywhere in the sky to light more fireworks"*.
- Clean clicks/taps (distinguished from camera drags by `< 10px` movement) raycast onto the sky plane (`z = -44`, clamped cleanly above the horizon `x ∈ [-26, 26], y ∈ [20, 46]`) and launch rockets toward that point:
  - Escalate salvo density as she keeps tapping (`1–2` rockets up to `5` layered shells per tap).
  - Frequently bloom (`100%` on first 2 taps, `~68%` thereafter) into a **shuffled non-repeating deck** of romantic 3D formations (sampled from offscreen `<canvas>` or parametric curves), ensuring **`"I LOVE YOU"`** appears early:
    1. `"I LOVE YOU"`
    2. `∞` with **`N`** & **`D`** inside + Dusk Rose heart center
    3. `"N ♡ D"` (rose-colored heart)
    4. `"FOREVER"`
    5. `"HAPPY 2027"`
    6. `"ALWAYS YOU"`
    7. `"YOU & ME"`
    8. Radiant triple-ring 3D **Heart**
- Performance guardrails: Cap `activeBursts` (`≤ 18`) and `activeFormations` (`≤ 2`, smoothly accelerating dissolve of the oldest formation when exceeded) and properly dispose all geometries/materials.

### E. Procedural Web Audio API Synthesizer (Zero External Files)
Build a self-contained `ChaktomukAudio` class initialized on first user gesture with a working mute toggle:
1. Continuous bandpass-filtered **sparkler sizzle** scaled by drag tension and pull count.
2. Continuous lowpass triangle **elastic pull tension hum**.
3. **Pull chimes:** D4 → F#4 → A4 sine + triangle overtones.
4. **Rocket whistles:** Rising bandpass noise sweeps.
5. **Firework bursts:** Deep sine sub-boom + decaying highpass crackle noise.
6. **Formation shimmer:** Delicate crystalline Dmaj9 arpeggio (`D5, F#5, A5, C#6, E6`).
7. **Night riverfront pad:** Soft warm Dmaj9 ambient drone faded in during camera reveal.

### F. Code Integrity & Quality Guardrails
- Keep every function cleanly closed and balanced (no placeholder comments or omitted handlers).
- Cleanly dispose Three.js geometries, materials, and scene children on burst completion and `resetExperience()`.
- Ensure touch listeners use `{ passive: true }` with `touch-action: none` on `html, body` so mobile swipes never trigger browser pull-to-refresh or rubber-banding.

---

## 2. Reference Scene Image Prompt (For OG Preview / Concept Art / Moodboard)

If you want `agy` or an image generator to produce a cover image (`og:image`), loading screen backdrop, or visual reference matching the exact Phnom Penh location:

> Wide cinematic candid night photograph taken from the Riverside Promenade along Preah Sisowath Quay in Phnom Penh, Cambodia, looking north-northwest along the riverfront. On the right side is the wide dark Tonle Sap River with gentle golden reflections on the water, bordered by a concrete riverbank embankment, a low simple riverside barrier, a straight row of tall slender flagpoles flying Cambodian flags, and warm glowing Khmer-style street lamps along the wide tiled pedestrian promenade. In the foreground on the wide paved promenade, seen from behind, a young Cambodian couple in casual modern evening clothes stands together holding hands, looking up toward the night sky, with a few distant locals walking further along the esplanade. To the left of the promenade runs the wide Preah Sisowath Quay road with glowing streetlights, and across the road stretches the vast, wide open Royal Palace Park with broad manicured green lawns, diagonal stone walkways, low trimmed hedges, and widely spaced tropical trees. Set well back on the left across the open park stands the illuminated Royal Palace of Cambodia as the backdrop, showing its long yellow crenellated perimeter wall, the glowing Moonlight Pavilion (Chanchhaya Pavilion) with white columns and ornate tiered golden Khmer roofs, and the tall gilded Throne Hall spire rising behind it. High in the expansive dark midnight-blue sky over the river and park, a brilliant New Year's firework bursts in shimmering warm gold and champagne sparks forming a grand glowing infinity symbol `∞` with the letter `N` inside the left loop, `D` inside the right loop, and a delicate rose-gold heart spark at the center crossing, with trailing golden embers and faint smoke in natural realistic night photography lighting.

---

## 3. Ready-to-Paste Follow-Up Prompt (For Connecting Section 2)

Once Section 1 is running in your `agy` workspace, use this prompt structure to build the next section seamlessly:

> Keep all Section 1 aesthetics (`Midnight Chaktomuk 2027` palette, `Cormorant Garamond` + `Plus Jakarta Sans` typography, Web Audio, and Phnom Penh riverside geometry) intact. Now wire up the `Continue ↓` button to smoothly transition into **Section 2: [Insert your idea — e.g., Floating Lanterns on the Tonle Sap / A Walk Down the Promenade with Memory Polaroids / A Sealed New Year Love Letter]**. Maintain smooth 60 FPS disposal/visibility transitions and keep a clean back-to-sky button.