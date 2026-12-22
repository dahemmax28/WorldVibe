// ============================================================================
// PULSE COMMONS - neon dusk social plaza (Galaxy A05 optimized)
// Inspired by "Pulse Commons — Welcome Promenade" reference sequence:
//  - Rounded 3D cyan/violet neon entrance arch ("WELCOME TO WORLDVIBE")
//  - Reflective dark veined marble promenade with teal edge strips
//  - Expansive circular plaza leading to a curved event canopy & DJ stage
//  - Three concentric hanging neon rings + controlled spotlight beams
//  - Warm fire-pit lounges & avenue benches with functional seat interactions
//  - Broken instanced capsule/sphere fake crowd placeholders REMOVED
//  - Shared materials, proper frustum culling, and adaptive quality hooks
// ============================================================================
(function () {
  "use strict";

  function rng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function lin(hex) {
    const c = new THREE.Color(hex);
    if (c.convertSRGBToLinear) c.convertSRGBToLinear();
    return c;
  }

  function canvasTex(w, h, draw, repeatX, repeatY) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    if (THREE.sRGBEncoding !== undefined) t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 2;
    if (repeatX) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repeatX, repeatY || repeatX);
    }
    return t;
  }

  function glowTexture() {
    return canvasTex(64, 64, (g) => {
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, "rgba(255,255,255,1)");
      gr.addColorStop(0.22, "rgba(255,255,255,.55)");
      gr.addColorStop(0.55, "rgba(255,255,255,.14)");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    });
  }

  function marbleTexture() {
    const r = rng(11);
    return canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = "#0e121f"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 42; i++) {
        g.fillStyle = "rgba(" + (30 + r() * 34 | 0) + "," + (42 + r() * 34 | 0) + "," + (72 + r() * 44 | 0) + "," + (0.05 + r() * 0.065) + ")";
        g.beginPath(); g.ellipse(r() * w, r() * h, 30 + r() * 90, 20 + r() * 60, r() * 3, 0, 7); g.fill();
      }
      // Subtle dark-slate sheen reflections
      for (let v = 0; v < 24; v++) {
        let x = r() * w, y = r() * h, a = r() * 6.28;
        g.strokeStyle = "rgba(205,224,248," + (0.14 + r() * 0.22) + ")";
        g.lineWidth = 0.6 + r() * 1.4;
        g.beginPath(); g.moveTo(x, y);
        for (let s = 0; s < 32; s++) {
          a += (r() - 0.5) * 1.05; x += Math.cos(a) * 16; y += Math.sin(a) * 16;
          g.lineTo(x, y);
          if (r() < 0.08) {
            g.moveTo(x, y); g.lineTo(x + Math.cos(a + 1) * 22, y + Math.sin(a + 1) * 22); g.moveTo(x, y);
          }
        }
        g.stroke();
      }
    }, 1, 5);
  }

  function pavingTexture() {
    return canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = "#353c4c"; g.fillRect(0, 0, w, h);
      const r = rng(5);
      for (let i = 0; i < 140; i++) {
        g.fillStyle = "rgba(255,255,255," + (r() * 0.045) + ")";
        g.fillRect(r() * w, r() * h, 18 + r() * 36, 18 + r() * 36);
      }
      g.strokeStyle = "rgba(10,12,20,.55)"; g.lineWidth = 3;
      for (let i = 0; i <= 4; i++) {
        g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke();
        g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke();
      }
    }, 1, 7);
  }

  function plazaFloorTextures() {
    const rings = [
      [0.16, "#ff4fd8", 3],
      [0.30, "#41f2ff", 2],
      [0.44, "#8f6bff", 3],
      [0.70, "#41f2ff", 2],
      [0.93, "#ff4fd8", 4]
    ];
    // 512px cuts startup CPU/memory cost on 4GB RAM Android WebView while keeping crisp veins
    const diffuse = canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = "#101423"; g.fillRect(0, 0, w, h);
      const r = rng(21);
      for (let v = 0; v < 28; v++) {
        let x = r() * w, y = r() * h, a = r() * 6.28;
        g.strokeStyle = "rgba(195,212,240," + (0.09 + r() * 0.16) + ")";
        g.lineWidth = 0.7 + r() * 1.2;
        g.beginPath(); g.moveTo(x, y);
        for (let s = 0; s < 32; s++) {
          a += (r() - 0.5); x += Math.cos(a) * 14; y += Math.sin(a) * 14;
          g.lineTo(x, y);
        }
        g.stroke();
      }
    });
    const emissive = canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
      rings.forEach(([rad, col, lw]) => {
        g.strokeStyle = col; g.lineWidth = lw; g.shadowColor = col; g.shadowBlur = 8;
        g.beginPath(); g.arc(w / 2, h / 2, rad * w / 2, 0, 6.2832); g.stroke();
      });
      g.shadowBlur = 0;
      g.strokeStyle = "rgba(65,242,255,.48)"; g.lineWidth = 1.6;
      for (let i = 0; i < 24; i++) {
        const a = i * Math.PI / 12;
        g.beginPath();
        g.moveTo(w / 2 + Math.cos(a) * w * 0.17, h / 2 + Math.sin(a) * w * 0.17);
        g.lineTo(w / 2 + Math.cos(a) * w * 0.29, h / 2 + Math.sin(a) * w * 0.29);
        g.stroke();
      }
    });
    return { diffuse, emissive };
  }

  function signTexture(text, sub, w, h, accentHex, subHex) {
    const accent = accentHex || "#41f2ff";
    const subCol = subHex || "#d6a4ff";
    return canvasTex(w, h, (g) => {
      const bg = g.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, "#090f24");
      bg.addColorStop(0.5, "#111634");
      bg.addColorStop(1, "#0b1026");
      g.fillStyle = bg; g.fillRect(0, 0, w, h);

      // Subtle inner dual-accent border
      g.strokeStyle = accent; g.lineWidth = 5; g.shadowColor = accent; g.shadowBlur = 12;
      g.strokeRect(10, 10, w - 20, h - 20);
      g.shadowBlur = 0;
      g.strokeStyle = "rgba(143,107,255,0.55)"; g.lineWidth = 2;
      g.strokeRect(18, 18, w - 36, h - 36);

      g.textAlign = "center"; g.textBaseline = "middle";
      g.shadowBlur = 12; g.shadowColor = accent; g.fillStyle = "#f2fdff";
      const mainSize = Math.round(h * (sub ? 0.39 : 0.56));
      g.font = "800 " + mainSize + "px Roboto, 'Segoe UI', Arial, sans-serif";
      g.fillText(text, w / 2, sub ? h * 0.41 : h * 0.52);
      if (sub) {
        g.font = "700 " + Math.round(h * 0.175) + "px Roboto, 'Segoe UI', Arial, sans-serif";
        g.fillStyle = subCol; g.shadowColor = subCol; g.shadowBlur = 8;
        g.fillText(sub, w / 2, h * 0.74);
      }
    });
  }

  function backdropTexture() {
    return canvasTex(512, 256, (g, w, h) => {
      const bg = g.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#140b32"); bg.addColorStop(1, "#2a1254");
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = "lighter";
      const cx = w / 2;
      const rad = g.createRadialGradient(cx, h * 0.62, 6, cx, h * 0.62, 130);
      rad.addColorStop(0, "rgba(255,120,235,.78)");
      rad.addColorStop(0.5, "rgba(130,90,255,.28)");
      rad.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = rad; g.fillRect(0, 0, w, h);
      function swirl(x, flip) {
        g.save(); g.translate(x, h * 0.55); g.scale(flip, 1);
        for (let i = 0; i < 6; i++) {
          g.strokeStyle = i % 2 ? "rgba(65,242,255,.88)" : "rgba(255,90,225,.92)";
          g.lineWidth = 2.6 - i * 0.25;
          g.beginPath(); g.moveTo(0, 95 - i * 7);
          g.bezierCurveTo(35 - i * 3, 60, 45 - i * 4, 5, 12 - i * 1.5, -35 - i * 3);
          g.bezierCurveTo(-2.5, -60 - i * 4, -18 + i * 2, -75 - i * 4, -5, -92 + i * 3);
          g.stroke();
        }
        g.restore();
      }
      swirl(cx - 88, 1); swirl(cx + 88, -1); swirl(cx - 52, 1); swirl(cx + 52, -1);
      for (let i = 0; i < 24; i++) {
        const a = -Math.PI * 0.95 + i * Math.PI * 1.9 / 23 + Math.PI * 0.95;
        g.strokeStyle = i % 2 ? "rgba(65,242,255,.52)" : "rgba(255,120,235,.52)";
        g.lineWidth = 1.2;
        g.beginPath(); g.moveTo(cx, h * 0.92);
        g.lineTo(cx + Math.cos(a) * 165, h * 0.92 + Math.sin(a) * 165);
        g.stroke();
      }
      g.fillStyle = "rgba(255,255,255,.95)";
      g.beginPath(); g.ellipse(cx, h * 0.56, 11, 30, 0, 0, 6.3); g.fill();
      g.globalCompositeOperation = "source-over";
    });
  }

  function skylineTexture() {
    const r = rng(77);
    return canvasTex(1024, 192, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      const haze = g.createLinearGradient(0, h * 0.38, 0, h);
      haze.addColorStop(0, "rgba(180,90,230,0)");
      haze.addColorStop(1, "rgba(190,100,220,.38)");
      g.fillStyle = haze; g.fillRect(0, 0, w, h);
      let x = 0;
      while (x < w) {
        const bw = 18 + r() * 44, bh = 38 + r() * 116;
        g.fillStyle = "#0b0a20"; g.fillRect(x, h - bh, bw, bh);
        for (let wy = h - bh + 6; wy < h - 6; wy += 9) {
          for (let wx = x + 4; wx < x + bw - 5; wx += 7) {
            if (r() < 0.35) {
              g.fillStyle = r() < 0.72 ? "rgba(255,205,130,.88)" : "rgba(110,232,255,.88)";
              g.fillRect(wx, wy, 3, 4);
            }
          }
        }
        x += bw + r() * 5;
      }
    });
  }

  function skyTexture() {
    const r = rng(303);
    return canvasTex(512, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, "#05081d");
      gr.addColorStop(0.45, "#1f1954");
      gr.addColorStop(0.72, "#4b2c7c");
      gr.addColorStop(0.9, "#96468d");
      gr.addColorStop(1, "#c46293");
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 140; i++) {
        g.globalAlpha = 0.28 + r() * 0.62;
        g.fillStyle = r() < 0.22 ? "#bfe9ff" : "#ffffff";
        const s = r() < 0.12 ? 1.8 : 1.0;
        g.fillRect(r() * w, r() * h * 0.56, s, s);
      }
      g.globalAlpha = 1;
    });
  }

  // --------------------------------------------------------------------------
  window.PulseCommons = {
    spawn: { x: 0, z: 18 },
    sky: { bg: "#1f1954", fog: 0x241b56, fogDensity: 0.0098 },

    build(api) {
      const group = api.group;
      const blocked = api.blocked;
      const interactions = Array.isArray(api.interactions) ? api.interactions : null;
      const rand = rng(20261220);
      const COL = { cyan: 0x41f2ff, teal: 0x2ee6c7, mag: 0xff4fd8, vio: 0x8f6bff, warm: 0xffc680, fire: 0xff8f33 };
      const glowTex = glowTexture();
      const glows = { sm: [], md: [], lg: [] };
      const addGlow = (kind, x, y, z, c) => glows[kind].push({ x, y, z, c });
      const updaters = [];

      const lam = (color, o) => {
        const m = new THREE.MeshLambertMaterial(Object.assign({ color: lin(color) }, o || {}));
        if (m.emissive && o && o.emissive !== undefined) m.emissive = lin(o.emissive);
        return m;
      };
      const basic = (color, o) => new THREE.MeshBasicMaterial(Object.assign({ color: lin(color) }, o || {}));
      const dummy = new THREE.Object3D();
      const tmpC = new THREE.Color();

      function add(geo, mat, x, y, z, o) {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        if (o) {
          if (o.ry) m.rotation.y = o.ry;
          if (o.rx) m.rotation.x = o.rx;
          if (o.rz) m.rotation.z = o.rz;
        }
        group.add(m);
        return m;
      }
      function box(w, h, d, mat, x, y, z, o) { return add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, o); }
      function flat(w, d, mat, x, y, z) { const m = add(new THREE.PlaneGeometry(w, d), mat, x, y, z); m.rotation.x = -Math.PI / 2; return m; }
      function disc(r, mat, x, y, z, seg) { const m = add(new THREE.CircleGeometry(r, seg || 48), mat, x, y, z); m.rotation.x = -Math.PI / 2; return m; }
      function instanced(geo, mat, items, keepCulled) {
        if (!items.length) return null;
        const m = new THREE.InstancedMesh(geo, mat, items.length);
        items.forEach((it, i) => {
          dummy.position.set(it.x, it.y, it.z);
          dummy.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
          dummy.scale.set(
            it.sx === undefined ? 1 : it.sx,
            it.sy === undefined ? 1 : it.sy,
            it.sz === undefined ? 1 : it.sz
          );
          dummy.updateMatrix();
          m.setMatrixAt(i, dummy.matrix);
          if (it.c !== undefined) { tmpC.copy(lin(it.c)); m.setColorAt(i, tmpC); }
        });
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
        m.frustumCulled = !!keepCulled;
        group.add(m);
        return m;
      }
      const blockRect = (x, z, w, d) => blocked.push({ type: "rect", x, z, w, d });
      const blockCircle = (x, z, r) => blocked.push({ type: "circle", x, z, r });

      // Shared materials to cut shader switches & allocations
      const matMetalDark = lam(0x14172b, { emissive: 0x050712 });
      const matMetalTrim = lam(0x232944, { emissive: 0x0a0e1d });
      const matWood = lam(0x6b4a33);
      const matWoodDark = lam(0x3a2a22);
      const matWing = lam(0x262b46);
      const matSeatTop = lam(0x384166);
      const matEdgeTeal = basic(COL.teal, { transparent: true, opacity: 0.85 });
      const matNeonCyan = basic(COL.cyan);
      const matNeonVio = basic(COL.vio);
      const matNeonMag = basic(COL.mag);

      // ---------------- ground, promenade, reflective plaza floor ----------------
      const STAGE_Z = -16;
      flat(160, 140, lam(0x13261d), 0, -0.03, 0);
      const paving = pavingTexture();
      const marble = marbleTexture();
      const stoneMat = lam(0xffffff, { map: paving });
      const marbleMat = new THREE.MeshStandardMaterial({
        map: marble,
        color: lin(0xffffff),
        roughness: 0.24,
        metalness: 0.35,
        emissive: lin(0x0b1122),
        emissiveIntensity: 0.45
      });
      flat(6, 28, marbleMat, 0, 0.012, 8);
      flat(2.5, 28, stoneMat, -4.25, 0.014, 8);
      flat(2.5, 28, stoneMat, 4.25, 0.014, 8);
      // Warm brass/stone strip inlay framing the dark marble promenade
      const brassMat = lam(0x9a7d52, { emissive: 0x1c1409 });
      [-3.04, 3.04].forEach((x) => box(0.11, 0.025, 28, brassMat, x, 0.026, 8));
      [-2.94, 2.94].forEach((x) => box(0.055, 0.032, 28, matEdgeTeal, x, 0.036, 8));

      const fl = plazaFloorTextures();
      const plazaMat = new THREE.MeshStandardMaterial({
        map: fl.diffuse,
        color: lin(0xffffff),
        roughness: 0.28,
        metalness: 0.32,
        emissive: lin(0xffffff),
        emissiveMap: fl.emissive,
        emissiveIntensity: 0.78
      });
      disc(13.5, plazaMat, 0, 0.016, -8, 64);

      // Stepped illuminated event stage deck (flush walkable rim + layered LED rings)
      const deckMat = lam(0x1a1d35, { emissive: 0x130b2f });
      disc(8.4, deckMat, 0, 0.024, STAGE_Z, 56);
      [[7.4, matNeonMag], [6.0, matNeonCyan], [4.6, matNeonVio]].forEach(([rad, m], i) => {
        const ring = add(new THREE.RingGeometry(rad - 0.08, rad, 56), m, 0, 0.03 + i * 0.002, STAGE_Z);
        ring.rotation.x = -Math.PI / 2;
      });
      const deckRim = add(new THREE.TorusGeometry(8.45, 0.065, 6, 64), matNeonCyan, 0, 0.05, STAGE_Z);
      deckRim.rotation.x = Math.PI / 2;

      // Solid 3D walkable stage risers & two solid 3D side stair/landing structures
      const stepMat = lam(0x1a1f3b, { emissive: 0x0c0b20 });
      const stepSideMat = lam(0x13172c, { emissive: 0x060714 });
      const walkableSurfaces = [];

      // Center illuminated DJ risers (solid full-depth blocks down to y=0, no floating gaps)
      for (let s = 0; s < 3; s++) {
        const w = 10.6 - s * 1.1;
        const topY = 0.18 * (s + 1);
        const zCenter = STAGE_Z - 4.1 - s * 0.62;
        const d = 0.66;
        box(w, topY, d, stepMat, 0, topY * 0.5, zCenter);
        box(w, 0.032, 0.045, s % 2 === 0 ? matNeonCyan : matNeonMag, 0, topY - 0.015, zCenter + d * 0.5 + 0.01);
        walkableSurfaces.push({ minX: -w * 0.5, maxX: w * 0.5, minZ: zCenter - d * 0.5, maxZ: zCenter + d * 0.5, y: topY });
      }

      // Two solid 3D side stair structures flanking the stage (walkable from front, solid 3D back & sides)
      [-1, 1].forEach((side) => {
        const cx = side * 7.8;
        const stairW = 2.6;
        const numSteps = 4;
        const stepH = 0.18;
        const stepD = 0.62;
        const startZ = STAGE_Z + 5.6; // bottom step faces plaza (+Z)
        for (let s = 0; s < numSteps; s++) {
          const topY = stepH * (s + 1);
          const sz = startZ - s * stepD;
          // Full solid block from ground (y=0) to topY so back & sides are completely solid 3D
          box(stairW, topY, stepD + 0.04, stepMat, cx, topY * 0.5, sz);
          // Subtle glowing front nosing strip
          box(stairW - 0.08, 0.028, 0.04, side < 0 ? matNeonCyan : matNeonVio, cx, topY - 0.012, sz + stepD * 0.5 + 0.01);
          walkableSurfaces.push({
            minX: cx - stairW * 0.5,
            maxX: cx + stairW * 0.5,
            minZ: sz - stepD * 0.5 - 0.02,
            maxZ: sz + stepD * 0.5 + 0.02,
            y: topY
          });
        }
        // Solid raised landing platform behind the top step (y = 0.72m)
        const landD = 1.9;
        const landTopY = stepH * numSteps;
        const landZ = startZ - numSteps * stepD - landD * 0.5 + stepD * 0.5;
        box(stairW, landTopY, landD, stepMat, cx, landTopY * 0.5, landZ);
        box(stairW, 0.032, landD, matMetalTrim, cx, landTopY + 0.016, landZ);
        walkableSurfaces.push({
          minX: cx - stairW * 0.5,
          maxX: cx + stairW * 0.5,
          minZ: landZ - landD * 0.5,
          maxZ: landZ + landD * 0.5,
          y: landTopY
        });

        // Solid 3D outer & inner side stringer walls (block sideways walk-through & add depth)
        const totalD = numSteps * stepD + landD - 0.1;
        const midZ = (startZ + stepD * 0.5 + landZ - landD * 0.5) * 0.5;
        const wallH = landTopY + 0.42;
        [-1, 1].forEach((ws) => {
          const wx = cx + ws * (stairW * 0.5 + 0.11);
          box(0.22, wallH, totalD, stepSideMat, wx, wallH * 0.5, midZ);
          box(0.24, 0.06, totalD + 0.04, matMetalTrim, wx, wallH, midZ);
          box(0.04, 0.04, totalD, side < 0 ? matNeonCyan : matNeonVio, wx, wallH + 0.03, midZ);
          blockRect(wx, midZ, 0.28, totalD);
        });
        // Solid 3D rear wall closing the back of the landing platform
        const backZ = landZ - landD * 0.5 - 0.12;
        box(stairW + 0.44, wallH, 0.24, stepSideMat, cx, wallH * 0.5, backZ);
        box(stairW + 0.48, 0.06, 0.28, matMetalTrim, cx, wallH, backZ);
        blockRect(cx, backZ, stairW + 0.44, 0.28);
      });

      function getGroundHeight(x, z) {
        let h = 0;
        for (let i = 0; i < walkableSurfaces.length; i++) {
          const sf = walkableSurfaces[i];
          if (x >= sf.minX && x <= sf.maxX && z >= sf.minZ && z <= sf.maxZ && sf.y > h) {
            h = sf.y;
          }
        }
        return h;
      }

      // ---------------- curved event canopy, DJ booth, backdrop & signage ----------------
      const domeMat = lam(0x211847, { emissive: 0x140c30, side: THREE.DoubleSide });
      const dome = add(new THREE.SphereGeometry(10.6, 36, 18, Math.PI, Math.PI, 0, Math.PI / 2), domeMat, 0, 0, STAGE_Z);
      dome.scale.y = 0.92;
      const rimMat = basic(0xecfcff);
      add(new THREE.TorusGeometry(10.6, 0.18, 8, 64, Math.PI), rimMat, 0, 0, STAGE_Z).scale.y = 0.92;
      add(new THREE.TorusGeometry(9.85, 0.08, 6, 64, Math.PI), matNeonMag, 0, 0, STAGE_Z - 0.35).scale.y = 0.92;
      const ribMat = basic(0x6f5bd6);
      for (let k = 1; k < 6; k++) {
        const rib = add(new THREE.TorusGeometry(10.55, 0.07, 5, 32, Math.PI / 2), ribMat, 0, 0, STAGE_Z, { ry: k * Math.PI / 6 });
        rib.scale.y = 0.92;
      }

      // Stage backdrop & DJ console
      add(new THREE.PlaneGeometry(14, 7.2), basic(0xffffff, { map: backdropTexture() }), 0, 3.9, STAGE_Z - 8.3);
      add(new THREE.PlaneGeometry(14.5, 7.7), basic(0x090517), 0, 3.88, STAGE_Z - 8.35);
      // DJ console booth centered cleanly
      box(3.8, 1.05, 1.2, matMetalDark, 0, 0.56, STAGE_Z - 6.0);
      box(3.9, 0.08, 1.28, matMetalTrim, 0, 1.12, STAGE_Z - 6.0);
      box(3.7, 0.06, 0.04, matNeonCyan, 0, 0.98, STAGE_Z - 5.38);
      box(3.7, 0.05, 0.04, matNeonVio, 0, 0.24, STAGE_Z - 5.38);
      blockRect(0, STAGE_Z - 6.0, 4.1, 1.45);

      // Canopy fascia sign ("WorldVibe") in a clean 3D bezel frame
      box(5.6, 1.25, 0.26, matMetalDark, 0, 10.65, STAGE_Z - 0.05);
      const wvSign = add(
        new THREE.PlaneGeometry(5.2, 1.02),
        basic(0xffffff, { map: signTexture("WorldVibe", null, 512, 104, "#e8fcff", "#8f6bff"), transparent: false }),
        0, 10.65, STAGE_Z + 0.1
      );
      wvSign.material.side = THREE.DoubleSide;
      addGlow("lg", 0, 10.65, STAGE_Z + 0.55, 0x8feeff);

      // Three concentric hanging neon rings
      const ringDefs = [
        [4.6, matNeonCyan, COL.cyan, 15.6],
        [3.4, matNeonVio, COL.vio, 14.2],
        [2.2, matNeonMag, COL.teal, 12.9]
      ];
      const ringMeshes = ringDefs.map(([rad, mat, glowCol, y]) => {
        const m = add(new THREE.TorusGeometry(rad, 0.11, 8, 56), mat, 0, y, STAGE_Z + 1.5);
        m.rotation.x = Math.PI / 2 - 0.22;
        for (let i = 0; i < 6; i++) {
          const a = i * 1.0472;
          addGlow("md", Math.cos(a) * rad, y, STAGE_Z + 1.5 + Math.sin(a) * rad * 0.97, glowCol);
        }
        return m;
      });
      updaters.push((t) => ringMeshes.forEach((m, i) => { m.rotation.z = t * 0.00012 * (i % 2 ? -1 : 1); }));

      // Truss towers + vertical speaker stacks
      const speakerConeMat = basic(0x2a2f4c);
      const speakerBoxMat = lam(0x0b0c16);
      [-14, 14].forEach((x) => {
        box(0.55, 16, 0.55, matMetalDark, x, 8, STAGE_Z + 6);
        box(1.8, 5.8, 1.7, speakerBoxMat, x * 0.93, 2.9, STAGE_Z + 3.4);
        [1.1, 3.9].forEach((y) => {
          add(new THREE.CircleGeometry(0.62, 18), speakerConeMat, x * 0.93, y, STAGE_Z + 4.26);
        });
        blockRect(x * 0.93, STAGE_Z + 3.4, 2.0, 1.9);
        blockRect(x, STAGE_Z + 6, 0.8, 0.8);
      });
      box(28, 0.5, 0.5, matMetalDark, 0, 15.9, STAGE_Z + 6);
      box(28, 0.3, 0.3, matMetalDark, 0, 14.9, STAGE_Z + 6);

      // Sweeping spotlight beams (controlled by graphics quality level)
      const beamColors = [COL.cyan, COL.mag, COL.vio, COL.teal, COL.mag, COL.cyan, COL.vio, COL.teal];
      const fixtureMat = lam(0x222544);
      const beams = beamColors.map((col, i) => {
        const len = 22;
        const g = new THREE.ConeGeometry(1.65, len, 12, 1, true);
        g.translate(0, -len / 2, 0);
        g.rotateX(-Math.PI / 2);
        const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({
          color: lin(col),
          transparent: true,
          opacity: 0.095,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide
        }));
        const x = -12 + i * (24 / 7);
        m.position.set(x, 15.3, STAGE_Z + 6);
        m.frustumCulled = false;
        group.add(m);
        box(0.5, 0.4, 0.5, fixtureMat, x, 15.3, STAGE_Z + 6);
        addGlow("sm", x, 15.05, STAGE_Z + 6, col);
        return { m, i, x };
      });
      updaters.push((t) => beams.forEach((b) => {
        if (!b.m.visible) return;
        const sw = Math.sin(t * 0.0006 + b.i * 0.9) * 6.5;
        b.m.lookAt(b.x * 0.35 + sw, 0.2, STAGE_Z - 1 + Math.cos(t * 0.0005 + b.i) * 3);
      }));

      // Controlled atmospheric stage haze
      const hazeMat = new THREE.MeshBasicMaterial({
        map: glowTex,
        color: lin(0xd78cff),
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const hazePlanes = [[-6, 1.4, 0], [5, 1.8, 0.8], [0, 2.4, -1.2]].map(([dx, y, dz]) => {
        const h = add(new THREE.PlaneGeometry(12, 5), hazeMat, dx, y, STAGE_Z + 3 + dz);
        h.renderOrder = 4;
        return h;
      });

      // ---------------- tiered amphitheater seating wings ----------------
      // Fake capsule/sphere crowd placeholders intentionally removed.
      [-1, 1].forEach((side) => {
        const phi0 = side > 0 ? 0.70 : -1.48, span = 0.78;
        for (let tier = 0; tier < 4; tier++) {
          const r = 12.4 + tier * 1.7, h = 0.38 * (tier + 1);
          const cyl = add(
            new THREE.CylinderGeometry(r, r, h, 32, 1, true, phi0, span),
            lam(0x262b46, { side: THREE.DoubleSide }),
            0, h / 2, STAGE_Z
          );
          cyl.material.side = THREE.DoubleSide;
          const top = add(
            new THREE.RingGeometry(r, r + 1.6, 24, 1, phi0 - Math.PI / 2, span),
            matSeatTop,
            0, h, STAGE_Z
          );
          top.rotation.x = -Math.PI / 2;
        }
        blockRect(side * 13.6, STAGE_Z + 5.6, 10.8, 9.6);
      });

      const plazaBoundary = [[-24, -21], [-18, -23.5], [18, -23.5], [24, -21], [26, 18], [22, 23], [-22, 23], [-26, 18]];
      const deferredSeats = [];

      function distToObstacle(x, z) {
        let best = 999;
        for (let i = 0; i < blocked.length; i++) {
          const ob = blocked[i];
          let d;
          if (ob.type === "circle") {
            d = Math.hypot(x - ob.x, z - ob.z) - ob.r;
          } else {
            const dx = Math.max(Math.abs(x - ob.x) - ob.w * 0.5, 0);
            const dz = Math.max(Math.abs(z - ob.z) - ob.d * 0.5, 0);
            d = Math.hypot(dx, dz);
          }
          if (d < best) best = d;
        }
        return best;
      }

      function pointInPlaza(x, z) {
        let inside = false;
        for (let i = 0, j = plazaBoundary.length - 1; i < plazaBoundary.length; j = i++) {
          const xi = plazaBoundary[i][0], zi = plazaBoundary[i][1];
          const xj = plazaBoundary[j][0], zj = plazaBoundary[j][1];
          if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / ((zj - zi) || 1e-9) + xi)) {
            inside = !inside;
          }
        }
        return inside;
      }

      function distToPlazaBoundary(x, z) {
        let best = 999;
        for (let i = 0; i < plazaBoundary.length; i++) {
          const x1 = plazaBoundary[i][0], z1 = plazaBoundary[i][1];
          const x2 = plazaBoundary[(i + 1) % plazaBoundary.length][0], z2 = plazaBoundary[(i + 1) % plazaBoundary.length][1];
          const dx = x2 - x1, dz = z2 - z1, l2 = dx * dx + dz * dz;
          const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / l2)) : 0;
          const d = Math.hypot(x - (x1 + t * dx), z - (z1 + t * dz));
          if (d < best) best = d;
        }
        return best;
      }

      function resolveSafeSeatExit(candidates) {
        let best = null;
        for (let i = 0; i < candidates.length; i++) {
          const c = candidates[i];
          if (!pointInPlaza(c.x, c.z)) continue;
          const objClear = distToObstacle(c.x, c.z);
          const bndClear = distToPlazaBoundary(c.x, c.z);
          const score = Math.min(objClear, bndClear);
          if (!best || score > best.score) {
            best = { x: c.x, z: c.z, exitYaw: c.exitYaw, score };
          }
        }
        return best || candidates[0];
      }

      // ---------------- warm fire-pit lounges (functional seating) ----------------
      const padMat = lam(0x27303d);
      const pitBowlMat = lam(0x1e1a20);
      const fireFlames = [];
      let seatCounter = 0;
      [[-13, 12], [13, 12], [-13.5, 3.2], [13.5, 3.2]].forEach(([px, pz], pitIdx) => {
        disc(3.1, padMat, px, 0.02, pz, 32);
        const rim = add(
          new THREE.TorusGeometry(3.1, 0.05, 5, 36),
          matEdgeTeal,
          px, 0.04, pz
        );
        rim.rotation.x = Math.PI / 2;
        add(new THREE.CylinderGeometry(0.62, 0.52, 0.42, 14), pitBowlMat, px, 0.21, pz);
        for (let f = 0; f < 3; f++) {
          const flame = add(
            new THREE.ConeGeometry(0.2 - f * 0.03, 0.6 + f * 0.1, 6),
            basic(f === 1 ? 0xffd27a : 0xff7a2a),
            px + (f - 1) * 0.16, 0.62, pz + (f % 2) * 0.08
          );
          fireFlames.push({ m: flame, ph: rand() * 6, base: 0.6 + f * 0.1 });
        }
        addGlow("lg", px, 0.9, pz, 0xff8a3a);
        addGlow("md", px, 0.6, pz, 0xffc27a);
        blockCircle(px, pz, 0.95);

        for (let b = 0; b < 4; b++) {
          const a = b * 1.5708 + 0.78 + (px > 0 ? 0 : 0.3);
          const bx = px + Math.cos(a) * 2.15;
          const bz = pz + Math.sin(a) * 2.15;
          box(1.8, 0.1, 0.55, matWood, bx, 0.46, bz, { ry: -a + Math.PI / 2 });
          box(1.7, 0.42, 0.4, matWoodDark, bx, 0.22, bz, { ry: -a + Math.PI / 2 });
          blockCircle(bx, bz, 0.72);

          // Defer seat exit computation until all scene obstacles are registered
          if (interactions) {
            const ox = Math.cos(a), oz = Math.sin(a);
            const tx = -oz, tz = ox;
            deferredSeats.push({
              id: "pc_fireseat_" + pitIdx + "_" + b,
              label: "SIT BY FIRE",
              // Trigger on the unobstructed outer edge so players don't need to enter the narrow pit gap
              x: bx + ox * 1.10,
              z: bz + oz * 1.10,
              radius: 1.65,
              seatX: bx,
              seatZ: bz,
              seatY: -0.10,
              facingYaw: Math.atan2(-ox, -oz),
              candidates: [
                { x: bx + tx * 1.32, z: bz + tz * 1.32, exitYaw: Math.atan2(tx, tz) },
                { x: bx - tx * 1.32, z: bz - tz * 1.32, exitYaw: Math.atan2(-tx, -tz) },
                { x: bx + tx * 1.18, z: bz + tz * 1.18, exitYaw: Math.atan2(tx, tz) },
                { x: bx - tx * 1.18, z: bz - tz * 1.18, exitYaw: Math.atan2(-tx, -tz) },
                { x: bx + ox * 1.24, z: bz + oz * 1.24, exitYaw: Math.atan2(ox, oz) },
                { x: bx + (tx * 0.7 + ox * 0.7) * 1.24, z: bz + (tz * 0.7 + oz * 0.7) * 1.24, exitYaw: Math.atan2(tx + ox, tz + oz) },
                { x: bx + (-tx * 0.7 + ox * 0.7) * 1.24, z: bz + (-tz * 0.7 + oz * 0.7) * 1.24, exitYaw: Math.atan2(-tx + ox, -tz + oz) }
              ]
            });
          }
        }
      });
      updaters.push((t) => fireFlames.forEach((f) => {
        const s = 0.88 + 0.22 * Math.sin(t * 0.012 + f.ph) + 0.08 * Math.sin(t * 0.03 + f.ph * 2);
        f.m.scale.set(s, s * 1.1, s);
      }));

      // ---------------- walkway bollard lamps, string lights, flower beds ----------------
      const bollards = [], lampXs = [-5.8, 5.8];
      for (let z = 19; z >= -3; z -= 4) {
        lampXs.forEach((x) => {
          bollards.push({ x, y: 0.5, z });
          addGlow("md", x, 1.08, z, COL.warm);
        });
      }
      instanced(new THREE.CylinderGeometry(0.1, 0.12, 1.0, 8), lam(0x20222e), bollards, true);
      instanced(new THREE.SphereGeometry(0.15, 8, 6), basic(0xffe2b0), bollards.map((b) => ({ x: b.x, y: 1.05, z: b.z })), true);

      // Tall lamp poles + catenary string lights
      const poles = [];
      [18, 9, 0, -7].forEach((z) => [-7.2, 7.2].forEach((x) => poles.push({ x, z })));
      instanced(new THREE.CylinderGeometry(0.07, 0.09, 4.6, 6), lam(0x181a26), poles.map((p) => ({ x: p.x, y: 2.3, z: p.z })), true);
      function stringLight(a, b, sag, n) {
        for (let i = 0; i <= n; i++) {
          const t = i / n;
          addGlow(
            "sm",
            a.x + (b.x - a.x) * t,
            a.y + (b.y - a.y) * t - Math.sin(Math.PI * t) * sag,
            a.z + (b.z - a.z) * t,
            COL.warm
          );
        }
      }
      [18, 9, 0].forEach((z) => {
        [-7.2, 7.2].forEach((x) => stringLight({ x, y: 4.5, z }, { x, y: 4.5, z: z - 9 }, 0.7, 14));
      });
      [18, 9, 0, -7].forEach((z) => stringLight({ x: -7.2, y: 4.5, z }, { x: 7.2, y: 4.5, z }, 0.9, 18));

      // Flower beds (instanced blooms) + hedges
      const flowers = [], bushes = [], bedMat = lam(0x3a3548), soilMat = lam(0x1d1b25);
      const bloomCols = [0xff5fd0, 0xc78bff, 0x7b9bff, 0xffffff, 0xff8cb0, 0x5be0ff, 0xffb85c];
      [-1, 1].forEach((side) => {
        [[14.5, 4.2], [6.0, 5.2], [-1.5, 4.0]].forEach(([z0, len]) => {
          const cx = side * 7.2, cz = z0;
          box(2.6, 0.36, len, bedMat, cx, 0.18, cz);
          box(2.3, 0.06, len - 0.3, soilMat, cx, 0.39, cz);
          blockRect(cx, cz, 2.6, len);
          for (let i = 0; i < 30; i++) {
            flowers.push({
              x: cx + (rand() - 0.5) * 2.2,
              y: 0.5 + rand() * 0.3,
              z: cz + (rand() - 0.5) * (len - 0.4),
              sx: 1,
              c: bloomCols[(rand() * bloomCols.length) | 0]
            });
          }
          for (let i = 0; i < 3; i++) {
            bushes.push({
              x: cx + (rand() - 0.5) * 1.6,
              y: 0.6,
              z: cz - len / 2 + 0.7 + i * (len - 1.4) / 2,
              sx: 1, sy: 0.8, sz: 1,
              c: 0x1f5a45
            });
          }
          for (let i = 0; i < 4; i++) addGlow("sm", cx + (rand() - 0.5) * 2, 0.7, cz + (rand() - 0.5) * len, 0xd9a6ff);
        });
      });
      instanced(new THREE.IcosahedronGeometry(0.11, 0), lam(0xffffff, { emissive: 0x331133 }), flowers, true);
      instanced(new THREE.IcosahedronGeometry(0.5, 1), lam(0xffffff), bushes, true);

      // Wooden benches along the promenade (functional seating)
      [[-8.9, 15.2], [8.9, 15.2], [-8.9, 6.6], [8.9, 6.6]].forEach(([x, z], i) => {
        // Flowerbeds sit directly on the promenade side (x=±7.2, width 2.6 → ±5.9..±8.5),
        // so face & exit toward the unobstructed open lounge side (outward).
        const outSign = x < 0 ? -1 : 1;
        const outYaw = outSign > 0 ? Math.PI / 2 : -Math.PI / 2;
        box(0.55, 0.1, 1.8, matWood, x, 0.46, z);
        box(0.4, 0.42, 1.7, matWoodDark, x, 0.22, z);
        blockRect(x, z, 0.8, 1.9);

        if (interactions) {
          deferredSeats.push({
            id: "pc_bench_" + i,
            label: "SIT ON BENCH",
            x: x + outSign * 0.95,
            z,
            radius: 1.65,
            seatX: x,
            seatZ: z,
            seatY: -0.10,
            facingYaw: outYaw,
            candidates: [
              { x: x + outSign * 0.95, z, exitYaw: outYaw },
              { x, z: z - 1.55, exitYaw: Math.PI },
              { x, z: z + 1.55, exitYaw: 0 }
            ]
          });
        }
      });

      // ---------------- glowing cyan crystal trees (left/right) + park trees ----------------
      const glowTrunks = [], glowCanopy = [];
      [[-11.5, 16], [11.5, 16], [-11.5, 8.6], [11.5, 8.6], [-19, 6.5], [19, 6.5], [-18, 17], [18, 17]].forEach(([x, z]) => {
        glowTrunks.push({ x, y: 1.4, z, sy: 1 });
        [[0, 3.6, 0, 1.25], [0.8, 3.1, 0.4, 0.9], [-0.7, 3.0, -0.5, 1.0]].forEach(([dx, y, dz, s]) => {
          glowCanopy.push({ x: x + dx, y, z: z + dz, sx: s, sy: s * 0.85, sz: s });
        });
        addGlow("lg", x, 3.4, z, 0x8fdcff);
        addGlow("md", x + 0.8, 3.0, z + 0.3, 0xc7f4ff);
        blockCircle(x, z, 0.55);
      });
      instanced(new THREE.CylinderGeometry(0.16, 0.26, 2.8, 7), lam(0x2a2230), glowTrunks, true);
      instanced(new THREE.IcosahedronGeometry(1, 1), basic(0x57b4f5), glowCanopy, true);

      const parkTrunks = [], parkCanopy = [];
      for (let i = 0; i < 30; i++) {
        let x = 0, z = 0, tries = 0;
        do {
          const a = rand() * Math.PI * 2, rr = 25 + rand() * 9;
          x = Math.cos(a) * rr * 1.05; z = Math.sin(a) * rr * 0.9;
        } while ((Math.abs(x) < 15 && z < -9) && ++tries < 30);
        if (Math.abs(x) < 15 && z < -9) continue;
        const s = 0.9 + rand() * 0.8;
        parkTrunks.push({ x, y: 1.3 * s, z, sy: s });
        parkCanopy.push({ x, y: 3.6 * s, z, sx: 1.9 * s, sy: 1.6 * s, sz: 1.9 * s, c: [0x1b4d3d, 0x24604a, 0x1a3f46][i % 3] });
        if (i % 4 === 0) addGlow("sm", x + 0.6, 3.2 * s, z + 0.6, COL.warm);
      }
      instanced(new THREE.CylinderGeometry(0.2, 0.3, 2.6, 6), lam(0x2a2018), parkTrunks, true);
      instanced(new THREE.IcosahedronGeometry(1, 1), lam(0xffffff), parkCanopy, true);

      // ---------------- 3D welcome entrance arch ("WELCOME TO WORLDVIBE") ----------------
      const GZ = 21.4;
      const archNeonMat = basic(COL.cyan);
      const archVioMat = basic(COL.vio);
      [-6.2, 6.2].forEach((x) => {
        // Outer structural pillar + subtle beveled cap & foot plinth
        box(0.62, 5.5, 0.62, matMetalDark, x, 2.75, GZ);
        box(0.86, 0.32, 0.86, matMetalTrim, x, 0.16, GZ);
        box(0.76, 0.24, 0.76, matMetalTrim, x, 5.42, GZ);
        // Inner cyan neon edge + outer violet accent strip
        box(0.11, 5.05, 0.11, archNeonMat, x * 0.945, 2.65, GZ + 0.32);
        box(0.065, 4.9, 0.065, archVioMat, x * 1.055, 2.65, GZ + 0.30);
        addGlow("md", x, 1.0, GZ + 0.36, COL.cyan);
        addGlow("md", x, 3.4, GZ + 0.36, COL.cyan);
        blockRect(x, GZ, 0.92, 0.92);
      });
      // Main lintel beam + rounded corner braces
      box(13.1, 0.56, 0.62, matMetalDark, 0, 5.48, GZ);
      box(12.2, 0.11, 0.11, archNeonMat, 0, 5.14, GZ + 0.32);
      box(12.4, 0.07, 0.07, archVioMat, 0, 5.76, GZ + 0.31);
      // 3D curved top halo arch crowning the entrance
      const topArc = add(new THREE.TorusGeometry(6.2, 0.08, 6, 48, Math.PI), archNeonMat, 0, 5.48, GZ + 0.12);
      topArc.scale.y = 0.28;
      // 3D framed entrance sign box displaying "WELCOME TO WORLDVIBE"
      box(9.6, 1.56, 0.34, matMetalDark, 0, 6.42, GZ);
      box(9.82, 0.08, 0.42, matMetalTrim, 0, 7.22, GZ);
      box(9.82, 0.08, 0.42, matMetalTrim, 0, 5.62, GZ);
      const gateTex = signTexture("WELCOME TO WORLDVIBE", "PULSE COMMONS", 1024, 168, "#41f2ff", "#c79bff");
      const gateSignMat = basic(0xffffff, { map: gateTex });
      const gateFront = add(new THREE.PlaneGeometry(9.2, 1.42), gateSignMat, 0, 6.42, GZ + 0.19);
      const gateBack = add(new THREE.PlaneGeometry(9.2, 1.42), gateSignMat, 0, 6.42, GZ - 0.19, { ry: Math.PI });
      gateFront.name = "WelcomeSignFront";
      gateBack.name = "WelcomeSignBack";
      addGlow("lg", 0, 6.4, GZ + 0.65, COL.cyan);
      addGlow("lg", -4.2, 5.45, GZ + 0.36, COL.cyan);
      addGlow("lg", 4.2, 5.45, GZ + 0.36, COL.cyan);
      updaters.push((t) => {
        const k = 0.84 + 0.16 * Math.sin(t * 0.0028);
        archNeonMat.color.copy(lin(COL.cyan)).multiplyScalar(k);
        const kv = 0.78 + 0.22 * Math.sin(t * 0.0022 + 1.4);
        archVioMat.color.copy(lin(COL.vio)).multiplyScalar(kv);
      });

      // Resolve all deferred seat exits now that every plaza obstacle is in `blocked`
      if (interactions && deferredSeats.length) {
        deferredSeats.forEach((s) => {
          const exit = resolveSafeSeatExit(s.candidates);
          interactions.push({
            id: s.id,
            type: "seat",
            label: s.label,
            x: s.x,
            z: s.z,
            radius: s.radius,
            seatX: s.seatX,
            seatZ: s.seatZ,
            seatY: s.seatY,
            facingYaw: s.facingYaw,
            standX: exit.x,
            standZ: exit.z,
            exitYaw: exit.exitYaw
          });
          seatCounter++;
        });
      }

      // ---------------- light pools on the ground (fake reflections) ----------------
      const poolMat = (c, o) => new THREE.MeshBasicMaterial({
        map: glowTex,
        color: lin(c),
        transparent: true,
        opacity: o,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      [
        [0, GZ - 1.5, 9, COL.cyan, 0.34],
        [0, 12, 8, COL.teal, 0.13],
        [0, 2, 9, COL.vio, 0.18],
        [0, -8, 20, COL.mag, 0.28],
        [0, STAGE_Z + 1, 14, COL.cyan, 0.26],
        [-13, 12, 7, 0xff8a3a, 0.26],
        [13, 12, 7, 0xff8a3a, 0.26],
        [-13.5, 3.2, 7, 0xff8a3a, 0.24],
        [13.5, 3.2, 7, 0xff8a3a, 0.24]
      ].forEach(([x, z, s, c, o]) => {
        const p = add(new THREE.PlaneGeometry(s, s), poolMat(c, o), x, 0.05, z);
        p.rotation.x = -Math.PI / 2;
        p.renderOrder = 3;
      });

      // ---------------- fireworks ----------------
      const FW = 3, PER = 56, fwPos = new Float32Array(FW * PER * 3), fwCol = new Float32Array(FW * PER * 3);
      const fwGeo = new THREE.BufferGeometry();
      fwGeo.setAttribute("position", new THREE.BufferAttribute(fwPos, 3));
      fwGeo.setAttribute("color", new THREE.BufferAttribute(fwCol, 3));
      const fwPts = new THREE.Points(fwGeo, new THREE.PointsMaterial({
        size: 0.9,
        map: glowTex,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false
      }));
      fwPts.frustumCulled = false;
      group.add(fwPts);
      const bursts = [];
      const fwPalette = [[1, 0.15, 0.72], [0.08, 0.92, 1], [1, 0.72, 0.16], [0.38, 0.26, 1]];
      for (let b = 0; b < FW; b++) {
        const vel = [];
        for (let i = 0; i < PER; i++) {
          const th = rand() * 6.283, ph = Math.acos(2 * rand() - 1), sp = 3.5 + rand() * 4.5;
          vel.push([Math.sin(ph) * Math.cos(th) * sp, Math.cos(ph) * sp, Math.sin(ph) * Math.sin(th) * sp]);
        }
        bursts.push({ vel, t0: -1 - b * 1500, cx: 0, cy: 0, cz: 0, col: fwPalette[0] });
      }
      updaters.push((t) => {
        if (!fwPts.visible) return;
        bursts.forEach((bu, b) => {
          const age = (t - bu.t0) / 1000;
          if (age > 3.8 + b * 0.6) {
            bu.t0 = t;
            bu.cx = (rand() - 0.5) * 34;
            bu.cy = 20 + rand() * 9;
            bu.cz = STAGE_Z - 6 - rand() * 14;
            bu.col = fwPalette[(rand() * 4) | 0];
          }
          const a = Math.max(0, (t - bu.t0) / 1000), fade = Math.max(0, 1 - a / 2.6);
          for (let i = 0; i < PER; i++) {
            const o = (b * PER + i) * 3, v = bu.vel[i];
            fwPos[o] = bu.cx + v[0] * a * 0.8;
            fwPos[o + 1] = bu.cy + v[1] * a * 0.8 - 2.2 * a * a;
            fwPos[o + 2] = bu.cz + v[2] * a * 0.8;
            fwCol[o] = bu.col[0] * fade;
            fwCol[o + 1] = bu.col[1] * fade;
            fwCol[o + 2] = bu.col[2] * fade;
          }
        });
        fwGeo.attributes.position.needsUpdate = true;
        fwGeo.attributes.color.needsUpdate = true;
      });

      // ---------------- glow layers (fake bloom) ----------------
      const glowLayers = [];
      function glowPoints(list, size, opacity) {
        if (!list.length) return;
        const pos = new Float32Array(list.length * 3), col = new Float32Array(list.length * 3), c = new THREE.Color();
        list.forEach((p, i) => {
          pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
          c.copy(lin(p.c));
          col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
        });
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        g.setAttribute("color", new THREE.BufferAttribute(col, 3));
        const mat = new THREE.PointsMaterial({
          size,
          map: glowTex,
          vertexColors: true,
          transparent: true,
          opacity,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        });
        const pts = new THREE.Points(g, mat);
        pts.frustumCulled = false;
        group.add(pts);
        glowLayers.push({ pts, mat, baseOpacity: opacity });
      }
      glowPoints(glows.sm, 0.5, 0.9);
      glowPoints(glows.md, 1.1, 0.48);
      glowPoints(glows.lg, 2.3, 0.28);

      // ---------------- sky + distant skyline ----------------
      const sky = new THREE.Mesh(
        new THREE.SphereGeometry(150, 28, 16),
        new THREE.MeshBasicMaterial({ map: skyTexture(), side: THREE.BackSide, depthWrite: false, fog: false })
      );
      sky.frustumCulled = false; sky.renderOrder = -100; group.add(sky);
      const city = new THREE.Mesh(
        new THREE.CylinderGeometry(118, 118, 42, 40, 1, true),
        new THREE.MeshBasicMaterial({ map: skylineTexture(), side: THREE.BackSide, transparent: true, depthWrite: false, fog: false })
      );
      city.position.y = 19; city.frustumCulled = false; city.renderOrder = -90; group.add(city);

      // Adaptive graphics profile hook
      function setQuality(level) {
        const q = level === "LOW" || level === "HIGH" ? level : "BALANCED";
        const beamCount = q === "LOW" ? 2 : (q === "BALANCED" ? 4 : beams.length);
        beams.forEach((b, idx) => { b.m.visible = idx < beamCount; });
        hazePlanes.forEach((h) => { h.visible = q !== "LOW"; });
        hazeMat.opacity = q === "HIGH" ? 0.26 : 0.16;
        fwPts.visible = q !== "LOW";
        glowLayers.forEach((gl, i) => {
          gl.pts.visible = q !== "LOW" || i === 0;
          gl.mat.opacity = q === "HIGH" ? gl.baseOpacity : (q === "BALANCED" ? gl.baseOpacity * 0.85 : gl.baseOpacity * 0.7);
        });
      }
      setQuality(api && (api.quality === "LOW" || api.quality === "HIGH" || api.quality === "BALANCED") ? api.quality : "BALANCED");

      console.info("WorldVibe Pulse Commons ready:", { seatsRegistered: seatCounter, fakeCrowdRemoved: true });

      return {
        boundary: plazaBoundary,
        setQuality,
        getGroundHeight,
        update(time) { for (let i = 0; i < updaters.length; i++) updaters[i](time); }
      };
    }
  };
})();
