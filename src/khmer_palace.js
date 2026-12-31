/* ============================================================================
   Phnom Penh 2027 — Pillar C: Authentic Khmer Royal Palace & Chroy Changvar
   File: d:\Side Project\src\khmer_palace.js
   Target: Three.js r128 (Zero external asset dependencies, <= 20 draw calls)

   Exposes:
     window.PPRealism = window.PPRealism || {};
     PPRealism.buildAuthenticRoyalPalace(scene, textures)
       -> { group, update(elapsed, flashIntensity) }

   Geography (11.5652° N, 104.9328° E, camera looking NNW):
     - Perimeter Wall: X = -50.5, Z = +25..-160 (InstancedMesh golden sima finials)
     - Moonlight Pavilion (Chanchhaya): (-51.5, 0, -48)
     - Throne Hall (Preah Tineang Tevea Vinichhay): (-69.5, 0, -64)
     - Silver Pagoda & Golden Stupas + Flanking Pavilions: X = -60..-82
     - Chroy Changvar Skyline & Cambodia-Japan Friendship Bridge:
       X ≈ +22..+185, Z ≈ -165 (prominent right-forward span X ≈ +65..+185)
============================================================================ */
(function () {
  'use strict';

  window.PPRealism = window.PPRealism || {};

  /* --------------------------------------------------------------------------
     1. PROCEDURAL TEXTURES (Khmer Roof Tiles, Royal Stucco Wall, Fallback Glow)
  -------------------------------------------------------------------------- */
  function createFallbackGlowTexture(innerHex, midHex) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0.0, 'rgba(255,255,255,1)');
    g.addColorStop(0.2, innerHex);
    g.addColorStop(0.5, midHex + '88');
    g.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function createKhmerRoofTileTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');

    // Deep Royal Palace glazed ochre-amber ceramic tile base
    ctx.fillStyle = '#6E3B10';
    ctx.fillRect(0, 0, 256, 256);

    const cols = 16;
    const rows = 16;
    const tw = 256 / cols;
    const th = 256 / rows;

    // Traditional Khmer diamond/scale glazed tiles (ochre-gold + warm terracotta + subtle emerald accent border)
    for (let r = 0; r < rows; r++) {
      const offsetX = (r % 2) * (tw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * tw + offsetX;
        const y = r * th;

        // Subtle traditional Royal Palace tile color variation
        const band = (r + col) % 8 === 0;
        const jitter = ((r * 37 + col * 17) % 19) - 9;
        if (band) {
          ctx.fillStyle = `rgb(${156 + jitter}, ${106 + Math.floor(jitter * 0.7)}, ${32})`;
        } else {
          ctx.fillStyle = `rgb(${132 + jitter}, ${76 + Math.floor(jitter * 0.6)}, ${22})`;
        }

        // Pointed Khmer fish-scale / lotus-petal roof tile
        ctx.beginPath();
        ctx.moveTo(x + tw * 0.5, y);
        ctx.lineTo(x + tw - 1, y + th * 0.58);
        ctx.lineTo(x + tw * 0.5, y + th);
        ctx.lineTo(x + 1, y + th * 0.58);
        ctx.closePath();
        ctx.fill();

        // Glazed specular rib highlight on top facet
        ctx.strokeStyle = 'rgba(246, 206, 118, 0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 2, y + th * 0.52);
        ctx.lineTo(x + tw * 0.5, y + 1.5);
        ctx.lineTo(x + tw - 2, y + th * 0.52);
        ctx.stroke();

        // Shadowed tile overlap groove
        ctx.strokeStyle = 'rgba(24, 10, 2, 0.52)';
        ctx.beginPath();
        ctx.moveTo(x + 1, y + th * 0.6);
        ctx.lineTo(x + tw * 0.5, y + th);
        ctx.lineTo(x + tw - 1, y + th * 0.6);
        ctx.stroke();
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(0.45, 0.45);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  function createPalaceWallTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');

    // Warm Phnom Penh Royal Palace yellow-ochre plaster
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#D4A446');
    grad.addColorStop(0.18, '#C8963B');
    grad.addColorStop(0.84, '#B58330');
    grad.addColorStop(1.0, '#7E571C');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle horizontal recessed molding lines & stucco relief panels
    ctx.strokeStyle = 'rgba(250, 224, 152, 0.24)';
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 28, 236, 186);

    ctx.strokeStyle = 'rgba(64, 38, 8, 0.32)';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 32, 228, 178);

    // Fine mineral stucco grain
    for (let i = 0; i < 1600; i++) {
      const x = (i * 73) % 256;
      const y = (i * 139 + Math.floor(i / 256) * 29) % 256;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 236, 184, 0.06)' : 'rgba(42, 24, 6, 0.07)';
      ctx.fillRect(x, y, 2, 2);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(22, 1);
    tex.needsUpdate = true;
    return tex;
  }

  /* --------------------------------------------------------------------------
     2. GEOMETRY MERGE & ARCHITECTURAL SHAPE HELPERS (Three.js r128 Safe)
  -------------------------------------------------------------------------- */
  function mergeBufferGeometries(geos) {
    if (!geos || geos.length === 0) {
      return new THREE.BufferGeometry();
    }

    const prepared = [];
    let totalVerts = 0;

    for (let i = 0; i < geos.length; i++) {
      const src = geos[i];
      if (!src || !src.attributes || !src.attributes.position) continue;
      const g = src.index ? src.toNonIndexed() : src.clone();
      if (!g.attributes.normal) {
        g.computeVertexNormals();
      }
      const count = g.attributes.position.count;
      totalVerts += count;
      prepared.push({ geo: g, count: count });
    }

    const positions = new Float32Array(totalVerts * 3);
    const normals = new Float32Array(totalVerts * 3);
    const uvs = new Float32Array(totalVerts * 2);

    let offset = 0;
    for (let i = 0; i < prepared.length; i++) {
      const g = prepared[i].geo;
      const count = prepared[i].count;

      positions.set(g.attributes.position.array, offset * 3);
      normals.set(g.attributes.normal.array, offset * 3);
      if (g.attributes.uv && g.attributes.uv.array.length >= count * 2) {
        uvs.set(g.attributes.uv.array.subarray(0, count * 2), offset * 2);
      }

      offset += count;
      g.dispose();
    }

    // Dispose original temporary source geometries
    for (let i = 0; i < geos.length; i++) {
      if (geos[i] && typeof geos[i].dispose === 'function') {
        geos[i].dispose();
      }
    }

    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    merged.computeBoundingSphere();
    return merged;
  }

  function pushTransformed(bucket, geo, matrix) {
    if (matrix) geo.applyMatrix4(matrix);
    bucket.push(geo);
  }

  function makeTransformMatrix(x, y, z, rx, ry, rz, sx, sy, sz) {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YXZ'));
    m.compose(
      new THREE.Vector3(x || 0, y || 0, z || 0),
      q,
      new THREE.Vector3(sx !== undefined ? sx : 1, sy !== undefined ? sy : 1, sz !== undefined ? sz : 1)
    );
    return m;
  }

  /* Swooping Concave Khmer Roof Cross-Section (THREE.Shape + bezierCurveTo + ExtrudeGeometry) */
  function createConcaveKhmerRoofGeometry(spanWidth, height, length, eaveLift) {
    const halfW = spanWidth * 0.5;
    const lift = eaveLift !== undefined ? eaveLift : Math.min(0.42, height * 0.14);
    const thick = Math.max(0.18, height * 0.09);

    const shape = new THREE.Shape();
    // Start at left upturned eave tip
    shape.moveTo(-halfW, lift);
    // Swooping concave curve rising steeply into the ridge peak
    shape.bezierCurveTo(
      -halfW * 0.64, lift * 0.12,
      -halfW * 0.22, height * 0.36,
      0, height
    );
    // Symmetric concave sweep down to right upturned eave tip
    shape.bezierCurveTo(
      halfW * 0.22, height * 0.36,
      halfW * 0.64, lift * 0.12,
      halfW, lift
    );
    // Underside soffit thickness so lower eaves read solid from pedestrian eye level
    shape.lineTo(halfW * 0.94, lift - thick * 0.95);
    shape.bezierCurveTo(
      halfW * 0.58, -thick * 0.45,
      halfW * 0.19, height * 0.30,
      0, Math.max(0.1, height - thick * 1.45)
    );
    shape.bezierCurveTo(
      -halfW * 0.19, height * 0.30,
      -halfW * 0.58, -thick * 0.45,
      -halfW * 0.94, lift - thick * 0.95
    );
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: length,
      bevelEnabled: false,
      curveSegments: 14,
      steps: 1
    });
    // Center extrusion along Z
    geo.translate(0, 0, -length * 0.5);
    return geo;
  }

  /* Ornate Gilded Gable Pediment (Hocheang) — matching the exact concave Khmer roof curve */
  function createHocheangPedimentGeometry(spanWidth, height, depth, eaveLift) {
    const halfW = spanWidth * 0.5;
    const lift = eaveLift !== undefined ? eaveLift : Math.min(0.42, height * 0.14);

    const shape = new THREE.Shape();
    shape.moveTo(-halfW, lift);
    shape.bezierCurveTo(
      -halfW * 0.64, lift * 0.12,
      -halfW * 0.22, height * 0.36,
      0, height
    );
    shape.bezierCurveTo(
      halfW * 0.22, height * 0.36,
      halfW * 0.64, lift * 0.12,
      halfW, lift
    );
    shape.lineTo(halfW * 0.88, -0.06);
    shape.lineTo(-halfW * 0.88, -0.06);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: depth,
      bevelEnabled: false,
      curveSegments: 12,
      steps: 1
    });
    geo.translate(0, 0, -depth * 0.5);
    return geo;
  }

  /* Ornate Gilded Bargeboard Arch Frame (Dangkao) tracing the outer concave roof edge */
  function createGildedBargeboardGeometry(spanWidth, height, depth, eaveLift) {
    const halfW = spanWidth * 0.5 + 0.14;
    const hOut = height + 0.22;
    const lift = (eaveLift !== undefined ? eaveLift : Math.min(0.42, height * 0.14)) + 0.08;
    const rim = 0.28;

    const shape = new THREE.Shape();
    shape.moveTo(-halfW, lift);
    shape.bezierCurveTo(
      -halfW * 0.63, lift * 0.1,
      -halfW * 0.21, hOut * 0.36,
      0, hOut
    );
    shape.bezierCurveTo(
      halfW * 0.21, hOut * 0.36,
      halfW * 0.63, lift * 0.1,
      halfW, lift
    );
    shape.lineTo(halfW - rim * 0.9, lift - rim);
    shape.bezierCurveTo(
      (halfW - rim) * 0.62, lift * 0.05 - rim * 0.6,
      (halfW - rim) * 0.20, (hOut - rim) * 0.34,
      0, hOut - rim * 1.45
    );
    shape.bezierCurveTo(
      -(halfW - rim) * 0.20, (hOut - rim) * 0.34,
      -(halfW - rim) * 0.62, lift * 0.05 - rim * 0.6,
      -(halfW - rim * 0.9), lift - rim
    );
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: depth,
      bevelEnabled: false,
      curveSegments: 12,
      steps: 1
    });
    geo.translate(0, 0, -depth * 0.5);
    return geo;
  }

  /* Golden Sima Leaf Finial Geometry (authentic lotus-flame leaf for perimeter wall InstancedMesh) */
  function createSimaLeafGeometry() {
    const shape = new THREE.Shape();
    // Stepped lotus pedestal base -> heart/flame Khmer sima blade
    shape.moveTo(-0.24, 0.0);
    shape.lineTo(0.24, 0.0);
    shape.lineTo(0.19, 0.14);
    shape.bezierCurveTo(0.36, 0.32, 0.30, 0.64, 0.0, 1.08);
    shape.bezierCurveTo(-0.30, 0.64, -0.36, 0.32, -0.19, 0.14);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.16,
      bevelEnabled: false,
      curveSegments: 10
    });
    geo.translate(0, 0, -0.08);
    // Rotate 90° around Y so the broad ornate leaf face faces East (+X toward promenade)
    geo.rotateY(Math.PI * 0.5);
    return geo;
  }

  /* Slender Upward-Curving Golden Chofa Roof Horn (TubeGeometry along CatmullRomCurve3, tapered) */
  function createChofaHornGeometry(isRidge) {
    const pts = isRidge
      ? [
          new THREE.Vector3(0.0, -0.05, 0.0),
          new THREE.Vector3(0.0, 0.24, 0.22),
          new THREE.Vector3(0.0, 0.68, 0.42),
          new THREE.Vector3(0.0, 1.24, 0.36),
          new THREE.Vector3(0.0, 1.78, 0.48)
        ]
      : [
          new THREE.Vector3(0.0, -0.04, 0.0),
          new THREE.Vector3(0.22, 0.10, 0.22),
          new THREE.Vector3(0.42, 0.38, 0.42),
          new THREE.Vector3(0.46, 0.82, 0.46),
          new THREE.Vector3(0.54, 1.24, 0.54)
        ];

    const curve = new THREE.CatmullRomCurve3(pts);
    const tubularSegs = 12;
    const radialSegs = 6;
    const baseRadius = isRidge ? 0.13 : 0.095;
    const geo = new THREE.TubeGeometry(curve, tubularSegs, baseRadius, radialSegs, false);

    // Taper tube smoothly from ornate base to razor-slender golden finial tip
    const pos = geo.attributes.position;
    const ringVerts = radialSegs + 1;
    const centerPt = new THREE.Vector3();
    const v = new THREE.Vector3();

    for (let i = 0; i <= tubularSegs; i++) {
      const t = i / tubularSegs;
      curve.getPointAt(t, centerPt);
      // Slight lotus swell near base, graceful taper to sharp flame point
      const swell = 1.0 + 0.18 * Math.sin(Math.min(1, t * 4.0) * Math.PI);
      const taper = (Math.pow(1.0 - t, 1.38) * 0.94 + 0.045) * swell;

      for (let j = 0; j < ringVerts; j++) {
        const idx = i * ringVerts + j;
        v.fromBufferAttribute(pos, idx);
        v.sub(centerPt).multiplyScalar(taper).add(centerPt);
        pos.setXYZ(idx, v.x, v.y, v.z);
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }

  /* Crisp White Khmer Colonnade Pillar with Stepped Base & Lotus Capital (for InstancedMesh) */
  function createKhmerColumnGeometry() {
    // Unit height = 1.0 (scaled per pavilion via instance matrix)
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.36, 0.0),
      new THREE.Vector2(0.36, 0.045),
      new THREE.Vector2(0.30, 0.075),
      new THREE.Vector2(0.25, 0.10),
      new THREE.Vector2(0.23, 0.45),
      new THREE.Vector2(0.20, 0.87),
      new THREE.Vector2(0.25, 0.90),
      new THREE.Vector2(0.33, 0.945),
      new THREE.Vector2(0.37, 0.98),
      new THREE.Vector2(0.37, 1.0),
      new THREE.Vector2(0.0, 1.0)
    ];
    return new THREE.LatheGeometry(pts, 8);
  }

  /* Authentic Bell-Shaped Cambodian Royal Stupa (Chedi) LatheGeometry Profile */
  function createKhmerStupaBodyGeometry(baseR, bodyH) {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(baseR * 1.05, 0.0),
      new THREE.Vector2(baseR * 1.02, bodyH * 0.10),
      new THREE.Vector2(baseR * 0.88, bodyH * 0.14),
      new THREE.Vector2(baseR * 0.84, bodyH * 0.24),
      new THREE.Vector2(baseR * 0.72, bodyH * 0.28),
      // Graceful Khmer bell dome (anda)
      new THREE.Vector2(baseR * 0.76, bodyH * 0.36),
      new THREE.Vector2(baseR * 0.68, bodyH * 0.48),
      new THREE.Vector2(baseR * 0.50, bodyH * 0.59),
      // Stepped harmika & ringed conical spire (chattravali)
      new THREE.Vector2(baseR * 0.36, bodyH * 0.64),
      new THREE.Vector2(baseR * 0.40, bodyH * 0.69),
      new THREE.Vector2(baseR * 0.28, bodyH * 0.75),
      new THREE.Vector2(baseR * 0.22, bodyH * 0.83),
      new THREE.Vector2(baseR * 0.14, bodyH * 0.92),
      new THREE.Vector2(baseR * 0.08, bodyH * 1.0)
    ];
    return new THREE.LatheGeometry(pts, 12);
  }

  /* --------------------------------------------------------------------------
     3. MAIN BUILDER: PPRealism.buildAuthenticRoyalPalace(scene, textures)
  -------------------------------------------------------------------------- */
  window.PPRealism.buildAuthenticRoyalPalace = function buildAuthenticRoyalPalace(scene, textures) {
    const tex = textures || {};
    const glowGoldTex = tex.glowGoldTex || createFallbackGlowTexture('#FFF4D6', '#E8B85A');
    const glowAmberTex = tex.glowAmberTex || createFallbackGlowTexture('#F6D78E', '#D98A32');
    const glowWhiteTex = tex.glowWhiteTex || createFallbackGlowTexture('#FFFFFF', '#FFF4D6');

    const group = new THREE.Group();
    group.name = 'AuthenticRoyalPalaceAndHorizon';

    /* --- Shared PBR Materials (calibrated for Pillar A selective bloom: threshold 0.72) --- */
    const roofTileTex = createKhmerRoofTileTexture();
    const wallPlasterTex = createPalaceWallTexture();

    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xCFA044,
      map: wallPlasterTex,
      roughness: 0.74,
      metalness: 0.06,
      emissive: 0x3D2608,
      emissiveIntensity: 0.36
    });

    const creamMat = new THREE.MeshStandardMaterial({
      color: 0xEFE5D0,
      roughness: 0.60,
      metalness: 0.05,
      emissive: 0x3A2A12,
      emissiveIntensity: 0.30
    });

    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0xFAF4E8,
      roughness: 0.50,
      metalness: 0.06,
      emissive: 0x45351A,
      emissiveIntensity: 0.34
    });

    const roofTileMat = new THREE.MeshStandardMaterial({
      color: 0xC67E2C,
      map: roofTileTex,
      roughness: 0.44,
      metalness: 0.28,
      emissive: 0x3D1F06,
      emissiveIntensity: 0.40
    });

    // Rich metallic Khmer gold (below 0.72 bloom threshold so surfaces stay sculpted, not blown out)
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xEFC262,
      roughness: 0.26,
      metalness: 0.86,
      emissive: 0x62420B,
      emissiveIntensity: 0.46
    });

    // Recessed warm bronze-gold pediment interior relief
    const pedimentInnerMat = new THREE.MeshStandardMaterial({
      color: 0x9E681E,
      roughness: 0.42,
      metalness: 0.62,
      emissive: 0x4F2D08,
      emissiveIntensity: 0.44
    });

    // Bright emissive golden finials (>1.2 luminance to catch selective UnrealBloomPass!)
    const spireFinialGlowMat = new THREE.MeshStandardMaterial({
      color: 0xFFF4D0,
      roughness: 0.18,
      metalness: 0.90,
      emissive: 0xF7CA63,
      emissiveIntensity: 1.55
    });

    // Custom warm architectural uplight gradient shader behind crisp white pavilion pillars
    const uplightUniforms = {
      uTime: { value: 0 },
      uFlash: { value: 0 },
      uFogColor: { value: new THREE.Color(0x0E172A) },
      uFogDensity: { value: 0.0041 }
    };
    const uplightMat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: uplightUniforms,
      vertexShader: `
        varying vec2 vUv;
        varying float vFogDepth;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vFogDepth = -mv.z;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uFlash;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        varying vec2 vUv;
        varying float vFogDepth;

        void main() {
          // Bottom-up architectural floodlight gradient: luminous amber floor bounce -> deep dark under eaves
          float y = clamp(vUv.y, 0.0, 1.0);
          vec3 hotAmber   = vec3(1.18, 0.72, 0.24);
          vec3 midGold    = vec3(0.76, 0.42, 0.12);
          vec3 deepShadow = vec3(0.08, 0.045, 0.022);

          vec3 col = mix(hotAmber, midGold, smoothstep(0.0, 0.48, y));
          col = mix(col, deepShadow, smoothstep(0.42, 1.0, y));

          // Rhythmic architectural uplight scallops between colonnade bays
          float bayWave = 0.80 + 0.20 * pow(abs(sin(vUv.x * 3.1415926 * 6.0)), 0.75);
          float breath = 0.96 + 0.04 * sin(uTime * 0.9 + vUv.x * 4.0);
          col *= bayWave * breath;

          // Subtle lift when overhead fireworks illuminate the palace
          col += vec3(0.28, 0.18, 0.08) * uFlash * (1.0 - y * 0.5);

          float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
          col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });

    /* --- Geometry Buckets for Batched Merging (keeps total draw calls ultra-lean) --- */
    const wallGeos = [];
    const creamGeos = [];
    const roofGeos = [];
    const goldGeos = [];
    const pedimentGeos = [];
    const spireGlowGeos = [];
    const uplightGeos = [];

    /* --- Instance Matrix Collectors --- */
    const simaMatrices = [];
    const columnMatrices = [];
    const ridgeChofaMatrices = [];
    const cornerChofaMatrices = [];

    function addColumn(x, yBase, z, height, radiusScale) {
      const rs = radiusScale || 1.0;
      columnMatrices.push(makeTransformMatrix(x, yBase, z, 0, 0, 0, rs, height, rs));
    }

    function addRidgeChofa(x, y, z, rotY, scale) {
      const s = scale || 1.0;
      ridgeChofaMatrices.push(makeTransformMatrix(x, y, z, 0, rotY, 0, s, s, s));
    }

    function addCornerChofa(x, y, z, rotY, scale) {
      const s = scale || 1.0;
      cornerChofaMatrices.push(makeTransformMatrix(x, y, z, 0, rotY, 0, s, s, s));
    }

    /* Helper: Build a single concave curved Khmer roof tier + gilded pediments + Chofa horns
       orientation: 'Z' (ridge runs N-S along Z, gables face ±Z) or 'X' (ridge runs E-W along X, gables face ±X) */
    function addConcaveRoofTier(cx, baseY, cz, span, length, height, orientation, hornScale, includeGables) {
      const eaveLift = Math.min(0.42, height * 0.14);
      const rotY = orientation === 'X' ? Math.PI * 0.5 : 0;
      const tierMat = makeTransformMatrix(cx, baseY, cz, 0, rotY, 0, 1, 1, 1);

      // 1. Concave curved tiled roof
      pushTransformed(roofGeos, createConcaveKhmerRoofGeometry(span, height, length, eaveLift), tierMat);

      // 2. Gilded ridge beam crest along roof peak
      const ridgeGeo = new THREE.BoxGeometry(0.24, 0.28, length + 0.16);
      ridgeGeo.translate(0, height + 0.08, 0);
      pushTransformed(goldGeos, ridgeGeo, tierMat);

      // 3. Gilded lower eave fascia bars along both sides
      const fasciaL = new THREE.BoxGeometry(0.18, 0.16, length + 0.12);
      fasciaL.translate(-span * 0.5, eaveLift - 0.02, 0);
      pushTransformed(goldGeos, fasciaL, tierMat);

      const fasciaR = new THREE.BoxGeometry(0.18, 0.16, length + 0.12);
      fasciaR.translate(span * 0.5, eaveLift - 0.02, 0);
      pushTransformed(goldGeos, fasciaR, tierMat);

      // 4. Ornate gilded gable pediments (Hocheang) & ridge Chofa horns at both gable ends
      if (includeGables !== false) {
        const ends = [1, -1];
        for (let e = 0; e < ends.length; e++) {
          const dir = ends[e];
          const zLocal = dir * (length * 0.5 - 0.04);

          // Recessed ornate bronze-gold pediment panel
          const ped = createHocheangPedimentGeometry(span * 0.94, height * 0.94, 0.22, eaveLift * 0.85);
          ped.translate(0, 0, zLocal);
          pushTransformed(pedimentGeos, ped, tierMat);

          // Stepped gilded outer bargeboard arch frame (Dangkao)
          const barge = createGildedBargeboardGeometry(span, height, 0.34, eaveLift);
          barge.translate(0, 0, zLocal + dir * 0.08);
          pushTransformed(goldGeos, barge, tierMat);

          // Slender upward-curving golden Chofa horn at gable apex
          const apexLocal = new THREE.Vector3(0, height + 0.06, dir * (length * 0.5 + 0.02));
          apexLocal.applyMatrix4(tierMat);
          const chofaRot = rotY + (dir > 0 ? 0 : Math.PI);
          addRidgeChofa(apexLocal.x, apexLocal.y, apexLocal.z, chofaRot, hornScale);
        }
      }

      // 5. Upward-curving corner Chofa horns at all 4 eave corners
      const cOffX = span * 0.49;
      const cOffZ = length * 0.49;
      const cornerSpecs = [
        [cOffX, cOffZ, 0],
        [-cOffX, cOffZ, -Math.PI * 0.5],
        [-cOffX, -cOffZ, Math.PI],
        [cOffX, -cOffZ, Math.PI * 0.5]
      ];
      for (let c = 0; c < cornerSpecs.length; c++) {
        const sp = cornerSpecs[c];
        const pt = new THREE.Vector3(sp[0], eaveLift + 0.02, sp[1]).applyMatrix4(tierMat);
        addCornerChofa(pt.x, pt.y, pt.z, rotY + sp[2], hornScale * 0.88);
      }
    }

    /* Helper: Build a multi-tiered Khmer roof stack (optional cruciform cross-gable facing East +X) */
    function addMultiTierKhmerRoof(cx, baseY, cz, width, depth, tiers, hornScale, withCrossGable) {
      let topY = baseY;
      for (let i = 0; i < tiers; i++) {
        const frac = i / Math.max(1, tiers);
        const span = width * (1.0 - frac * 0.52);
        const len = depth * (1.0 - frac * 0.42);
        const h = (2.85 - i * 0.18) * (width / 13.0 > 1.15 ? 1.12 : 1.0);
        const y = baseY + i * (h * 0.74);

        addConcaveRoofTier(cx, y, cz, span, len, h, 'Z', hornScale * (1.0 - i * 0.12), true);
        topY = y + h;
      }

      // Intersecting East-West cross-gable wing so the iconic gilded Hocheang faces Sisowath Quay (+X)
      if (withCrossGable) {
        const crossTiers = Math.min(2, tiers);
        for (let i = 0; i < crossTiers; i++) {
          const spanZ = depth * (0.44 - i * 0.13);
          const lenX = width * (1.06 - i * 0.20);
          const h = 2.65 - i * 0.22;
          const y = baseY + 0.45 + i * 2.05;
          addConcaveRoofTier(cx + 0.55, y, cz, spanZ, lenX, h, 'X', hornScale * (0.95 - i * 0.12), true);
        }
      }

      return topY;
    }

    /* ========================================================================
       COMPONENT 1: LONG YELLOW CRENELLATED PERIMETER WALL (X = -50.5, Z = +25..-160)
       with InstancedMesh golden sima leaf finials (1 draw call!)
    ======================================================================== */
    // Split cleanly around the Moonlight Pavilion frontage (Z = -38.5 to -57.5)
    const wallSegments = [
      { zStart: 25.0, zEnd: -38.5 },
      { zStart: -57.5, zEnd: -160.0 }
    ];

    for (let s = 0; s < wallSegments.length; s++) {
      const seg = wallSegments[s];
      const len = Math.abs(seg.zStart - seg.zEnd);
      const midZ = (seg.zStart + seg.zEnd) * 0.5;

      // Main yellow plaster wall body
      const body = new THREE.BoxGeometry(1.35, 3.55, len);
      pushTransformed(wallGeos, body, makeTransformMatrix(-50.5, 1.85, midZ));

      // Stepped stone plinth footing
      const footing = new THREE.BoxGeometry(1.75, 0.48, len);
      pushTransformed(creamGeos, footing, makeTransformMatrix(-50.5, 0.24, midZ));

      // Top gilded cornice molding
      const cornice = new THREE.BoxGeometry(1.78, 0.30, len);
      pushTransformed(goldGeos, cornice, makeTransformMatrix(-50.5, 3.74, midZ));

      // Subtle architectural pilasters along east-facing wall facade for floodlight depth
      for (let pz = seg.zStart - 2.0; pz >= seg.zEnd + 1.5; pz -= 7.5) {
        const pilaster = new THREE.BoxGeometry(0.28, 3.45, 0.58);
        pushTransformed(wallGeos, pilaster, makeTransformMatrix(-49.75, 1.82, pz));
      }

      // Golden sima leaf crenellations spaced along the wall crown -> 1 InstancedMesh!
      for (let sz = seg.zStart - 0.8; sz >= seg.zEnd + 0.6; sz -= 2.25) {
        simaMatrices.push(makeTransformMatrix(-50.5, 3.88, sz, 0, 0, 0, 1.0, 1.0, 1.0));
      }
    }

    /* ========================================================================
       COMPONENT 2: MOONLIGHT PAVILION (CHANCHHAYA) AT (-51.5, 0, -48)
       - Concave multi-tier cruciform Khmer roofs
       - Ornate gilded gable pediments (Hocheang) & curving Chofa horns
       - Warm amber gradient uplight planes behind crisp white InstancedMesh pillars
    ======================================================================== */
    const mpX = -51.5;
    const mpZ = -48.0;

    // Stepped white/ivory royal ceremonial plinth
    pushTransformed(creamGeos, new THREE.BoxGeometry(11.0, 3.9, 19.4), makeTransformMatrix(mpX, 1.95, mpZ));
    // Projecting east ceremonial royal balcony bay facing Sisowath Quay (+X)
    pushTransformed(creamGeos, new THREE.BoxGeometry(3.2, 3.9, 8.2), makeTransformMatrix(mpX + 5.2, 1.95, mpZ));
    // White colonnade balustrade parapet around open pavilion gallery
    pushTransformed(creamGeos, new THREE.BoxGeometry(0.32, 0.78, 18.8), makeTransformMatrix(mpX + 5.1, 4.35, mpZ));
    pushTransformed(creamGeos, new THREE.BoxGeometry(0.32, 0.78, 8.0), makeTransformMatrix(mpX + 6.55, 4.35, mpZ));

    // Gilded plinth cornice moldings & lower royal trim bands
    pushTransformed(goldGeos, new THREE.BoxGeometry(11.5, 0.34, 19.9), makeTransformMatrix(mpX, 4.02, mpZ));
    pushTransformed(goldGeos, new THREE.BoxGeometry(3.5, 0.34, 8.6), makeTransformMatrix(mpX + 5.25, 4.02, mpZ));
    pushTransformed(goldGeos, new THREE.BoxGeometry(11.3, 0.22, 19.7), makeTransformMatrix(mpX, 0.45, mpZ));

    // Recessed warm-lit lower ceremonial archway niches along eastern plinth wall
    const plinthArch = new THREE.PlaneGeometry(6.8, 2.35);
    pushTransformed(uplightGeos, plinthArch, makeTransformMatrix(mpX + 6.86, 2.15, mpZ, 0, Math.PI * 0.5, 0));

    // Warm Amber Gradient Emissive Uplight Backdrop Planes inside the open gallery
    // Placed behind the front crisp white colonnade columns for dramatic dark-to-gold contrast!
    const mpGalleryBackEast = new THREE.PlaneGeometry(16.6, 5.35);
    pushTransformed(uplightGeos, mpGalleryBackEast, makeTransformMatrix(mpX + 1.65, 6.75, mpZ, 0, Math.PI * 0.5, 0));

    const mpGalleryNorth = new THREE.PlaneGeometry(7.2, 5.25);
    pushTransformed(uplightGeos, mpGalleryNorth, makeTransformMatrix(mpX + 0.4, 6.75, mpZ - 7.9, 0, 0, 0));

    const mpGallerySouth = new THREE.PlaneGeometry(7.2, 5.25);
    pushTransformed(uplightGeos, mpGallerySouth, makeTransformMatrix(mpX + 0.4, 6.75, mpZ + 7.9, 0, Math.PI, 0));

    // Crisp White Colonnade Pillars (InstancedMesh) in front of the warm uplight glow!
    const mpColH = 5.45;
    for (let i = 0; i < 7; i++) {
      const cz = mpZ - 8.4 + i * 2.8;
      // East river-facing colonnade row
      addColumn(mpX + 4.85, 4.05, cz, mpColH, 0.92);
      // West inner colonnade row
      addColumn(mpX - 4.65, 4.05, cz, mpColH, 0.92);
    }
    // Projecting eastern ceremonial balcony portico columns
    for (let i = 0; i < 4; i++) {
      const cz = mpZ - 3.6 + i * 2.4;
      addColumn(mpX + 6.35, 4.05, cz, mpColH, 0.88);
    }

    // Upper gilded architrave beam uniting the column capitals
    pushTransformed(goldGeos, new THREE.BoxGeometry(10.6, 0.42, 18.4), makeTransformMatrix(mpX, 9.48, mpZ));
    pushTransformed(goldGeos, new THREE.BoxGeometry(3.4, 0.42, 8.2), makeTransformMatrix(mpX + 5.1, 9.48, mpZ));

    // 3-Tier Cruciform Concave Curved Khmer Roofs + Gilded Hocheang + Curving Chofa Horns
    const mpRoofTopY = addMultiTierKhmerRoof(mpX, 9.55, mpZ, 13.0, 21.8, 3, 1.0, true);

    // Ornate central tiered roof pinnacle on Moonlight Pavilion + bloom-catching golden tip
    pushTransformed(goldGeos, new THREE.CylinderGeometry(0.18, 0.56, 2.3, 8), makeTransformMatrix(mpX, mpRoofTopY + 1.05, mpZ));
    pushTransformed(spireGlowGeos, new THREE.ConeGeometry(0.20, 2.3, 8), makeTransformMatrix(mpX, mpRoofTopY + 3.25, mpZ));

    /* ========================================================================
       COMPONENT 3: THRONE HALL (PREAH TINEANG TEVEA VINICHHAY) AT (-69.5, 0, -64)
       - Concave multi-tier cruciform Khmer roofs + golden Chofa horns
       - Tall 7-segment tapered gilded prasat spire with bright emissive finial (>1.2)
    ======================================================================== */
    const thX = -69.5;
    const thZ = -64.0;

    // Grand stepped ivory royal hall masonry base
    pushTransformed(creamGeos, new THREE.BoxGeometry(16.6, 9.4, 27.6), makeTransformMatrix(thX, 4.7, thZ));
    pushTransformed(goldGeos, new THREE.BoxGeometry(17.4, 0.45, 28.4), makeTransformMatrix(thX, 9.55, thZ));
    pushTransformed(goldGeos, new THREE.BoxGeometry(17.2, 0.35, 28.2), makeTransformMatrix(thX, 4.1, thZ));

    // Warm golden uplight gallery facade band along eastern Throne Hall face
    const thGlowEast = new THREE.PlaneGeometry(23.0, 4.6);
    pushTransformed(uplightGeos, thGlowEast, makeTransformMatrix(thX + 8.38, 6.7, thZ, 0, Math.PI * 0.5, 0));

    // East colonnade gallery columns framing the Throne Hall upper wall
    for (let i = 0; i < 8; i++) {
      const cz = thZ - 11.2 + i * 3.2;
      addColumn(thX + 8.85, 4.15, cz, 5.3, 1.02);
    }

    // 3-Tier Cruciform Concave Curved Khmer Roofs + Ornate Gilded Hocheang + Chofa Horns
    const thRoofTopY = addMultiTierKhmerRoof(thX, 9.65, thZ, 19.6, 30.6, 3, 1.25, true);

    // Tall 7-Segment Tapered Gilded Khmer Prasat Spire (rising high, safely < 39.3m Phase 1 frustum)
    const spireBaseY = thRoofTopY - 0.65;
    // Octagonal gilded spire base plinth
    pushTransformed(goldGeos, new THREE.CylinderGeometry(2.85, 3.35, 1.45, 8), makeTransformMatrix(thX, spireBaseY + 0.72, thZ));

    let curSpireY = spireBaseY + 1.38;
    const spireSegments = 7;
    for (let s = 0; s < spireSegments; s++) {
      const t = s / spireSegments;
      const rBot = 2.68 * (1.0 - t * 0.74);
      const rTop = rBot * 0.75;
      const segH = 2.38 - t * 0.88;

      // Tapered octagonal gilded prasat tier
      pushTransformed(
        goldGeos,
        new THREE.CylinderGeometry(rTop, rBot, segH, 8),
        makeTransformMatrix(thX, curSpireY + segH * 0.5, thZ)
      );

      // Ornate lotus petal collar ring around each tier
      const collar = new THREE.TorusGeometry(rBot * 0.94, 0.14 - t * 0.05, 6, 12);
      collar.rotateX(Math.PI * 0.5);
      pushTransformed(goldGeos, collar, makeTransformMatrix(thX, curSpireY + 0.14, thZ));

      // Four corner Khmer crown antefixes on lower 4 segments for crisp silhouette
      if (s < 4) {
        const aDist = rBot * 0.96;
        const aH = 0.92 - s * 0.14;
        for (let k = 0; k < 4; k++) {
          const ang = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
          const ant = new THREE.ConeGeometry(0.18 - s * 0.02, aH, 4);
          pushTransformed(
            goldGeos,
            ant,
            makeTransformMatrix(thX + Math.cos(ang) * aDist, curSpireY + aH * 0.52, thZ + Math.sin(ang) * aDist)
          );
        }
      }

      curSpireY += segH * 0.90;
    }

    // Bright Emissive Golden Finial Needle (>1.2 luminance to catch selective UnrealBloomPass!)
    const finialBaseOrb = new THREE.SphereGeometry(0.46, 10, 8);
    finialBaseOrb.scale(1.0, 1.35, 1.0);
    pushTransformed(spireGlowGeos, finialBaseOrb, makeTransformMatrix(thX, curSpireY + 0.45, thZ));

    const finialNeedle = new THREE.ConeGeometry(0.32, 5.4, 8);
    pushTransformed(spireGlowGeos, finialNeedle, makeTransformMatrix(thX, curSpireY + 3.25, thZ));

    /* ========================================================================
       COMPONENT 4: LAYERED PALACE SKYLINE
       - Silver Pagoda (Wat Preah Keo Morakot) & Glowing Golden Stupas (Chedi)
       - Flanking Secondary Khmer Pavilions (North, Far North, South Gate)
    ======================================================================== */
    // 4A. Silver Pagoda Sanctuary at (-71.5, 0, -24)
    const spX = -71.5;
    const spZ = -24.0;
    pushTransformed(creamGeos, new THREE.BoxGeometry(13.2, 7.6, 21.0), makeTransformMatrix(spX, 3.8, spZ));
    pushTransformed(goldGeos, new THREE.BoxGeometry(13.8, 0.36, 21.6), makeTransformMatrix(spX, 7.72, spZ));
    // Warm inner sanctuary glow behind peristyle pillars
    pushTransformed(
      uplightGeos,
      new THREE.PlaneGeometry(17.5, 4.4),
      makeTransformMatrix(spX + 6.68, 5.1, spZ, 0, Math.PI * 0.5, 0)
    );
    for (let i = 0; i < 6; i++) {
      addColumn(spX + 7.1, 2.2, spZ - 8.5 + i * 3.4, 5.45, 0.90);
    }
    const spRoofTopY = addMultiTierKhmerRoof(spX, 7.8, spZ, 15.2, 23.4, 3, 1.02, false);
    pushTransformed(spireGlowGeos, new THREE.ConeGeometry(0.24, 3.1, 8), makeTransformMatrix(spX, spRoofTopY + 1.45, spZ));

    // 4B. Iconic Glowing Golden Silver Pagoda Stupas (Bell-shaped Khmer Chedi)
    const stupaSpecs = [
      { x: -60.5, z: -18.5, r: 2.35, bodyH: 11.4, tipH: 3.1 }, // Main King Norodom Stupa
      { x: -61.5, z: -31.5, r: 1.95, bodyH: 9.8,  tipH: 2.6 }, // King Ang Duong Stupa
      { x: -81.0, z: -12.0, r: 2.15, bodyH: 10.6, tipH: 2.8 }, // Rear Royal Stupa South
      { x: -80.5, z: -35.5, r: 1.85, bodyH: 9.2,  tipH: 2.4 }  // Rear Royal Stupa North
    ];
    for (let i = 0; i < stupaSpecs.length; i++) {
      const st = stupaSpecs[i];
      // Stepped ivory terrace base
      pushTransformed(creamGeos, new THREE.BoxGeometry(st.r * 2.3, 1.6, st.r * 2.3), makeTransformMatrix(st.x, 0.8, st.z));
      // Bell-shaped gilded chedi body
      pushTransformed(goldGeos, createKhmerStupaBodyGeometry(st.r, st.bodyH), makeTransformMatrix(st.x, 1.55, st.z));
      // Emissive golden lotus finial tip (catches bloom!)
      pushTransformed(
        spireGlowGeos,
        new THREE.ConeGeometry(st.r * 0.10, st.tipH, 8),
        makeTransformMatrix(st.x, 1.55 + st.bodyH + st.tipH * 0.45, st.z)
      );
    }

    // 4C. Flanking Secondary Khmer Pavilions (Northern & Southern Compound Depth)
    const secondaryPavs = [
      { x: -66.5, z: -104.0, w: 13.4, d: 20.0, h: 7.0, tiers: 2, spireH: 5.2 }, // North Royal Wing
      { x: -75.0, z: -138.0, w: 12.0, d: 17.5, h: 6.4, tiers: 2, spireH: 4.4 }, // Far North Wing
      { x: -60.5, z: 5.5,    w: 10.2, d: 14.0, h: 5.8, tiers: 2, spireH: 3.6 }  // South Gate Pavilion
    ];
    for (let i = 0; i < secondaryPavs.length; i++) {
      const pv = secondaryPavs[i];
      pushTransformed(creamGeos, new THREE.BoxGeometry(pv.w, pv.h, pv.d), makeTransformMatrix(pv.x, pv.h * 0.5, pv.z));
      pushTransformed(goldGeos, new THREE.BoxGeometry(pv.w + 0.5, 0.34, pv.d + 0.5), makeTransformMatrix(pv.x, pv.h + 0.12, pv.z));

      // Warm window uplight band
      pushTransformed(
        uplightGeos,
        new THREE.PlaneGeometry(pv.d * 0.72, pv.h * 0.48),
        makeTransformMatrix(pv.x + pv.w * 0.5 + 0.08, pv.h * 0.58, pv.z, 0, Math.PI * 0.5, 0)
      );

      const topY = addMultiTierKhmerRoof(pv.x, pv.h + 0.2, pv.z, pv.w + 2.4, pv.d + 2.6, pv.tiers, 0.85, false);
      pushTransformed(goldGeos, new THREE.CylinderGeometry(0.18, 0.65, pv.spireH * 0.58, 6), makeTransformMatrix(pv.x, topY + pv.spireH * 0.25, pv.z));
      pushTransformed(spireGlowGeos, new THREE.ConeGeometry(0.20, pv.spireH * 0.55, 6), makeTransformMatrix(pv.x, topY + pv.spireH * 0.72, pv.z));
    }

    /* --- Assemble Merged & Instanced Royal Palace Meshes (only 9 draw calls!) --- */
    const wallMesh = new THREE.Mesh(mergeBufferGeometries(wallGeos), wallMat);
    const creamMesh = new THREE.Mesh(mergeBufferGeometries(creamGeos), creamMat);
    const roofMesh = new THREE.Mesh(mergeBufferGeometries(roofGeos), roofTileMat);
    const goldMesh = new THREE.Mesh(mergeBufferGeometries(goldGeos), goldMat);
    const pedimentMesh = new THREE.Mesh(mergeBufferGeometries(pedimentGeos), pedimentInnerMat);
    const spireGlowMesh = new THREE.Mesh(mergeBufferGeometries(spireGlowGeos), spireFinialGlowMat);
    const uplightMesh = new THREE.Mesh(mergeBufferGeometries(uplightGeos), uplightMat);

    group.add(wallMesh, creamMesh, roofMesh, goldMesh, pedimentMesh, spireGlowMesh, uplightMesh);

    // InstancedMesh 1: Perimeter Wall Golden Sima Leaf Finials (1 draw call!)
    const simaGeo = createSimaLeafGeometry();
    const simaInst = new THREE.InstancedMesh(simaGeo, goldMat, simaMatrices.length);
    for (let i = 0; i < simaMatrices.length; i++) {
      simaInst.setMatrixAt(i, simaMatrices[i]);
    }
    simaInst.instanceMatrix.needsUpdate = true;
    group.add(simaInst);

    // InstancedMesh 2: Crisp White Colonnade Pillars (1 draw call!)
    const columnGeo = createKhmerColumnGeometry();
    const columnInst = new THREE.InstancedMesh(columnGeo, pillarMat, columnMatrices.length);
    for (let i = 0; i < columnMatrices.length; i++) {
      columnInst.setMatrixAt(i, columnMatrices[i]);
    }
    columnInst.instanceMatrix.needsUpdate = true;
    group.add(columnInst);

    // InstancedMesh 3 & 4: Slender Upward-Curving Golden Chofa Roof Horns (2 draw calls!)
    const ridgeChofaGeo = createChofaHornGeometry(true);
    const ridgeChofaInst = new THREE.InstancedMesh(ridgeChofaGeo, goldMat, ridgeChofaMatrices.length);
    for (let i = 0; i < ridgeChofaMatrices.length; i++) {
      ridgeChofaInst.setMatrixAt(i, ridgeChofaMatrices[i]);
    }
    ridgeChofaInst.instanceMatrix.needsUpdate = true;
    group.add(ridgeChofaInst);

    const cornerChofaGeo = createChofaHornGeometry(false);
    const cornerChofaInst = new THREE.InstancedMesh(cornerChofaGeo, goldMat, cornerChofaMatrices.length);
    for (let i = 0; i < cornerChofaMatrices.length; i++) {
      cornerChofaInst.setMatrixAt(i, cornerChofaMatrices[i]);
    }
    cornerChofaInst.instanceMatrix.needsUpdate = true;
    group.add(cornerChofaInst);

    // Soft Architectural Floodlight Glow Halos (3 lightweight additive sprites)
    const palaceHalos = [];
    const haloConfigs = [
      { x: mpX + 4.0, y: 8.8,  z: mpZ,   sx: 30, sy: 22, op: 0.36, tex: glowAmberTex, col: 0xE8B85A },
      { x: thX + 2.0, y: 27.5, z: thZ,   sx: 24, sy: 34, op: 0.34, tex: glowGoldTex,  col: 0xF6D78E },
      { x: spX + 6.0, y: 11.5, z: spZ,   sx: 28, sy: 18, op: 0.26, tex: glowAmberTex, col: 0xD98A32 }
    ];
    for (let i = 0; i < haloConfigs.length; i++) {
      const h = haloConfigs[i];
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: h.tex,
        color: h.col,
        transparent: true,
        opacity: h.op,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }));
      sp.position.set(h.x, h.y, h.z);
      sp.scale.set(h.sx, h.sy, 1);
      group.add(sp);
      palaceHalos.push({ sprite: sp, baseOp: h.op, phase: i * 1.7 });
    }

    /* ========================================================================
       COMPONENT 5: CHROY CHANGVAR SKYLINE & CAMBODIA-JAPAN FRIENDSHIP BRIDGE
       - Far right-forward (X ≈ +65..+185, Z ≈ -165) & eastern Tonle Sap shoreline
       - Distant skyline silhouettes (1 InstancedMesh)
       - Distant city light band + bridge deck lamps (1 custom Shader Points draw call)
       - Illuminated cable-stay / arch Friendship Bridge (2 draw calls: structure + cables)
    ======================================================================== */
    const skylineSilhouetteMat = new THREE.MeshBasicMaterial({
      color: 0x070D19
    });

    // 5A. Distant Chroy Changvar Peninsula Landmass & Low-Rise/Mid-Rise Skyline Silhouettes (1 InstancedMesh)
    const skyBlockMatrices = [];
    // Far eastern Chroy Changvar riverbank silhouette
    skyBlockMatrices.push(makeTransformMatrix(166, 0.2, -78, 0, 0, 0, 22, 3.0, 210));
    // Northern Chroy Changvar headland curving behind Friendship Bridge (X = +65..+185, Z = -176)
    skyBlockMatrices.push(makeTransformMatrix(126, 0.4, -179, 0, 0, 0, 132, 3.2, 16));

    // Deterministic Chroy Changvar riverside hotels, condos, and skyline towers
    const towerSpecs = [
      // Northern Chroy Changvar horizon (X = +68..+182, Z ≈ -174)
      { x: 74,  z: -176, w: 6.5, h: 10.5, d: 5.5 },
      { x: 86,  z: -175, w: 8.0, h: 15.0, d: 6.0 },
      { x: 98,  z: -177, w: 6.0, h: 9.5,  d: 5.0 },
      { x: 112, z: -175, w: 9.0, h: 18.5, d: 6.5 },
      { x: 126, z: -174, w: 7.5, h: 13.0, d: 6.0 },
      { x: 140, z: -173, w: 10.0, h: 21.0, d: 7.0 },
      { x: 155, z: -172, w: 8.5, h: 16.0, d: 6.5 },
      { x: 170, z: -170, w: 11.0, h: 14.0, d: 7.5 },
      { x: 182, z: -168, w: 8.0, h: 11.5, d: 6.0 },
      // Eastern Chroy Changvar riverbank (Sokha Phnom Penh / peninsula skyline)
      { x: 158, z: -146, w: 8.0, h: 14.5, d: 9.5 },
      { x: 160, z: -124, w: 9.5, h: 19.0, d: 11.0 },
      { x: 162, z: -96,  w: 8.5, h: 13.0, d: 10.0 },
      { x: 159, z: -66,  w: 11.0, h: 17.5, d: 14.0 },
      { x: 161, z: -34,  w: 8.0, h: 11.0, d: 9.0 },
      { x: 163, z: -6,   w: 9.0, h: 12.5, d: 10.5 }
    ];
    for (let i = 0; i < towerSpecs.length; i++) {
      const tw = towerSpecs[i];
      skyBlockMatrices.push(makeTransformMatrix(tw.x, tw.h * 0.5, tw.z, 0, 0, 0, tw.w, tw.h, tw.d));
    }

    const skyBoxGeo = new THREE.BoxGeometry(1, 1, 1);
    const chroySkylineInst = new THREE.InstancedMesh(skyBoxGeo, skylineSilhouetteMat, skyBlockMatrices.length);
    for (let i = 0; i < skyBlockMatrices.length; i++) {
      chroySkylineInst.setMatrixAt(i, skyBlockMatrices[i]);
    }
    chroySkylineInst.instanceMatrix.needsUpdate = true;
    group.add(chroySkylineInst);

    // 5B. Cambodia-Japan Friendship Bridge spanning northern Tonle Sap horizon (Z = -165)
    const bridgeZ = -165.0;
    const bridgeDarkGeos = [];
    const bridgeCablePositions = [];
    const bridgeDeckYAt = function (x) {
      // Gentle navigational arch camber peaking across main channel (X = +65..+135)
      const u = (x - 100.0) / 86.0;
      const arch = Math.max(0, 1.0 - u * u);
      return 3.0 + arch * 2.8;
    };

    // Segmented gently cambered bridge deck spanning from X = +24 to X = +178
    const deckSegs = 22;
    const bridgeStartX = 24.0;
    const bridgeEndX = 178.0;
    const segSpan = (bridgeEndX - bridgeStartX) / deckSegs;

    for (let i = 0; i < deckSegs; i++) {
      const x0 = bridgeStartX + i * segSpan;
      const x1 = x0 + segSpan;
      const xm = (x0 + x1) * 0.5;
      const y0 = bridgeDeckYAt(x0);
      const y1 = bridgeDeckYAt(x1);
      const ym = (y0 + y1) * 0.5;
      const tiltZ = Math.atan2(y1 - y0, segSpan);
      const segLen = Math.hypot(segSpan, y1 - y0) + 0.15;

      pushTransformed(
        bridgeDarkGeos,
        new THREE.BoxGeometry(segLen, 0.85, 2.2),
        makeTransformMatrix(xm, ym, bridgeZ, 0, 0, tiltZ)
      );

      // Supporting concrete river piers every 2 segments
      if (i % 2 === 1) {
        const pierH = ym + 2.6;
        pushTransformed(
          bridgeDarkGeos,
          new THREE.BoxGeometry(1.05, pierH, 1.9),
          makeTransformMatrix(xm, ym - pierH * 0.5, bridgeZ)
        );
      }
    }

    // Twin Signature Cable-Stay / Arch Pylons prominently framed at X = +78 and X = +124 (right-forward horizon)
    const pylonXs = [78.0, 124.0];
    const pylonTopY = 20.5;

    for (let p = 0; p < pylonXs.length; p++) {
      const px = pylonXs[p];
      const deckY = bridgeDeckYAt(px);

      // Twin tapered A-frame pylon legs
      pushTransformed(
        bridgeDarkGeos,
        new THREE.CylinderGeometry(0.32, 0.62, pylonTopY + 2.0, 6),
        makeTransformMatrix(px, (pylonTopY - 2.0) * 0.5, bridgeZ - 0.85, 0.04, 0, 0)
      );
      pushTransformed(
        bridgeDarkGeos,
        new THREE.CylinderGeometry(0.32, 0.62, pylonTopY + 2.0, 6),
        makeTransformMatrix(px, (pylonTopY - 2.0) * 0.5, bridgeZ + 0.85, -0.04, 0, 0)
      );
      // Upper portal cross-beam
      pushTransformed(
        bridgeDarkGeos,
        new THREE.BoxGeometry(0.65, 0.65, 2.0),
        makeTransformMatrix(px, pylonTopY - 2.4, bridgeZ)
      );

      // Fan of illuminated stay cables sweeping from pylon mast down to bridge deck on both sides
      const cablePairs = 7;
      for (let c = 1; c <= cablePairs; c++) {
        const frac = c / cablePairs;
        const anchorY = deckY + 5.0 + frac * (pylonTopY - deckY - 5.6);
        const reach = 3.8 + frac * 21.0;

        // Left & right cable fans
        const leftX = px - reach;
        const rightX = px + reach;
        bridgeCablePositions.push(px, anchorY, bridgeZ, leftX, bridgeDeckYAt(leftX) + 0.35, bridgeZ);
        bridgeCablePositions.push(px, anchorY, bridgeZ, rightX, bridgeDeckYAt(rightX) + 0.35, bridgeZ);
      }
    }

    // Subtle illuminated graceful central parabolic arch silhouette connecting the two main towers
    const archSegs = 20;
    for (let a = 0; a < archSegs; a++) {
      const t0 = a / archSegs;
      const t1 = (a + 1) / archSegs;
      const ax0 = pylonXs[0] + (pylonXs[1] - pylonXs[0]) * t0;
      const ax1 = pylonXs[0] + (pylonXs[1] - pylonXs[0]) * t1;
      const ay0 = bridgeDeckYAt(ax0) + Math.sin(t0 * Math.PI) * 11.2;
      const ay1 = bridgeDeckYAt(ax1) + Math.sin(t1 * Math.PI) * 11.2;
      bridgeCablePositions.push(ax0, ay0, bridgeZ, ax1, ay1, bridgeZ);

      // Vertical hanger suspenders under the illuminated arch
      if (a > 0 && a % 2 === 0) {
        bridgeCablePositions.push(ax0, bridgeDeckYAt(ax0) + 0.35, bridgeZ, ax0, ay0, bridgeZ);
      }
    }

    const bridgeMesh = new THREE.Mesh(
      mergeBufferGeometries(bridgeDarkGeos),
      new THREE.MeshBasicMaterial({ color: 0x09111F })
    );
    group.add(bridgeMesh);

    // Illuminated Friendship Bridge Cables & Arch Glow (1 LineSegments draw call)
    const cableGeo = new THREE.BufferGeometry();
    cableGeo.setAttribute('position', new THREE.Float32BufferAttribute(bridgeCablePositions, 3));
    const bridgeCableMat = new THREE.LineBasicMaterial({
      color: 0xF0C26C,
      transparent: true,
      opacity: 0.44,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false
    });
    const bridgeCables = new THREE.LineSegments(cableGeo, bridgeCableMat);
    group.add(bridgeCables);

    // 5C. Distant Chroy Changvar City Light Band + Friendship Bridge Streetlights & Pylon Beacons
    // All packed into 1 single THREE.Points draw call with custom twinkle & bloom-ready brightness!
    const lightPos = [];
    const lightCol = [];
    const lightSize = [];
    const lightPhase = [];

    function pushLight(x, y, z, r, g, b, size, phase) {
      lightPos.push(x, y, z);
      lightCol.push(r, g, b);
      lightSize.push(size);
      lightPhase.push(phase);
    }

    // 1) Bridge deck warm golden streetlights along the entire span (X = +26..+176, Z = -164.6)
    for (let x = 26; x <= 176; x += 4.2) {
      const y = bridgeDeckYAt(x) + 1.05;
      // Slightly higher brightness (>1.2 effective luminance) so bridge ribbon catches subtle horizon bloom
      pushLight(x, y, bridgeZ + 0.6, 1.28, 0.92, 0.44, 3.6, x * 0.17);
    }

    // 2) Twin bridge pylon crown beacons (warm gold & aviation ruby tips)
    for (let p = 0; p < pylonXs.length; p++) {
      const px = pylonXs[p];
      pushLight(px, pylonTopY + 0.4, bridgeZ, 1.55, 1.15, 0.52, 6.2, p * 2.1);
      pushLight(px, pylonTopY + 1.1, bridgeZ, 1.45, 0.36, 0.32, 4.4, p * 3.3 + 1.0);
    }

    // 3) Northern Chroy Changvar horizon city light band (X = +62..+185, Z = -170..-178)
    for (let i = 0; i < 115; i++) {
      // Deterministic pseudo-random scatter
      const h1 = Math.sin(i * 12.9898 + 1.23) * 43758.5453;
      const r1 = h1 - Math.floor(h1);
      const h2 = Math.sin(i * 78.233 + 4.56) * 43758.5453;
      const r2 = h2 - Math.floor(h2);
      const h3 = Math.sin(i * 39.425 + 7.89) * 43758.5453;
      const r3 = h3 - Math.floor(h3);

      const lx = 64.0 + r1 * 122.0;
      const ly = 1.0 + Math.pow(r2, 1.7) * 14.5;
      const lz = -170.5 - r3 * 7.5;

      if (r3 < 0.62) {
        // Warm amber / palace gold shoreline lights
        pushLight(lx, ly, lz, 1.08, 0.76, 0.34, 2.5 + r2 * 2.4, i * 0.73);
      } else if (r3 < 0.88) {
        // Crisp champagne / ivory hotel windows
        pushLight(lx, ly, lz, 1.05, 0.96, 0.82, 2.2 + r2 * 1.9, i * 1.11);
      } else {
        // Subtle warm rose / dusk rooftop accent
        pushLight(lx, ly, lz, 1.12, 0.50, 0.58, 2.6 + r2 * 1.6, i * 1.47);
      }
    }

    // 4) Eastern Chroy Changvar riverbank lights across the Tonle Sap (X = +148..+174, Z = +12..-164)
    for (let i = 0; i < 82; i++) {
      const h1 = Math.sin(i * 21.37 + 9.1) * 43758.5453;
      const r1 = h1 - Math.floor(h1);
      const h2 = Math.sin(i * 53.71 + 2.7) * 43758.5453;
      const r2 = h2 - Math.floor(h2);
      const h3 = Math.sin(i * 91.13 + 5.4) * 43758.5453;
      const r3 = h3 - Math.floor(h3);

      const lz = 12.0 - (i / 82) * 176.0 + (r1 - 0.5) * 3.0;
      const lx = 149.0 + r2 * 20.0;
      const ly = 0.9 + Math.pow(r3, 1.65) * 11.5;

      const warm = r1 < 0.72;
      pushLight(
        lx, ly, lz,
        warm ? 1.06 : 0.96,
        warm ? 0.74 : 0.92,
        warm ? 0.34 : 0.84,
        2.3 + r2 * 2.5,
        i * 0.89
      );
    }

    const horizonLightGeo = new THREE.BufferGeometry();
    horizonLightGeo.setAttribute('position', new THREE.Float32BufferAttribute(lightPos, 3));
    horizonLightGeo.setAttribute('aColor', new THREE.Float32BufferAttribute(lightCol, 3));
    horizonLightGeo.setAttribute('aSize', new THREE.Float32BufferAttribute(lightSize, 1));
    horizonLightGeo.setAttribute('aPhase', new THREE.Float32BufferAttribute(lightPhase, 1));

    const horizonLightUniforms = {
      uTime: { value: 0 },
      uFlash: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.75) }
    };

    const horizonLightMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      uniforms: horizonLightUniforms,
      vertexShader: `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aPhase;
        uniform float uTime;
        uniform float uFlash;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          vColor = aColor;
          float twinkle = 0.74 + 0.26 * sin(uTime * (1.1 + mod(aPhase, 1.4)) + aPhase * 3.7);
          vAlpha = twinkle * (0.86 + uFlash * 0.14);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float dist = max(30.0, -mv.z);
          gl_PointSize = clamp(aSize * uPixelRatio * (210.0 / dist), 1.6, 18.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;
          float core = exp(-d * d * 24.0);
          float halo = exp(-d * d * 5.2) * 0.48;
          vec3 col = mix(vColor, vec3(1.0, 0.96, 0.86), core * 0.45);
          gl_FragColor = vec4(col, (core + halo) * vAlpha);
        }
      `
    });
    const horizonLights = new THREE.Points(horizonLightGeo, horizonLightMat);
    group.add(horizonLights);

    // Subtle warm horizon glow ribbon behind the Friendship Bridge
    const bridgeGlowSprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowAmberTex,
      color: 0xD99A44,
      transparent: true,
      opacity: 0.20,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false
    }));
    bridgeGlowSprite.position.set(102, 7.5, bridgeZ - 2.0);
    bridgeGlowSprite.scale.set(118, 22, 1);
    group.add(bridgeGlowSprite);

    // Attach to scene if provided
    if (scene && typeof scene.add === 'function') {
      scene.add(group);
    }

    /* ------------------------------------------------------------------------
       4. PER-FRAME UPDATE HOOK (Zero allocations)
    ------------------------------------------------------------------------ */
    function update(elapsed, flashIntensity) {
      const t = elapsed || 0;
      const flash = Math.max(0, flashIntensity || 0);

      // 1. Breathing warm uplight inside Moonlight Pavilion & sanctuaries
      uplightUniforms.uTime.value = t;
      uplightUniforms.uFlash.value = flash;

      // 2. Spire finial bloom luminance gentle pulse + firework reflection lift
      spireFinialGlowMat.emissiveIntensity = 1.55 + Math.sin(t * 1.45) * 0.12 + flash * 0.45;
      goldMat.emissiveIntensity = 0.46 + flash * 0.16;
      roofTileMat.emissiveIntensity = 0.40 + flash * 0.12;

      // 3. Soft architectural floodlight halos breathing
      for (let i = 0; i < palaceHalos.length; i++) {
        const h = palaceHalos[i];
        h.sprite.material.opacity = h.baseOp * (0.93 + 0.07 * Math.sin(t * 0.65 + h.phase)) + flash * 0.09;
      }

      // 4. Chroy Changvar city lights & Friendship Bridge subtle shimmer
      horizonLightUniforms.uTime.value = t;
      horizonLightUniforms.uFlash.value = flash;
      bridgeCableMat.opacity = 0.42 + 0.05 * Math.sin(t * 0.9) + flash * 0.08;
      bridgeGlowSprite.material.opacity = 0.18 + 0.03 * Math.sin(t * 0.55) + flash * 0.05;
    }

    return {
      group: group,
      update: update
    };
  };
})();
