---
name: phnom-penh-3d-realism-director
description: Technical art skill and step-by-step upgrade playbook for transforming a procedural Three.js night riverside scene (Preah Sisowath Quay & Royal Palace, Phnom Penh) into a cinematic, photorealistic real-time 3D web experience at 60 FPS.
---

# Skill: Photorealistic Night 3D Riverside Scene (Phnom Penh — Preah Sisowath Quay)

Use this skill whenever upgrading the 3D environment of `phnom_penh_2027.html` (or rebuilding it inside a Vite/Three.js project) from stylized primitives into a grounded, cinematic, lifelike Phnom Penh night scene.

---

## 1. Choose Your Realism Strategy First

Before editing code, decide which of the **3 visual pipelines** fits your workflow:

1. **Tier 1 — Upgraded Pure WebGL (Single HTML File / Zero External Assets)**
   * Best for: Fast iteration, zero broken asset links, lightweight loading.
   * How it gets realistic: Post-processing (`UnrealBloomPass`), procedural PBR Normal/Roughness maps, curved Khmer roof geometry (`ExtrudeGeometry`/`LatheGeometry`), volumetric lamp cones, streaked firework sparks, and illuminated firework smoke.
2. **Tier 2 — Hybrid Production Pipeline (Vite + Three.js + `.glb` Models + PBR Textures) *(Recommended)***
   * Best for: True cinematic realism while keeping full 3D camera freedom.
   * How it gets realistic: Replace hero meshes (Moonlight Pavilion, couple silhouette, Khmer street lamps, palm trees, river cruise boat) with Draco-compressed `.glb` models (from Blender, Sketchfab, or AI 3D generators like Meshy/Tripo/Rodin), pair them with real night HDRI reflections (`PMREMGenerator`), real PBR stone/asphalt textures, and selective bloom.
3. **Tier 3 — 2.5D Photoreal Backdrop + 3D Foreground *(Secret Weapon for Instant Realism)***
   * Best for: Making the palace and park look **100% photographic** on mobile with minimal GPU cost.
   * How it works: Project a high-resolution, geographically accurate night matte painting / panorama (or 3D Gaussian Splat) of the Royal Palace & Park onto a curved mid-ground dome/depth-displaced mesh, while keeping the **promenade, couple, flagpoles, Tonle Sap river, and 3D fireworks** as true interactive 3D geometry in front of it.

---

## 2. Core Realism Pillars (What Makes Night 3D Look Real)

### Pillar A: Post-Processing & Camera Optics (Biggest Visual Leap)
Raw Three.js renders look "digital" because bright lights never bleed into the camera lens.
* **Add `EffectComposer` + `UnrealBloomPass`:**
  * Set `threshold: 0.72`, `strength: 0.65`, `radius: 0.55`.
  * Keep palace walls and promenade below threshold (`emissiveIntensity < 0.6`), while pushing firework sparks, streetlamp bulbs, and spire tips above `1.2` so *only* true light sources glow softly.
* **Subtle Film Grain & Vignette Shader Pass:**
  * Add `2–3%` animated high-frequency film grain in a final post-pass. Real night photography always has slight sensor grain—it immediately kills the "plastic CGI" look.
* **Tone Mapping & Color Grading:**
  * Keep `THREE.ACESFilmicToneMapping` (`exposure: 1.05`).
  * Ensure shadows stay deep midnight blue (`#060A14`), never muddy grey.

### Pillar B: PBR Materials, Night Wetness & Contact Shadows
Flat matte surfaces look like toys. Real Phnom Penh riverside stone tiles catch warm specular reflections from streetlamps and palace floodlights.
* **Procedural or Real PBR Maps for Promenade Tiles:**
  * Generate/load 3 synced maps: `map` (stone pattern), `roughnessMap` (slight damp/polished patches between `0.35` and `0.85`), and `normalMap` (beveled grout lines between tiles).
  * This single change creates realistic shimmering light pools across the walkway.
* **Night Environment Map (`PMREMGenerator`):**
  * Generate a low-res night sky + warm horizon `RoomEnvironment` or custom Equirectangular night canvas texture and assign it to `scene.environment`.
  * Suddenly, all metallic gold spires, silver flagpoles, and the concrete curb catch natural dark-blue sky reflections on top and warm gold reflections underneath.
* **Fake Ground Contact Shadows (Ambient Occlusion Decals):**
  * Real-time shadow maps are expensive on mobile. Instead, place soft dark radial-gradient `PlaneGeometry` shadow decals (`multiply` or dark alpha) directly under the couple's feet, lamp bases, benches, hedges, and palm trunks so nothing looks like it's "floating."

### Pillar C: Authentic Khmer Architecture & Landmarks
Basic cones and boxes break realism immediately because Khmer architecture is defined by **graceful concave curves and layered silhouettes**.
* **Moonlight Pavilion & Throne Hall Upgrades:**
  * **Swooping Curved Roofs:** Build roof cross-sections using `THREE.Shape` + `bezierCurveTo` (concave inward sweep) extruded with `ExtrudeGeometry`, instead of flat `ConeGeometry`.
  * **Ornate Gable Pediments (*Hocheang*) & *Chofa* Finials:** Add slender upward-curving golden roof-horn silhouettes (`TubeGeometry` along a `CatmullRomCurve3`) at every roof corner and ridge peak.
  * **Warm Architectural Uplighting:** Place warm amber gradient emissive planes inside the pavilion colonnade behind the white pillars so the columns stand out in crisp dark-to-gold contrast.
  * **Layered Palace Compound:** Add the glowing golden **Silver Pagoda** stupas and secondary roof peaks slightly behind the perimeter wall to give authentic Phnom Penh skyline depth.
* **Chroy Changvar Horizon & Bridge (Far Right-Forward Distance):**
  * Add a subtle horizontal band of distant city lights plus the faint illuminated cable-stay/arch silhouette of the **Cambodia-Japan Friendship Bridge** across the northern Tonle Sap horizon (`Z ≈ -165`).

### Pillar D: Photorealistic Tonle Sap River Shader
Upgrade the water shader from flat noise into physically believable night water:
* **Fresnel Grazing Reflection:** Water viewed at a shallow angle from the promenade acts almost like a dark mirror (`pow(1.0 - max(dot(N, V), 0.0), 4.0)`).
* **Perturbed Normal Reflections:** Compute analytical water wave normals (`dFdx`/`dFdy` or 3-octave Gerstner/simplex derivatives) to stretch streetlamp, flagpole, and firework reflections into long, broken vertical columns of dancing gold light on the water.
* **Wet Embankment Waterline:** Add a dark, glossy concrete slope descending from the promenade curb (`X = 8.8`) down into the river water (`Y = -1.35`) so the river edge feels grounded instead of a sharp geometric cliff.
* **Drifting Tonle Sap Riverboats:** Add 2–3 distant wooden Phnom Penh night cruise boats gliding slowly along the river (`X ≈ 28..55`), lit with tiny strings of warm amber fairy lights and softly reflecting in the water shader.

### Pillar E: Volumetric, Photographic Fireworks (Beyond Simple Dots)
Real fireworks have **motion blur streaks, glowing smoke, and secondary crackles**:
* **Velocity-Stretched Spark Quads (InstancedMesh or Shader):**
  * Instead of round circular points, render sparks as thin elongated streaks aligned along their velocity vector—longer when moving fast right after detonation, shrinking to glowing embers as drag slows them down.
* **Internally Lit Firework Smoke Clouds:**
  * Spawn 3–5 large, slow-drifting low-opacity noise-textured smoke puffs at each explosion point.
  * Tint their shader color dynamically whenever *nearby* fireworks explode (`uNearbyBurstColor`), recreating the signature glowing golden/rose haze of real New Year fireworks.
* **Micro-Flicker & Color Temperature Cooling:**
  * Make every spark start hot white-champagne (`#FFF9E8`), cool to Palace Gold (`#E8B85A`), and finish deep Temple Amber (`#B85A1A`) just before fading out.

### Pillar F: Living Phnom Penh Details (Environmental Storytelling)
Small real-world details sell the location subconsciously:
* **Realistic Couple Hero Silhouette:**
  * Replace primitive cones/cylinders with a smooth, properly proportioned low-poly `.glb` couple model (standing close, holding hands, looking slightly up at `~25°`), shaded with a custom **Fresnel Warm Rim-Light** on their shoulders and hair that brightens whenever fireworks explode overhead.
* **Volumetric Streetlamp Light Cones:**
  * Beneath each Khmer-style curved iron streetlamp globe, add a soft additive translucent cone (`ConeGeometry` with a Fresnel edge-fade shader) to simulate humid Phnom Penh night air catching the warm amber light.
* **Realistic Tropical Palms & Park Foliage:**
  * Replace straight cylinders/cones with curved `TubeGeometry` trunks (slight natural lean) and arched `PlaneGeometry` palm fronds textured with alpha-cutout leaf blades gently swaying in the river breeze via vertex shader.
* **Sisowath Quay Promenade Props & Ambient Life:**
  * Add low stone promenade benches, small planter boxes, a few distant slow-walking pedestrian silhouettes (`InstancedMesh`) further north along the esplanade, and subtle paired moto/tuk-tuk headlight/taillight streaks moving along Preah Sisowath Quay road.

---

## 3. Recommended Free Asset Sources (If Moving to Tier 2 Hybrid)

When upgrading inside a Vite + Three.js project:
* **3D Models (`.glb`, Draco-compressed):** Sketchfab (CC-BY Khmer pavilion / palm trees / couple silhouettes), Mixamo (natural idle standing & head-tilt-up breathing animations for the couple), or Meshy/Tripo AI for generating custom Cambodian Khmer streetlamps and Moonlight Pavilion roofs.
* **PBR Textures (1K WebP/JPG):** Poly Haven or AmbientCG (`paving_stones`, `concrete_wall`, `asphalt_02`, `night_sky_hdri`).
* **Optimization Rule:** Run every `.glb` through `gltf-transform optimize --compress draco --texture-compress webp` so the entire site stays under **5–8 MB** for instant phone loading.

---

## 4. Mobile 60 FPS Performance Budget (Non-Negotiable)

Never sacrifice smoothness for realism on your girlfriend's phone:
* **Draw Calls:** Keep under `80` total (use `THREE.InstancedMesh` for flagpoles, streetlamps, palm trees, benches, perimeter wall *sima* finials, and distant pedestrians).
* **Pixel Ratio:** Clamp `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))` when post-processing bloom is enabled.
* **Bloom Resolution:** Run `UnrealBloomPass` at half-resolution (`width / 2, height / 2`) — looks softer and doubles mobile GPU headroom.
* **Lights:** Maximum `3–4` dynamic Three.js lights total (Ambient + 2 Palace Floodlights + 1 Dynamic Firework PointLight); fake all streetlamp and window lights with additive halos, ground light-pool decals, and emissive textures.
* **Particle Cap:** Keep total simultaneous particles under `6,500` on mobile (`10,000` on desktop) and always `.dispose()` expired geometries/materials.

---

## 5. Step-by-Step Upgrade Prompts for `agy` (Run One Sprint at a Time)

Feed these sprints to your `agy` agent one by one so each upgrade is clean and verifiable:

1. **Sprint 1 — Optics & Lighting Foundation:**
   > "Apply Pillar A and Pillar B from `phnom_penh_3d_realism_skill.md`: add `EffectComposer` + half-res `UnrealBloomPass` + subtle animated film grain, add a procedural night PMREM environment map for metallic reflections, add procedural Normal + Roughness maps to the promenade tiles so lamps reflect realistically, and add contact shadow decals."
2. **Sprint 2 — Authentic Khmer Palace & Horizon:**
   > "Apply Pillar C: replace the basic cone roofs on the Moonlight Pavilion and Throne Hall with concave curved Khmer roofs (`ExtrudeGeometry`), add curved golden *Chofa* roof horns (`TubeGeometry`), add warm architectural uplight planes behind the white colonnade pillars, and add the distant Chroy Changvar skyline and bridge lights."
3. **Sprint 3 — Realistic Tonle Sap River & Night Boats:**
   > "Apply Pillar D: upgrade the Tonle Sap shader with Fresnel grazing reflections and normal-perturbed vertical light streaks for lamps and fireworks, add the sloped wet concrete embankment, and add 2–3 slow-drifting Phnom Penh night cruise boats with warm fairy-light reflections."
4. **Sprint 4 — Volumetric Fireworks & Smoke:**
   > "Apply Pillar E: upgrade firework bursts to velocity-stretched spark streaks with hot-to-amber color temperature cooling, and add slow-drifting translucent firework smoke clouds that glow gold/rose when nearby shells explode."
5. **Sprint 5 — Hero Couple, Curved Palms & Streetlamp Cones:**
   > "Apply Pillar F: upgrade the couple silhouette with realistic proportions, gentle breathing sway, and a dynamic Fresnel warm rim-light reacting to fireworks; add volumetric edge-faded light cones under the Khmer streetlamps; upgrade palm trees to curved trunks with alpha-cutout swaying fronds; add promenade stone benches and distant strolling silhouettes."