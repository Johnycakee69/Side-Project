/**
 * Phnom Penh 2027 — Pillar E & F Volumetric FX, Hero Couple, Street Lamps, Palms & Props
 * Self-contained Three.js r128 module attaching builders to window.PPRealism.
 *
 * Exports:
 *  1. PPRealism.createVolumetricFireworkSystem(scene, sharedUniforms, textures, callbacks)
 *  2. PPRealism.buildHeroCoupleWithRimLight(sharedUniforms, textures, createContactShadowDecal)
 *  3. PPRealism.buildVolumetricStreetLamps(scene, sharedUniforms, textures, createContactShadowDecal)
 *  4. PPRealism.buildCurvedPalmsAndProps(scene, sharedUniforms, createContactShadowDecal)
 */
(function () {
  'use strict';

  const root = (typeof window !== 'undefined') ? window : globalThis;
  const PPRealism = root.PPRealism = root.PPRealism || {};

  const PALETTE = {
    midnightSky: 0x060A14,
    chaktomukHorizon: 0x0E172A,
    palaceGold: 0xE8B85A,
    palaceGoldBright: 0xF6D78E,
    templeAmber: 0xD98A32,
    deepAmber: 0xB85A1A,
    champagneHot: 0xFFF9E8,
    champagneSpark: 0xFFF4D6,
    duskRose: 0xE37B8E,
    deepRose: 0x9E304A,
    softIvory: 0xF4EFE6
  };

  /* =========================================================================
     SHARED INTERNAL HELPERS (Geometry Merge, Procedural Textures & Fallbacks)
  ========================================================================= */

  let _fallbackShadowTex = null;
  let _fallbackGlowGoldTex = null;
  let _fallbackGlowRoseTex = null;
  let _smokeCloudTex = null;
  let _palmFrondTex = null;

  function createFallbackGlowTexture(innerHex, midHex) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0.0, 'rgba(255,255,255,1)');
    g.addColorStop(0.18, innerHex);
    g.addColorStop(0.45, midHex + '88');
    g.addColorStop(0.75, midHex + '22');
    g.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function getContactShadowTexture(createContactShadowDecal) {
    if (PPRealism && typeof PPRealism.createContactShadowTexture === 'function') {
      return PPRealism.createContactShadowTexture();
    }
    if (typeof createContactShadowDecal === 'function') {
      try {
        const probe = createContactShadowDecal(1, 1, 0.5);
        if (probe && probe.material && probe.material.map) {
          const map = probe.material.map;
          if (probe.geometry) probe.geometry.dispose();
          if (probe.material) probe.material.dispose();
          return map;
        }
      } catch (e) {
        // Fall through to procedural contact shadow texture
      }
    }
    if (_fallbackShadowTex) return _fallbackShadowTex;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0.0, 'rgba(4, 7, 15, 0.88)');
    g.addColorStop(0.42, 'rgba(5, 9, 18, 0.56)');
    g.addColorStop(0.75, 'rgba(6, 10, 20, 0.18)');
    g.addColorStop(1.0, 'rgba(6, 10, 20, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    _fallbackShadowTex = new THREE.CanvasTexture(c);
    _fallbackShadowTex.needsUpdate = true;
    return _fallbackShadowTex;
  }

  function makeContactShadowMesh(createContactShadowDecal, rx, rz, opacity, x, z) {
    let mesh = null;
    if (typeof createContactShadowDecal === 'function') {
      mesh = createContactShadowDecal(rx, rz, opacity);
    } else if (PPRealism && typeof PPRealism.createContactShadowDecal === 'function') {
      mesh = PPRealism.createContactShadowDecal(rx, rz, opacity);
    } else {
      const tex = getContactShadowTexture();
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: opacity,
        depthWrite: false
      });
      mesh = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2, rz * 2), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = 0.012;
    }
    if (mesh) {
      mesh.position.x = x;
      if (Math.abs(mesh.position.y) < 0.001) mesh.position.y = 0.012;
      mesh.position.z = z;
    }
    return mesh;
  }

  /**
   * Merge an array of { geo, matrix } items into a single non-indexed BufferGeometry
   * (zero external BufferGeometryUtils dependency in Three.js r128).
   */
  function mergeGeometries(items) {
    const processed = [];
    let totalVerts = 0;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const src = item.geo;
      if (!src) continue;
      const g = src.index ? src.toNonIndexed() : src.clone();
      if (item.matrix) {
        g.applyMatrix4(item.matrix);
      }
      if (!g.attributes.normal) {
        g.computeVertexNormals();
      }
      const posAttr = g.attributes.position;
      totalVerts += posAttr.count;
      processed.push(g);
    }

    const positions = new Float32Array(totalVerts * 3);
    const normals = new Float32Array(totalVerts * 3);
    const uvs = new Float32Array(totalVerts * 2);

    let offset = 0;
    for (let i = 0; i < processed.length; i++) {
      const g = processed[i];
      const pos = g.attributes.position;
      const norm = g.attributes.normal;
      const uv = g.attributes.uv;
      const count = pos.count;

      positions.set(pos.array, offset * 3);
      normals.set(norm.array, offset * 3);
      if (uv && uv.array && uv.count === count) {
        uvs.set(uv.array, offset * 2);
      }
      offset += count;
      g.dispose();
    }

    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    return merged;
  }

  function makeMatrix(px, py, pz, rx, ry, rz, sx, sy, sz) {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0));
    const s = new THREE.Vector3(
      sx !== undefined ? sx : 1,
      sy !== undefined ? sy : 1,
      sz !== undefined ? sz : 1
    );
    m.compose(new THREE.Vector3(px || 0, py || 0, pz || 0), q, s);
    return m;
  }

  /**
   * Procedural soft billowing firework smoke puff texture (256x256).
   * Multi-lobe turbulent cloud with clean radial zero-edge falloff.
   */
  function getSmokeCloudTexture() {
    if (_smokeCloudTex) return _smokeCloudTex;
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, size, size);

    // Deterministic pseudo-random for rich repeatable billow lobes
    let seed = 4217;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }

    // Soft central volumetric core
    const core = ctx.createRadialGradient(128, 128, 6, 128, 128, 96);
    core.addColorStop(0.0, 'rgba(255, 255, 255, 0.42)');
    core.addColorStop(0.48, 'rgba(235, 238, 245, 0.20)');
    core.addColorStop(0.82, 'rgba(210, 218, 232, 0.05)');
    core.addColorStop(1.0, 'rgba(200, 210, 230, 0.0)');
    ctx.fillStyle = core;
    ctx.fillRect(0, 0, size, size);

    // Layered turbulent puffs inside circular envelope
    for (let i = 0; i < 34; i++) {
      const ang = rand() * Math.PI * 2;
      const dist = Math.pow(rand(), 0.72) * 56;
      const x = 128 + Math.cos(ang) * dist;
      const y = 128 + Math.sin(ang) * dist;
      const r = 24 + rand() * 44;
      const alpha = 0.075 + rand() * 0.11;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0.0, `rgba(255, 255, 255, ${alpha.toFixed(3)})`);
      g.addColorStop(0.55, `rgba(232, 236, 244, ${(alpha * 0.46).toFixed(3)})`);
      g.addColorStop(1.0, 'rgba(220, 226, 240, 0.0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Enforce smooth circular zero-alpha edge mask so quads never show seams
    ctx.globalCompositeOperation = 'destination-in';
    const mask = ctx.createRadialGradient(128, 128, 34, 128, 128, 122);
    mask.addColorStop(0.0, 'rgba(255,255,255,1)');
    mask.addColorStop(0.65, 'rgba(255,255,255,0.78)');
    mask.addColorStop(1.0, 'rgba(255,255,255,0)');
    ctx.fillStyle = mask;
    ctx.fillRect(0, 0, size, size);
    ctx.globalCompositeOperation = 'source-over';

    _smokeCloudTex = new THREE.CanvasTexture(c);
    _smokeCloudTex.needsUpdate = true;
    return _smokeCloudTex;
  }

  /**
   * Procedural Alpha-Cutout Pinnate Palm Frond Leaf-Blade Texture (512x512).
   * uv.y = 0 is frond base (bottom of canvas), uv.y = 1 is frond tip (top of canvas).
   */
  function getPalmFrondTexture() {
    if (_palmFrondTex) return _palmFrondTex;
    const w = 512;
    const h = 512;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    // Central rachis (tapered stem from bottom y=506 to top y=14)
    const stemGrad = ctx.createLinearGradient(0, h, 0, 0);
    stemGrad.addColorStop(0.0, '#1C3024');
    stemGrad.addColorStop(0.5, '#193529');
    stemGrad.addColorStop(1.0, '#152F25');

    ctx.fillStyle = stemGrad;
    ctx.beginPath();
    ctx.moveTo(w * 0.5 - 8, h - 4);
    ctx.lineTo(w * 0.5 - 2, 16);
    ctx.lineTo(w * 0.5 + 2, 16);
    ctx.lineTo(w * 0.5 + 8, h - 4);
    ctx.closePath();
    ctx.fill();

    // 30 pairs of slender curved tropical coconut/royal palm leaflets
    const pairs = 30;
    for (let i = 0; i < pairs; i++) {
      const t = i / (pairs - 1); // 0 = base, 1 = tip
      const baseY = (h - 32) - t * (h - 56);
      // Natural envelope: shorter at base, longest mid-frond, tapering cleanly at tip
      const env = Math.sin(Math.pow(t, 0.72) * Math.PI * 0.94 + 0.12);
      const bladeLen = (58 + env * 178) * (0.94 + ((i * 37) % 11) * 0.012);
      const bladeWidth = 6.2 + (1.0 - t) * 4.2;

      for (let side = -1; side <= 1; side += 2) {
        const sweepUp = 28 + t * 54 + ((i * 19 + (side > 0 ? 5 : 0)) % 9);
        const droop = 10 + (1.0 - t) * 14;
        const tipX = w * 0.5 + side * bladeLen;
        const tipY = baseY - sweepUp;
        const ctrlX = w * 0.5 + side * bladeLen * 0.56;
        const ctrlY = baseY - sweepUp * 0.62 - droop;

        // Subtle leaf color variation
        const gTone = 40 + ((i * 13 + (side > 0 ? 7 : 0)) % 18);
        ctx.fillStyle = `rgb(14, ${gTone}, 34)`;
        ctx.beginPath();
        ctx.moveTo(w * 0.5, baseY + bladeWidth * 0.45);
        ctx.quadraticCurveTo(ctrlX, ctrlY + bladeWidth * 0.55, tipX, tipY);
        ctx.quadraticCurveTo(ctrlX, ctrlY - bladeWidth * 0.55, w * 0.5, baseY - bladeWidth * 0.45);
        ctx.closePath();
        ctx.fill();

        // Delicate moonlit midrib highlight on each blade
        ctx.strokeStyle = 'rgba(72, 118, 96, 0.32)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(w * 0.5, baseY);
        ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
        ctx.stroke();
      }
    }

    // Small terminal spear leaflet at tip
    ctx.fillStyle = '#143628';
    ctx.beginPath();
    ctx.moveTo(w * 0.5 - 4, 24);
    ctx.lineTo(w * 0.5, 4);
    ctx.lineTo(w * 0.5 + 4, 24);
    ctx.closePath();
    ctx.fill();

    _palmFrondTex = new THREE.CanvasTexture(c);
    _palmFrondTex.anisotropy = 4;
    _palmFrondTex.needsUpdate = true;
    return _palmFrondTex;
  }

  /* =========================================================================
     1. VOLUMETRIC FIREWORK SYSTEM (Velocity-Stretched Streaks + Lit Smoke)
  ========================================================================= */

  PPRealism.createVolumetricFireworkSystem = function createVolumetricFireworkSystem(
    scene,
    sharedUniforms,
    textures,
    callbacks
  ) {
    const tex = textures || {};
    const cb = callbacks || {};
    const glowGold = tex.glowGoldTex || (_fallbackGlowGoldTex || (_fallbackGlowGoldTex = createFallbackGlowTexture('#FFF4D6', '#E8B85A')));
    const glowRose = tex.glowRoseTex || (_fallbackGlowRoseTex || (_fallbackGlowRoseTex = createFallbackGlowTexture('#FFF4D6', '#E37B8E')));

    const MAX_ACTIVE_BURSTS = 18;
    const MAX_SMOKE_PUFFS = 72;
    const isMobile = typeof window !== 'undefined' && (window.innerWidth < 768 || (navigator.maxTouchPoints || 0) > 1);
    const sparkDensityScale = isMobile ? 0.82 : 1.0;

    // Color temperature cooling palette
    const C_HOT = new THREE.Color(PALETTE.champagneHot);     // #FFF9E8
    const C_GOLD = new THREE.Color(PALETTE.palaceGold);      // #E8B85A
    const C_AMBER = new THREE.Color(PALETTE.deepAmber);      // #B85A1A
    const C_ROSE = new THREE.Color(PALETTE.duskRose);        // #E37B8E
    const C_DEEP_ROSE = new THREE.Color(PALETTE.deepRose);   // #9E304A
    const C_IVORY = new THREE.Color(PALETTE.softIvory);      // #F4EFE6
    const _tmpCol = new THREE.Color();

    /* --- Shared Velocity-Stretched Spark Streak ShaderMaterial --- */
    const streakMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      fog: false,
      uniforms: {},
      vertexShader: `
        attribute vec3 aTailPos;
        attribute vec2 aCorner;
        attribute vec3 aColor;
        attribute float aAlpha;
        attribute float aWidth;

        varying vec2 vCorner;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          vCorner = aCorner;
          vColor = aColor;
          vAlpha = aAlpha;

          if (aAlpha <= 0.002) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }

          vec3 mvHead = (modelViewMatrix * vec4(position, 1.0)).xyz;
          vec3 mvTail = (modelViewMatrix * vec4(aTailPos, 1.0)).xyz;

          vec3 seg = mvHead - mvTail;
          float segXY = length(seg.xy);
          float dist = max(8.0, -mvHead.z);

          // Minimum glowing ember thickness scales gently with distance so sparks stay crisp at Z = -55
          float halfW = max(aWidth, dist * 0.0024);

          vec2 dir2D;
          if (segXY < halfW * 1.4) {
            // Spark moving nearly along camera ray or slowed to a drifting ember: keep soft luminous dot
            dir2D = vec2(0.0, 1.0);
            mvTail = mvHead - vec3(0.0, halfW * 1.85, 0.0);
          } else {
            dir2D = seg.xy / segXY;
          }

          // Perpendicular screen-plane vector for ribbon thickness
          vec3 side = vec3(-dir2D.y, dir2D.x, 0.0);
          // Slightly taper tail narrower than hot leading head
          float widthTaper = mix(0.48, 1.08, aCorner.y);
          vec3 mvPos = mix(mvTail, mvHead, aCorner.y) + side * (aCorner.x * halfW * widthTaper);

          gl_Position = projectionMatrix * vec4(mvPos, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vCorner;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          float x = vCorner.x; // -1..1 across streak width
          float y = vCorner.y; // 0 = fading tail, 1 = hot leading head

          // Photographic glowing filament cross-section
          float core = exp(-x * x * 11.5);
          float halo = exp(-x * x * 2.5) * 0.42;
          float across = core + halo;

          // Longitudinal comet profile: sharp bright head + trailing motion-blur tail
          float along = smoothstep(0.0, 0.88, y) * smoothstep(1.0, 0.86, y);
          float dy = (y - 0.88) * 6.5;
          float headTip = exp(-dy * dy) * exp(-x * x * 6.0);

          float intensity = across * along + headTip * 0.95;
          if (intensity * vAlpha < 0.008) discard;

          // Hot incandescent leading spark core boosted into HDR for selective bloom
          vec3 hotCore = mix(vColor, vec3(1.0, 0.985, 0.92), clamp(core * 0.45 + headTip * 0.65, 0.0, 1.0));
          float hdrBoost = 1.0 + headTip * 0.85 + core * 0.32;

          gl_FragColor = vec4(hotCore * hdrBoost, clamp(intensity * vAlpha, 0.0, 1.0));
        }
      `
    });

    /* --- Pooled Internally Lit Firework Smoke Clouds (1 Draw Call Total!) --- */
    const smokeTex = getSmokeCloudTexture();
    const smokeQuadGeo = new THREE.PlaneGeometry(1, 1);
    const smokeGeo = new THREE.InstancedBufferGeometry();
    smokeGeo.index = smokeQuadGeo.index;
    smokeGeo.attributes.position = smokeQuadGeo.attributes.position;
    smokeGeo.attributes.uv = smokeQuadGeo.attributes.uv;

    const smokeCenters = new Float32Array(MAX_SMOKE_PUFFS * 3);
    const smokeParams = new Float32Array(MAX_SMOKE_PUFFS * 4); // x: size, y: alpha, z: rotation, w: selfGlow
    const smokeBaseCols = new Float32Array(MAX_SMOKE_PUFFS * 3);

    const aSmokeCenter = new THREE.InstancedBufferAttribute(smokeCenters, 3);
    const aSmokeParams = new THREE.InstancedBufferAttribute(smokeParams, 4);
    const aSmokeColor = new THREE.InstancedBufferAttribute(smokeBaseCols, 3);
    aSmokeCenter.setUsage(THREE.DynamicDrawUsage);
    aSmokeParams.setUsage(THREE.DynamicDrawUsage);
    aSmokeColor.setUsage(THREE.DynamicDrawUsage);

    smokeGeo.setAttribute('aCenter', aSmokeCenter);
    smokeGeo.setAttribute('aParams', aSmokeParams);
    smokeGeo.setAttribute('aBaseColor', aSmokeColor);
    smokeGeo.instanceCount = MAX_SMOKE_PUFFS;

    const smokeMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      fog: false,
      uniforms: {
        uSmokeMap: { value: smokeTex },
        uTime: sharedUniforms.uTime,
        uFlashIntensity: sharedUniforms.uFlashIntensity,
        uFlashColor: sharedUniforms.uFlashColor,
        uFlashPos: sharedUniforms.uFlashPos,
        uFormationGlow: sharedUniforms.uFormationGlow,
        uFormationColor: sharedUniforms.uFormationColor,
        uFormationPos: sharedUniforms.uFormationPos,
        uFogColor: sharedUniforms.uFogColor,
        uFogDensity: sharedUniforms.uFogDensity
      },
      vertexShader: `
        attribute vec3 aCenter;
        attribute vec4 aParams;
        attribute vec3 aBaseColor;

        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying float vAlpha;
        varying float vSelfGlow;
        varying vec3 vBaseColor;
        varying float vFogDepth;

        void main() {
          float size = aParams.x;
          float alpha = aParams.y;
          float rot = aParams.z;
          vSelfGlow = aParams.w;
          vAlpha = alpha;
          vBaseColor = aBaseColor;
          vUv = uv;

          if (alpha <= 0.002 || size <= 0.01) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            vWorldPos = aCenter;
            vFogDepth = 0.0;
            return;
          }

          float c = cos(rot);
          float s = sin(rot);
          vec2 rotated = vec2(
            position.x * c - position.y * s,
            position.x * s + position.y * c
          ) * size;

          // Camera-facing billboard in view space
          vec4 mvCenter = modelViewMatrix * vec4(aCenter, 1.0);
          mvCenter.xy += rotated;
          vFogDepth = -mvCenter.z;
          vWorldPos = aCenter + vec3(rotated.x, rotated.y, 0.0);

          gl_Position = projectionMatrix * mvCenter;
        }
      `,
      fragmentShader: `
        uniform sampler2D uSmokeMap;
        uniform float uFlashIntensity;
        uniform vec3 uFlashColor;
        uniform vec3 uFlashPos;
        uniform float uFormationGlow;
        uniform vec3 uFormationColor;
        uniform vec3 uFormationPos;
        uniform vec3 uFogColor;
        uniform float uFogDensity;

        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying float vAlpha;
        varying float vSelfGlow;
        varying vec3 vBaseColor;
        varying float vFogDepth;

        void main() {
          if (vAlpha <= 0.002) discard;
          vec4 tex = texture2D(uSmokeMap, vUv);
          float cloudDensity = tex.a;
          if (cloudDensity < 0.015) discard;

          // Base midnight night-sky smoke tint (subtle cool slate)
          vec3 ambientSmoke = vec3(0.085, 0.115, 0.175);

          // Internal self-glow immediately after its parent shell detonates
          vec3 internalLit = vBaseColor * vSelfGlow * (0.65 + 0.55 * cloudDensity);

          // Dynamic nearby shell illumination (uFlashPos / uFlashIntensity / uFlashColor)
          vec3 toFlash = uFlashPos - vWorldPos;
          float flashDist = length(toFlash);
          float proximity = exp(-flashDist * 0.036);
          // Thicker inner cloud scatters warm internal glow softly
          float scatter = 0.48 + 0.62 * smoothstep(0.1, 0.75, cloudDensity);
          vec3 flashLit = uFlashColor * uFlashIntensity * proximity * scatter * 1.15;

          // Gentle glow from nearby glowing 3D formations (N ∞ D / text)
          float formDist = length(uFormationPos - vWorldPos);
          float formProx = exp(-formDist * 0.030);
          vec3 formLit = uFormationColor * uFormationGlow * formProx * scatter * 0.34;

          vec3 col = ambientSmoke + internalLit + flashLit + formLit;

          // Atmospheric fog blend
          float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
          col = mix(col, uFogColor, clamp(fogFactor * 0.65, 0.0, 1.0));

          float finalAlpha = cloudDensity * vAlpha * (1.0 + proximity * uFlashIntensity * 0.35);
          gl_FragColor = vec4(col, clamp(finalAlpha, 0.0, 0.34));
        }
      `
    });

    const smokeMesh = new THREE.Mesh(smokeGeo, smokeMat);
    smokeMesh.frustumCulled = false;
    smokeMesh.renderOrder = 2;
    scene.add(smokeMesh);

    const smokePool = [];
    for (let i = 0; i < MAX_SMOKE_PUFFS; i++) {
      smokePool.push({
        active: false,
        x: 0, y: 0, z: 0,
        vx: 0, vy: 0, vz: 0,
        age: 0,
        life: 7.5,
        startSize: 5.0,
        endSize: 15.0,
        peakAlpha: 0.14,
        rot: 0,
        rotSpeed: 0,
        r: 1, g: 0.85, b: 0.5
      });
    }
    let smokeCursor = 0;

    function spawnSmokePuffs(center, primaryHex, scale) {
      const puffCount = 3 + Math.floor(Math.random() * 3); // 3 to 5 puffs per burst
      const c = new THREE.Color(primaryHex);

      for (let i = 0; i < puffCount; i++) {
        const slot = smokePool[smokeCursor];
        smokeCursor = (smokeCursor + 1) % MAX_SMOKE_PUFFS;

        const ang = (i / puffCount) * Math.PI * 2 + Math.random() * 1.1;
        const rad = (0.8 + Math.random() * 2.8) * scale;
        slot.active = true;
        slot.x = center.x + Math.cos(ang) * rad;
        slot.y = center.y + (Math.random() - 0.4) * 2.6 * scale;
        slot.z = center.z - 0.8 + (Math.random() - 0.5) * 2.4;

        // Gentle Phnom Penh river breeze (+X) and warm thermal rise (+Y)
        slot.vx = 0.65 + Math.random() * 0.65;
        slot.vy = 0.28 + Math.random() * 0.35;
        slot.vz = (Math.random() - 0.5) * 0.25;

        slot.age = 0;
        slot.life = 6.2 + Math.random() * 3.4;
        slot.startSize = (4.8 + Math.random() * 2.6) * scale;
        slot.endSize = (13.5 + Math.random() * 5.8) * scale;
        slot.peakAlpha = (0.11 + Math.random() * 0.065) * Math.min(1.15, scale);
        slot.rot = Math.random() * Math.PI * 2;
        slot.rotSpeed = (Math.random() - 0.5) * 0.14;
        slot.r = c.r;
        slot.g = c.g;
        slot.b = c.b;
      }
    }

    function updateSmokePool(dt) {
      for (let i = 0; i < MAX_SMOKE_PUFFS; i++) {
        const p = smokePool[i];
        const i3 = i * 3;
        const i4 = i * 4;

        if (!p.active) {
          smokeParams[i4 + 1] = 0;
          continue;
        }

        p.age += dt;
        if (p.age >= p.life) {
          p.active = false;
          smokeParams[i4 + 1] = 0;
          continue;
        }

        const t = p.age / p.life;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.vy *= Math.pow(0.86, dt); // Thermal rise gently slows
        p.rot += p.rotSpeed * dt;

        // Smooth expand and dissolve
        const expandEase = 1.0 - Math.pow(1.0 - t, 2.2);
        const size = p.startSize + (p.endSize - p.startSize) * expandEase;
        const fadeIn = Math.min(1.0, p.age / 0.45);
        const fadeOut = Math.pow(1.0 - t, 1.55);
        const alpha = p.peakAlpha * fadeIn * fadeOut;

        // Parent shell flash illuminates smoke brightly for first ~0.75s then hands off to nearby bursts
        const selfGlow = Math.exp(-p.age * 3.1) * 1.15;

        smokeCenters[i3] = p.x;
        smokeCenters[i3 + 1] = p.y;
        smokeCenters[i3 + 2] = p.z;

        smokeParams[i4] = size;
        smokeParams[i4 + 1] = alpha;
        smokeParams[i4 + 2] = p.rot;
        smokeParams[i4 + 3] = selfGlow;

        smokeBaseCols[i3] = p.r;
        smokeBaseCols[i3 + 1] = p.g;
        smokeBaseCols[i3 + 2] = p.b;
      }

      aSmokeCenter.needsUpdate = true;
      aSmokeParams.needsUpdate = true;
      aSmokeColor.needsUpdate = true;
    }

    /* --- Individual Velocity-Stretched Volumetric Firework Burst --- */
    class VolumetricBurst {
      constructor(center, style, scale) {
        this.center = center.clone();
        this.style = style || 'peony';
        this.scale = scale || 1.0;
        this.elapsed = 0;
        this.done = false;

        let baseCount = 160;
        let maxLife = 2.35;
        let primaryHex = PALETTE.palaceGoldBright;
        let coolingMode = 'gold'; // 'gold' | 'rose' | 'mixed'

        if (this.style === 'willow') {
          baseCount = 155;
          maxLife = 3.55;
          primaryHex = PALETTE.palaceGold;
          coolingMode = 'gold';
        } else if (this.style === 'chrysanthemum') {
          baseCount = 190;
          maxLife = 2.65;
          primaryHex = PALETTE.duskRose;
          coolingMode = 'rose';
        } else if (this.style === 'crackle') {
          baseCount = 175;
          maxLife = 2.4;
          primaryHex = PALETTE.softIvory;
          coolingMode = 'gold';
        } else if (this.style === 'ring') {
          baseCount = 150;
          maxLife = 2.35;
          primaryHex = PALETTE.palaceGoldBright;
          coolingMode = 'mixed';
        }

        const count = Math.max(70, Math.round(baseCount * sparkDensityScale));
        this.count = count;
        this.maxLife = maxLife;
        this.coolingMode = coolingMode;

        // Simulation state arrays (1 per spark)
        this.px = new Float32Array(count);
        this.py = new Float32Array(count);
        this.pz = new Float32Array(count);
        this.vx = new Float32Array(count);
        this.vy = new Float32Array(count);
        this.vz = new Float32Array(count);
        this.lifetimes = new Float32Array(count);
        this.baseWidths = new Float32Array(count);
        this.flickerPhases = new Float32Array(count);
        this.flickerFreqs = new Float32Array(count);
        this.colorBias = new Float32Array(count); // 0 = gold path, 1 = dusk-rose path

        // Dynamic vertex buffers (4 vertices & 6 indices per spark streak quad)
        const vCount = count * 4;
        const headPositions = new Float32Array(vCount * 3);
        const tailPositions = new Float32Array(vCount * 3);
        const corners = new Float32Array(vCount * 2);
        const colors = new Float32Array(vCount * 3);
        const alphas = new Float32Array(vCount);
        const widths = new Float32Array(vCount);
        const indices = new Uint16Array(count * 6);

        const ringQuat = new THREE.Quaternion().setFromEuler(
          new THREE.Euler(
            (Math.random() - 0.5) * 1.15,
            (Math.random() - 0.5) * 0.9,
            Math.random() * Math.PI
          )
        );
        const tmpVec = new THREE.Vector3();

        for (let i = 0; i < count; i++) {
          this.px[i] = center.x;
          this.py[i] = center.y;
          this.pz[i] = center.z;

          if (this.style === 'ring' && i < count * 0.78) {
            const ang = (i / (count * 0.78)) * Math.PI * 2;
            const spd = (12.2 + (Math.random() - 0.5) * 1.5) * this.scale;
            tmpVec.set(Math.cos(ang) * spd, Math.sin(ang) * spd, (Math.random() - 0.5) * 0.65);
            tmpVec.applyQuaternion(ringQuat);
            this.vx[i] = tmpVec.x;
            this.vy[i] = tmpVec.y;
            this.vz[i] = tmpVec.z;
            this.colorBias[i] = Math.random() < 0.68 ? 1.0 : 0.0;
          } else {
            // Evenly distributed spherical shell with natural variance
            const u = Math.random();
            const v = Math.random();
            const theta = u * Math.PI * 2;
            const phi = Math.acos(2.0 * v - 1.0);
            let spd = (this.style === 'willow' ? 8.2 + Math.random() * 6.8 : 9.2 + Math.random() * 8.6) * this.scale;
            if (this.style === 'ring') spd *= 0.46; // Inner gold core inside ring
            if (this.style === 'chrysanthemum' && i < count * 0.28) spd *= 0.58; // Layered double-core chrysanthemum
            this.vx[i] = Math.sin(phi) * Math.cos(theta) * spd;
            this.vy[i] = Math.cos(phi) * spd;
            this.vz[i] = Math.sin(phi) * Math.sin(theta) * spd;

            if (coolingMode === 'rose') {
              this.colorBias[i] = i < count * 0.28 ? 0.15 : 0.85 + Math.random() * 0.15;
            } else if (coolingMode === 'mixed') {
              this.colorBias[i] = 0.0; // Inner core stays warm champagne-gold
            } else {
              this.colorBias[i] = 0.0;
            }
          }

          this.lifetimes[i] = maxLife * (0.72 + Math.random() * 0.34);
          this.baseWidths[i] = (this.style === 'willow' ? 0.165 : 0.15) * (0.75 + Math.random() * 0.55) * Math.sqrt(this.scale);
          this.flickerPhases[i] = Math.random() * Math.PI * 2;
          this.flickerFreqs[i] = 16.0 + Math.random() * 22.0;

          // Static corner UVs & quad indices
          const v0 = i * 4;
          // 0: tail-left, 1: tail-right, 2: head-left, 3: head-right
          corners[v0 * 2 + 0] = -1; corners[v0 * 2 + 1] = 0;
          corners[v0 * 2 + 2] =  1; corners[v0 * 2 + 3] = 0;
          corners[v0 * 2 + 4] = -1; corners[v0 * 2 + 5] = 1;
          corners[v0 * 2 + 6] =  1; corners[v0 * 2 + 7] = 1;

          const idx0 = i * 6;
          indices[idx0 + 0] = v0;
          indices[idx0 + 1] = v0 + 1;
          indices[idx0 + 2] = v0 + 2;
          indices[idx0 + 3] = v0 + 2;
          indices[idx0 + 4] = v0 + 1;
          indices[idx0 + 5] = v0 + 3;
        }

        const geo = new THREE.BufferGeometry();
        geo.setIndex(new THREE.BufferAttribute(indices, 1));
        this.posAttr = new THREE.BufferAttribute(headPositions, 3);
        this.tailAttr = new THREE.BufferAttribute(tailPositions, 3);
        this.colAttr = new THREE.BufferAttribute(colors, 3);
        this.alphaAttr = new THREE.BufferAttribute(alphas, 1);
        this.widthAttr = new THREE.BufferAttribute(widths, 1);

        this.posAttr.setUsage(THREE.DynamicDrawUsage);
        this.tailAttr.setUsage(THREE.DynamicDrawUsage);
        this.colAttr.setUsage(THREE.DynamicDrawUsage);
        this.alphaAttr.setUsage(THREE.DynamicDrawUsage);
        this.widthAttr.setUsage(THREE.DynamicDrawUsage);

        geo.setAttribute('position', this.posAttr);
        geo.setAttribute('aTailPos', this.tailAttr);
        geo.setAttribute('aCorner', new THREE.BufferAttribute(corners, 2));
        geo.setAttribute('aColor', this.colAttr);
        geo.setAttribute('aAlpha', this.alphaAttr);
        geo.setAttribute('aWidth', this.widthAttr);

        this.geo = geo;
        this.mesh = new THREE.Mesh(geo, streakMat);
        this.mesh.frustumCulled = false;
        this.mesh.renderOrder = 3;
        scene.add(this.mesh);

        // Detonation flash bloom sprite (quickly blooms and dissipates)
        const spriteMat = new THREE.SpriteMaterial({
          map: (this.style === 'chrysanthemum') ? glowRose : glowGold,
          color: primaryHex,
          transparent: true,
          opacity: 0.94,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        this.flashSprite = new THREE.Sprite(spriteMat);
        this.flashSprite.position.copy(center);
        this.flashSprite.scale.set(10.0 * this.scale, 10.0 * this.scale, 1);
        scene.add(this.flashSprite);

        // Spawn 3-5 internally lit smoke clouds at detonation center
        spawnSmokePuffs(center, primaryHex, this.scale);

        // Trigger external callbacks cleanly
        if (typeof cb.triggerSkyFlash === 'function') {
          cb.triggerSkyFlash(center, primaryHex, 0.78 * this.scale);
        }
        if (typeof cb.addCameraShake === 'function') {
          cb.addCameraShake(0.08 * this.scale);
        }
        if (typeof cb.playFireworkBurst === 'function') {
          cb.playFireworkBurst(this.scale, this.style);
        }
      }

      update(dt) {
        if (this.done) return;
        this.elapsed += dt;

        // Rapidly bloom and dissipate central core flash sprite
        if (this.flashSprite) {
          const f = Math.max(0, 1.0 - this.elapsed / 0.34);
          this.flashSprite.material.opacity = f * f * 0.9;
          const sc = (7.2 + (1.0 - f) * 11.2) * this.scale;
          this.flashSprite.scale.set(sc, sc, 1);
          if (f <= 0) {
            scene.remove(this.flashSprite);
            this.flashSprite.material.dispose();
            this.flashSprite = null;
          }
        }

        const headArr = this.posAttr.array;
        const tailArr = this.tailAttr.array;
        const colArr = this.colAttr.array;
        const alphaArr = this.alphaAttr.array;
        const widthArr = this.widthAttr.array;

        const isWillow = this.style === 'willow';
        const isCrackle = this.style === 'crackle';
        const isChrys = this.style === 'chrysanthemum';

        const drag = isWillow ? 0.968 : 0.956;
        const gravity = isWillow ? 5.8 : 4.25;
        const dragStep = Math.pow(drag, dt * 60);
        // Streak exposure duration: long weeping golden trails for willow, crisp photographic streaks for others
        const baseStreakSec = isWillow ? 0.24 : (isChrys ? 0.165 : 0.145);

        let alive = 0;

        for (let i = 0; i < this.count; i++) {
          const life = this.lifetimes[i];
          const p = this.elapsed / life;
          const v0 = i * 4;

          if (p >= 1.0) {
            alphaArr[v0] = 0;
            alphaArr[v0 + 1] = 0;
            alphaArr[v0 + 2] = 0;
            alphaArr[v0 + 3] = 0;
            continue;
          }
          alive++;

          // Integrate velocity with aerodynamic drag, gravity & subtle riverside breeze
          let vx = this.vx[i] * dragStep + 0.34 * dt;
          let vy = this.vy[i] * dragStep - gravity * dt;
          let vz = this.vz[i] * dragStep;

          this.vx[i] = vx;
          this.vy[i] = vy;
          this.vz[i] = vz;

          const hx = this.px[i] + vx * dt;
          const hy = this.py[i] + vy * dt;
          const hz = this.pz[i] + vz * dt;
          this.px[i] = hx;
          this.py[i] = hy;
          this.pz[i] = hz;

          // Velocity-stretched tail: long right after detonation, shrinks naturally into glowing ember as drag slows it
          const streakTime = Math.min(this.elapsed + 0.015, baseStreakSec * (1.08 - p * 0.48));
          const tx = hx - vx * streakTime;
          const ty = hy - vy * streakTime;
          const tz = hz - vz * streakTime;

          // Physical color-temperature cooling:
          // Gold path: Hot Champagne (#FFF9E8) -> Palace Gold (#E8B85A) -> Temple Amber (#B85A1A)
          // Rose path (chrysanthemum/ring): Hot Champagne (#FFF9E8) -> Dusk Rose (#E37B8E) -> Deep Rose/Amber
          const bias = this.colorBias[i];
          if (p < 0.32) {
            const k = p / 0.32;
            const midTarget = bias > 0.5 ? C_ROSE : (isCrackle ? C_IVORY : C_GOLD);
            _tmpCol.copy(C_HOT).lerp(midTarget, k);
          } else {
            const k = Math.min(1.0, (p - 0.32) / 0.68);
            const midCol = bias > 0.5 ? C_ROSE : (isCrackle ? C_IVORY : C_GOLD);
            const coolCol = bias > 0.5 ? C_DEEP_ROSE : (isCrackle ? C_GOLD : C_AMBER);
            _tmpCol.copy(midCol).lerp(coolCol, k);
          }

          // Micro-flicker & style-specific modulation
          const flick = 0.78 + 0.22 * Math.sin(this.elapsed * this.flickerFreqs[i] + this.flickerPhases[i]);
          let alpha = Math.pow(1.0 - p, isWillow ? 1.15 : 1.48) * flick;
          let width = this.baseWidths[i] * (1.0 - p * 0.42);

          if (isCrackle && p > 0.44) {
            const strobe = Math.sin(this.elapsed * 38.0 + this.flickerPhases[i] * 2.1);
            if (strobe > 0.56) {
              alpha = Math.min(1.0, alpha * 2.4);
              width *= 1.65;
              _tmpCol.lerp(C_HOT, 0.75);
            } else {
              alpha *= 0.22;
            }
          } else if (isWillow && p > 0.55) {
            // Gentle lingering golden ember glitters in weeping willow tips
            const glitter = 0.72 + 0.38 * Math.sin(this.elapsed * 22.0 + this.flickerPhases[i]);
            alpha = Math.min(1.0, alpha * glitter);
          }

          // Write all 4 vertices of this spark streak quad
          for (let k = 0; k < 4; k++) {
            const vi = v0 + k;
            const vi3 = vi * 3;
            headArr[vi3] = hx;
            headArr[vi3 + 1] = hy;
            headArr[vi3 + 2] = hz;

            tailArr[vi3] = tx;
            tailArr[vi3 + 1] = ty;
            tailArr[vi3 + 2] = tz;

            colArr[vi3] = _tmpCol.r;
            colArr[vi3 + 1] = _tmpCol.g;
            colArr[vi3 + 2] = _tmpCol.b;

            alphaArr[vi] = alpha;
            widthArr[vi] = width;
          }
        }

        this.posAttr.needsUpdate = true;
        this.tailAttr.needsUpdate = true;
        this.colAttr.needsUpdate = true;
        this.alphaAttr.needsUpdate = true;
        this.widthAttr.needsUpdate = true;

        if (alive === 0 || this.elapsed > this.maxLife + 0.45) {
          this.done = true;
          this.dispose();
        }
      }

      dispose() {
        if (this.flashSprite) {
          scene.remove(this.flashSprite);
          this.flashSprite.material.dispose();
          this.flashSprite = null;
        }
        if (this.mesh) {
          scene.remove(this.mesh);
          this.mesh = null;
        }
        if (this.geo) {
          this.geo.dispose();
          this.geo = null;
        }
      }
    }

    const activeBursts = [];

    function spawnBurst(center, style, scale) {
      while (activeBursts.length >= MAX_ACTIVE_BURSTS) {
        const oldest = activeBursts.shift();
        if (oldest && !oldest.done) {
          oldest.done = true;
          oldest.dispose();
        }
      }
      const b = new VolumetricBurst(center, style || 'peony', scale || 1.0);
      activeBursts.push(b);
      return b;
    }

    function update(dt) {
      for (let i = activeBursts.length - 1; i >= 0; i--) {
        activeBursts[i].update(dt);
        if (activeBursts[i].done) {
          activeBursts.splice(i, 1);
        }
      }
      updateSmokePool(dt);
    }

    function clearAll() {
      while (activeBursts.length) {
        const b = activeBursts.pop();
        if (b && !b.done) {
          b.done = true;
          b.dispose();
        }
      }
      for (let i = 0; i < MAX_SMOKE_PUFFS; i++) {
        smokePool[i].active = false;
        smokeParams[i * 4 + 1] = 0;
      }
      aSmokeParams.needsUpdate = true;
    }

    return {
      spawnBurst: spawnBurst,
      update: update,
      clearAll: clearAll,
      activeBursts: activeBursts
    };
  };

  /* =========================================================================
     2. HERO COUPLE SILHOUETTE WITH DYNAMIC FRESNEL WARM RIM-LIGHT
  ========================================================================= */

  PPRealism.buildHeroCoupleWithRimLight = function buildHeroCoupleWithRimLight(
    sharedUniforms,
    textures,
    createContactShadowDecal
  ) {
    const tex = textures || {};
    const glowAmber = tex.glowAmberTex || (_fallbackGlowGoldTex || (_fallbackGlowGoldTex = createFallbackGlowTexture('#F6D78E', '#D98A32')));
    const glowRose = tex.glowRoseTex || (_fallbackGlowRoseTex || (_fallbackGlowRoseTex = createFallbackGlowTexture('#FFF4D6', '#E37B8E')));

    const group = new THREE.Group();
    group.position.set(2.05, 0, 10.6);
    group.rotation.y = 0.08; // Facing gently NNW toward fireworks & Royal Palace

    // Shared custom GLSL Fresnel Warm Rim-Light ShaderMaterial
    function createCoupleRimMaterial(breathePhase) {
      return new THREE.ShaderMaterial({
        uniforms: {
          uTime: sharedUniforms.uTime,
          uFlashIntensity: sharedUniforms.uFlashIntensity,
          uFlashColor: sharedUniforms.uFlashColor,
          uFlashPos: sharedUniforms.uFlashPos,
          uFormationGlow: sharedUniforms.uFormationGlow,
          uFormationColor: sharedUniforms.uFormationColor,
          uFormationPos: sharedUniforms.uFormationPos,
          uFogColor: sharedUniforms.uFogColor,
          uFogDensity: sharedUniforms.uFogDensity,
          uBreathePhase: { value: breathePhase }
        },
        vertexShader: `
          uniform float uTime;
          uniform float uBreathePhase;

          varying vec3 vWorldPos;
          varying vec3 vWorldNormal;
          varying vec3 vLocalPos;
          varying float vFogDepth;

          void main() {
            vec3 pos = position;
            // Subtle organic chest breathing & gentle head/shoulder micro-motion
            float breathWave = sin(uTime * 1.45 + uBreathePhase);
            float chestMask = smoothstep(0.85, 1.25, pos.y) * smoothstep(1.52, 1.28, pos.y);
            pos.xz *= 1.0 + chestMask * breathWave * 0.016;
            pos.y += smoothstep(0.8, 1.65, pos.y) * breathWave * 0.005;

            vLocalPos = pos;

            vec4 worldPos = modelMatrix * vec4(pos, 1.0);
            vWorldPos = worldPos.xyz;
            vWorldNormal = normalize(mat3(modelMatrix) * normal);

            vec4 mvPos = viewMatrix * worldPos;
            vFogDepth = -mvPos.z;
            gl_Position = projectionMatrix * mvPos;
          }
        `,
        fragmentShader: `
          uniform float uFlashIntensity;
          uniform vec3 uFlashColor;
          uniform vec3 uFlashPos;
          uniform float uFormationGlow;
          uniform vec3 uFormationColor;
          uniform vec3 uFormationPos;
          uniform vec3 uFogColor;
          uniform float uFogDensity;

          varying vec3 vWorldPos;
          varying vec3 vWorldNormal;
          varying vec3 vLocalPos;
          varying float vFogDepth;

          void main() {
            vec3 N = normalize(vWorldNormal);
            vec3 V = normalize(cameraPosition - vWorldPos);
            float ndotv = clamp(dot(N, V), 0.0, 1.0);

            // Deep midnight velvet silhouette base (never flat pure black)
            vec3 baseCol = vec3(0.028, 0.042, 0.075);

            // Cool moonlight sky ambient on upper surfaces
            float upMask = clamp(N.y * 0.5 + 0.5, 0.0, 1.0);
            baseCol += vec3(0.028, 0.045, 0.082) * upMask * 0.65;

            // Emphasize shoulders, neck, heads & hair for cinematic rim lighting
            float upperBodyMask = smoothstep(0.32, 1.38, vLocalPos.y);
            float headShoulderBoost = 0.42 + 0.85 * smoothstep(1.05, 1.58, vLocalPos.y);

            // Crisp Fresnel silhouette edge rim
            float rimBase = max(0.0001, 1.0 - ndotv);
            float fresnel = pow(rimBase, 2.75);
            float softFresnel = pow(rimBase, 1.65);

            // 1. Steady warm amber Khmer streetlamp rim from left-front lamp (-1.6, 5.5, 11.5)
            vec3 lampDir = normalize(vec3(-1.6, 5.5, 11.5) - vWorldPos);
            float lampWrap = clamp(dot(N, lampDir) * 0.62 + 0.38, 0.0, 1.0);
            vec3 lampRimCol = vec3(0.95, 0.68, 0.32);
            vec3 lampRim = lampRimCol * fresnel * lampWrap * (0.34 + 0.38 * upperBodyMask);
            // Subtle warm grazing bounce on left side fabric
            baseCol += vec3(0.18, 0.11, 0.045) * max(dot(N, lampDir), 0.0) * 0.45;

            // 2. Dynamic overhead firework rim-light (brightens gold/rose on every detonation!)
            vec3 flashDir = normalize(uFlashPos - vWorldPos);
            float flashWrap = clamp(dot(N, flashDir) * 0.55 + 0.48, 0.0, 1.0);
            float topCatch = 0.45 + 0.55 * clamp(N.y * 0.6 + 0.5, 0.0, 1.0);
            vec3 fwRim = uFlashColor * uFlashIntensity * (fresnel * 1.45 + softFresnel * 0.24) * flashWrap * topCatch * headShoulderBoost;

            // 3. Soft golden/rose rim glow whenever overhead 3D formations (N ∞ D / text) shine
            vec3 formDir = normalize(uFormationPos - vWorldPos);
            float formWrap = clamp(dot(N, formDir) * 0.5 + 0.5, 0.0, 1.0);
            vec3 formRim = uFormationColor * uFormationGlow * fresnel * formWrap * headShoulderBoost * 0.58;

            vec3 col = baseCol + lampRim + fwRim + formRim;

            // Exponential fog matching Three.js FogExp2
            float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
            col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

            gl_FragColor = vec4(col, 1.0);
          }
        `
      });
    }

    const himMat = createCoupleRimMaterial(0.0);
    const herMat = createCoupleRimMaterial(1.65);

    /* --- Build Smoothly Proportioned Him (~1.76m, standing left at x = -0.30) --- */
    const himParts = [];
    const legPts = [
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.056, 0.02),
      new THREE.Vector2(0.048, 0.09),
      new THREE.Vector2(0.058, 0.34),
      new THREE.Vector2(0.062, 0.52),
      new THREE.Vector2(0.078, 0.86),
      new THREE.Vector2(0.001, 0.88)
    ];
    const hLegGeo = new THREE.LatheGeometry(legPts, 12);
    himParts.push({ geo: hLegGeo, matrix: makeMatrix(-0.088, 0, 0, 0, 0, 0.015, 0.96, 1.0, 1.08) });
    himParts.push({ geo: hLegGeo, matrix: makeMatrix(0.088, 0, 0.01, 0, 0, -0.02, 0.96, 1.0, 1.08) });

    // Subtle shoes
    const shoeGeo = new THREE.SphereGeometry(0.062, 10, 8);
    himParts.push({ geo: shoeGeo, matrix: makeMatrix(-0.09, 0.036, -0.045, 0, 0, 0, 0.95, 0.62, 1.65) });
    himParts.push({ geo: shoeGeo, matrix: makeMatrix(0.09, 0.036, -0.035, 0, 0, 0, 0.95, 0.62, 1.65) });

    // Sculpted jacket & torso silhouette (hips -> tailored waist -> broad shoulders -> collar/neck)
    const hTorsoPts = [
      new THREE.Vector2(0.001, 0.80),
      new THREE.Vector2(0.168, 0.83),
      new THREE.Vector2(0.158, 1.04),
      new THREE.Vector2(0.175, 1.18),
      new THREE.Vector2(0.228, 1.38),
      new THREE.Vector2(0.205, 1.45),
      new THREE.Vector2(0.105, 1.49),
      new THREE.Vector2(0.064, 1.51),
      new THREE.Vector2(0.060, 1.56),
      new THREE.Vector2(0.001, 1.57)
    ];
    himParts.push({
      geo: new THREE.LatheGeometry(hTorsoPts, 18),
      matrix: makeMatrix(0, 0, 0, 0, 0, 0, 1.06, 1.0, 0.68)
    });

    // Rounded shoulders for natural silhouette
    const hShoulderGeo = new THREE.SphereGeometry(0.072, 10, 10);
    himParts.push({ geo: hShoulderGeo, matrix: makeMatrix(-0.205, 1.39, 0, 0, 0, 0, 1.0, 0.95, 0.95) });
    himParts.push({ geo: hShoulderGeo, matrix: makeMatrix(0.205, 1.39, 0.01, 0, 0, 0, 1.0, 0.95, 0.95) });

    // Left outer arm (upper + slight elbow bend + forearm)
    const hUpperArmGeo = new THREE.CylinderGeometry(0.052, 0.044, 0.31, 10);
    const hForeArmGeo = new THREE.CylinderGeometry(0.043, 0.034, 0.30, 10);
    himParts.push({ geo: hUpperArmGeo, matrix: makeMatrix(-0.235, 1.24, 0.01, 0.06, 0, -0.14) });
    himParts.push({ geo: hForeArmGeo, matrix: makeMatrix(-0.252, 0.98, -0.02, -0.18, 0, 0.06) });

    // Right inner arm reaching over gently to clasp her hand
    himParts.push({ geo: hUpperArmGeo, matrix: makeMatrix(0.225, 1.24, 0.015, 0.04, 0, 0.18) });
    himParts.push({ geo: hForeArmGeo, matrix: makeMatrix(0.268, 0.99, 0.02, -0.06, 0, 0.20) });

    // Head tilted ~25 deg upward gazing at the fireworks sky (+0.43 rad around X)
    const hHeadGeo = new THREE.SphereGeometry(0.114, 16, 14);
    himParts.push({ geo: hHeadGeo, matrix: makeMatrix(0.01, 1.655, -0.015, 0.43, -0.04, -0.02, 0.92, 1.08, 0.98) });

    // Sculpted back/top hair volume for crisp Fresnel rim glow
    const hHairGeo = new THREE.SphereGeometry(0.118, 14, 12);
    himParts.push({ geo: hHairGeo, matrix: makeMatrix(0.01, 1.685, 0.008, 0.43, 0, 0, 0.94, 0.92, 0.95) });

    // Clasped hands join
    himParts.push({ geo: new THREE.SphereGeometry(0.052, 10, 10), matrix: makeMatrix(0.295, 0.855, 0.022, 0, 0, 0, 1.05, 0.88, 1.05) });

    const himGeo = mergeGeometries(himParts);
    himParts.forEach(function (p) { if (p.geo) p.geo.dispose(); });
    const himMesh = new THREE.Mesh(himGeo, himMat);
    himMesh.position.set(-0.31, 0, 0);
    group.add(himMesh);

    /* --- Build Smoothly Proportioned Her (~1.61m, standing close at x = +0.27) --- */
    const herParts = [];
    const sLegPts = [
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.044, 0.02),
      new THREE.Vector2(0.036, 0.09),
      new THREE.Vector2(0.048, 0.28),
      new THREE.Vector2(0.046, 0.44),
      new THREE.Vector2(0.001, 0.46)
    ];
    const sLegGeo = new THREE.LatheGeometry(sLegPts, 10);
    herParts.push({ geo: sLegGeo, matrix: makeMatrix(-0.062, 0, 0, 0, 0, 0.01) });
    herParts.push({ geo: sLegGeo, matrix: makeMatrix(0.062, 0, 0.01, 0, 0, -0.015) });

    const sShoeGeo = new THREE.SphereGeometry(0.048, 8, 8);
    herParts.push({ geo: sShoeGeo, matrix: makeMatrix(-0.062, 0.03, -0.032, 0, 0, 0, 0.9, 0.58, 1.55) });
    herParts.push({ geo: sShoeGeo, matrix: makeMatrix(0.062, 0.03, -0.022, 0, 0, 0, 0.9, 0.58, 1.55) });

    // Graceful flowing midi dress + slender waist & shoulders + neck
    const sBodyPts = [
      new THREE.Vector2(0.001, 0.36),
      new THREE.Vector2(0.255, 0.38),
      new THREE.Vector2(0.215, 0.62),
      new THREE.Vector2(0.168, 0.84),
      new THREE.Vector2(0.118, 1.00),
      new THREE.Vector2(0.152, 1.16),
      new THREE.Vector2(0.172, 1.29),
      new THREE.Vector2(0.145, 1.35),
      new THREE.Vector2(0.062, 1.38),
      new THREE.Vector2(0.052, 1.44),
      new THREE.Vector2(0.001, 1.45)
    ];
    herParts.push({
      geo: new THREE.LatheGeometry(sBodyPts, 20),
      matrix: makeMatrix(0, 0, 0, 0, 0, 0.02, 1.04, 1.0, 0.72)
    });

    // Soft shoulder caps
    const sShoulderGeo = new THREE.SphereGeometry(0.058, 10, 10);
    herParts.push({ geo: sShoulderGeo, matrix: makeMatrix(-0.158, 1.29, 0, 0, 0, 0, 1.0, 0.92, 0.92) });
    herParts.push({ geo: sShoulderGeo, matrix: makeMatrix(0.156, 1.28, 0.01, 0, 0, 0, 1.0, 0.92, 0.92) });

    // Left inner arm reaching softly to his hand
    const sUpperArmGeo = new THREE.CylinderGeometry(0.042, 0.035, 0.27, 10);
    const sForeArmGeo = new THREE.CylinderGeometry(0.034, 0.028, 0.25, 10);
    herParts.push({ geo: sUpperArmGeo, matrix: makeMatrix(-0.182, 1.15, 0.01, 0.04, 0, -0.24) });
    herParts.push({ geo: sForeArmGeo, matrix: makeMatrix(-0.245, 0.96, 0.015, -0.05, 0, -0.34) });

    // Right outer arm relaxed gracefully
    herParts.push({ geo: sUpperArmGeo, matrix: makeMatrix(0.182, 1.15, 0.01, 0.05, 0, 0.16) });
    herParts.push({ geo: sForeArmGeo, matrix: makeMatrix(0.198, 0.92, -0.015, -0.14, 0, -0.06) });

    // Head tilted ~25 deg upward & leaning slightly toward him
    const sHeadGeo = new THREE.SphereGeometry(0.105, 16, 14);
    herParts.push({ geo: sHeadGeo, matrix: makeMatrix(-0.022, 1.525, -0.015, 0.45, 0.06, 0.07, 0.94, 1.06, 0.98) });

    // Sculpted flowing hair silhouette cascading past her shoulders
    const hairCrownGeo = new THREE.SphereGeometry(0.114, 14, 12);
    herParts.push({ geo: hairCrownGeo, matrix: makeMatrix(-0.02, 1.545, 0.012, 0.45, 0, 0.06, 0.98, 0.98, 1.02) });

    const hairCascadePts = [
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.078, 0.03),
      new THREE.Vector2(0.112, 0.16),
      new THREE.Vector2(0.118, 0.30),
      new THREE.Vector2(0.095, 0.38),
      new THREE.Vector2(0.001, 0.40)
    ];
    herParts.push({
      geo: new THREE.LatheGeometry(hairCascadePts, 14),
      matrix: makeMatrix(-0.015, 1.16, 0.088, -0.18, 0, 0.05, 1.12, 1.0, 0.65)
    });

    const herGeo = mergeGeometries(herParts);
    herParts.forEach(function (p) { if (p.geo) p.geo.dispose(); });
    const herMesh = new THREE.Mesh(herGeo, herMat);
    herMesh.position.set(0.28, 0, 0.02);
    group.add(herMesh);

    /* --- Ground Contact Shadow Decals under their feet (no floating!) --- */
    const shadowHim = makeContactShadowMesh(createContactShadowDecal, 0.42, 0.36, 0.72, -0.31, 0.0);
    const shadowHer = makeContactShadowMesh(createContactShadowDecal, 0.40, 0.36, 0.70, 0.28, 0.02);
    const shadowUnified = makeContactShadowMesh(createContactShadowDecal, 0.92, 0.56, 0.38, -0.02, 0.01);
    if (shadowUnified) shadowUnified.position.y = 0.011;
    if (shadowHim) group.add(shadowHim);
    if (shadowHer) group.add(shadowHer);
    if (shadowUnified) group.add(shadowUnified);

    /* --- Subtle Warm Ground Rim Glow + Delicate Joined-Hands Rim Spark --- */
    const groundRimMat = new THREE.MeshBasicMaterial({
      map: glowAmber,
      color: PALETTE.palaceGold,
      transparent: true,
      opacity: 0.20,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const groundRim = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), groundRimMat);
    groundRim.rotation.x = -Math.PI / 2;
    groundRim.position.set(0, 0.019, 0);
    group.add(groundRim);

    const handSparkMat = new THREE.SpriteMaterial({
      map: glowRose,
      color: PALETTE.palaceGoldBright,
      transparent: true,
      opacity: 0.20,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const handSpark = new THREE.Sprite(handSparkMat);
    handSpark.position.set(-0.015, 0.89, 0.05);
    handSpark.scale.set(0.68, 0.68, 1);
    group.add(handSpark);

    function update(elapsed) {
      // Gentle natural standing breathing & intimate sway
      group.rotation.z = Math.sin(elapsed * 0.68) * 0.0065;
      himMesh.rotation.z = Math.sin(elapsed * 0.78 + 0.3) * 0.006;
      herMesh.rotation.z = Math.sin(elapsed * 0.74 + 1.4) * 0.0085;
      herMesh.rotation.x = Math.sin(elapsed * 0.55) * 0.006;

      // Ground rim and joined-hands warmth brighten gently with overhead fireworks
      const flash = sharedUniforms.uFlashIntensity ? sharedUniforms.uFlashIntensity.value : 0;
      const formGlow = sharedUniforms.uFormationGlow ? sharedUniforms.uFormationGlow.value : 0;
      groundRimMat.opacity = 0.18 + Math.min(0.28, flash * 0.20 + formGlow * 0.09);
      handSparkMat.opacity = 0.16 + 0.06 * Math.sin(elapsed * 2.2) + Math.min(0.22, flash * 0.16);
    }

    return {
      group: group,
      update: update
    };
  };

  /* =========================================================================
     3. KHMER VOLUMETRIC STREET LAMPS (Instanced + Fresnel Volumetric Cones)
  ========================================================================= */

  PPRealism.buildVolumetricStreetLamps = function buildVolumetricStreetLamps(
    scene,
    sharedUniforms,
    textures,
    createContactShadowDecal
  ) {
    const tex = textures || {};
    const glowAmber = tex.glowAmberTex || (_fallbackGlowGoldTex || (_fallbackGlowGoldTex = createFallbackGlowTexture('#F6D78E', '#D98A32')));

    const group = new THREE.Group();
    const lampZPositions = [];
    for (let z = 8; z >= -174; z -= 14) {
      lampZPositions.push(z);
    }
    const count = lampZPositions.length; // 14 lamps

    /* --- A. Ornate Khmer Iron Lamp Post Geometry (Merged & Instanced: 1 Draw Call!) --- */
    const ironParts = [];
    // Stepped Khmer lotus pedestal base
    const basePts = [
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.24, 0.0),
      new THREE.Vector2(0.22, 0.14),
      new THREE.Vector2(0.18, 0.24),
      new THREE.Vector2(0.15, 0.56),
      new THREE.Vector2(0.11, 0.72),
      new THREE.Vector2(0.001, 0.74)
    ];
    ironParts.push({ geo: new THREE.LatheGeometry(basePts, 10), matrix: makeMatrix(0, 0, 0) });

    // Tapered slender iron shaft
    ironParts.push({
      geo: new THREE.CylinderGeometry(0.052, 0.096, 4.95, 8),
      matrix: makeMatrix(0, 3.12, 0)
    });

    // Decorative collar ring below arms
    ironParts.push({
      geo: new THREE.CylinderGeometry(0.11, 0.085, 0.14, 10),
      matrix: makeMatrix(0, 5.22, 0)
    });

    // Gracefully curved Khmer twin scroll arms (promenade side +0.76, park side -0.24)
    const promArmCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 5.22, 0),
      new THREE.Vector3(0.28, 5.56, 0),
      new THREE.Vector3(0.58, 5.64, 0),
      new THREE.Vector3(0.76, 5.54, 0)
    ]);
    ironParts.push({ geo: new THREE.TubeGeometry(promArmCurve, 10, 0.028, 6, false), matrix: makeMatrix(0, 0, 0) });

    const parkArmCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 5.26, 0),
      new THREE.Vector3(-0.14, 5.50, 0),
      new THREE.Vector3(-0.26, 5.54, 0)
    ]);
    ironParts.push({ geo: new THREE.TubeGeometry(parkArmCurve, 6, 0.025, 6, false), matrix: makeMatrix(0, 0, 0) });

    // Lantern caps / collars holding each globe
    const capGeo = new THREE.ConeGeometry(0.22, 0.12, 10);
    ironParts.push({ geo: capGeo, matrix: makeMatrix(0.76, 5.76, 0) });
    ironParts.push({ geo: capGeo, matrix: makeMatrix(-0.26, 5.74, 0, 0, 0, 0, 0.88, 0.88, 0.88) });

    const mergedIronGeo = mergeGeometries(ironParts);
    ironParts.forEach(function (p) { if (p.geo) p.geo.dispose(); });

    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x161E2C,
      roughness: 0.48,
      metalness: 0.78
    });
    const ironInst = new THREE.InstancedMesh(mergedIronGeo, ironMat, count);

    /* --- B. Gilded Khmer Spire Finials (1 Draw Call) --- */
    const finialGeo = new THREE.ConeGeometry(0.082, 0.44, 6);
    finialGeo.translate(0, 5.82, 0);
    const finialMat = new THREE.MeshStandardMaterial({
      color: PALETTE.palaceGoldBright,
      roughness: 0.28,
      metalness: 0.88,
      emissive: 0x5B3C0C,
      emissiveIntensity: 0.65
    });
    const finialInst = new THREE.InstancedMesh(finialGeo, finialMat, count);

    /* --- C. Bloom-Bright HDR Lantern Globes (28 globes -> 1 Draw Call) --- */
    const globeGeo = new THREE.SphereGeometry(0.195, 12, 10);
    const globeMat = new THREE.ShaderMaterial({
      uniforms: {
        uFogColor: sharedUniforms.uFogColor,
        uFogDensity: sharedUniforms.uFogDensity
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        varying float vFogDepth;
        void main() {
          vec4 localPos = vec4(position, 1.0);
          vec3 localNorm = normal;
          #ifdef USE_INSTANCING
            localPos = instanceMatrix * localPos;
            localNorm = mat3(instanceMatrix) * localNorm;
          #endif
          vec4 worldPos = modelMatrix * localPos;
          vNormal = normalize(mat3(modelMatrix) * localNorm);
          vViewDir = normalize(cameraPosition - worldPos.xyz);
          vec4 mvPos = viewMatrix * worldPos;
          vFogDepth = -mvPos.z;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        varying float vFogDepth;
        void main() {
          float centerHot = pow(max(dot(normalize(vNormal), normalize(vViewDir)), 0.0001), 0.75);
          // HDR luminance > 1.35 so UnrealBloomPass (threshold 0.72) gives authentic night lens bloom
          vec3 col = mix(vec3(1.25, 0.82, 0.34), vec3(1.85, 1.62, 1.18), centerHot);
          float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
          col = mix(col, uFogColor, clamp(fogFactor * 0.72, 0.0, 1.0));
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    const globeInst = new THREE.InstancedMesh(globeGeo, globeMat, count * 2);

    /* --- D. Additive Camera-Facing Lantern Halos (28 halos -> 1 Draw Call!) --- */
    const haloBaseQuad = new THREE.PlaneGeometry(1, 1);
    const haloGeo = new THREE.InstancedBufferGeometry();
    haloGeo.index = haloBaseQuad.index;
    haloGeo.attributes.position = haloBaseQuad.attributes.position;
    haloGeo.attributes.uv = haloBaseQuad.attributes.uv;

    const haloCenters = new Float32Array(count * 2 * 3);
    const haloSizes = new Float32Array(count * 2);
    const haloTints = new Float32Array(count * 2 * 4);

    haloGeo.setAttribute('aCenter', new THREE.InstancedBufferAttribute(haloCenters, 3));
    haloGeo.setAttribute('aSize', new THREE.InstancedBufferAttribute(haloSizes, 1));
    haloGeo.setAttribute('aTint', new THREE.InstancedBufferAttribute(haloTints, 4));
    haloGeo.instanceCount = count * 2;

    const haloMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      uniforms: {
        uMap: { value: glowAmber },
        uTime: sharedUniforms.uTime,
        uFogDensity: sharedUniforms.uFogDensity
      },
      vertexShader: `
        attribute vec3 aCenter;
        attribute float aSize;
        attribute vec4 aTint;
        varying vec2 vUv;
        varying vec4 vTint;
        varying float vFogDepth;
        void main() {
          vUv = uv;
          vTint = aTint;
          vec4 mvCenter = modelViewMatrix * vec4(aCenter, 1.0);
          mvCenter.xy += position.xy * aSize;
          vFogDepth = -mvCenter.z;
          gl_Position = projectionMatrix * mvCenter;
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform float uTime;
        uniform float uFogDensity;
        varying vec2 vUv;
        varying vec4 vTint;
        varying float vFogDepth;
        void main() {
          vec4 tex = texture2D(uMap, vUv);
          float fogAtten = exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth * 0.55);
          float humPulse = 0.96 + 0.04 * sin(uTime * 1.9 + vFogDepth * 0.15);
          gl_FragColor = vec4(tex.rgb * vTint.rgb * 1.15, tex.a * vTint.a * fogAtten * humPulse);
        }
      `
    });
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.frustumCulled = false;

    /* --- E. Soft Additive Fresnel Edge-Faded Volumetric Light Cones (1 Draw Call!) --- */
    const coneHeight = 5.48;
    const coneGeo = new THREE.ConeGeometry(2.55, coneHeight, 24, 1, true);
    // Move apex to local y = 0, base at y = -coneHeight
    coneGeo.translate(0, -coneHeight * 0.5, 0);

    const coneMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      fog: false,
      uniforms: {
        uTime: sharedUniforms.uTime,
        uFogDensity: sharedUniforms.uFogDensity
      },
      vertexShader: `
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;
        varying float vHeight;
        varying float vFogDepth;

        void main() {
          // vHeight: 0.0 at bottom ground level, 1.0 at lantern globe apex
          vHeight = clamp(1.0 + position.y / ${coneHeight.toFixed(2)}, 0.0, 1.0);

          vec4 localPos = vec4(position, 1.0);
          vec3 localNorm = normal;
          #ifdef USE_INSTANCING
            localPos = instanceMatrix * localPos;
            localNorm = mat3(instanceMatrix) * localNorm;
          #endif

          vec4 worldPos = modelMatrix * localPos;
          vWorldPos = worldPos.xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * localNorm);

          vec4 mvPos = viewMatrix * worldPos;
          vFogDepth = -mvPos.z;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uFogDensity;

        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;
        varying float vHeight;
        varying float vFogDepth;

        void main() {
          vec3 N = normalize(vWorldNormal);
          vec3 V = normalize(cameraPosition - vWorldPos);

          // Soft Fresnel edge fade: fades cleanly to 0 at grazing cone silhouette edges!
          float ndotv = abs(dot(N, V));
          float edgeFade = pow(max(ndotv, 0.0001), 1.95);

          // Smooth vertical falloff from globe down to promenade tiles (plus soft apex blend)
          float vertFade = pow(max(vHeight, 0.0001), 1.38) * smoothstep(0.0, 0.24, vHeight) * smoothstep(1.0, 0.90, vHeight);

          // Delicate humid Phnom Penh night-air mist drift inside the beam
          float mist = 0.88 + 0.12 * sin(vWorldPos.y * 1.4 - uTime * 0.55 + vWorldPos.z * 0.18)
                             * cos(vWorldPos.x * 0.9 + uTime * 0.32);

          // Distance attenuation so distant overlapping cones stay refined & clean
          float distFade = exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth * 0.85);

          // Warm champagne-gold near bulb transitioning to humid Temple Amber lower down
          vec3 col = mix(vec3(0.86, 0.52, 0.18), vec3(1.0, 0.85, 0.56), vHeight);

          float alpha = edgeFade * vertFade * mist * distFade * 0.19;
          if (alpha < 0.002) discard;

          gl_FragColor = vec4(col, alpha);
        }
      `
    });
    // 28 cones: full promenade-side cone + narrower softer park-side cone
    const coneInst = new THREE.InstancedMesh(coneGeo, coneMat, count * 2);
    coneInst.renderOrder = 1;

    /* --- F. Ground Warm Light Pools (14 pools -> 1 Draw Call) --- */
    const poolGeo = new THREE.PlaneGeometry(7.0, 7.0);
    poolGeo.rotateX(-Math.PI / 2);
    const poolMat = new THREE.MeshBasicMaterial({
      map: glowAmber,
      transparent: true,
      opacity: 0.30,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const poolInst = new THREE.InstancedMesh(poolGeo, poolMat, count);

    /* --- G. Ground Contact Shadow Decals under Lamp Bases (14 shadows -> 1 Draw Call) --- */
    const shadowTex = getContactShadowTexture(createContactShadowDecal);
    const shadowGeo = new THREE.PlaneGeometry(1.15, 1.15);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false
    });
    const shadowInst = new THREE.InstancedMesh(shadowGeo, shadowMat, count);

    /* --- Populate all 14 Lamp Instances along X = -2.55 --- */
    const cProm = new THREE.Color(PALETTE.palaceGoldBright);
    const cPark = new THREE.Color(PALETTE.templeAmber);
    const m = new THREE.Matrix4();

    for (let i = 0; i < count; i++) {
      const lx = -2.55;
      const lz = lampZPositions[i];

      m.makeTranslation(lx, 0, lz);
      ironInst.setMatrixAt(i, m);
      finialInst.setMatrixAt(i, m);

      m.makeTranslation(lx + 1.45, 0.018, lz);
      poolInst.setMatrixAt(i, m);

      m.makeTranslation(lx, 0.012, lz);
      shadowInst.setMatrixAt(i, m);

      // Globe 0: Promenade side (+0.76), Globe 1: Park side (-0.26)
      const gx0 = lx + 0.76;
      const gy0 = 5.56;
      const gx1 = lx - 0.26;
      const gy1 = 5.54;

      const idx0 = i * 2;
      const idx1 = i * 2 + 1;

      m.makeTranslation(gx0, gy0, lz);
      globeInst.setMatrixAt(idx0, m);

      m.compose(
        new THREE.Vector3(gx1, gy1, lz),
        new THREE.Quaternion(),
        new THREE.Vector3(0.86, 0.86, 0.86)
      );
      globeInst.setMatrixAt(idx1, m);

      // Volumetric light cones beneath each globe
      m.makeTranslation(gx0, gy0, lz);
      coneInst.setMatrixAt(idx0, m);

      m.compose(
        new THREE.Vector3(gx1, gy1, lz),
        new THREE.Quaternion(),
        new THREE.Vector3(0.72, 1.0, 0.72)
      );
      coneInst.setMatrixAt(idx1, m);

      // Billboard halos
      haloCenters[idx0 * 3] = gx0;
      haloCenters[idx0 * 3 + 1] = gy0;
      haloCenters[idx0 * 3 + 2] = lz;
      haloSizes[idx0] = 3.1;
      haloTints[idx0 * 4] = cProm.r;
      haloTints[idx0 * 4 + 1] = cProm.g;
      haloTints[idx0 * 4 + 2] = cProm.b;
      haloTints[idx0 * 4 + 3] = 0.84;

      haloCenters[idx1 * 3] = gx1;
      haloCenters[idx1 * 3 + 1] = gy1;
      haloCenters[idx1 * 3 + 2] = lz;
      haloSizes[idx1] = 2.4;
      haloTints[idx1 * 4] = cPark.r;
      haloTints[idx1 * 4 + 1] = cPark.g;
      haloTints[idx1 * 4 + 2] = cPark.b;
      haloTints[idx1 * 4 + 3] = 0.56;
    }

    ironInst.instanceMatrix.needsUpdate = true;
    finialInst.instanceMatrix.needsUpdate = true;
    globeInst.instanceMatrix.needsUpdate = true;
    coneInst.instanceMatrix.needsUpdate = true;
    poolInst.instanceMatrix.needsUpdate = true;
    shadowInst.instanceMatrix.needsUpdate = true;

    // Prevent r128 single-origin bounding-sphere frustum culling on wide instanced spans
    ironInst.frustumCulled = false;
    finialInst.frustumCulled = false;
    globeInst.frustumCulled = false;
    coneInst.frustumCulled = false;
    poolInst.frustumCulled = false;
    shadowInst.frustumCulled = false;

    group.add(ironInst, finialInst, globeInst, haloMesh, coneInst, poolInst, shadowInst);

    // Single warm foreground local point light near first lamp & hero couple so PBR stone tiles shimmer
    const frontLampLight = new THREE.PointLight(PALETTE.templeAmber, 1.45, 24, 1.55);
    frontLampLight.position.set(-1.7, 5.5, 9.5);
    group.add(frontLampLight);

    if (scene) {
      scene.add(group);
    }

    return {
      group: group,
      lampZPositions: lampZPositions,
      update: function (elapsed) {
        // Subtle warm electrical filament breath on foreground light
        frontLampLight.intensity = 1.42 + Math.sin(elapsed * 2.1) * 0.04;
      }
    };
  };

  /* =========================================================================
     4. CURVED TROPICAL PALMS (ALPHA-CUTOUT BREEZE SWAY) & PROMENADE PROPS
  ========================================================================= */

  PPRealism.buildCurvedPalmsAndProps = function buildCurvedPalmsAndProps(
    scene,
    sharedUniforms,
    createContactShadowDecal
  ) {
    const group = new THREE.Group();
    const shadowTex = getContactShadowTexture(createContactShadowDecal);

    /* -----------------------------------------------------------------------
       A. CURVED TROPICAL PALMS (Strict z <= -13 so Phase 1 sky stays 100% clear
          & Moonlight Pavilion at (-51.5, 0, -48) stays cleanly framed!)
    ----------------------------------------------------------------------- */
    const palmSpecs = [
      { x: -10.5, z: -14, h: 9.1,  leanX:  0.82, leanZ:  0.42 },
      { x: -16.0, z: -23, h: 10.2, leanX: -0.78, leanZ:  0.55 },
      { x: -31.0, z: -13, h: 9.5,  leanX:  0.68, leanZ: -0.52 },
      { x: -9.5,  z: -36, h: 10.1, leanX:  0.90, leanZ: -0.35 },
      { x: -31.5, z: -34, h: 11.0, leanX: -0.85, leanZ:  0.48 },
      { x: -11.5, z: -65, h: 9.7,  leanX:  0.76, leanZ:  0.62 },
      { x: -31.5, z: -69, h: 10.8, leanX: -0.74, leanZ: -0.45 },
      { x: -9.0,  z: -90, h: 10.4, leanX:  0.88, leanZ:  0.38 },
      { x: -29.0, z: -94, h: 11.2, leanX: -0.82, leanZ:  0.52 },
      { x: -14.0, z: -122, h: 10.0, leanX: 0.72, leanZ: -0.48 },
      { x: -30.5, z: -126, h: 10.8, leanX: -0.76, leanZ: 0.44 }
    ];

    const trunkGeos = [];
    const frondAnchors = [];
    const palmShadowMatrices = [];

    for (let i = 0; i < palmSpecs.length; i++) {
      const p = palmSpecs[i];
      const phase = i * 1.17;
      const pts = [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(p.leanX * 0.25, p.h * 0.32, p.leanZ * 0.25),
        new THREE.Vector3(p.leanX * 0.72, p.h * 0.68, p.leanZ * 0.72),
        new THREE.Vector3(p.leanX, p.h, p.leanZ)
      ];
      const curve = new THREE.CatmullRomCurve3(pts);
      const rawTube = new THREE.TubeGeometry(curve, 14, 0.21, 8, false);
      const tube = rawTube.toNonIndexed();
      rawTube.dispose();

      // Taper trunk radially from flared root base to slender crown neck + ringed bark contour
      const posAttr = tube.attributes.position;
      const uvAttr = tube.attributes.uv;
      const phaseAttr = new Float32Array(posAttr.count);
      const hNormAttr = new Float32Array(posAttr.count);
      const centerPt = new THREE.Vector3();
      const vPt = new THREE.Vector3();

      for (let v = 0; v < posAttr.count; v++) {
        const t = Math.max(0, Math.min(1, uvAttr.getX(v))); // 0 = base, 1 = crown
        curve.getPointAt(t, centerPt);
        vPt.set(posAttr.getX(v), posAttr.getY(v), posAttr.getZ(v));
        vPt.sub(centerPt);

        // Flared root -> smooth taper -> delicate bark rings
        const taper = 1.48 * Math.pow(1.0 - t, 2.4) + (1.0 - t * 0.42);
        const barkRing = 1.0 + 0.055 * Math.sin(t * 90.0);
        vPt.multiplyScalar(taper * barkRing);
        vPt.add(centerPt);

        posAttr.setXYZ(v, vPt.x + p.x, vPt.y, vPt.z + p.z);
        phaseAttr[v] = phase;
        hNormAttr[v] = t;
      }
      tube.computeVertexNormals();
      tube.setAttribute('aPhase', new THREE.BufferAttribute(phaseAttr, 1));
      tube.setAttribute('aHeightNorm', new THREE.BufferAttribute(hNormAttr, 1));
      trunkGeos.push(tube);

      // Crown top anchor for 10 arching fronds
      const crownX = p.x + p.leanX;
      const crownY = p.h - 0.08;
      const crownZ = p.z + p.leanZ;
      for (let f = 0; f < 10; f++) {
        const yaw = (f / 10) * Math.PI * 2 + i * 0.55 + (f % 2) * 0.14;
        const pitch = (f < 4 ? 0.28 : (f < 8 ? 0.05 : -0.18)); // Upper, mid, lower frond tiers
        const fScale = 0.88 + (f % 3) * 0.14;
        frondAnchors.push({
          x: crownX, y: crownY, z: crownZ,
          yaw: yaw, pitch: pitch, scale: fScale,
          palmPhase: phase,
          frondPhase: phase + f * 0.72
        });
      }

      palmShadowMatrices.push(makeMatrix(p.x + p.leanX * 0.18, 0.012, p.z + p.leanZ * 0.18, 0, 0, 0, 2.4, 1.0, 2.4));
    }

    // Merge all 11 curved palm trunks with custom breeze-sway attributes (1 Draw Call!)
    let totalTrunkVerts = 0;
    trunkGeos.forEach(function (g) { totalTrunkVerts += g.attributes.position.count; });
    const tPos = new Float32Array(totalTrunkVerts * 3);
    const tNorm = new Float32Array(totalTrunkVerts * 3);
    const tPhase = new Float32Array(totalTrunkVerts);
    const tHNorm = new Float32Array(totalTrunkVerts);
    let tOff = 0;
    trunkGeos.forEach(function (g) {
      const n = g.attributes.position.count;
      tPos.set(g.attributes.position.array, tOff * 3);
      tNorm.set(g.attributes.normal.array, tOff * 3);
      tPhase.set(g.attributes.aPhase.array, tOff);
      tHNorm.set(g.attributes.aHeightNorm.array, tOff);
      tOff += n;
      g.dispose();
    });
    const mergedTrunksGeo = new THREE.BufferGeometry();
    mergedTrunksGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3));
    mergedTrunksGeo.setAttribute('normal', new THREE.BufferAttribute(tNorm, 3));
    mergedTrunksGeo.setAttribute('aPhase', new THREE.BufferAttribute(tPhase, 1));
    mergedTrunksGeo.setAttribute('aHeightNorm', new THREE.BufferAttribute(tHNorm, 1));

    const trunkMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: sharedUniforms.uTime,
        uFlashIntensity: sharedUniforms.uFlashIntensity,
        uFlashColor: sharedUniforms.uFlashColor,
        uFogColor: sharedUniforms.uFogColor,
        uFogDensity: sharedUniforms.uFogDensity
      },
      vertexShader: `
        attribute float aPhase;
        attribute float aHeightNorm;
        uniform float uTime;

        varying vec3 vNormal;
        varying float vHNorm;
        varying float vFogDepth;

        void main() {
          vec3 pos = position;
          // Synchronized river breeze sway matching frond crowns
          float sway = sin(uTime * 0.92 + aPhase) * 0.19 + sin(uTime * 1.85 + aPhase * 1.4) * 0.05;
          float bend = aHeightNorm * aHeightNorm;
          pos.x += sway * bend;
          pos.z += sway * 0.35 * bend;

          vNormal = normalize(mat3(modelMatrix) * normal);
          vHNorm = aHeightNorm;

          vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
          vFogDepth = -mvPos.z;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform float uFlashIntensity;
        uniform vec3 uFlashColor;
        uniform vec3 uFogColor;
        uniform float uFogDensity;

        varying vec3 vNormal;
        varying float vHNorm;
        varying float vFogDepth;

        void main() {
          vec3 N = normalize(vNormal);
          // Dark tropical bark with faint ringed shading + warm palace & lamp bounce
          float ring = 0.88 + 0.12 * sin(vHNorm * 95.0);
          vec3 col = vec3(0.048, 0.062, 0.088) * ring;

          // Subtle warm amber light from streetlamps (+X) & palace (-X)
          float lampSide = max(dot(N, normalize(vec3(0.85, 0.35, 0.25))), 0.0);
          float palaceSide = max(dot(N, normalize(vec3(-0.85, 0.25, -0.35))), 0.0);
          col += vec3(0.24, 0.15, 0.06) * lampSide * 0.34;
          col += vec3(0.22, 0.14, 0.05) * palaceSide * 0.26;
          col += uFlashColor * uFlashIntensity * max(N.y * 0.5 + 0.5, 0.0) * 0.16;

          float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
          col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    const trunksMesh = new THREE.Mesh(mergedTrunksGeo, trunkMat);
    trunksMesh.frustumCulled = false;
    group.add(trunksMesh);

    /* --- Arched Alpha-Cutout Palm Fronds with Vertex-Shader River Breeze Sway (1 Draw Call!) --- */
    const frondLen = 4.15;
    const frondGeo = new THREE.PlaneGeometry(1.85, frondLen, 4, 8);
    const fPos = frondGeo.attributes.position;
    for (let v = 0; v < fPos.count; v++) {
      const lx = fPos.getX(v);
      const ly = fPos.getY(v) + frondLen * 0.5; // 0 at base -> frondLen at tip
      const t = ly / frondLen;
      const uNorm = Math.abs(lx) / 0.925;
      // Graceful arching tropical palm curve + subtle 3D V-fold droop across leaflets
      const archY = Math.sin(t * Math.PI * 0.64) * 1.18 - t * t * 1.48 - uNorm * 0.24 * (0.35 + 0.65 * t);
      fPos.setXYZ(v, lx * (0.78 + 0.28 * Math.sin(t * Math.PI)), archY, ly);
    }
    frondGeo.computeVertexNormals();

    const totalFronds = frondAnchors.length; // 110 fronds
    const frondInstGeo = new THREE.InstancedBufferGeometry();
    frondInstGeo.index = frondGeo.index;
    frondInstGeo.attributes.position = frondGeo.attributes.position;
    frondInstGeo.attributes.normal = frondGeo.attributes.normal;
    frondInstGeo.attributes.uv = frondGeo.attributes.uv;

    const aFrondAnchor = new Float32Array(totalFronds * 3);
    const aFrondOrient = new Float32Array(totalFronds * 3); // yaw, pitch, scale
    const aFrondPhases = new Float32Array(totalFronds * 2); // palmPhase, frondPhase

    for (let i = 0; i < totalFronds; i++) {
      const fa = frondAnchors[i];
      aFrondAnchor[i * 3] = fa.x;
      aFrondAnchor[i * 3 + 1] = fa.y;
      aFrondAnchor[i * 3 + 2] = fa.z;
      aFrondOrient[i * 3] = fa.yaw;
      aFrondOrient[i * 3 + 1] = fa.pitch;
      aFrondOrient[i * 3 + 2] = fa.scale;
      aFrondPhases[i * 2] = fa.palmPhase;
      aFrondPhases[i * 2 + 1] = fa.frondPhase;
    }

    frondInstGeo.setAttribute('aAnchor', new THREE.InstancedBufferAttribute(aFrondAnchor, 3));
    frondInstGeo.setAttribute('aOrient', new THREE.InstancedBufferAttribute(aFrondOrient, 3));
    frondInstGeo.setAttribute('aPhases', new THREE.InstancedBufferAttribute(aFrondPhases, 2));
    frondInstGeo.instanceCount = totalFronds;

    const frondTex = getPalmFrondTexture();
    const frondMat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: {
        uFrondMap: { value: frondTex },
        uTime: sharedUniforms.uTime,
        uFlashIntensity: sharedUniforms.uFlashIntensity,
        uFlashColor: sharedUniforms.uFlashColor,
        uFormationGlow: sharedUniforms.uFormationGlow,
        uFormationColor: sharedUniforms.uFormationColor,
        uFogColor: sharedUniforms.uFogColor,
        uFogDensity: sharedUniforms.uFogDensity
      },
      vertexShader: `
        attribute vec3 aAnchor;
        attribute vec3 aOrient;
        attribute vec2 aPhases;

        uniform float uTime;

        varying vec2 vUv;
        varying vec3 vWorldNormal;
        varying float vTip;
        varying float vFogDepth;

        void main() {
          vUv = uv;
          float tip = uv.y; // 0 at crown attachment, 1 at frond tip
          vTip = tip;

          float yaw = aOrient.x;
          float pitch = aOrient.y;
          float sc = aOrient.z;
          float palmPhase = aPhases.x;
          float frondPhase = aPhases.y;

          // Local frond breeze droop + gentle high-frequency leaflet flutter
          vec3 p = position * sc;
          float breeze = sin(uTime * 1.15 + frondPhase) * 0.24 + sin(uTime * 2.4 + frondPhase * 1.6 + p.z * 0.8) * 0.065;
          p.y += breeze * tip * tip;
          p.x += cos(uTime * 1.35 + frondPhase) * 0.14 * tip * tip;

          // Apply pitch around X, then yaw around Y
          float cp = cos(pitch);
          float sp = sin(pitch);
          vec3 rp = vec3(p.x, p.y * cp - p.z * sp, p.y * sp + p.z * cp);

          float cy = cos(yaw);
          float sy = sin(yaw);
          vec3 worldLocal = vec3(rp.x * cy + rp.z * sy, rp.y, -rp.x * sy + rp.z * cy);

          // Rotate normal identically
          vec3 n1 = vec3(normal.x, normal.y * cp - normal.z * sp, normal.y * sp + normal.z * cp);
          vec3 nWorld = vec3(n1.x * cy + n1.z * sy, n1.y, -n1.x * sy + n1.z * cy);
          vWorldNormal = normalize(nWorld);

          // Match exact crown sway of trunk top so crown stays seamlessly attached
          float trunkSway = sin(uTime * 0.92 + palmPhase) * 0.19 + sin(uTime * 1.85 + palmPhase * 1.4) * 0.05;
          vec3 worldPos = aAnchor + vec3(trunkSway, 0.0, trunkSway * 0.35) + worldLocal;

          vec4 mvPos = modelViewMatrix * vec4(worldPos, 1.0);
          vFogDepth = -mvPos.z;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform sampler2D uFrondMap;
        uniform float uFlashIntensity;
        uniform vec3 uFlashColor;
        uniform float uFormationGlow;
        uniform vec3 uFormationColor;
        uniform vec3 uFogColor;
        uniform float uFogDensity;

        varying vec2 vUv;
        varying vec3 vWorldNormal;
        varying float vTip;
        varying float vFogDepth;

        void main() {
          vec4 tex = texture2D(uFrondMap, vUv);
          // Crisp alpha-cutout leaf blades
          if (tex.a < 0.42) discard;

          vec3 N = normalize(gl_FrontFacing ? vWorldNormal : -vWorldNormal);
          float skyCatch = clamp(N.y * 0.5 + 0.5, 0.0, 1.0);

          // Moonlit deep tropical emerald foliage
          vec3 col = tex.rgb * (0.62 + 0.55 * skyCatch);
          col += vec3(0.025, 0.045, 0.065) * skyCatch * vTip;

          // Subtle warm amber under-lighting from promenade streetlamps & Royal Palace
          float underGlow = clamp(-N.y * 0.5 + 0.45, 0.0, 1.0);
          col += vec3(0.24, 0.15, 0.05) * underGlow * 0.28;

          // Dynamic overhead firework & formation flash catching frond tips
          col += uFlashColor * uFlashIntensity * (0.14 + 0.28 * skyCatch * vTip);
          col += uFormationColor * uFormationGlow * (0.06 + 0.12 * skyCatch * vTip);

          float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
          col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    const frondsMesh = new THREE.Mesh(frondInstGeo, frondMat);
    frondsMesh.frustumCulled = false;
    group.add(frondsMesh);

    /* -----------------------------------------------------------------------
       B. SISOWATH QUAY PROMENADE PROPS (Stone Benches + Planter Boxes)
    ----------------------------------------------------------------------- */
    // Low carved Phnom Penh riverside stone promenade bench (merged -> 1 InstancedMesh)
    const benchParts = [];
    // Seat slab
    benchParts.push({ geo: new THREE.BoxGeometry(0.68, 0.11, 2.25), matrix: makeMatrix(0, 0.46, 0) });
    // Subtle beveled upper trim
    benchParts.push({ geo: new THREE.BoxGeometry(0.62, 0.04, 2.18), matrix: makeMatrix(0, 0.525, 0) });
    // Two tapered carved stone support plinths
    benchParts.push({ geo: new THREE.BoxGeometry(0.56, 0.42, 0.26), matrix: makeMatrix(0, 0.21, -0.76) });
    benchParts.push({ geo: new THREE.BoxGeometry(0.56, 0.42, 0.26), matrix: makeMatrix(0, 0.21,  0.76) });
    // Footing pads
    benchParts.push({ geo: new THREE.BoxGeometry(0.64, 0.06, 0.34), matrix: makeMatrix(0, 0.03, -0.76) });
    benchParts.push({ geo: new THREE.BoxGeometry(0.64, 0.06, 0.34), matrix: makeMatrix(0, 0.03,  0.76) });

    const benchGeo = mergeGeometries(benchParts);
    benchParts.forEach(function (p) { if (p.geo) p.geo.dispose(); });

    const stonePropMat = new THREE.MeshStandardMaterial({
      color: 0x3A4559,
      roughness: 0.68,
      metalness: 0.12
    });

    // Placed along promenade left edge between lamps (clear of hero couple at Z = 10.6!)
    const benchZPositions = [1.0, -13.0, -27.0, -41.0, -55.0, -69.0, -83.0, -97.0, -111.0, -125.0];
    const benchInst = new THREE.InstancedMesh(benchGeo, stonePropMat, benchZPositions.length);
    const propShadowMatrices = [];

    for (let i = 0; i < benchZPositions.length; i++) {
      const bz = benchZPositions[i];
      benchInst.setMatrixAt(i, makeMatrix(-1.72, 0, bz));
      propShadowMatrices.push(makeMatrix(-1.72, 0.012, bz, 0, 0, 0, 1.35, 1.0, 2.75));
    }
    benchInst.instanceMatrix.needsUpdate = true;
    benchInst.frustumCulled = false;
    group.add(benchInst);

    // Small stone planter boxes with trimmed ornamental tropical foliage
    const planterParts = [];
    planterParts.push({ geo: new THREE.BoxGeometry(0.88, 0.44, 0.88), matrix: makeMatrix(0, 0.22, 0) });
    planterParts.push({ geo: new THREE.BoxGeometry(0.98, 0.08, 0.98), matrix: makeMatrix(0, 0.46, 0) });
    planterParts.push({ geo: new THREE.BoxGeometry(0.94, 0.07, 0.94), matrix: makeMatrix(0, 0.035, 0) });
    const planterGeo = mergeGeometries(planterParts);
    planterParts.forEach(function (p) { if (p.geo) p.geo.dispose(); });

    const shrubParts = [];
    shrubParts.push({ geo: new THREE.DodecahedronGeometry(0.36, 1), matrix: makeMatrix(0, 0.68, 0, 0, 0.4, 0, 1.05, 0.88, 1.05) });
    shrubParts.push({ geo: new THREE.DodecahedronGeometry(0.24, 1), matrix: makeMatrix(0.20, 0.62, 0.16, 0, 1.1, 0) });
    shrubParts.push({ geo: new THREE.DodecahedronGeometry(0.22, 1), matrix: makeMatrix(-0.20, 0.60, -0.14, 0, 2.0, 0) });
    const shrubGeo = mergeGeometries(shrubParts);
    shrubParts.forEach(function (p) { if (p.geo) p.geo.dispose(); });

    const shrubMat = new THREE.MeshStandardMaterial({
      color: 0x0F2B20,
      roughness: 0.90,
      metalness: 0.02
    });

    const planterPositions = [
      { x: -1.85, z: -6.0 },
      { x: -1.85, z: -20.0 },
      { x: -1.85, z: -34.0 },
      { x: -1.85, z: -48.0 },
      { x: -1.85, z: -62.0 },
      { x: -1.85, z: -76.0 },
      { x: -1.85, z: -90.0 },
      { x: -1.85, z: -104.0 },
      { x: 7.75,  z: -16.0 },
      { x: 7.75,  z: -44.0 },
      { x: 7.75,  z: -72.0 },
      { x: 7.75,  z: -100.0 }
    ];
    const planterInst = new THREE.InstancedMesh(planterGeo, stonePropMat, planterPositions.length);
    const shrubInst = new THREE.InstancedMesh(shrubGeo, shrubMat, planterPositions.length);

    for (let i = 0; i < planterPositions.length; i++) {
      const pp = planterPositions[i];
      const mat4 = makeMatrix(pp.x, 0, pp.z);
      planterInst.setMatrixAt(i, mat4);
      shrubInst.setMatrixAt(i, mat4);
      propShadowMatrices.push(makeMatrix(pp.x, 0.012, pp.z, 0, 0, 0, 1.45, 1.0, 1.45));
    }
    planterInst.instanceMatrix.needsUpdate = true;
    shrubInst.instanceMatrix.needsUpdate = true;
    planterInst.frustumCulled = false;
    shrubInst.frustumCulled = false;
    group.add(planterInst, shrubInst);

    // Unified Ground Contact Shadow InstancedMesh for all Palms, Benches & Planters (1 Draw Call!)
    const allStaticShadows = palmShadowMatrices.concat(propShadowMatrices);
    const staticShadowGeo = new THREE.PlaneGeometry(1, 1);
    staticShadowGeo.rotateX(-Math.PI / 2);
    const staticShadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.68,
      depthWrite: false
    });
    const staticShadowInst = new THREE.InstancedMesh(staticShadowGeo, staticShadowMat, allStaticShadows.length);
    for (let i = 0; i < allStaticShadows.length; i++) {
      staticShadowInst.setMatrixAt(i, allStaticShadows[i]);
    }
    staticShadowInst.instanceMatrix.needsUpdate = true;
    staticShadowInst.frustumCulled = false;
    group.add(staticShadowInst);

    /* -----------------------------------------------------------------------
       C. DISTANT SLOW-WALKING SILHOUETTED PEDESTRIANS (InstancedMesh)
    ----------------------------------------------------------------------- */
    const pedParts = [];
    // Legs
    pedParts.push({ geo: new THREE.CylinderGeometry(0.056, 0.044, 0.80, 7), matrix: makeMatrix(-0.075, 0.40, 0.03, 0.08, 0, 0) });
    pedParts.push({ geo: new THREE.CylinderGeometry(0.056, 0.044, 0.80, 7), matrix: makeMatrix( 0.075, 0.40, -0.03, -0.08, 0, 0) });
    // Torso
    pedParts.push({ geo: new THREE.CylinderGeometry(0.165, 0.135, 0.62, 8), matrix: makeMatrix(0, 1.08, 0, 0, 0, 0, 1.05, 1.0, 0.72) });
    // Arms
    pedParts.push({ geo: new THREE.CylinderGeometry(0.04, 0.032, 0.48, 6), matrix: makeMatrix(-0.20, 1.04, 0, 0, 0, -0.10) });
    pedParts.push({ geo: new THREE.CylinderGeometry(0.04, 0.032, 0.48, 6), matrix: makeMatrix( 0.20, 1.04, 0, 0, 0,  0.10) });
    // Head
    pedParts.push({ geo: new THREE.SphereGeometry(0.112, 8, 8), matrix: makeMatrix(0, 1.52, 0, 0, 0, 0, 0.94, 1.06, 0.96) });

    const pedGeo = mergeGeometries(pedParts);
    pedParts.forEach(function (p) { if (p.geo) p.geo.dispose(); });

    const pedMat = new THREE.MeshStandardMaterial({
      color: 0x090F1D,
      roughness: 0.75,
      metalness: 0.08,
      emissive: 0x161008,
      emissiveIntensity: 0.28
    });

    // 14 distant pedestrians (some strolling couples, some solo) far down the esplanade (Z: -26..-146)
    const pedestrians = [
      { x: 4.9, z: -29,  dir: -1, speed: 0.68, scale: 0.95, phase: 0.2 },
      { x: 5.55, z: -29.3, dir: -1, speed: 0.68, scale: 0.88, phase: 1.5 }, // strolling pair
      { x: 1.2, z: -42,  dir:  1, speed: 0.62, scale: 0.94, phase: 2.1 },
      { x: 3.8, z: -56,  dir: -1, speed: 0.74, scale: 0.96, phase: 0.8 },
      { x: 6.2, z: -64,  dir:  1, speed: 0.58, scale: 0.91, phase: 3.4 },
      { x: 6.8, z: -64.4, dir: 1, speed: 0.58, scale: 0.85, phase: 4.2 }, // strolling pair
      { x: 0.8, z: -78,  dir: -1, speed: 0.66, scale: 0.93, phase: 1.1 },
      { x: 4.4, z: -88,  dir:  1, speed: 0.70, scale: 0.95, phase: 5.0 },
      { x: 2.1, z: -102, dir: -1, speed: 0.64, scale: 0.92, phase: 2.7 },
      { x: 2.75, z: -102.4, dir: -1, speed: 0.64, scale: 0.86, phase: 3.9 }, // strolling pair
      { x: 5.8, z: -116, dir:  1, speed: 0.60, scale: 0.94, phase: 0.5 },
      { x: 1.6, z: -128, dir: -1, speed: 0.72, scale: 0.90, phase: 4.6 },
      { x: 4.7, z: -138, dir:  1, speed: 0.65, scale: 0.93, phase: 1.9 },
      { x: 3.1, z: -146, dir: -1, speed: 0.60, scale: 0.89, phase: 3.1 }
    ];

    const pedInst = new THREE.InstancedMesh(pedGeo, pedMat, pedestrians.length);
    const pedShadowInst = new THREE.InstancedMesh(staticShadowGeo, staticShadowMat, pedestrians.length);

    const _pMat = new THREE.Matrix4();
    const _pPos = new THREE.Vector3();
    const _pQuat = new THREE.Quaternion();
    const _pEuler = new THREE.Euler();
    const _pScale = new THREE.Vector3();

    function updatePedestrians(dt, elapsed) {
      const zMin = -152;
      const zMax = -24;
      for (let i = 0; i < pedestrians.length; i++) {
        const p = pedestrians[i];
        p.z += p.dir * p.speed * dt;
        if (p.z < zMin) p.z = zMax;
        if (p.z > zMax) p.z = zMin;

        // Gentle walking stride bounce & subtle shoulder sway
        const stride = elapsed * (3.6 * p.speed) + p.phase;
        const bobY = Math.abs(Math.sin(stride)) * 0.032;
        const swayZ = Math.sin(stride) * 0.028;
        const facingY = p.dir < 0 ? 0 : Math.PI;

        _pPos.set(p.x, bobY, p.z);
        _pEuler.set(0, facingY, swayZ);
        _pQuat.setFromEuler(_pEuler);
        _pScale.setScalar(p.scale);
        _pMat.compose(_pPos, _pQuat, _pScale);
        pedInst.setMatrixAt(i, _pMat);

        // Contact shadow follows pedestrian smoothly
        _pPos.set(p.x, 0.012, p.z);
        _pQuat.identity();
        _pScale.set(0.68 * p.scale, 1.0, 0.68 * p.scale);
        _pMat.compose(_pPos, _pQuat, _pScale);
        pedShadowInst.setMatrixAt(i, _pMat);
      }
      pedInst.instanceMatrix.needsUpdate = true;
      pedShadowInst.instanceMatrix.needsUpdate = true;
    }

    // Initialize pedestrian matrices immediately for frame 0
    updatePedestrians(0, 0);
    pedInst.frustumCulled = false;
    pedShadowInst.frustumCulled = false;
    group.add(pedInst, pedShadowInst);

    if (scene) {
      scene.add(group);
    }

    return {
      group: group,
      update: function (dt, elapsed) {
        updatePedestrians(dt || 0, elapsed || 0);
      }
    };
  };
})();
