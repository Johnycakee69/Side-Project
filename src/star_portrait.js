/* ============================================================================
   Phnom Penh 2027 — Section 2: Her Face Written in the Stars (Pure White Dots)
   Transforms assets/image/her_portrait.jpg into a pure monochrome white
   star-dot portrait in the midnight sky above Phnom Penh.
   ============================================================================ */
(function (global) {
  'use strict';

  const PPRealism = (global.PPRealism = global.PPRealism || {});

  const FALLBACK_PORTRAIT_DATA_URI = 'data:image/jpeg;base64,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';
  const PORTRAIT_ASSET_URL = 'assets/image/her_portrait.jpg';

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function smoothstep(e0, e1, x) {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function hash2D(x, y) {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  /**
   * Extract pure monochrome white star dots with BFS background removal
   * stopping cleanly at her flowing dark hair silhouette.
   */
  function extractPureWhiteStarPortrait(imgData, W, H, worldHeight) {
    const data = imgData.data;
    const total = W * H;

    // Portrait center inside tight 128x152 crop of her_portrait.jpg
    const uHead = 0.455;
    const vFace = 0.465;

    const scaleY = worldHeight / H;
    const scaleX = scaleY;
    const centerPxX = uHead * W;
    const centerPxY = 0.46 * H;

    const lum = new Float32Array(total);
    const faceOval = new Float32Array(total);
    const isBg = new Uint8Array(total);

    for (let y = 0; y < H; y++) {
      const v = y / (H - 1);
      for (let x = 0; x < W; x++) {
        const u = x / (W - 1);
        const idx = y * W + x;
        const p4 = idx * 4;
        lum[idx] = (0.299 * data[p4] + 0.587 * data[p4 + 1] + 0.114 * data[p4 + 2]) / 255.0;

        // Inner face oval (protected from background flood-fill)
        const duF = (u - uHead) / 0.24;
        const dvF = (v - vFace) / 0.29;
        faceOval[idx] = 1.0 - smoothstep(0.84, 1.06, Math.sqrt(duF * duF + dvF * dvF));
      }
    }

    // BFS flood-fill from top wall & upper left/right borders to cleanly erase
    // beige wall, gold curtain, and room background right up to her dark hair edge!
    const queue = new Int32Array(total);
    let qHead = 0;
    let qTail = 0;

    function trySeed(x, y) {
      const i = y * W + x;
      if (isBg[i]) return;
      if (faceOval[i] > 0.12) return;
      if (lum[i] > 0.46) {
        isBg[i] = 1;
        queue[qTail++] = i;
      }
    }

    for (let x = 0; x < W; x++) {
      trySeed(x, 0);
      trySeed(x, 1);
    }
    for (let y = 0; y < Math.floor(H * 0.78); y++) {
      trySeed(0, y);
      trySeed(W - 1, y);
      trySeed(W - 2, y);
    }

    while (qHead < qTail) {
      const curr = queue[qHead++];
      const cx = curr % W;
      const cy = (curr - cx) / W;

      const neighbors = [
        cx > 0 ? curr - 1 : -1,
        cx < W - 1 ? curr + 1 : -1,
        cy > 0 ? curr - W : -1,
        cy < H - 1 ? curr + W : -1
      ];

      for (let k = 0; k < 4; k++) {
        const nb = neighbors[k];
        if (nb < 0 || isBg[nb]) continue;
        if (faceOval[nb] > 0.12) continue;
        const ny = Math.floor(nb / W);
        const nx = nb - ny * W;
        const v = ny / (H - 1);
        const u = nx / (W - 1);
        // Stop cleanly at dark hair & glossy crown highlights (wall is >0.55, hair is <0.43)
        const thresh = (u > 0.78 && v < 0.80) ? 0.30 : 0.46;
        if (lum[nb] > thresh && v < 0.84) {
          isBg[nb] = 1;
          queue[qTail++] = nb;
        }
      }
    }

    // Build smooth portrait mask + crisp outer hair-rim detection
    const mask = new Float32Array(total);
    const hairRim = new Float32Array(total);

    for (let y = 0; y < H; y++) {
      const v = y / (H - 1);
      for (let x = 0; x < W; x++) {
        const u = x / (W - 1);
        const idx = y * W + x;
        if (isBg[idx]) {
          mask[idx] = 0;
          continue;
        }

        // Graceful bottom & side vignette so long flowing hair & shoulders fade seamlessly into midnight sky
        const bottomFade = 1.0 - smoothstep(0.76, 0.97, v);
        const leftShoulderTrim = (v > 0.74 && u < 0.14) ? smoothstep(0.04, 0.14, u) : 1.0;
        const rightShoulderTrim = (v > 0.76 && u > 0.80) ? (1.0 - smoothstep(0.80, 0.92, u)) : 1.0;
        const duAll = (u - uHead) / 0.44;
        const dvAll = (v - 0.50) / 0.48;
        const outerOval = 1.0 - smoothstep(0.88, 1.08, Math.sqrt(duAll * duAll + dvAll * dvAll));

        mask[idx] = clamp(bottomFade * leftShoulderTrim * rightShoulderTrim * outerOval, 0, 1);

        // Detect outer hair edge pixels touching the erased background
        if (x > 1 && x < W - 2 && y > 1 && y < H - 2 && faceOval[idx] < 0.15 && lum[idx] < 0.38) {
          if (isBg[idx - 1] || isBg[idx + 1] || isBg[idx - W] || isBg[idx + W] ||
              isBg[idx - 2] || isBg[idx + 2] || isBg[idx - W * 2] || isBg[idx + W * 2]) {
            hairRim[idx] = 1.0;
          }
        }
      }
    }

    // Collect ~1,800 airy, well-spaced pure white stars (weighted stochastic stippling so
    // every dot reads as a real star blending naturally into the midnight sky!)
    const stars = [];
    const sparkles = [];
    const cPureStar = new THREE.Color(0xF4F7FF);
    const cBrightWhite = new THREE.Color(0xFFFFFF);
    const tmpCol = new THREE.Color();

    for (let y = 1; y < H - 1; y++) {
      const v = y / (H - 1);
      for (let x = 1; x < W - 1; x++) {
        const u = x / (W - 1);
        const idx = y * W + x;
        const m = mask[idx];
        if (m < 0.12) continue;

        const l = lum[idx];
        const rim = hairRim[idx];
        const h = hash2D(x, y);
        const h2 = hash2D(x * 1.7 + 19.3, y * 2.3 + 7.1);

        // Clean natural positive photo luminance
        let posL = clamp((l - 0.20) / 0.56, 0, 1);
        posL = Math.pow(posL, 0.96);

        // Airy stochastic star probability:
        // Bright cheeks/forehead/nose get gentle airy constellation density; dark eyes/brows/hair stay open sky!
        const prob = rim > 0.5
          ? 0.36
          : clamp(posL * 0.26 * m, 0, 0.27);

        if (prob < 0.025 || h2 > prob) continue;

        const finalLum = rim > 0.5 ? (0.58 + h * 0.34) : clamp(0.28 + posL * 0.72, 0.24, 1.0);

        // Wide organic scatter so stars feel genuinely celestial (zero grid feel!)
        const jitterAmt = 1.15;
        const tx = (x - centerPxX + (h - 0.5) * jitterAmt) * scaleX;
        const ty = -(y - centerPxY + (hash2D(y, x) - 0.5) * jitterAmt) * scaleY;

        // Subtle 3D portrait relief
        const nu = (u - uHead) / 0.32;
        const nv = (v - vFace) / 0.36;
        const relief = Math.exp(-(nu * nu * 1.9 + nv * nv * 1.7));
        const tz = relief * 2.4 + finalLum * 0.75 + (h - 0.5) * 0.5;

        // Pure monochrome white starlight (zero color!)
        tmpCol.copy(cPureStar).lerp(cBrightWhite, finalLum);

        // Real-star magnitude variation (mix of fine pinpoint stars + bright key stars)
        const magBoost = h > 0.86 ? 0.38 : 0.0;
        const starSize = 0.62 + finalLum * 0.68 + magBoost;
        const starAlpha = clamp((0.36 + finalLum * 0.62) * m, 0.18, 0.96);

        stars.push({
          tx, ty, tz,
          r: tmpCol.r, g: tmpCol.g, b: tmpCol.b,
          size: starSize,
          alpha: starAlpha,
          h
        });

        // ~110 crisp 4-point celestial star glints mixed naturally across the portrait
        if ((rim > 0.5 && h > 0.82) || (finalLum > 0.70 && h > 0.91)) {
          sparkles.push({
            tx, ty, tz: tz + 0.22,
            r: 1.0, g: 1.0, b: 1.0,
            size: 1.05 + h * 0.48,
            h
          });
        }
      }
    }

    function packStars(list, isSparkleLayer) {
      const n = list.length;
      const targetPos = new Float32Array(n * 3);
      const scatterPos = new Float32Array(n * 3);
      const colors = new Float32Array(n * 3);
      const sizes = new Float32Array(n);
      const alphas = new Float32Array(n);
      const phases = new Float32Array(n);
      const speeds = new Float32Array(n);
      const delays = new Float32Array(n);

      for (let i = 0; i < n; i++) {
        const pt = list[i];
        const i3 = i * 3;
        targetPos[i3] = pt.tx;
        targetPos[i3 + 1] = pt.ty;
        targetPos[i3 + 2] = pt.tz;

        const ang = Math.atan2(pt.ty, pt.tx) + (pt.h - 0.5) * 4.0 + 1.35;
        const spread = 24.0 + hash2D(pt.tx * 2.3, pt.ty * 3.1) * 46.0;
        scatterPos[i3] = Math.cos(ang) * spread;
        scatterPos[i3 + 1] = Math.sin(ang) * spread * 0.85 + (pt.h - 0.5) * 14.0;
        scatterPos[i3 + 2] = (hash2D(pt.ty * 3.7, pt.tx * 1.7) - 0.5) * 32.0;

        colors[i3] = pt.r;
        colors[i3 + 1] = pt.g;
        colors[i3 + 2] = pt.b;

        sizes[i] = pt.size;
        alphas[i] = isSparkleLayer ? 0.90 : pt.alpha;
        phases[i] = pt.h * Math.PI * 2;
        speeds[i] = isSparkleLayer ? (1.6 + pt.h * 2.4) : (0.9 + pt.h * 1.8);
        const distNorm = clamp(Math.hypot(pt.tx, pt.ty) / (worldHeight * 0.55), 0, 1);
        delays[i] = distNorm * 0.24 + pt.h * 0.14;
      }

      return { n, targetPos, scatterPos, colors, sizes, alphas, phases, speeds, delays };
    }

    return {
      main: packStars(stars, false),
      sparkles: packStars(sparkles.slice(0, 115), true)
    };
  }

  /**
   * Build the Section 2 3D Monochrome White Star-Dot Portrait in the sky.
   */
  PPRealism.createHerStarPortrait = function createHerStarPortrait(scene, sharedUniforms, textures) {
    const group = new THREE.Group();
    const portraitCenter = new THREE.Vector3(-1.5, 62.0, -24.0);
    const section2CamPos = new THREE.Vector3(2.4, 4.2, 22.0);
    group.position.copy(portraitCenter);
    group.lookAt(section2CamPos);
    group.visible = false;
    scene.add(group);

    const worldHeight = 41.0;

    // Ultra-subtle monochrome white cosmic aura
    const auraMat = new THREE.SpriteMaterial({
      map: (textures && textures.glowWhiteTex) ? textures.glowWhiteTex : ((textures && textures.glowGoldTex) ? textures.glowGoldTex : null),
      color: 0xDCE6FA,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const auraSprite = new THREE.Sprite(auraMat);
    auraSprite.position.set(0, 0, -2.5);
    auraSprite.scale.set(44, 48, 1);
    group.add(auraSprite);

    const sharedVert = `
      attribute vec3 aScatterPos;
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aAlpha;
      attribute float aPhase;
      attribute float aSpeed;
      attribute float aDelay;

      uniform float uTime;
      uniform float uAssemble;
      uniform float uDisperse;
      uniform float uOpacity;
      uniform float uPixelRatio;
      uniform float uSizeScale;

      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        float localT = clamp((uAssemble - aDelay) / max(0.001, 1.0 - aDelay), 0.0, 1.0);
        float ease = 1.0 - pow(1.0 - localT, 3.0);

        float swirlAng = (1.0 - ease) * 1.15;
        float cs = cos(swirlAng);
        float ss = sin(swirlAng);

        vec3 p = mix(aScatterPos, position, ease);
        vec2 swirled = vec2(p.x * cs - p.y * ss, p.x * ss + p.y * cs);
        p.xy = mix(swirled, p.xy, ease);

        float breathe = 1.0 + sin(uTime * 0.85) * 0.006;
        p.xy *= breathe;
        p.x += sin(uTime * 0.85 + aPhase) * 0.025 * ease;
        p.y += cos(uTime * 0.72 + aPhase * 1.3) * 0.025 * ease;

        if (uDisperse > 0.001) {
          float dEase = uDisperse * uDisperse;
          vec3 outDir = normalize(position + vec3(0.01, 0.02, 0.5));
          p += outDir * (dEase * (16.0 + aDelay * 24.0));
          p.z += dEase * 22.0;
        }

        float twinkle = 0.82 + 0.18 * sin(uTime * aSpeed + aPhase);
        vColor = aColor;
        vAlpha = uOpacity * aAlpha * twinkle * (1.0 - smoothstep(0.55, 1.0, uDisperse));

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = max(10.0, -mv.z);
        float ptSize = aSize * uPixelRatio * (uSizeScale / dist) * (0.90 + 0.14 * twinkle);
        gl_PointSize = clamp(ptSize, 1.6, 13.5);
        gl_Position = projectionMatrix * mv;
      }
    `;

    const mainStarMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      fog: false,
      uniforms: {
        uTime: sharedUniforms.uTime,
        uAssemble: { value: 0.0 },
        uDisperse: { value: 0.0 },
        uOpacity: { value: 0.0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.75) },
        uSizeScale: { value: 195.0 }
      },
      vertexShader: sharedVert,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;

          // Real pinpoint twinkling star profile (bright tiny star center + delicate soft glow)
          float core = exp(-d * d * 34.0);
          float halo = exp(-d * d * 9.5) * 0.34;
          float alpha = (core + halo) * vAlpha;
          if (alpha < 0.01) discard;

          gl_FragColor = vec4(vColor, clamp(alpha, 0.0, 1.0));
        }
      `
    });

    const sparkleMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      uniforms: {
        uTime: sharedUniforms.uTime,
        uAssemble: { value: 0.0 },
        uDisperse: { value: 0.0 },
        uOpacity: { value: 0.0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.75) },
        uSizeScale: { value: 250.0 }
      },
      vertexShader: sharedVert,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;

          float core = exp(-d * d * 44.0);
          float hRay = exp(-abs(uv.y) * 26.0) * exp(-abs(uv.x) * 4.5);
          float vRay = exp(-abs(uv.x) * 26.0) * exp(-abs(uv.y) * 4.5);
          float lum = core + (hRay + vRay) * 0.60;
          if (lum * vAlpha < 0.008) discard;

          gl_FragColor = vec4(vColor * 1.2, clamp(lum * vAlpha, 0.0, 1.0));
        }
      `
    });

    let mainPoints = null;
    let sparklePoints = null;
    let loaded = false;
    let starCount = 0;

    function makePoints(packed, mat) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(packed.targetPos, 3));
      geo.setAttribute('aScatterPos', new THREE.BufferAttribute(packed.scatterPos, 3));
      geo.setAttribute('aColor', new THREE.BufferAttribute(packed.colors, 3));
      geo.setAttribute('aSize', new THREE.BufferAttribute(packed.sizes, 1));
      geo.setAttribute('aAlpha', new THREE.BufferAttribute(packed.alphas, 1));
      geo.setAttribute('aPhase', new THREE.BufferAttribute(packed.phases, 1));
      geo.setAttribute('aSpeed', new THREE.BufferAttribute(packed.speeds, 1));
      geo.setAttribute('aDelay', new THREE.BufferAttribute(packed.delays, 1));
      const pts = new THREE.Points(geo, mat);
      pts.frustumCulled = false;
      return pts;
    }

    function buildGeometryFromImage(img, isPreCropped) {
      if (loaded) return;
      const W = 128;
      const H = 152;
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const ctx = c.getContext('2d');

      try {
        if (isPreCropped) {
          ctx.drawImage(img, 0, 0, W, H);
        } else {
          const sx = Math.round(img.width * 0.06);
          const sy = Math.round(img.height * 0.11);
          const sw = Math.round(img.width * 0.86);
          const sh = Math.round(img.height * 0.72);
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
        }
        const imgData = ctx.getImageData(0, 0, W, H);
        const extracted = extractPureWhiteStarPortrait(imgData, W, H, worldHeight);
        starCount = extracted.main.n + extracted.sparkles.n;

        mainPoints = makePoints(extracted.main, mainStarMat);
        group.add(mainPoints);

        if (extracted.sparkles.n > 0) {
          sparklePoints = makePoints(extracted.sparkles, sparkleMat);
          group.add(sparklePoints);
        }

        loaded = true;
      } catch (err) {
        if (!isPreCropped && FALLBACK_PORTRAIT_DATA_URI.indexOf('data:image') === 0) {
          loadFallback();
        }
      }
    }

    function loadFallback() {
      if (loaded || FALLBACK_PORTRAIT_DATA_URI.indexOf('data:image') !== 0) return;
      const fb = new Image();
      fb.onload = () => buildGeometryFromImage(fb, true);
      fb.src = FALLBACK_PORTRAIT_DATA_URI;
    }

    const liveImg = new Image();
    liveImg.crossOrigin = 'anonymous';
    liveImg.onload = () => buildGeometryFromImage(liveImg, false);
    liveImg.onerror = () => loadFallback();
    liveImg.src = PORTRAIT_ASSET_URL;

    return {
      group,
      isLoaded: () => loaded,
      getStarCount: () => starCount,
      setPixelRatio: (pr) => {
        mainStarMat.uniforms.uPixelRatio.value = pr;
        sparkleMat.uniforms.uPixelRatio.value = pr;
      },
      update(scrollProgress, elapsed, hoverYaw, hoverPitch) {
        const opacity = smoothstep(0.14, 0.58, scrollProgress);
        if (opacity < 0.004 || !loaded) {
          group.visible = false;
          return;
        }
        group.visible = true;

        const assemble = smoothstep(0.18, 0.96, scrollProgress);

        mainStarMat.uniforms.uAssemble.value = assemble;
        mainStarMat.uniforms.uDisperse.value = 0.0;
        mainStarMat.uniforms.uOpacity.value = opacity;

        sparkleMat.uniforms.uAssemble.value = assemble;
        sparkleMat.uniforms.uDisperse.value = 0.0;
        sparkleMat.uniforms.uOpacity.value = opacity * smoothstep(0.70, 0.98, assemble);

        const pulse = 0.88 + 0.12 * Math.sin(elapsed * 1.15);
        auraMat.opacity = opacity * assemble * 0.04 * pulse;

        group.lookAt(section2CamPos);
        group.rotateY((hoverYaw || 0) * 1.35 + Math.sin(elapsed * 0.42) * 0.028);
        group.rotateX((hoverPitch || 0) * 1.1 + Math.cos(elapsed * 0.36) * 0.020);
      },
      dispose() {
        if (mainPoints) {
          group.remove(mainPoints);
          mainPoints.geometry.dispose();
        }
        if (sparklePoints) {
          group.remove(sparklePoints);
          sparklePoints.geometry.dispose();
        }
        mainStarMat.dispose();
        sparkleMat.dispose();
        auraMat.dispose();
        scene.remove(group);
      }
    };
  };
})(window);
