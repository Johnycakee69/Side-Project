/* ============================================================================
   Phnom Penh 2027 — Pillar D: Photorealistic Tonle Sap River, Wet Embankment
   & Slow-Drifting Night Cruise Boats
   ============================================================================
   Self-contained Three.js r128 browser module attaching:
     window.PPRealism.buildTonleSapRiver(scene, sharedUniforms, textures)
   Returns:
     { group, boats, riverMesh, embankmentMesh, uniforms, update(dt, elapsed), dispose() }
   ============================================================================ */
(function (global) {
  'use strict';

  var PPRealism = (global.PPRealism = global.PPRealism || {});

  /* ------------------------------------------------------------------------
     Utility: Dependency-free BufferGeometry Merger (Three.js r128 safe)
     Merges an array of BufferGeometries sharing a single material into 1 draw
     call while preserving position, normal, and optional uv attributes.
  ------------------------------------------------------------------------ */
  function mergeGeometries(geometries, includeUv) {
    var nonIndexed = [];
    var totalVerts = 0;

    for (var i = 0; i < geometries.length; i++) {
      var src = geometries[i];
      if (!src) continue;
      var g = src.index ? src.toNonIndexed() : src.clone();
      if (!g.attributes.normal) {
        g.computeVertexNormals();
      }
      var count = g.attributes.position.count;
      totalVerts += count;
      nonIndexed.push(g);
    }

    var positions = new Float32Array(totalVerts * 3);
    var normals = new Float32Array(totalVerts * 3);
    var uvs = includeUv ? new Float32Array(totalVerts * 2) : null;

    var vOffset = 0;
    for (var j = 0; j < nonIndexed.length; j++) {
      var geo = nonIndexed[j];
      var posAttr = geo.attributes.position;
      var normAttr = geo.attributes.normal;
      var uvAttr = geo.attributes.uv;
      var c = posAttr.count;

      positions.set(posAttr.array, vOffset * 3);
      normals.set(normAttr.array, vOffset * 3);

      if (uvs) {
        if (uvAttr) {
          uvs.set(uvAttr.array, vOffset * 2);
        }
      }

      vOffset += c;
      geo.dispose();
    }

    var merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    if (uvs) {
      merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    }
    return merged;
  }

  /* ------------------------------------------------------------------------
     Procedural PBR Maps for the Sloped Wet Glossy Concrete Embankment
     V = 0.0 -> submerged wet waterline (Y = -1.85), dark & glossy (rough ~0.10)
     V = 1.0 -> upper promenade curb (Y = +0.25), damp weathered concrete
  ------------------------------------------------------------------------ */
  function createEmbankmentPBRMaps() {
    var w = 512;
    var h = 256;

    // 1. Albedo / Diffuse map
    var colorCanvas = document.createElement('canvas');
    colorCanvas.width = w;
    colorCanvas.height = h;
    var cCtx = colorCanvas.getContext('2d');

    // Note: Canvas y = 0 corresponds to UV v = 1 (top curb, dry concrete);
    // Canvas y = h corresponds to UV v = 0 (submerged waterline, dark wet concrete).
    var baseGrad = cCtx.createLinearGradient(0, 0, 0, h);
    baseGrad.addColorStop(0.0, '#2A3448');   // Top curb concrete lip
    baseGrad.addColorStop(0.35, '#222B3C');  // Upper weathered revetment
    baseGrad.addColorStop(0.62, '#182132');  // Damp tidal splash zone
    baseGrad.addColorStop(0.78, '#0D1523');  // Wet glossy waterline zone
    baseGrad.addColorStop(1.0, '#070C16');   // Submerged concrete under river
    cCtx.fillStyle = baseGrad;
    cCtx.fillRect(0, 0, w, h);

    // Subtle concrete slab vertical expansion joints & horizontal tier seams
    cCtx.strokeStyle = 'rgba(5, 9, 18, 0.55)';
    cCtx.lineWidth = 2;
    for (var sx = 0; sx < w; sx += 64) {
      cCtx.beginPath();
      cCtx.moveTo(sx + 0.5, 0);
      cCtx.lineTo(sx + 0.5, h);
      cCtx.stroke();

      cCtx.strokeStyle = 'rgba(135, 152, 182, 0.08)';
      cCtx.beginPath();
      cCtx.moveTo(sx + 2.5, 0);
      cCtx.lineTo(sx + 2.5, h);
      cCtx.stroke();
      cCtx.strokeStyle = 'rgba(5, 9, 18, 0.55)';
    }

    // Horizontal concrete revetment tier lines
    var tierYs = [24, 96, 154, 198];
    for (var ty = 0; ty < tierYs.length; ty++) {
      cCtx.fillStyle = 'rgba(4, 8, 16, 0.45)';
      cCtx.fillRect(0, tierYs[ty], w, 3);
      cCtx.fillStyle = 'rgba(145, 162, 192, 0.08)';
      cCtx.fillRect(0, tierYs[ty] + 3, w, 1.5);
    }

    // Organic concrete grain, dark damp streaks & river moss hint near waterline
    for (var i = 0; i < 4200; i++) {
      var gx = Math.random() * w;
      var gy = Math.random() * h;
      var wetBias = gy / h;
      var alpha = 0.03 + Math.random() * 0.07;
      if (wetBias > 0.65 && Math.random() < 0.35) {
        cCtx.fillStyle = 'rgba(10, 24, 24, ' + (alpha * 1.4).toFixed(3) + ')';
      } else {
        cCtx.fillStyle = Math.random() > 0.5
          ? 'rgba(180, 194, 215, ' + (alpha * (1.0 - wetBias * 0.6)).toFixed(3) + ')'
          : 'rgba(4, 8, 16, ' + (alpha * 1.3).toFixed(3) + ')';
      }
      cCtx.fillRect(gx, gy, 1 + Math.random() * 2.5, 1 + Math.random() * 2.0);
    }

    // Subtle undulating wet tide line
    cCtx.strokeStyle = 'rgba(8, 14, 26, 0.65)';
    cCtx.lineWidth = 6;
    cCtx.beginPath();
    for (var wx = 0; wx <= w; wx += 16) {
      var wy = h * 0.68 + Math.sin(wx * 0.045) * 4.5 + Math.cos(wx * 0.11) * 2.2;
      if (wx === 0) cCtx.moveTo(wx, wy);
      else cCtx.lineTo(wx, wy);
    }
    cCtx.stroke();

    // 2. Roughness map (Bright = rough/matte dry concrete; Dark = low-roughness wet glossy waterline!)
    var roughCanvas = document.createElement('canvas');
    roughCanvas.width = w;
    roughCanvas.height = h;
    var rCtx = roughCanvas.getContext('2d');

    var roughGrad = rCtx.createLinearGradient(0, 0, 0, h);
    roughGrad.addColorStop(0.0, 'rgb(218, 218, 218)');  // ~0.85 dry upper curb
    roughGrad.addColorStop(0.42, 'rgb(198, 198, 198)'); // ~0.78 mid concrete
    roughGrad.addColorStop(0.60, 'rgb(122, 122, 122)'); // ~0.48 damp splash transition
    roughGrad.addColorStop(0.74, 'rgb(34, 34, 34)');    // ~0.13 wet glossy waterline!
    roughGrad.addColorStop(1.0, 'rgb(22, 22, 22)');     // ~0.09 submerged slick concrete
    rCtx.fillStyle = roughGrad;
    rCtx.fillRect(0, 0, w, h);

    // Subtle damp vertical runoff streaks & glossy patches
    for (var r = 0; r < 42; r++) {
      var rx = Math.random() * w;
      var rw = 6 + Math.random() * 18;
      var rg = rCtx.createLinearGradient(0, h * 0.25, 0, h * 0.85);
      rg.addColorStop(0, 'rgba(30, 30, 30, 0.0)');
      rg.addColorStop(0.5, 'rgba(26, 26, 26, 0.26)');
      rg.addColorStop(1, 'rgba(18, 18, 18, 0.0)');
      rCtx.fillStyle = rg;
      rCtx.fillRect(rx, h * 0.25, rw, h * 0.6);
    }

    // Fine roughness micro-variation
    for (var k = 0; k < 2200; k++) {
      var kx = Math.random() * w;
      var ky = Math.random() * h;
      var v = ky > h * 0.72 ? (18 + Math.floor(Math.random() * 24)) : (150 + Math.floor(Math.random() * 85));
      rCtx.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.22)';
      rCtx.fillRect(kx, ky, 2, 2);
    }

    // 3. Bump map for subtle concrete revetment relief
    var bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = w;
    bumpCanvas.height = h;
    var bCtx = bumpCanvas.getContext('2d');
    bCtx.fillStyle = 'rgb(128,128,128)';
    bCtx.fillRect(0, 0, w, h);

    bCtx.fillStyle = 'rgb(75,75,75)';
    for (var bx = 0; bx < w; bx += 64) {
      bCtx.fillRect(bx, 0, 2, h);
    }
    for (var by = 0; by < tierYs.length; by++) {
      bCtx.fillRect(0, tierYs[by], w, 3);
    }
    for (var m = 0; m < 2400; m++) {
      var bv = 105 + Math.floor(Math.random() * 46);
      bCtx.fillStyle = 'rgb(' + bv + ',' + bv + ',' + bv + ')';
      bCtx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }

    var map = new THREE.CanvasTexture(colorCanvas);
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.ClampToEdgeWrapping;
    map.repeat.set(34, 1);
    map.anisotropy = 4;

    var roughnessMap = new THREE.CanvasTexture(roughCanvas);
    roughnessMap.wrapS = THREE.RepeatWrapping;
    roughnessMap.wrapT = THREE.ClampToEdgeWrapping;
    roughnessMap.repeat.set(34, 1);

    var bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.ClampToEdgeWrapping;
    bumpMap.repeat.set(34, 1);

    return { map: map, roughnessMap: roughnessMap, bumpMap: bumpMap };
  }

  /* ------------------------------------------------------------------------
     Build Sloped Wet Glossy Concrete Embankment
     Descends from promenade curb (X = 8.8, Y = 0.25) -> river bed (X = 11.4, Y = -1.85),
     intersecting the Tonle Sap water plane (Y = -1.55) cleanly at X = 11.03.
  ------------------------------------------------------------------------ */
  function buildWetEmbankment() {
    var zStart = 55.0;
    var zEnd = -255.0;
    var zSegments = 48;

    // Cross-section profile points (x, y, uvV) from top promenade edge down into river
    var profile = [
      { x: 8.80, y: 0.25, v: 1.00 },  // Promenade right curb top edge
      { x: 9.08, y: 0.22, v: 0.94 },  // Coping lip outer bevel
      { x: 9.22, y: 0.04, v: 0.86 },  // Short vertical drop under lip
      { x: 10.28, y: -0.90, v: 0.44 }, // Upper-mid concrete revetment slope
      { x: 11.03, y: -1.55, v: 0.16 }, // Exact Tonle Sap waterline intersection
      { x: 11.40, y: -1.85, v: 0.00 }  // Submerged wet concrete foot
    ];

    var pCount = profile.length;
    var vertCount = (zSegments + 1) * pCount;
    var positions = new Float32Array(vertCount * 3);
    var uvs = new Float32Array(vertCount * 2);
    var indices = [];

    for (var iz = 0; iz <= zSegments; iz++) {
      var tz = iz / zSegments;
      var z = zStart + (zEnd - zStart) * tz;
      for (var ip = 0; ip < pCount; ip++) {
        var idx = iz * pCount + ip;
        positions[idx * 3] = profile[ip].x;
        positions[idx * 3 + 1] = profile[ip].y;
        positions[idx * 3 + 2] = z;

        uvs[idx * 2] = tz;
        uvs[idx * 2 + 1] = profile[ip].v;
      }
    }

    for (var jz = 0; jz < zSegments; jz++) {
      for (var jp = 0; jp < pCount - 1; jp++) {
        var a = jz * pCount + jp;
        var b = (jz + 1) * pCount + jp;
        var c = (jz + 1) * pCount + (jp + 1);
        var d = jz * pCount + (jp + 1);
        // Outward-facing (+X / +Y) winding toward river and camera
        indices.push(a, d, b);
        indices.push(b, d, c);
      }
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    var pbr = createEmbankmentPBRMaps();
    var mat = new THREE.MeshStandardMaterial({
      map: pbr.map,
      roughnessMap: pbr.roughnessMap,
      bumpMap: pbr.bumpMap,
      bumpScale: 0.04,
      roughness: 1.0, // Driven by roughnessMap: 0.85 dry top -> 0.10 glossy wet waterline
      metalness: 0.16,
      envMapIntensity: 1.45
    });

    var mesh = new THREE.Mesh(geo, mat);
    mesh.name = 'TonleSapWetEmbankment';
    return { mesh: mesh, maps: pbr };
  }

  /* ------------------------------------------------------------------------
     Build Sculpted Phnom Penh Wooden Night Cruise Boat
     Traditional Tonle Sap double-deck wooden riverboat silhouette:
       - Lofted curved teak hull with upturned Khmer prow
       - Lower cabin + glowing warm amber windows
       - Upper open-air dining deck, slender stanchions & curved canopy roof
       - Catenary strings of warm amber fairy lights (high HDR radiance for bloom)
     Draw calls per boat: 3 (hull/canopy, glowing windows, fairy-light Points)
  ------------------------------------------------------------------------ */
  function createSculptedHullGeometry(length, beam, depth) {
    // Stations from stern (-0.5) to bow (+0.5):
    // [zNorm, halfWidthFactor, keelY, gunwaleY, chineWidthFactor]
    var stations = [
      [-0.50, 0.56, 0.06, 0.92, 0.42],  // Stern transom
      [-0.36, 0.88, -0.10, 0.96, 0.72], // Aft quarter
      [-0.14, 1.00, -0.14, 0.98, 0.86], // Midship aft
      [ 0.10, 0.98, -0.12, 1.00, 0.84], // Midship forward
      [ 0.30, 0.74, -0.02, 1.08, 0.56], // Bow flare
      [ 0.43, 0.34,  0.18, 1.24, 0.22], // Upturned Khmer prow taper
      [ 0.50, 0.04,  0.46, 1.42, 0.02]  // Prow tip
    ];

    // 7 cross-section points around each station (port gunwale -> keel -> starboard gunwale)
    var ringSize = 7;
    var rings = [];
    for (var s = 0; s < stations.length; s++) {
      var st = stations[s];
      var z = st[0] * length;
      var hw = st[1] * (beam * 0.5);
      var cw = st[4] * (beam * 0.5);
      var ky = st[2] * depth;
      var gy = st[3] * depth;
      var midY = ky + (gy - ky) * 0.32;

      rings.push([
        new THREE.Vector3(-hw * 0.92, gy, z),   // 0: Port deck inner gunwale
        new THREE.Vector3(-hw,        gy, z),   // 1: Port outer gunwale
        new THREE.Vector3(-cw,        midY, z), // 2: Port bilge chine
        new THREE.Vector3( 0,         ky, z),   // 3: Keel center
        new THREE.Vector3( cw,        midY, z), // 4: Starboard bilge chine
        new THREE.Vector3( hw,        gy, z),   // 5: Starboard outer gunwale
        new THREE.Vector3( hw * 0.92, gy, z)    // 6: Starboard deck inner gunwale
      ]);
    }

    var verts = [];
    function pushTri(a, b, c) {
      verts.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    }

    // Outer & deck-edge hull loft (outward-facing CCW winding)
    for (var i = 0; i < rings.length - 1; i++) {
      var r0 = rings[i];
      var r1 = rings[i + 1];
      for (var k = 0; k < ringSize - 1; k++) {
        pushTri(r0[k], r1[k + 1], r1[k]);
        pushTri(r0[k], r0[k + 1], r1[k + 1]);
      }
      // Main wooden deck floor (+Y upward normal connecting port 0 to starboard 6)
      pushTri(r0[0], r1[6], r0[6]);
      pushTri(r0[0], r1[0], r1[6]);
    }

    // Close stern transom cap
    var stern = rings[0];
    var sternCenter = new THREE.Vector3(0, (stern[1].y + stern[3].y) * 0.5, stern[0].z);
    for (var t = 1; t < 5; t++) {
      pushTri(sternCenter, stern[t + 1], stern[t]);
    }
    pushTri(sternCenter, stern[1], stern[5]);

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.computeVertexNormals();
    return geo;
  }

  function buildCruiseBoat(config, sharedUniforms, sharedMats) {
    var boatGroup = new THREE.Group();
    boatGroup.name = 'TonleSapCruiseBoat_' + config.id;

    var L = config.length;
    var W = config.beam;
    var D = 1.12;

    var woodParts = [];
    var windowParts = [];

    function addTranslated(targetArr, geo, x, y, z, rx, ry, rz) {
      if (rx) geo.rotateX(rx);
      if (ry) geo.rotateY(ry);
      if (rz) geo.rotateZ(rz);
      geo.translate(x, y, z);
      targetArr.push(geo);
    }

    // 1. Sculpted teak hull
    woodParts.push(createSculptedHullGeometry(L, W, D));

    // 2. Lower cabin superstructure (midship)
    var cabLen = L * 0.54;
    var cabW = W * 0.72;
    var cabH = 1.24;
    var cabZ = -L * 0.04;
    addTranslated(woodParts, new THREE.BoxGeometry(cabW, cabH, cabLen), 0, D + cabH * 0.5 - 0.06, cabZ);

    // Forward wheelhouse / bridge cabin
    var helmLen = L * 0.14;
    var helmW = W * 0.52;
    addTranslated(woodParts, new THREE.BoxGeometry(helmW, 0.96, helmLen), 0, D + 0.44, cabZ + cabLen * 0.5 + helmLen * 0.42);

    // Upper open-air dining deck floor overhanging cabin slightly
    var upperDeckY = D + cabH - 0.02;
    var upperLen = L * 0.64;
    var upperW = W * 0.84;
    addTranslated(woodParts, new THREE.BoxGeometry(upperW, 0.12, upperLen), 0, upperDeckY, cabZ - 0.15);

    // Upper deck perimeter wooden railings (port, starboard, stern, bow)
    var railY = upperDeckY + 0.52;
    addTranslated(woodParts, new THREE.BoxGeometry(0.07, 0.07, upperLen), -upperW * 0.48, railY, cabZ - 0.15);
    addTranslated(woodParts, new THREE.BoxGeometry(0.07, 0.07, upperLen),  upperW * 0.48, railY, cabZ - 0.15);
    addTranslated(woodParts, new THREE.BoxGeometry(upperW * 0.96, 0.07, 0.07), 0, railY, cabZ - 0.15 - upperLen * 0.5);
    addTranslated(woodParts, new THREE.BoxGeometry(upperW * 0.96, 0.07, 0.07), 0, railY, cabZ - 0.15 + upperLen * 0.5);

    // Slender canopy stanchion posts (5 per side)
    var canopyH = 1.48;
    var canopyY = upperDeckY + canopyH;
    var postCount = 5;
    for (var p = 0; p < postCount; p++) {
      var pz = (cabZ - 0.15) + ((p / (postCount - 1)) - 0.5) * (upperLen * 0.92);
      addTranslated(woodParts, new THREE.CylinderGeometry(0.036, 0.042, canopyH, 5), -upperW * 0.46, upperDeckY + canopyH * 0.5, pz);
      addTranslated(woodParts, new THREE.CylinderGeometry(0.036, 0.042, canopyH, 5),  upperW * 0.46, upperDeckY + canopyH * 0.5, pz);
    }

    // Gently arched traditional wooden canopy roof (2 angled eaves + ridge crest)
    var roofLen = upperLen * 1.06;
    var roofHalfW = upperW * 0.56;
    addTranslated(woodParts, new THREE.BoxGeometry(roofHalfW, 0.09, roofLen), -roofHalfW * 0.47, canopyY + 0.14, cabZ - 0.15, 0, 0,  0.19);
    addTranslated(woodParts, new THREE.BoxGeometry(roofHalfW, 0.09, roofLen),  roofHalfW * 0.47, canopyY + 0.14, cabZ - 0.15, 0, 0, -0.19);
    addTranslated(woodParts, new THREE.BoxGeometry(0.18, 0.14, roofLen * 1.04), 0, canopyY + 0.28, cabZ - 0.15);

    // Small bow flag mast & decorative prow post
    addTranslated(woodParts, new THREE.CylinderGeometry(0.025, 0.045, 1.55, 5), 0, D + 0.85, L * 0.42, 0.18, 0, 0);

    // Merge all dark-wood hull & canopy silhouette parts into 1 draw call
    var hullGeo = mergeGeometries(woodParts, false);
    var hullMesh = new THREE.Mesh(hullGeo, sharedMats.hullMat);
    boatGroup.add(hullMesh);

    // 3. Warm Glowing Cabin Windows & Upper Deck Lantern Bar (1 draw call)
    var winCount = 5;
    var winSpan = cabLen * 0.84;
    var winW = (winSpan / winCount) * 0.68;
    var winH = 0.52;
    var winY = D + cabH * 0.52;

    for (var w = 0; w < winCount; w++) {
      var wz = cabZ + ((w + 0.5) / winCount - 0.5) * winSpan;
      // Port & starboard cabin windows
      addTranslated(windowParts, new THREE.BoxGeometry(0.05, winH, winW), -cabW * 0.5 - 0.015, winY, wz);
      addTranslated(windowParts, new THREE.BoxGeometry(0.05, winH, winW),  cabW * 0.5 + 0.015, winY, wz);
    }

    // Glowing bow helm windshield & stern cabin window
    addTranslated(windowParts, new THREE.BoxGeometry(helmW * 0.72, 0.36, 0.05), 0, D + 0.62, cabZ + cabLen * 0.5 + helmLen * 0.92 + 0.015);
    addTranslated(windowParts, new THREE.BoxGeometry(cabW * 0.62, 0.44, 0.05), 0, winY, cabZ - cabLen * 0.5 - 0.015);

    // Warm interior ceiling strip under upper canopy (gives authentic Phnom Penh dinner-boat glow!)
    addTranslated(windowParts, new THREE.BoxGeometry(upperW * 0.22, 0.07, upperLen * 0.78), 0, canopyY + 0.06, cabZ - 0.15);

    var winGeo = mergeGeometries(windowParts, false);
    var winMesh = new THREE.Mesh(winGeo, sharedMats.windowMat);
    boatGroup.add(winMesh);

    // 4. Tiny Strings of Warm Amber Fairy Lights (draped in catenary curves — 1 draw call!)
    var fairyPts = [];
    var fairyCols = [];
    var fairySizes = [];
    var fairyPhases = [];

    var cChampagne = new THREE.Color(0xFFF1C9);
    var cGold = new THREE.Color(0xF6C768);
    var cAmber = new THREE.Color(0xE88F32);
    var cBowWarm = new THREE.Color(0xFFE6A3);

    function addFairyBulb(x, y, z, color, size) {
      fairyPts.push(x, y, z);
      fairyCols.push(color.r, color.g, color.b);
      fairySizes.push(size);
      fairyPhases.push(Math.random() * Math.PI * 2);
    }

    // Port & Starboard canopy eave catenary garlands (4 spans per side, 4 bulbs per span)
    var eaveX = roofHalfW * 0.92;
    var zMin = (cabZ - 0.15) - upperLen * 0.48;
    var zMax = (cabZ - 0.15) + upperLen * 0.48;
    var spans = 4;
    var bulbsPerSpan = 4;

    for (var side = -1; side <= 1; side += 2) {
      for (var sp = 0; sp < spans; sp++) {
        var za = zMin + (sp / spans) * (zMax - zMin);
        var zb = zMin + ((sp + 1) / spans) * (zMax - zMin);
        for (var b = 0; b < bulbsPerSpan; b++) {
          var t = b / bulbsPerSpan;
          var bz = za + (zb - za) * t;
          var sag = Math.sin(t * Math.PI) * 0.22;
          var colPick = (sp + b) % 3 === 0 ? cChampagne : ((sp + b) % 3 === 1 ? cGold : cAmber);
          addFairyBulb(side * eaveX, canopyY - 0.02 - sag, bz, colPick, 1.05 + ((b % 2) * 0.25));
        }
      }
      // End post bulb
      addFairyBulb(side * eaveX, canopyY - 0.02, zMax, cChampagne, 1.15);
    }

    // Draped festoon line from forward canopy roof down to the upturned bow masthead
    for (var fb = 1; fb <= 5; fb++) {
      var ft = fb / 6;
      var fz = zMax + (L * 0.43 - zMax) * ft;
      var fy = (canopyY + 0.12) * (1.0 - ft) + (D + 1.52) * ft - Math.sin(ft * Math.PI) * 0.28;
      addFairyBulb(0, fy, fz, fb % 2 === 0 ? cChampagne : cGold, 1.12);
    }

    // Stern overhang garland + warm bow lantern
    for (var sb = 0; sb < 5; sb++) {
      var st2 = sb / 4;
      var sx = (st2 - 0.5) * upperW * 0.92;
      var sy = canopyY - 0.05 - Math.sin(st2 * Math.PI) * 0.20;
      addFairyBulb(sx, sy, zMin, sb % 2 === 0 ? cGold : cAmber, 1.0);
    }
    // Bright bow masthead beacon lantern
    addFairyBulb(0, D + 1.62, L * 0.44, cBowWarm, 1.55);

    var fairyGeo = new THREE.BufferGeometry();
    fairyGeo.setAttribute('position', new THREE.Float32BufferAttribute(fairyPts, 3));
    fairyGeo.setAttribute('aColor', new THREE.Float32BufferAttribute(fairyCols, 3));
    fairyGeo.setAttribute('aSize', new THREE.Float32BufferAttribute(fairySizes, 1));
    fairyGeo.setAttribute('aPhase', new THREE.Float32BufferAttribute(fairyPhases, 1));

    var fairyPoints = new THREE.Points(fairyGeo, sharedMats.fairyMat);
    boatGroup.add(fairyPoints);

    boatGroup.scale.setScalar(config.scale);
    boatGroup.position.set(config.x, -1.55, config.z);
    boatGroup.rotation.y = config.dir > 0 ? 0 : Math.PI;

    return {
      id: config.id,
      mesh: boatGroup,
      x: config.x,
      z: config.z,
      dir: config.dir,
      speed: config.speed,
      phase: config.phase,
      scale: config.scale
    };
  }

  /* ------------------------------------------------------------------------
     MAIN BUILDER: PPRealism.buildTonleSapRiver(scene, sharedUniforms, textures)
  ------------------------------------------------------------------------ */
  PPRealism.buildTonleSapRiver = function buildTonleSapRiver(scene, sharedUniforms, textures) {
    var su = sharedUniforms || {};

    // Ensure every expected uniform exists cleanly even if called standalone
    var uTime = su.uTime || { value: 0 };
    var uFlashIntensity = su.uFlashIntensity || { value: 0 };
    var uFlashColor = su.uFlashColor || { value: new THREE.Color(0xF6D78E) };
    var uFlashPos = su.uFlashPos || { value: new THREE.Vector3(0, 34, -44) };
    var uFormationGlow = su.uFormationGlow || { value: 0 };
    var uFormationColor = su.uFormationColor || { value: new THREE.Color(0xF6D78E) };
    var uFormationPos = su.uFormationPos || { value: new THREE.Vector3(-1.5, 36.5, -42.0) };
    var uFogColor = su.uFogColor || { value: new THREE.Color(0x0E172A) };
    var uFogDensity = su.uFogDensity || { value: 0.0041 };

    // Live cruise boat position uniforms (attached to sharedUniforms too for external visibility)
    var uBoatPos0 = su.uBoatPos0 || { value: new THREE.Vector3(28.0, -1.55, -20.0) };
    var uBoatPos1 = su.uBoatPos1 || { value: new THREE.Vector3(43.0, -1.55, -94.0) };
    var uBoatPos2 = su.uBoatPos2 || { value: new THREE.Vector3(58.0, -1.55, -86.0) };
    if (sharedUniforms) {
      sharedUniforms.uBoatPos0 = uBoatPos0;
      sharedUniforms.uBoatPos1 = uBoatPos1;
      sharedUniforms.uBoatPos2 = uBoatPos2;
    }

    var group = new THREE.Group();
    group.name = 'TonleSapRiverSystem';

    /* ----------------------------------------------------------------------
       1. Photorealistic Tonle Sap River Shader (X: +9.2..+245, Z: +55..-320, Y = -1.55)
    ---------------------------------------------------------------------- */
    var riverWidth = 245.0 - 9.2;   // 235.8
    var riverLength = 55.0 - (-320.0); // 375.0
    var riverCenterX = (9.2 + 245.0) * 0.5;   // 127.1
    var riverCenterZ = (55.0 + (-320.0)) * 0.5; // -132.5

    var riverGeo = new THREE.PlaneGeometry(riverWidth, riverLength, 8, 12);
    var riverUniforms = {
      uTime: uTime,
      uFlashIntensity: uFlashIntensity,
      uFlashColor: uFlashColor,
      uFlashPos: uFlashPos,
      uFormationGlow: uFormationGlow,
      uFormationColor: uFormationColor,
      uFormationPos: uFormationPos,
      uFogColor: uFogColor,
      uFogDensity: uFogDensity,
      uBoatPos0: uBoatPos0,
      uBoatPos1: uBoatPos1,
      uBoatPos2: uBoatPos2
    };

    var riverMat = new THREE.ShaderMaterial({
      uniforms: riverUniforms,
      vertexShader: [
        'varying vec3 vWorldPos;',
        'varying float vFogDepth;',
        'void main() {',
        '  vec4 wp = modelMatrix * vec4(position, 1.0);',
        '  vWorldPos = wp.xyz;',
        '  vec4 mv = viewMatrix * wp;',
        '  vFogDepth = -mv.z;',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform float uTime;',
        'uniform float uFlashIntensity;',
        'uniform vec3 uFlashColor;',
        'uniform vec3 uFlashPos;',
        'uniform float uFormationGlow;',
        'uniform vec3 uFormationColor;',
        'uniform vec3 uFormationPos;',
        'uniform vec3 uFogColor;',
        'uniform float uFogDensity;',
        'uniform vec3 uBoatPos0;',
        'uniform vec3 uBoatPos1;',
        'uniform vec3 uBoatPos2;',
        '',
        'varying vec3 vWorldPos;',
        'varying float vFogDepth;',
        '',
        '// Analytical directional wave partial derivatives (dH/dx, dH/dz)',
        '// Slightly sharpened trochoidal harmonic adds crisp water-crest glints',
        'vec2 waveGrad(vec2 p, vec2 dir, float freq, float speed, float amp, float t) {',
        '  float phase = dot(p, dir) * freq + t * speed;',
        '  float deriv = amp * freq * (cos(phase) + 0.34 * cos(phase * 2.0));',
        '  return dir * deriv;',
        '}',
        '',
        '// 3-Octave analytical wave normal perturbation with distance anti-aliasing',
        'vec3 computeWaveNormal(vec2 xz, float t, float dist) {',
        '  // Gentle organic domain warp breaks up long-range wave periodicity',
        '  vec2 pw = xz + vec2(',
        '    sin(xz.y * 0.12 + t * 0.24) * 1.45,',
        '    cos(xz.x * 0.14 - t * 0.20) * 1.35',
        '  );',
        '',
        '  // Distance attenuation prevents far-horizon high-frequency aliasing',
        '  float oct2Fade = 1.0 / (1.0 + dist * 0.0085);',
        '  float oct3Fade = 1.0 / (1.0 + dist * 0.024);',
        '',
        '  vec2 grad = vec2(0.0);',
        '  // Octave 1: Primary Tonle Sap river swells',
        '  grad += waveGrad(pw, vec2( 0.267, 0.964), 0.66, -0.82, 0.088, t);',
        '  grad += waveGrad(pw, vec2(-0.415, 0.910), 0.94, -1.04, 0.064, t);',
        '',
        '  // Octave 2: Cross-breeze wind chop (slices vertical light columns into bars)',
        '  grad += waveGrad(pw, vec2( 0.548, 0.836), 2.18,  1.62, 0.038 * oct2Fade, t);',
        '  grad += waveGrad(pw, vec2(-0.635, 0.772), 2.86, -1.94, 0.030 * oct2Fade, t);',
        '',
        '  // Octave 3: Fine shimmering surface ripples (sparkling champagne/gold glints)',
        '  grad += waveGrad(pw, vec2( 0.218, 0.976), 5.55,  2.75, 0.015 * oct3Fade, t);',
        '  grad += waveGrad(pw, vec2(-0.782, 0.623), 7.35, -3.25, 0.011 * oct3Fade, t);',
        '',
        '  return normalize(vec3(-grad.x, 1.0, -grad.y));',
        '}',
        '',
        '// Dynamic overhead firework / 3D formation reflection column across Tonle Sap ripples',
        'vec3 overheadReflection(vec3 srcPos, vec3 srcColor, float strength, vec3 wp, vec3 N, vec3 V, float F) {',
        '  if (strength <= 0.002) return vec3(0.0);',
        '',
        '  // Project center-sky bursts smoothly onto the visible Tonle Sap corridor while',
        '  // tracking river-side bursts at their exact X coordinate',
        '  float reflX = mix(max(19.5, srcPos.x + 24.5), srcPos.x, smoothstep(6.0, 34.0, srcPos.x));',
        '  vec3 effSrc = vec3(reflX, max(16.0, srcPos.y), srcPos.z);',
        '',
        '  // 1. Physically based 3D wave-normal specular glitter (Cox-Munk half-vector)',
        '  vec3 L = normalize(effSrc - wp);',
        '  vec3 H = normalize(L + V);',
        '  float NdotH = max(dot(N, H), 0.0);',
        '  float sharpGlint = pow(NdotH, 68.0);',
        '  float midSpec    = pow(NdotH, 16.0);',
        '  float wideSheen  = pow(NdotH, 4.5);',
        '',
        '  // 2. Perspective-aligned broken vertical reflection column toward viewer',
        '  vec2 toSrc = effSrc.xz - cameraPosition.xz;',
        '  float srcDist = max(1.0, length(toSrc));',
        '  vec2 dir = toSrc / srcDist;',
        '  vec2 perp = vec2(-dir.y, dir.x);',
        '  vec2 rel = wp.xz - cameraPosition.xz;',
        '  float along = dot(rel, dir);',
        '  float across = dot(rel, perp);',
        '',
        '  // Analytical wave normal breaks and dances the vertical column sideways & along Z',
        '  float acrossPert = across + dot(N.xz, perp) * (10.5 + max(0.0, along) * 0.13);',
        '  float colWidth = 5.2 + max(0.0, along) * 0.088;',
        '  float colEnv = exp(-(acrossPert * acrossPert) / (colWidth * colWidth));',
        '  colEnv *= smoothstep(4.0, 18.0, along) * exp(-max(0.0, along - 96.0) * 0.015);',
        '',
        '  float waveSlope = dot(N.xz, dir) * 1.18 + N.z * 0.42;',
        '  float brokenBar = pow(smoothstep(-0.07, 0.22, waveSlope), 1.45);',
        '  float hotCrest  = pow(smoothstep(0.06, 0.24, waveSlope), 2.35);',
        '',
        '  vec3 hotCore = mix(srcColor, vec3(1.0, 0.96, 0.86), 0.56);',
        '  vec3 refl = srcColor * (midSpec * 0.92 + wideSheen * 0.24 + colEnv * (0.26 + 1.18 * brokenBar));',
        '  refl += hotCore * (sharpGlint * 1.55 + colEnv * hotCrest * 1.38);',
        '',
        '  return refl * strength * (0.48 + 0.52 * F);',
        '}',
        '',
        '// Live moving reflection trail & warm hull bounce for each Tonle Sap night cruise boat',
        'vec3 cruiseBoatReflection(vec3 boatPos, vec3 wp, vec3 N, vec3 V, float F, float t) {',
        '  vec2 d = wp.xz - boatPos.xz;',
        '  // Close-range warm cabin & gunwale pool right beneath the boat',
        '  float hullPool = exp(-(d.x * d.x) / 20.0 - (d.y * d.y) / 70.0);',
        '',
        '  // Perspective sightline from viewer through the moving boat',
        '  vec2 camToBoat = boatPos.xz - cameraPosition.xz;',
        '  float boatDist = max(1.0, length(camToBoat));',
        '  vec2 dir = camToBoat / boatDist;',
        '  vec2 perp = vec2(-dir.y, dir.x);',
        '',
        '  float along = dot(d, dir);',
        '  float across = dot(d, perp);',
        '',
        '  // Reflection stretches long toward the viewer (along < 0) and shorter behind (along > 0)',
        '  float lenFalloff = along < 0.0 ? exp(along * 0.052) : exp(-along * 0.22);',
        '  float aPert = across + dot(N.xz, perp) * (5.2 + abs(along) * 0.13);',
        '  float widthSq = 22.0 + abs(along) * 0.42;',
        '  float colMask = exp(-(aPert * aPert) / widthSq) * lenFalloff;',
        '',
        '  // 3D specular glint from the boat canopy fairy lights & glowing windows',
        '  vec3 lightPos = vec3(boatPos.x, boatPos.y + 1.95, boatPos.z);',
        '  vec3 L = normalize(lightPos - wp);',
        '  vec3 H = normalize(L + V);',
        '  float spec = pow(max(dot(N, H), 0.0), 30.0);',
        '',
        '  float barBreak = pow(smoothstep(-0.06, 0.21, dot(N.xz, dir) * 1.28 + N.z * 0.42), 1.35);',
        '  float fairySpark = pow(smoothstep(0.08, 0.24, dot(N.xz, dir) * 1.35), 2.2);',
        '  float twinkle = 0.88 + 0.12 * sin(t * 5.4 + boatPos.x * 0.65 + along * 0.75);',
        '',
        '  vec3 cabinAmber = vec3(0.98, 0.56, 0.18);',
        '  vec3 fairyGold  = vec3(1.32, 0.98, 0.54);',
        '',
        '  vec3 col = cabinAmber * (hullPool * 0.50 + colMask * (0.28 + 1.02 * barBreak));',
        '  col += fairyGold * (colMask * (spec * 1.75 + fairySpark * 0.82) + hullPool * barBreak * 0.34) * twinkle;',
        '',
        '  // Delicate dark-silver wake shimmer trailing behind the boat',
        '  float wakeMask = exp(-(d.x * d.x) / (4.5 + abs(d.y) * 0.28)) * smoothstep(5.0, 14.0, abs(d.y)) * exp(-abs(d.y) * 0.065);',
        '  col += vec3(0.10, 0.14, 0.22) * wakeMask * smoothstep(0.04, 0.22, abs(N.x) + abs(N.z)) * 0.45;',
        '',
        '  return col * (0.55 + 0.45 * F);',
        '}',
        '',
        'void main() {',
        '  vec3 wp = vWorldPos;',
        '  vec3 V = normalize(cameraPosition - wp);',
        '  float dist = length(cameraPosition - wp);',
        '',
        '  // 3-Octave analytical wave normal',
        '  vec3 N = computeWaveNormal(wp.xz, uTime, dist);',
        '',
        '  // Grazing-angle Fresnel mirror reflection (Pillar D formula)',
        '  float fresnel = clamp(pow(clamp(1.0 - max(dot(N, V), 0.0), 0.0, 1.0), 4.0), 0.0, 1.0);',
        '  float F = 0.04 + 0.96 * fresnel;',
        '  vec3 R = reflect(-V, N);',
        '',
        '  // Reflected midnight Chaktomuk sky & warm golden Phnom Penh horizon wash',
        '  float ry = clamp(R.y, 0.0, 1.0);',
        '  vec3 horizonSky = vec3(0.066, 0.108, 0.202);',
        '  vec3 midSky     = vec3(0.032, 0.056, 0.112);',
        '  vec3 zenithSky  = vec3(0.018, 0.032, 0.066);',
        '  vec3 skyRefl = mix(horizonSky, midSky, smoothstep(0.0, 0.22, ry));',
        '  skyRefl = mix(skyRefl, zenithSky, smoothstep(0.20, 0.62, ry));',
        '',
        '  // Warm golden city horizon wash reflected at shallow angles',
        '  float horizonBand = pow(1.0 - ry, 5.8);',
        '  skyRefl += vec3(0.36, 0.23, 0.11) * horizonBand * 0.44;',
        '',
        '  // Soft warm amber reflection of the illuminated Royal Palace glow on the left sky',
        '  vec3 palaceSkyDir = normalize(vec3(-0.32, 0.11, -0.94));',
        '  float palaceSky = pow(max(dot(normalize(R), palaceSkyDir), 0.0), 4.5) * smoothstep(0.42, 0.0, ry);',
        '  skyRefl += vec3(0.78, 0.50, 0.18) * palaceSky * 0.20;',
        '',
        '  // Ambient sky-mirror lift during overhead firework flashes',
        '  skyRefl += uFlashColor * uFlashIntensity * (0.16 + 0.28 * pow(1.0 - ry, 2.2));',
        '',
        '  vec3 deepWater = vec3(0.024, 0.044, 0.082);',
        '  vec3 col = mix(deepWater, skyRefl, F);',
        '',
        '  // Subtle dark contact AO & gentle lapping sheen right along wet concrete waterline (X ≈ 11.03)',
        '  float bankDist = max(0.0, wp.x - 11.0);',
        '  col *= mix(0.68, 1.0, smoothstep(0.0, 2.4, bankDist));',
        '  float lapSheen = exp(-bankDist * 2.2) * smoothstep(0.04, 0.24, abs(N.x) + abs(N.z));',
        '  col += vec3(0.24, 0.17, 0.10) * lapSheen * 0.36;',
        '',
        '  // ------------------------------------------------------------------------',
        '  // (a) Promenade Khmer Streetlamps & Embankment Warm Amber Reflections',
        '  //     Aligned to lamp Z lattice: Z = 8, -6, -20, ..., -174 (step -14)',
        '  // ------------------------------------------------------------------------',
        '  float lampShore = exp(-max(0.0, wp.x - 10.6) * 0.088);',
        '  if (lampShore > 0.01 && wp.z < 24.0 && wp.z > -192.0) {',
        '    float fIdx = (8.0 - wp.z) / 14.0;',
        '    float i0 = clamp(floor(fIdx), 0.0, 13.0);',
        '    float i1 = clamp(i0 + 1.0, 0.0, 13.0);',
        '    float z0 = 8.0 - i0 * 14.0;',
        '    float z1 = 8.0 - i1 * 14.0;',
        '',
        '    float dz0 = (wp.z - z0) + N.z * 4.4;',
        '    float dz1 = (wp.z - z1) + N.z * 4.4;',
        '    float col0 = exp(-(dz0 * dz0) * 0.095);',
        '    float col1 = exp(-(dz1 * dz1) * 0.095);',
        '    float lampCols = clamp(col0 + col1, 0.0, 1.15);',
        '',
        '    float waveBreak = pow(smoothstep(-0.06, 0.23, N.z * 1.18 - N.x * 0.82), 1.35);',
        '    float hotAmber  = pow(smoothstep(0.06, 0.25, N.z * 1.25 - N.x * 0.75), 2.3);',
        '',
        '    vec3 warmAmber = vec3(0.92, 0.52, 0.16);',
        '    vec3 goldGlint = vec3(1.25, 0.92, 0.48);',
        '    col += warmAmber * lampShore * lampCols * (0.20 + 0.88 * waveBreak);',
        '    col += goldGlint * lampShore * lampCols * hotAmber * 0.95;',
        '',
        '    // Soft continuous promenade embankment spill near the wet bank',
        '    float bankGlow = exp(-max(0.0, wp.x - 10.6) * 0.26) * (0.55 + 0.45 * lampCols);',
        '    col += vec3(0.55, 0.32, 0.11) * bankGlow * (0.22 + 0.32 * waveBreak);',
        '  }',
        '',
        '  // ------------------------------------------------------------------------',
        '  // (b) Subtle Reflected Glint from Cambodian Flagpoles & Gold Finials',
        '  //     Aligned to flagpole Z lattice: X = 8.8, Z = -2, -14.2, ..., -148.4',
        '  // ------------------------------------------------------------------------',
        '  float flagShore = exp(-max(0.0, wp.x - 10.5) * 0.165);',
        '  if (flagShore > 0.015 && wp.z < 6.0 && wp.z > -158.0) {',
        '    float flagIdx = clamp(floor((-2.0 - wp.z) / 12.2 + 0.5), 0.0, 12.0);',
        '    float flagZ = -2.0 - flagIdx * 12.2;',
        '    float dzF = (wp.z - flagZ) + N.z * 2.8;',
        '    float poleLine = exp(-(dzF * dzF) * 0.48);',
        '',
        '    float finialGlint = pow(smoothstep(0.04, 0.24, N.z * 1.35 - N.x * 1.05), 2.2);',
        '    float flashBoost = 0.48 + uFlashIntensity * 0.95;',
        '    col += vec3(1.15, 0.92, 0.52) * flagShore * poleLine * finialGlint * 0.58 * flashBoost;',
        '',
        '    // Whisper-soft crimson & royal-blue Cambodian flag bounce right near shore',
        '    float nearBank = exp(-max(0.0, wp.x - 10.5) * 0.32);',
        '    float clothWave = smoothstep(-0.04, 0.20, N.z * 1.1 - N.x * 0.5);',
        '    vec3 flagTint = mix(vec3(0.42, 0.08, 0.12), vec3(0.10, 0.20, 0.46), 0.38);',
        '    col += flagTint * nearBank * poleLine * clothWave * (0.24 + uFlashIntensity * 0.38);',
        '  }',
        '',
        '  // ------------------------------------------------------------------------',
        '  // (c) Distant Chroy Changvar Shoreline Lights & Cambodia-Japan Friendship',
        '  //     Bridge (Z ≈ -165) Shimmering Across Northern Horizon Water',
        '  // ------------------------------------------------------------------------',
        '  if (R.z < -0.015 && wp.z > -168.0) {',
        '    float tB = (-165.0 - wp.z) / R.z;',
        '    if (tB > 0.0 && tB < 260.0) {',
        '      float bX = wp.x + R.x * tB;',
        '      float bY = wp.y + R.y * tB;',
      '      float bridgeSpan = smoothstep(20.0, 28.0, bX) * smoothstep(184.0, 172.0, bX);',
      '      if (bridgeSpan > 0.005) {',
      '        // Illuminated roadway deck band (matches khmer_palace.js bridge X=+24..+178, Z=-165)',
      '        float dDeck = (bY - 5.4) * 0.36;',
      '        float deckBand = exp(-(dDeck * dDeck));',
      '        float deckCos = max(0.0, 0.5 + 0.5 * cos(bX * 0.56));',
      '        float deckLamps = 0.56 + 0.44 * (deckCos * deckCos);',
      '',
      '        // Twin illuminated cable-stay/arch pylons aligned to X=+78 and X=+124',
      '        float dp1 = (bX - 78.0);',
      '        float dp2 = (bX - 124.0);',
      '        float pylon1 = exp(-(dp1 * dp1) * 0.085);',
      '        float pylon2 = exp(-(dp2 * dp2) * 0.085);',
      '        float pylonMask = clamp(pylon1 + pylon2, 0.0, 1.0) * smoothstep(24.0, 4.5, bY) * smoothstep(0.0, 3.8, bY);',
      '        // Graceful cable-stay / arch glow spanning between & flanking pylons',
      '        float stayY1 = 5.6 + max(0.0, 14.0 - abs(dp1) * 0.42);',
      '        float stayY2 = 5.6 + max(0.0, 14.0 - abs(dp2) * 0.42);',
      '        float ds1 = (bY - stayY1) * 0.42;',
      '        float ds2 = (bY - stayY2) * 0.42;',
      '        float archBand = (exp(-(ds1 * ds1)) * smoothstep(34.0, 4.0, abs(dp1)) + exp(-(ds2 * ds2)) * smoothstep(34.0, 4.0, abs(dp2))) * 0.52;',
        '',
        '        float distAtten = smoothstep(-20.0, -70.0, wp.z) * (0.45 + 0.55 * F);',
        '        vec3 bridgeGold = vec3(1.10, 0.80, 0.40);',
        '        vec3 bridgeWhite = vec3(1.15, 0.98, 0.72);',
        '        col += bridgeGold * bridgeSpan * deckBand * deckLamps * distAtten * 0.85;',
        '        col += bridgeWhite * bridgeSpan * (archBand + pylonMask * 0.75) * distAtten * 0.65;',
        '      }',
        '    }',
        '  }',
        '',
        '  // Chroy Changvar shoreline city lights reflected via analytic shore plane (X ≈ 155)',
        '  if (R.x > 0.015 && wp.x < 158.0) {',
        '    float tS = (155.0 - wp.x) / R.x;',
        '    if (tS > 0.0 && tS < 240.0) {',
        '      float sZ = wp.z + R.z * tS;',
        '      float sY = wp.y + R.y * tS;',
        '      float shoreZMask = smoothstep(35.0, -10.0, sZ) * smoothstep(-235.0, -175.0, sZ);',
        '      float dCity = (sY - 2.1) * 0.42;',
        '      float cityBandY = exp(-(dCity * dCity));',
        '      float c1Base = max(0.0, 0.5 + 0.5 * sin(sZ * 0.18 + 0.9) * cos(sZ * 0.41));',
        '      float c2Base = max(0.0, 0.5 + 0.5 * sin(sZ * 0.68 - 1.4));',
        '      float c1 = c1Base * c1Base;',
        '      float c2 = c2Base * c2Base * c2Base;',
        '      float cluster = c1 * 0.65 + c2 * 0.55;',
        '      float farBoost = smoothstep(26.0, 95.0, wp.x) * (0.45 + 0.55 * F);',
        '      vec3 cityCol = mix(vec3(0.95, 0.66, 0.28), vec3(1.12, 0.94, 0.68), c2);',
        '      col += cityCol * shoreZMask * cityBandY * cluster * farBoost * 0.72;',
        '    }',
        '  }',
        '',
        '  // Gentle wide Chroy Changvar water shimmer bed across far-right river',
        '  float farShoreBed = smoothstep(68.0, 148.0, wp.x) * smoothstep(20.0, -55.0, wp.z);',
        '  float farShimmer = pow(smoothstep(-0.04, 0.22, N.z * 1.15 + N.x * 0.65), 1.6);',
        '  float farPatBase = max(0.0, 0.5 + 0.5 * sin(wp.z * 0.21 + 1.2) * cos(wp.z * 0.45));',
        '  float farPattern = farPatBase * farPatBase;',
        '  col += vec3(0.88, 0.64, 0.30) * farShoreBed * farPattern * farShimmer * 0.36;',
        '',
        '  // ------------------------------------------------------------------------',
        '  // (d) Dynamic Overhead Fireworks & 3D Infinity/Text Formation Reflections',
        '  // ------------------------------------------------------------------------',
        '  col += overheadReflection(uFlashPos, uFlashColor, uFlashIntensity * 1.05, wp, N, V, F);',
        '  col += overheadReflection(uFormationPos, uFormationColor, uFormationGlow * 0.85, wp, N, V, F);',
        '',
        '  // ------------------------------------------------------------------------',
        '  // (e) Live Moving Reflection Trails from the 3 Tonle Sap Night Cruise Boats',
        '  // ------------------------------------------------------------------------',
        '  col += cruiseBoatReflection(uBoatPos0, wp, N, V, F, uTime);',
        '  col += cruiseBoatReflection(uBoatPos1, wp, N, V, F, uTime);',
        '  col += cruiseBoatReflection(uBoatPos2, wp, N, V, F, uTime);',
        '',
        '  // Clean exponential horizon fog matching scene FogExp2 (#0E172A)',
        '  float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);',
        '  col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));',
        '',
        '  gl_FragColor = vec4(col, 1.0);',
        '}'
      ].join('\n')
    });

    var riverMesh = new THREE.Mesh(riverGeo, riverMat);
    riverMesh.name = 'TonleSapRiverSurface';
    riverMesh.rotation.x = -Math.PI / 2;
    riverMesh.position.set(riverCenterX, -1.55, riverCenterZ);
    group.add(riverMesh);

    /* ----------------------------------------------------------------------
       2. Sloped Wet Glossy Concrete Embankment
    ---------------------------------------------------------------------- */
    var embankmentObj = buildWetEmbankment();
    group.add(embankmentObj.mesh);

    /* ----------------------------------------------------------------------
       3. Three Slow-Drifting Phnom Penh Night Cruise Boats
          Gliding peacefully along X ≈ 28, 43, 58; wrapping cleanly Z ∈ [-185, +30]
    ---------------------------------------------------------------------- */
    var hullMat = new THREE.MeshStandardMaterial({
      color: 0x16100E,
      roughness: 0.46,
      metalness: 0.14,
      emissive: 0x120A05,
      emissiveIntensity: 0.25,
      envMapIntensity: 1.1
    });

    // Warm glowing cabin windows (high emissiveIntensity > 1.2 catches selective bloom!)
    var windowMat = new THREE.MeshStandardMaterial({
      color: 0x2B1908,
      emissive: 0xFFC058,
      emissiveIntensity: 1.55,
      roughness: 0.25,
      metalness: 0.05
    });

    // Catenary fairy-light string shader (high HDR radiance > 1.5 triggers soft golden bloom!)
    var fairyPixelRatio = { value: Math.min(global.devicePixelRatio || 1, 1.75) };
    var fairyMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: uTime,
        uPixelRatio: fairyPixelRatio,
        uFogColor: uFogColor,
        uFogDensity: uFogDensity
      },
      vertexShader: [
        'attribute vec3 aColor;',
        'attribute float aSize;',
        'attribute float aPhase;',
        'uniform float uTime;',
        'uniform float uPixelRatio;',
        'varying vec3 vColor;',
        'varying float vTwinkle;',
        'varying float vFogDepth;',
        'void main() {',
        '  vColor = aColor;',
        '  vTwinkle = 0.84 + 0.16 * sin(uTime * 3.8 + aPhase);',
        '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
        '  float dist = max(6.0, -mv.z);',
        '  vFogDepth = dist;',
        '  gl_PointSize = clamp(aSize * uPixelRatio * (185.0 / dist), 2.2, 13.0);',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uFogColor;',
        'uniform float uFogDensity;',
        'varying vec3 vColor;',
        'varying float vTwinkle;',
        'varying float vFogDepth;',
        'void main() {',
        '  vec2 uv = gl_PointCoord - 0.5;',
        '  float d = length(uv);',
        '  if (d > 0.5) discard;',
        '  float core = exp(-d * d * 26.0);',
        '  float halo = exp(-d * d * 5.2) * 0.55;',
        '  float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);',
        '  float vis = 1.0 - clamp(fogFactor * 0.72, 0.0, 0.82);',
        '  // Push core radiance > 1.5 so selective UnrealBloomPass creates soft fairy-light glow',
        '  vec3 bulbCol = mix(vColor * 1.45, vec3(1.85, 1.68, 1.32), core * 0.65);',
        '  gl_FragColor = vec4(bulbCol * vTwinkle, (core + halo) * vis);',
        '}'
      ].join('\n')
    });

    var sharedMats = {
      hullMat: hullMat,
      windowMat: windowMat,
      fairyMat: fairyMat
    };

    // Initial placements framed cleanly for both Phase 2C Reveal & Phase 3 Interactive exploration
    var boatConfigs = [
      { id: 0, x: 28.0, z: -20.0, dir: -1, speed: 1.55, length: 12.6, beam: 3.4, scale: 1.00, phase: 0.4 },
      { id: 1, x: 43.0, z: -94.0, dir:  1, speed: 1.35, length: 13.4, beam: 3.6, scale: 1.06, phase: 2.1 },
      { id: 2, x: 58.0, z: -86.0, dir: -1, speed: 1.15, length: 11.8, beam: 3.2, scale: 0.96, phase: 4.3 }
    ];

    var boats = [];
    for (var b = 0; b < boatConfigs.length; b++) {
      var boat = buildCruiseBoat(boatConfigs[b], sharedUniforms, sharedMats);
      boats.push(boat);
      group.add(boat.mesh);
    }

    var boatUniforms = [uBoatPos0, uBoatPos1, uBoatPos2];
    var Z_MIN = -185.0;
    var Z_MAX = 30.0;

    function syncBoatUniforms() {
      for (var i = 0; i < boats.length; i++) {
        boatUniforms[i].value.copy(boats[i].mesh.position);
      }
    }
    syncBoatUniforms();

    if (scene && typeof scene.add === 'function') {
      scene.add(group);
    }

    /* ----------------------------------------------------------------------
       Per-Frame Animation Update: Drifting Boats + Wave Bobbing + Water Uniforms
    ---------------------------------------------------------------------- */
    function update(dt, elapsed) {
      var safeDt = Math.min(0.1, Math.max(0, dt || 0));
      var t = typeof elapsed === 'number' ? elapsed : uTime.value;

      fairyPixelRatio.value = Math.min(global.devicePixelRatio || 1, 1.75);

      for (var i = 0; i < boats.length; i++) {
        var boat = boats[i];
        boat.z += boat.dir * boat.speed * safeDt;

        // Wrap seamlessly between Z = -185 and Z = +30
        if (boat.dir < 0 && boat.z < Z_MIN) {
          boat.z = Z_MAX;
        } else if (boat.dir > 0 && boat.z > Z_MAX) {
          boat.z = Z_MIN;
        }

        // Gentle river swell bobbing, roll & pitch
        var bobY = -1.55 + Math.sin(t * 1.12 + boat.phase) * 0.045;
        var driftX = boat.x + Math.sin(t * 0.28 + boat.phase) * 0.35;
        boat.mesh.position.set(driftX, bobY, boat.z);
        boat.mesh.rotation.z = Math.sin(t * 0.88 + boat.phase) * 0.026;
        boat.mesh.rotation.x = Math.cos(t * 0.72 + boat.phase * 1.3) * 0.014;

        // Drive live water reflection uniforms every frame
        boatUniforms[i].value.set(driftX, bobY, boat.z);
      }
    }

    /* ----------------------------------------------------------------------
       Clean Disposal Helper
    ---------------------------------------------------------------------- */
    function dispose() {
      if (group.parent) group.parent.remove(group);

      riverGeo.dispose();
      riverMat.dispose();

      embankmentObj.mesh.geometry.dispose();
      embankmentObj.mesh.material.dispose();
      embankmentObj.maps.map.dispose();
      embankmentObj.maps.roughnessMap.dispose();
      embankmentObj.maps.bumpMap.dispose();

      for (var i = 0; i < boats.length; i++) {
        boats[i].mesh.traverse(function (obj) {
          if (obj.geometry) obj.geometry.dispose();
        });
      }
      hullMat.dispose();
      windowMat.dispose();
      fairyMat.dispose();
    }

    return {
      group: group,
      boats: boats,
      riverMesh: riverMesh,
      embankmentMesh: embankmentObj.mesh,
      uniforms: riverUniforms,
      update: update,
      dispose: dispose
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
