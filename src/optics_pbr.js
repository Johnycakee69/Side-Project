/* ============================================================================
   Phnom Penh 2027 — Optics, PBR & Post-Processing Module (Pillars A & B)
   Self-contained Three.js r128 browser script attached to window.PPRealism.
   Zero external examples/js CDN dependencies.
   ============================================================================ */
(function (global) {
  'use strict';

  const PPRealism = (global.PPRealism = global.PPRealism || {});

  /* --------------------------------------------------------------------------
     Internal deterministic PRNG & tileable value/fBm noise helpers
  -------------------------------------------------------------------------- */
  function createSeededRng(seed) {
    let s = seed >>> 0;
    return function next() {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashGrid2D(ix, iy, period, seed) {
    const wx = ((ix % period) + period) % period;
    const wy = ((iy % period) + period) % period;
    let h = Math.imul(wx, 374761393) + Math.imul(wy, 668265263) + Math.imul(seed, 1442695041);
    h = (h ^ (h >>> 13)) >>> 0;
    h = Math.imul(h, 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function tileableNoise2D(u, v, period, seed) {
    const x = u * period;
    const y = v * period;
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);

    const n00 = hashGrid2D(ix, iy, period, seed);
    const n10 = hashGrid2D(ix + 1, iy, period, seed);
    const n01 = hashGrid2D(ix, iy + 1, period, seed);
    const n11 = hashGrid2D(ix + 1, iy + 1, period, seed);

    const nx0 = n00 + (n10 - n00) * sx;
    const nx1 = n01 + (n11 - n01) * sx;
    return nx0 + (nx1 - nx0) * sy;
  }

  function tileableFbm(u, v, basePeriod, octaves, seed) {
    let sum = 0;
    let amp = 0.5;
    let norm = 0;
    let period = basePeriod;
    for (let o = 0; o < octaves; o++) {
      sum += tileableNoise2D(u, v, period, seed + o * 97) * amp;
      norm += amp;
      amp *= 0.5;
      period *= 2;
    }
    return sum / norm;
  }

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  /* --------------------------------------------------------------------------
     1. Night Environment Map via PMREMGenerator (Pillar B)
        Procedural equirectangular midnight-blue sky + warm golden Phnom Penh
        horizon for metallic spires, flagpoles, curbs & iron streetlamps.
  -------------------------------------------------------------------------- */
  PPRealism.createNightEnvMap = function createNightEnvMap(renderer) {
    const width = 512;
    const height = 256;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    // Vertical sky-to-horizon-to-river-bounce base gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    skyGrad.addColorStop(0.00, '#070E1F'); // Deep midnight zenith (#060A14 lifted subtly for metal reflection)
    skyGrad.addColorStop(0.24, '#0D1933'); // Upper Chaktomuk night sky
    skyGrad.addColorStop(0.41, '#162749'); // Lower sky blue-slate
    skyGrad.addColorStop(0.47, '#5C3F21'); // Warm Phnom Penh horizon mist
    skyGrad.addColorStop(0.50, '#E8B85A'); // Golden Royal Palace / riverside horizon line
    skyGrad.addColorStop(0.53, '#8F561E'); // Warm amber riverfront bounce
    skyGrad.addColorStop(0.62, '#1A2438'); // Wet stone / Tonle Sap dark reflection
    skyGrad.addColorStop(0.80, '#0B1322'); // River slate
    skyGrad.addColorStop(1.00, '#060A14'); // Deep midnight nadir
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // Directional Royal Palace warm floodlight lobe on left-forward azimuth
    const palaceGlow = ctx.createRadialGradient(width * 0.24, height * 0.49, 4, width * 0.24, height * 0.49, width * 0.22);
    palaceGlow.addColorStop(0.0, 'rgba(255, 232, 172, 0.92)');
    palaceGlow.addColorStop(0.32, 'rgba(232, 184, 90, 0.62)');
    palaceGlow.addColorStop(0.68, 'rgba(217, 138, 50, 0.22)');
    palaceGlow.addColorStop(1.0, 'rgba(217, 138, 50, 0.0)');
    ctx.fillStyle = palaceGlow;
    ctx.fillRect(0, 0, width, height);

    // Opposite Chroy Changvar / Sisowath Quay warm city rim reflections
    const cityGlow = ctx.createRadialGradient(width * 0.74, height * 0.50, 4, width * 0.74, height * 0.50, width * 0.20);
    cityGlow.addColorStop(0.0, 'rgba(246, 215, 142, 0.58)');
    cityGlow.addColorStop(0.45, 'rgba(217, 138, 50, 0.26)');
    cityGlow.addColorStop(1.0, 'rgba(14, 23, 42, 0.0)');
    ctx.fillStyle = cityGlow;
    ctx.fillRect(0, 0, width, height);

    // Subtle cool-silver moonlit upper sky patch for crisp top-edge metallic highlights
    const moonWash = ctx.createRadialGradient(width * 0.62, height * 0.18, 2, width * 0.62, height * 0.18, width * 0.18);
    moonWash.addColorStop(0.0, 'rgba(140, 178, 235, 0.34)');
    moonWash.addColorStop(0.5, 'rgba(72, 108, 172, 0.14)');
    moonWash.addColorStop(1.0, 'rgba(14, 23, 42, 0.0)');
    ctx.fillStyle = moonWash;
    ctx.fillRect(0, 0, width, height);

    // Small warm specular streetlamp/palace light beads along the horizon
    const rng = createSeededRng(20270101);
    for (let i = 0; i < 28; i++) {
      const lx = rng() * width;
      const ly = height * (0.475 + (rng() - 0.5) * 0.065);
      const r = 3 + rng() * 9;
      const bead = ctx.createRadialGradient(lx, ly, 0, lx, ly, r);
      bead.addColorStop(0.0, 'rgba(255, 244, 214, 0.85)');
      bead.addColorStop(0.45, 'rgba(232, 184, 90, 0.35)');
      bead.addColorStop(1.0, 'rgba(232, 184, 90, 0.0)');
      ctx.fillStyle = bead;
      ctx.beginPath();
      ctx.arc(lx, ly, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle specular star glints in upper hemisphere
    for (let i = 0; i < 45; i++) {
      const sx = rng() * width;
      const sy = rng() * height * 0.38;
      const a = 0.25 + rng() * 0.45;
      ctx.fillStyle = `rgba(244, 239, 230, ${a.toFixed(3)})`;
      ctx.fillRect(sx, sy, 1.5, 1.5);
    }

    const equirectTex = new THREE.CanvasTexture(canvas);
    equirectTex.mapping = THREE.EquirectangularReflectionMapping;
    equirectTex.encoding = THREE.sRGBEncoding;
    equirectTex.needsUpdate = true;

    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envRT = pmrem.fromEquirectangular(equirectTex);
    const envMap = envRT.texture;
    // Keep reference to PMREM render target so callers can optionally dispose later
    envMap.userData = envMap.userData || {};
    envMap.userData.pmremRenderTarget = envRT;

    equirectTex.dispose();
    pmrem.dispose();

    return envMap;
  };

  /* --------------------------------------------------------------------------
     2. Synced 512x512 Procedural PBR Maps for Stone Promenade Tiles (Pillar B)
        Returns { map, normalMap, roughnessMap } with damp/polished patches
        (roughness 0.35 - 0.85) and beveled stone grout normals.
  -------------------------------------------------------------------------- */
  PPRealism.createPromenadePBRMaps = function createPromenadePBRMaps() {
    const size = 512;
    const grid = 8;
    const tileSize = size / grid; // 64 px per stone tile

    const heightField = new Float32Array(size * size);
    const dampField = new Float32Array(size * size);
    const groutMask = new Float32Array(size * size);
    const inlayMask = new Float32Array(size * size);

    // Precompute deterministic per-tile stone variation
    const rng = createSeededRng(115652);
    const tileTint = new Float32Array(grid * grid);
    const tileWarm = new Float32Array(grid * grid);
    const tileElev = new Float32Array(grid * grid);
    const tilePolish = new Float32Array(grid * grid);
    for (let i = 0; i < grid * grid; i++) {
      tileTint[i] = (rng() - 0.5) * 18.0;
      tileWarm[i] = rng() * 9.0;
      tileElev[i] = (rng() - 0.5) * 0.08;
      tilePolish[i] = (rng() - 0.5) * 0.12;
    }

    const albedoCanvas = document.createElement('canvas');
    albedoCanvas.width = size;
    albedoCanvas.height = size;
    const albedoCtx = albedoCanvas.getContext('2d');
    const albedoImg = albedoCtx.createImageData(size, size);
    const albedoData = albedoImg.data;

    const roughCanvas = document.createElement('canvas');
    roughCanvas.width = size;
    roughCanvas.height = size;
    const roughCtx = roughCanvas.getContext('2d');
    const roughImg = roughCtx.createImageData(size, size);
    const roughData = roughImg.data;

    // Pass 1: Build synced heightmap, damp/polish mask, albedo, and roughness
    for (let y = 0; y < size; y++) {
      const v = y / size;
      const row = Math.floor(y / tileSize);
      const ly = y - row * tileSize;

      for (let x = 0; x < size; x++) {
        const u = x / size;
        const col = Math.floor(x / tileSize);
        const lx = x - col * tileSize;
        const idx = y * size + x;
        const tileIdx = row * grid + col;

        // Distance to nearest tile border (0 at grout center, up to tileSize/2)
        const distEdgeX = Math.min(lx, tileSize - 1 - lx);
        const distEdgeY = Math.min(ly, tileSize - 1 - ly);
        const distEdge = Math.min(distEdgeX, distEdgeY);

        // Grout & smooth 4px beveled stone profile
        // 0..1.5px = deep grout, 1.5..6.0px = smooth chamfer bevel
        let bevel = 1.0;
        let isGrout = 0.0;
        if (distEdge <= 1.5) {
          bevel = 0.0;
          isGrout = 1.0;
        } else if (distEdge < 6.5) {
          const t = (distEdge - 1.5) / 5.0;
          bevel = t * t * (3.0 - 2.0 * t);
          isGrout = 1.0 - bevel;
        }

        // Subtle Khmer diamond courtyard inlay at odd grid intersections
        const nearIntX = Math.round(x / tileSize);
        const nearIntY = Math.round(y / tileSize);
        let diamondGroove = 0.0;
        let diamondAccent = 0.0;
        if ((nearIntX & 1) === 1 && (nearIntY & 1) === 1) {
          const dx = Math.abs(x - nearIntX * tileSize);
          const dy = Math.abs(y - nearIntY * tileSize);
          const manhattan = dx + dy;
          if (Math.abs(manhattan - 12.0) < 2.1) {
            diamondGroove = 1.0 - Math.abs(manhattan - 12.0) / 2.1;
            diamondAccent = diamondGroove;
          } else if (manhattan < 10.0) {
            diamondAccent = 0.25;
          }
        }

        // Tileable macro dampness/polish patches + fine granite micro-grain
        const macroDamp = tileableFbm(u, v, 3, 4, 401);
        const midGrain = tileableFbm(u, v, 16, 3, 719);
        const fineGrain = tileableNoise2D(u, v, 64, 991);

        // Smooth wet/polished pools across walkway (higher = damper/glossier)
        const dampPatch = clamp01((macroDamp - 0.34) * 2.15 + (midGrain - 0.5) * 0.22);
        dampField[idx] = dampPatch;
        groutMask[idx] = isGrout;
        inlayMask[idx] = diamondAccent;

        // Combined stone surface height for normal map
        const surfaceRelief = (midGrain - 0.5) * 0.14 + (fineGrain - 0.5) * 0.05;
        const h = clamp01(
          bevel * (0.82 + tileElev[tileIdx] + surfaceRelief) - diamondGroove * 0.26
        );
        heightField[idx] = h;

        // Albedo (calibrated sRGB granite/slate tones so PBR lighting + reflections look rich at night)
        const baseShade = 72 + tileTint[tileIdx] + (midGrain - 0.5) * 18 + (fineGrain - 0.5) * 12;
        const warmShift = tileWarm[tileIdx];
        // Damp stone darkens naturally and gets slightly richer in blue-slate
        const dampDarken = 1.0 - dampPatch * 0.26;
        // Subtle light catch along upper/inner stone bevel lip
        const bevelHighlight = (distEdge >= 2.0 && distEdge <= 5.5) ? 6.0 : 0.0;

        let r = (baseShade + warmShift + bevelHighlight) * dampDarken;
        let g = (baseShade + 11 + warmShift * 0.45 + bevelHighlight) * dampDarken;
        let b = (baseShade + 26 + bevelHighlight) * dampDarken;

        // Faint golden Khmer diamond inlay tint
        if (diamondAccent > 0.01) {
          const goldMix = diamondAccent * 0.22;
          r = r * (1 - goldMix) + 218 * goldMix;
          g = g * (1 - goldMix) + 174 * goldMix;
          b = b * (1 - goldMix) + 92 * goldMix;
        }

        // Deep dark mortar grout
        if (isGrout > 0.01) {
          const gm = isGrout * 0.78;
          r = r * (1 - gm) + 20 * gm;
          g = g * (1 - gm) + 26 * gm;
          b = b * (1 - gm) + 38 * gm;
        }

        const p = idx * 4;
        albedoData[p] = Math.max(0, Math.min(255, Math.round(r)));
        albedoData[p + 1] = Math.max(0, Math.min(255, Math.round(g)));
        albedoData[p + 2] = Math.max(0, Math.min(255, Math.round(b)));
        albedoData[p + 3] = 255;

        // Synced Roughness Map strictly within [0.35, 0.85]
        // Damp/polished patches drop down to ~0.35 so streetlamps create shimmering pools;
        // dry granite stays ~0.68-0.78; grout stays matte ~0.83-0.85.
        let rough = 0.74 - dampPatch * 0.37 + tilePolish[tileIdx] + (midGrain - 0.5) * 0.10;
        rough = rough * (1.0 - isGrout) + 0.84 * isGrout;
        if (diamondAccent > 0.35) {
          rough -= 0.08 * diamondAccent; // Slightly smoother carved inlay edge
        }
        rough = Math.max(0.35, Math.min(0.85, rough));
        const roughByte = Math.round(rough * 255);
        roughData[p] = roughByte;
        roughData[p + 1] = roughByte;
        roughData[p + 2] = roughByte;
        roughData[p + 3] = 255;
      }
    }

    albedoCtx.putImageData(albedoImg, 0, 0);
    roughCtx.putImageData(roughImg, 0, 0);

    // Pass 2: Compute seamless tangent-space Normal Map from heightField via Sobel filter
    const normalCanvas = document.createElement('canvas');
    normalCanvas.width = size;
    normalCanvas.height = size;
    const normalCtx = normalCanvas.getContext('2d');
    const normalImg = normalCtx.createImageData(size, size);
    const normalData = normalImg.data;

    const normalStrength = 2.8;
    const mask = size - 1; // 511 (power-of-two wrap)

    for (let y = 0; y < size; y++) {
      const ym = (y - 1) & mask;
      const yp = (y + 1) & mask;
      for (let x = 0; x < size; x++) {
        const xm = (x - 1) & mask;
        const xp = (x + 1) & mask;

        const tl = heightField[ym * size + xm];
        const tc = heightField[ym * size + x];
        const tr = heightField[ym * size + xp];
        const ml = heightField[y * size + xm];
        const mr = heightField[y * size + xp];
        const bl = heightField[yp * size + xm];
        const bc = heightField[yp * size + x];
        const br = heightField[yp * size + xp];

        const dX = (tr + 2.0 * mr + br) - (tl + 2.0 * ml + bl);
        const dY = (bl + 2.0 * bc + br) - (tl + 2.0 * tc + tr);

        let nx = -dX * normalStrength;
        let ny = dY * normalStrength; // OpenGL +Y up normal convention
        let nz = 1.0;
        const invLen = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);
        nx *= invLen;
        ny *= invLen;
        nz *= invLen;

        const p = (y * size + x) * 4;
        normalData[p] = Math.round((nx * 0.5 + 0.5) * 255);
        normalData[p + 1] = Math.round((ny * 0.5 + 0.5) * 255);
        normalData[p + 2] = Math.round((nz * 0.5 + 0.5) * 255);
        normalData[p + 3] = 255;
      }
    }
    normalCtx.putImageData(normalImg, 0, 0);

    function configureTileTexture(canvas, encoding) {
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(3.2, 46);
      tex.anisotropy = 4;
      tex.encoding = encoding;
      tex.needsUpdate = true;
      return tex;
    }

    return {
      map: configureTileTexture(albedoCanvas, THREE.sRGBEncoding),
      normalMap: configureTileTexture(normalCanvas, THREE.LinearEncoding),
      roughnessMap: configureTileTexture(roughCanvas, THREE.LinearEncoding)
    };
  };

  /* --------------------------------------------------------------------------
     3. Ground Contact Shadow Texture & Decals (Pillar B)
        Soft dark radial-gradient ground planes (y = 0.012, depthWrite: false)
        grounding couple, streetlamps, benches, hedges, and palm trunks.
  -------------------------------------------------------------------------- */
  let cachedContactShadowTex = null;
  let cachedContactShadowGeo = null;

  PPRealism.createContactShadowTexture = function createContactShadowTexture() {
    if (cachedContactShadowTex) return cachedContactShadowTex;

    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const half = size * 0.5;

    ctx.clearRect(0, 0, size, size);
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0.00, 'rgba(3, 6, 14, 0.92)');
    grad.addColorStop(0.28, 'rgba(4, 8, 16, 0.72)');
    grad.addColorStop(0.56, 'rgba(5, 9, 18, 0.34)');
    grad.addColorStop(0.80, 'rgba(6, 10, 20, 0.09)');
    grad.addColorStop(1.00, 'rgba(6, 10, 20, 0.00)');

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    cachedContactShadowTex = tex;
    return tex;
  };

  PPRealism.createContactShadowDecal = function createContactShadowDecal(radiusX, radiusZ, opacity) {
    const rx = (typeof radiusX === 'number' && radiusX > 0) ? radiusX : 1.0;
    const rz = (typeof radiusZ === 'number' && radiusZ > 0) ? radiusZ : rx;
    const op = (typeof opacity === 'number') ? clamp01(opacity) : 0.62;

    if (!cachedContactShadowGeo) {
      cachedContactShadowGeo = new THREE.PlaneGeometry(2, 2);
    }

    const mat = new THREE.MeshBasicMaterial({
      map: PPRealism.createContactShadowTexture(),
      transparent: true,
      opacity: op,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    });

    const mesh = new THREE.Mesh(cachedContactShadowGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.scale.set(rx, rz, 1);
    mesh.position.y = 0.012;
    mesh.renderOrder = 1;
    return mesh;
  };

  /* --------------------------------------------------------------------------
     4. Self-Contained Three.js r128 Post-Processing Pipeline (Pillar A)
        - Full-res linear/HDR-friendly scene RT (HalfFloatType w/ safe fallback)
        - Half-res bright-pass extraction (threshold: 0.72) + separable 9-tap
          Gaussian blur bloom (strength: 0.65, radius: 0.55)
        - Final composite: ACES Filmic tone mapping (exposure: 1.05), subtle
          animated 2.5% high-frequency film grain & midnight-blue vignette
        - Pixel ratio cleanly clamped to Math.min(dpr, 1.75)
  -------------------------------------------------------------------------- */
  function detectBestRenderTargetType(renderer) {
    const gl = renderer.getContext();
    if (!gl) return THREE.UnsignedByteType;

    const isWebGL2 = !!(renderer.capabilities && renderer.capabilities.isWebGL2);
    let candidate = false;

    if (isWebGL2) {
      const extFloat = gl.getExtension('EXT_color_buffer_float');
      const extHalfFloat = gl.getExtension('EXT_color_buffer_half_float');
      candidate = !!(extFloat || extHalfFloat);
    } else {
      const extHalf = gl.getExtension('OES_texture_half_float');
      const extHalfLin = gl.getExtension('OES_texture_half_float_linear');
      const extColorHalf = gl.getExtension('EXT_color_buffer_half_float');
      candidate = !!(extHalf && extHalfLin && extColorHalf);
    }

    if (!candidate) return THREE.UnsignedByteType;

    // Probe actual framebuffer completeness on a tiny 4x4 target to guarantee zero WebGL errors
    let probeRT = null;
    try {
      probeRT = new THREE.WebGLRenderTarget(4, 4, {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        type: THREE.HalfFloatType,
        depthBuffer: false,
        stencilBuffer: false
      });
      const prevTarget = renderer.getRenderTarget();
      renderer.setRenderTarget(probeRT);
      const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
      renderer.setRenderTarget(prevTarget);
      probeRT.dispose();
      return status === gl.FRAMEBUFFER_COMPLETE ? THREE.HalfFloatType : THREE.UnsignedByteType;
    } catch (e) {
      if (probeRT) probeRT.dispose();
      return THREE.UnsignedByteType;
    }
  }

  PPRealism.createPostPipeline = function createPostPipeline(renderer, scene, camera, sharedUniforms) {
    const MAX_DPR = 1.75;
    const BLOOM_THRESHOLD = 0.72;
    const BLOOM_STRENGTH = 0.65;
    const BLOOM_RADIUS = 0.55;
    const EXPOSURE = 1.05;
    const GRAIN_STRENGTH = 0.025;

    const rtType = detectBestRenderTargetType(renderer);

    // Clamp pixel ratio cleanly on init
    const initialDpr = Math.min(global.devicePixelRatio || 1, MAX_DPR);
    renderer.setPixelRatio(initialDpr);

    const tmpSize = new THREE.Vector2();
    renderer.getSize(tmpSize);
    let cssW = Math.max(1, Math.floor(tmpSize.x || global.innerWidth || 1280));
    let cssH = Math.max(1, Math.floor(tmpSize.y || global.innerHeight || 800));
    let rtW = Math.max(1, Math.floor(cssW * initialDpr));
    let rtH = Math.max(1, Math.floor(cssH * initialDpr));
    let halfW = Math.max(1, Math.floor(rtW * 0.5));
    let halfH = Math.max(1, Math.floor(rtH * 0.5));

    // Full-res scene render target (sRGB encoding keeps ShaderMaterial & PBR aligned while HalfFloat preserves HDR > 1.0)
    const sceneRT = new THREE.WebGLRenderTarget(rtW, rtH, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: rtType,
      encoding: THREE.sRGBEncoding,
      depthBuffer: true,
      stencilBuffer: false
    });

    // Half-res ping-pong targets for linear bright-pass & separable 9-tap Gaussian blur
    const bloomRTParams = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: rtType,
      encoding: THREE.LinearEncoding,
      depthBuffer: false,
      stencilBuffer: false
    };
    const bloomRT_A = new THREE.WebGLRenderTarget(halfW, halfH, bloomRTParams);
    const bloomRT_B = new THREE.WebGLRenderTarget(halfW, halfH, bloomRTParams);

    // Shared fullscreen quad setup
    const fsCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const fsGeo = new THREE.PlaneGeometry(2, 2);
    const fsQuad = new THREE.Mesh(fsGeo, null);
    fsQuad.frustumCulled = false;
    const fsScene = new THREE.Scene();
    fsScene.add(fsQuad);

    const fullscreenVert = `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `;

    // Pass 1: Anti-firefly 4-tap downsample + soft-knee bright-pass extraction into linear light
    const brightMat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      uniforms: {
        tDiffuse: { value: sceneRT.texture },
        uTexelSize: { value: new THREE.Vector2(1.0 / rtW, 1.0 / rtH) },
        uThreshold: { value: BLOOM_THRESHOLD },
        uKnee: { value: 0.22 }
      },
      vertexShader: fullscreenVert,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform vec2 uTexelSize;
        uniform float uThreshold;
        uniform float uKnee;
        varying vec2 vUv;

        void main() {
          vec2 o = uTexelSize * 0.5;
          vec3 c0 = texture2D(tDiffuse, vUv + vec2(-o.x, -o.y)).rgb;
          vec3 c1 = texture2D(tDiffuse, vUv + vec2( o.x, -o.y)).rgb;
          vec3 c2 = texture2D(tDiffuse, vUv + vec2(-o.x,  o.y)).rgb;
          vec3 c3 = texture2D(tDiffuse, vUv + vec2( o.x,  o.y)).rgb;
          vec3 col = max((c0 + c1 + c2 + c3) * 0.25, vec3(0.0));

          float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
          float maxCh = max(col.r, max(col.g, col.b));
          float brightness = mix(luma, maxCh, 0.35);

          // Soft-knee threshold so palace walls (<0.6) never bloom while lamps/sparks/spires (>0.72) glow smoothly
          float soft = brightness - uThreshold + uKnee;
          soft = clamp(soft, 0.0, 2.0 * uKnee);
          soft = (soft * soft) / (4.0 * uKnee + 0.00001);
          float contribution = max(soft, brightness - uThreshold) / max(brightness, 0.00001);
          contribution = max(contribution, 0.0);

          // Convert to linear light before Gaussian scatter; cap extreme spikes
          vec3 colLin = pow(col, vec3(2.2));
          vec3 brightLin = min(colLin * contribution, vec3(3.2));
          gl_FragColor = vec4(brightLin, 1.0);
        }
      `
    });

    // Pass 2: Separable 9-tap Gaussian blur (used horizontally & vertically in ping-pong)
    const blurMat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      uniforms: {
        tDiffuse: { value: null },
        uTexelSize: { value: new THREE.Vector2(1.0 / halfW, 1.0 / halfH) },
        uDirection: { value: new THREE.Vector2(1.0, 0.0) }
      },
      vertexShader: fullscreenVert,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform vec2 uTexelSize;
        uniform vec2 uDirection;
        varying vec2 vUv;

        void main() {
          vec2 stepUv = uTexelSize * uDirection;
          vec3 sum = texture2D(tDiffuse, vUv).rgb * 0.2270270270;

          sum += texture2D(tDiffuse, vUv + stepUv * 1.0).rgb * 0.1945945946;
          sum += texture2D(tDiffuse, vUv - stepUv * 1.0).rgb * 0.1945945946;

          sum += texture2D(tDiffuse, vUv + stepUv * 2.0).rgb * 0.1216216216;
          sum += texture2D(tDiffuse, vUv - stepUv * 2.0).rgb * 0.1216216216;

          sum += texture2D(tDiffuse, vUv + stepUv * 3.0).rgb * 0.0540540541;
          sum += texture2D(tDiffuse, vUv - stepUv * 3.0).rgb * 0.0540540541;

          sum += texture2D(tDiffuse, vUv + stepUv * 4.0).rgb * 0.0162162162;
          sum += texture2D(tDiffuse, vUv - stepUv * 4.0).rgb * 0.0162162162;

          gl_FragColor = vec4(sum, 1.0);
        }
      `
    });

    const fallbackTimeUniform = { value: 0 };
    const timeUniform = (sharedUniforms && sharedUniforms.uTime) ? sharedUniforms.uTime : fallbackTimeUniform;

    // Pass 3: Final Composite — Bloom combine + ACES Filmic tone mapping + midnight vignette + 2.5% animated film grain
    const compositeMat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      uniforms: {
        tScene: { value: sceneRT.texture },
        tBloom: { value: bloomRT_A.texture },
        uBloomStrength: { value: BLOOM_STRENGTH },
        uExposure: { value: EXPOSURE },
        uGrainStrength: { value: GRAIN_STRENGTH },
        uVignetteStrength: { value: 0.34 },
        uTime: timeUniform
      },
      vertexShader: fullscreenVert,
      fragmentShader: `
        uniform sampler2D tScene;
        uniform sampler2D tBloom;
        uniform float uBloomStrength;
        uniform float uExposure;
        uniform float uGrainStrength;
        uniform float uVignetteStrength;
        uniform float uTime;
        varying vec2 vUv;

        vec3 ppRRTAndODTFit(vec3 v) {
          vec3 a = v * (v + 0.0245786) - 0.000090537;
          vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081;
          return a / b;
        }

        vec3 ppAcesFilmic(vec3 color, float exposure) {
          mat3 acesInput = mat3(
            0.59719, 0.07600, 0.02840,
            0.35458, 0.90834, 0.13383,
            0.04823, 0.01566, 0.83777
          );
          mat3 acesOutput = mat3(
            1.60475, -0.10208, -0.00327,
            -0.53108, 1.10813, -0.07276,
            -0.07367, -0.00605, 1.07602
          );
          vec3 c = color * (exposure / 0.6);
          c = acesInput * c;
          c = ppRRTAndODTFit(c);
          c = acesOutput * c;
          return clamp(c, 0.0, 1.0);
        }

        float ppGrainHash(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }

        void main() {
          vec3 sceneSrgb = max(texture2D(tScene, vUv).rgb, vec3(0.0));
          vec3 bloomLin  = max(texture2D(tBloom, vUv).rgb, vec3(0.0));

          // Combine scene & bloom in linear space, then apply ACES Filmic tone mapping
          vec3 sceneLin = pow(sceneSrgb, vec3(2.2));
          vec3 hdr = sceneLin + bloomLin * uBloomStrength;
          vec3 mapped = ppAcesFilmic(hdr, uExposure);

          // Encode back to display sRGB
          vec3 col = pow(max(mapped, vec3(0.0)), vec3(1.0 / 2.2));

          // Ensure deep shadows stay crisp midnight blue (#060A14), never muddy grey
          vec3 midnightBlue = vec3(0.0235, 0.0392, 0.0784);
          float shadowLift = 1.0 - smoothstep(0.0, 0.16, dot(col, vec3(0.299, 0.587, 0.114)));
          col = mix(col, max(col, midnightBlue), shadowLift * 0.35);

          // Refined elliptical midnight-blue optical vignette
          vec2 vigUv = (vUv - vec2(0.5, 0.48)) * vec2(1.12, 1.06);
          float vigDist = length(vigUv);
          float vig = smoothstep(0.44, 1.18, vigDist) * uVignetteStrength;
          col = mix(col, midnightBlue, vig);

          // Subtle animated 2.5% high-frequency photographic film grain (24 fps cadence)
          float frameStep = floor(uTime * 24.0);
          vec2 grainSeed = gl_FragCoord.xy + vec2(
            mod(frameStep * 17.31, 512.0),
            mod(frameStep * 43.17, 512.0)
          );
          float grain = (ppGrainHash(grainSeed) - 0.5) * 2.0;
          float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
          float grainWeight = mix(0.92, 0.38, smoothstep(0.12, 0.88, luma));
          col += vec3(grain * uGrainStrength * grainWeight);

          gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
        }
      `
    });

    let bloomRadius = BLOOM_RADIUS;
    let disposed = false;

    const pipeline = {
      isHalfFloat: rtType === THREE.HalfFloatType,
      lastSceneCalls: 0,

      render: function render() {
        if (disposed) return;

        if (timeUniform === fallbackTimeUniform) {
          fallbackTimeUniform.value = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;
        }

        const prevAutoClear = renderer.autoClear;
        renderer.autoClear = true;

        // 1. Render full 3D scene into full-res target
        renderer.setRenderTarget(sceneRT);
        renderer.render(scene, camera);
        pipeline.lastSceneCalls = renderer.info && renderer.info.render ? renderer.info.render.calls : 0;

        // 2. Half-res bright-pass extraction -> bloomRT_A
        fsQuad.material = brightMat;
        brightMat.uniforms.tDiffuse.value = sceneRT.texture;
        renderer.setRenderTarget(bloomRT_A);
        renderer.render(fsScene, fsCamera);

        // 3. Separable 9-tap Gaussian blur (two smooth ping-pong H+V passes)
        fsQuad.material = blurMat;

        // Tight optical halo pass
        const step1 = 1.6 * bloomRadius;
        blurMat.uniforms.tDiffuse.value = bloomRT_A.texture;
        blurMat.uniforms.uDirection.value.set(step1, 0.0);
        renderer.setRenderTarget(bloomRT_B);
        renderer.render(fsScene, fsCamera);

        blurMat.uniforms.tDiffuse.value = bloomRT_B.texture;
        blurMat.uniforms.uDirection.value.set(0.0, step1);
        renderer.setRenderTarget(bloomRT_A);
        renderer.render(fsScene, fsCamera);

        // Soft wide atmospheric halo pass
        const step2 = 3.3 * bloomRadius;
        blurMat.uniforms.tDiffuse.value = bloomRT_A.texture;
        blurMat.uniforms.uDirection.value.set(step2, 0.0);
        renderer.setRenderTarget(bloomRT_B);
        renderer.render(fsScene, fsCamera);

        blurMat.uniforms.tDiffuse.value = bloomRT_B.texture;
        blurMat.uniforms.uDirection.value.set(0.0, step2);
        renderer.setRenderTarget(bloomRT_A);
        renderer.render(fsScene, fsCamera);

        // 4. Final composite pass -> screen
        fsQuad.material = compositeMat;
        compositeMat.uniforms.tScene.value = sceneRT.texture;
        compositeMat.uniforms.tBloom.value = bloomRT_A.texture;
        renderer.setRenderTarget(null);
        renderer.render(fsScene, fsCamera);

        renderer.autoClear = prevAutoClear;
      },

      resize: function resize(w, h) {
        if (disposed) return;
        const dpr = Math.min(global.devicePixelRatio || 1, MAX_DPR);
        renderer.setPixelRatio(dpr);
        cssW = Math.max(1, Math.floor(w));
        cssH = Math.max(1, Math.floor(h));
        renderer.setSize(cssW, cssH);

        rtW = Math.max(1, Math.floor(cssW * dpr));
        rtH = Math.max(1, Math.floor(cssH * dpr));
        halfW = Math.max(1, Math.floor(rtW * 0.5));
        halfH = Math.max(1, Math.floor(rtH * 0.5));

        sceneRT.setSize(rtW, rtH);
        bloomRT_A.setSize(halfW, halfH);
        bloomRT_B.setSize(halfW, halfH);

        brightMat.uniforms.uTexelSize.value.set(1.0 / rtW, 1.0 / rtH);
        blurMat.uniforms.uTexelSize.value.set(1.0 / halfW, 1.0 / halfH);
      },

      dispose: function dispose() {
        if (disposed) return;
        disposed = true;
        sceneRT.dispose();
        bloomRT_A.dispose();
        bloomRT_B.dispose();
        fsGeo.dispose();
        brightMat.dispose();
        blurMat.dispose();
        compositeMat.dispose();
      }
    };

    return pipeline;
  };
})(typeof window !== 'undefined' ? window : globalThis);
