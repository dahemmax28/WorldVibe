// ============================================================================
// PULSE COMMONS - neon dusk plaza
// Built for low-end Android WebView (Samsung A05 class):
//  - everything repeated is an InstancedMesh (few draw calls)
//  - glow/bloom is faked with 3 additive Points layers (no post-processing)
//  - zero extra real-time lights, no shadow maps needed
//  - all textures are small procedural canvases (no download, no big GLB)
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

  // three r147 treats hex colours as linear, which washes everything out under
  // sRGB output. Convert once so the palette looks like the hex codes written here.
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
      g.fillStyle = "#0f1320"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 40; i++) {
        g.fillStyle = "rgba(" + (30 + r() * 30 | 0) + "," + (40 + r() * 30 | 0) + "," + (70 + r() * 40 | 0) + "," + (0.05 + r() * 0.06) + ")";
        g.beginPath(); g.ellipse(r() * w, r() * h, 30 + r() * 90, 20 + r() * 60, r() * 3, 0, 7); g.fill();
      }
      for (let v = 0; v < 22; v++) {
        let x = r() * w, y = r() * h, a = r() * 6.28;
        g.strokeStyle = "rgba(205,220,240," + (0.12 + r() * 0.2) + ")";
        g.lineWidth = 0.6 + r() * 1.4;
        g.beginPath(); g.moveTo(x, y);
        for (let s = 0; s < 34; s++) {
          a += (r() - 0.5) * 1.1; x += Math.cos(a) * 16; y += Math.sin(a) * 16;
          g.lineTo(x, y);
          if (r() < 0.08) { // small branch
            g.moveTo(x, y); g.lineTo(x + Math.cos(a + 1) * 22, y + Math.sin(a + 1) * 22); g.moveTo(x, y);
          }
        }
        g.stroke();
      }
    }, 1, 5);
  }

  function pavingTexture() {
    return canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = "#3a4150"; g.fillRect(0, 0, w, h);
      const r = rng(5);
      for (let i = 0; i < 160; i++) { g.fillStyle = "rgba(255,255,255," + (r() * 0.05) + ")"; g.fillRect(r() * w, r() * h, 20 + r() * 40, 20 + r() * 40); }
      g.strokeStyle = "rgba(10,12,20,.55)"; g.lineWidth = 3;
      for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); }
    }, 1, 7);
  }

  function plazaFloorTextures() {
    const rings = [[0.16, "#ff4fd8", 3], [0.30, "#41f2ff", 2], [0.44, "#8f6bff", 3], [0.70, "#41f2ff", 2], [0.93, "#ff4fd8", 4]];
    const diffuse = canvasTex(1024, 1024, (g, w, h) => {
      g.fillStyle = "#121624"; g.fillRect(0, 0, w, h);
      const r = rng(21);
      for (let v = 0; v < 30; v++) {
        let x = r() * w, y = r() * h, a = r() * 6.28;
        g.strokeStyle = "rgba(190,205,235," + (0.08 + r() * 0.16) + ")"; g.lineWidth = 0.8 + r() * 1.5;
        g.beginPath(); g.moveTo(x, y);
        for (let s = 0; s < 40; s++) { a += (r() - 0.5); x += Math.cos(a) * 24; y += Math.sin(a) * 24; g.lineTo(x, y); }
        g.stroke();
      }
    });
    const emissive = canvasTex(1024, 1024, (g, w, h) => {
      g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
      rings.forEach(([rad, col, lw]) => {
        g.strokeStyle = col; g.lineWidth = lw; g.shadowColor = col; g.shadowBlur = 10;
        g.beginPath(); g.arc(w / 2, h / 2, rad * w / 2, 0, 6.2832); g.stroke();
      });
      g.shadowBlur = 0;
      g.strokeStyle = "rgba(65,242,255,.55)"; g.lineWidth = 2; // radial spokes
      for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * w * 0.17, h / 2 + Math.sin(a) * w * 0.17); g.lineTo(w / 2 + Math.cos(a) * w * 0.29, h / 2 + Math.sin(a) * w * 0.29); g.stroke(); }
    });
    return { diffuse, emissive };
  }

  function signTexture(text, sub, w, h) {
    return canvasTex(w, h, (g) => {
      g.fillStyle = "#0b1230"; g.fillRect(0, 0, w, h);
      g.strokeStyle = "#41f2ff"; g.lineWidth = 6; g.shadowColor = "#41f2ff"; g.shadowBlur = 14; g.strokeRect(8, 8, w - 16, h - 16);
      g.shadowBlur = 12; g.fillStyle = "#e9fdff"; g.shadowColor = "#41f2ff";
      g.font = "bold " + Math.round(h * (sub ? 0.46 : 0.58)) + "px Roboto, Arial, sans-serif";
      g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(text, w / 2, sub ? h * 0.40 : h * 0.52);
      if (sub) { g.font = "bold " + Math.round(h * 0.2) + "px Roboto, Arial, sans-serif"; g.fillStyle = "#ff9be9"; g.shadowColor = "#ff4fd8"; g.fillText(sub, w / 2, h * 0.76); }
    });
  }

  function backdropTexture() {
    return canvasTex(1024, 512, (g, w, h) => {
      const bg = g.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#1a0e3d"); bg.addColorStop(1, "#2b1156");
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = "lighter";
      const cx = w / 2;
      const rad = g.createRadialGradient(cx, h * 0.62, 10, cx, h * 0.62, 260);
      rad.addColorStop(0, "rgba(255,120,235,.75)"); rad.addColorStop(0.5, "rgba(130,90,255,.25)"); rad.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = rad; g.fillRect(0, 0, w, h);
      function urn(x, flip) {
        g.save(); g.translate(x, h * 0.55); g.scale(flip, 1);
        for (let i = 0; i < 6; i++) {
          g.strokeStyle = i % 2 ? "rgba(65,242,255,.85)" : "rgba(255,90,225,.9)"; g.lineWidth = 5 - i * 0.5;
          g.beginPath(); g.moveTo(0, 190 - i * 14);
          g.bezierCurveTo(70 - i * 6, 120, 90 - i * 8, 10, 25 - i * 3, -70 - i * 6);
          g.bezierCurveTo(-5, -120 - i * 8, -35 + i * 4, -150 - i * 8, -10, -185 + i * 6);
          g.stroke();
        }
        g.restore();
      }
      urn(cx - 175, 1); urn(cx + 175, -1); urn(cx - 105, 1); urn(cx + 105, -1);
      for (let i = 0; i < 28; i++) { // ornate fan rays
        const a = -Math.PI * 0.95 + i * Math.PI * 0.95 * 2 / 27 + Math.PI * 0.95;
        g.strokeStyle = i % 2 ? "rgba(65,242,255,.55)" : "rgba(255,120,235,.55)"; g.lineWidth = 2.2;
        g.beginPath(); g.moveTo(cx, h * 0.92); g.lineTo(cx + Math.cos(a) * 330, h * 0.92 + Math.sin(a) * 330); g.stroke();
      }
      g.fillStyle = "rgba(255,255,255,.95)"; g.beginPath(); g.ellipse(cx, h * 0.56, 22, 60, 0, 0, 6.3); g.fill();
      g.globalCompositeOperation = "source-over";
    });
  }

  function skylineTexture() {
    const r = rng(77);
    return canvasTex(2048, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      const haze = g.createLinearGradient(0, h * 0.4, 0, h);
      haze.addColorStop(0, "rgba(255,90,210,0)"); haze.addColorStop(1, "rgba(255,110,210,.45)");
      g.fillStyle = haze; g.fillRect(0, 0, w, h);
      let x = 0;
      while (x < w) {
        const bw = 26 + r() * 70, bh = 50 + r() * 150;
        g.fillStyle = "#0d0b24"; g.fillRect(x, h - bh, bw, bh);
        for (let wy = h - bh + 8; wy < h - 6; wy += 11) for (let wx = x + 5; wx < x + bw - 6; wx += 9) {
          if (r() < 0.38) { g.fillStyle = r() < 0.7 ? "rgba(255,205,130,.9)" : "rgba(120,230,255,.9)"; g.fillRect(wx, wy, 4, 5); }
        }
        x += bw + r() * 6;
      }
    });
  }

  function skyTexture() {
    const r = rng(303);
    return canvasTex(1024, 512, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, "#070a22"); gr.addColorStop(0.45, "#241c5e"); gr.addColorStop(0.72, "#5b3490"); gr.addColorStop(0.9, "#b0539c"); gr.addColorStop(1, "#d9709d");
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 170; i++) {
        g.globalAlpha = 0.3 + r() * 0.6; g.fillStyle = r() < 0.2 ? "#bfe9ff" : "#ffffff";
        const s = r() < 0.1 ? 2.4 : 1.2; g.fillRect(r() * w, r() * h * 0.55, s, s);
      }
      g.globalAlpha = 1;
    });
  }

  // --------------------------------------------------------------------------
  window.PulseCommons = {
    spawn: { x: 0, z: 18 },
    sky: { bg: "#241c5e", fog: 0x2a2060, fogDensity: 0.0105 },

    build(api) {
      const group = api.group;
      const blocked = api.blocked;
      const rand = rng(20261220);
      const COL = { cyan: 0x41f2ff, teal: 0x2ee6c7, mag: 0xff4fd8, vio: 0x8f6bff, warm: 0xffc680, fire: 0xff8f33 };
      const glowTex = glowTexture();
      const glows = { sm: [], md: [], lg: [] };
      const addGlow = (kind, x, y, z, c) => glows[kind].push({ x, y, z, c });
      const updaters = [];

      const lam = (color, o) => { const m = new THREE.MeshLambertMaterial(Object.assign({ color: lin(color) }, o || {})); if (m.emissive && o && o.emissive !== undefined) m.emissive = lin(o.emissive); return m; };
      const basic = (color, o) => new THREE.MeshBasicMaterial(Object.assign({ color: lin(color) }, o || {}));
      const dummy = new THREE.Object3D();
      const tmpC = new THREE.Color();

      function add(geo, mat, x, y, z, o) {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        if (o) { if (o.ry) m.rotation.y = o.ry; if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz; }
        group.add(m);
        return m;
      }
      function box(w, h, d, mat, x, y, z, o) { return add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, o); }
      function flat(w, d, mat, x, y, z) { const m = add(new THREE.PlaneGeometry(w, d), mat, x, y, z); m.rotation.x = -Math.PI / 2; return m; }
      function disc(r, mat, x, y, z, seg) { const m = add(new THREE.CircleGeometry(r, seg || 64), mat, x, y, z); m.rotation.x = -Math.PI / 2; return m; }
      function instanced(geo, mat, items) {
        const m = new THREE.InstancedMesh(geo, mat, items.length);
        items.forEach((it, i) => {
          dummy.position.set(it.x, it.y, it.z);
          dummy.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
          dummy.scale.set(it.sx === undefined ? 1 : it.sx, it.sy === undefined ? 1 : it.sy, it.sz === undefined ? 1 : it.sz);
          dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix);
          if (it.c !== undefined) { tmpC.copy(lin(it.c)); m.setColorAt(i, tmpC); }
        });
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
        m.frustumCulled = false;
        group.add(m);
        return m;
      }
      const blockRect = (x, z, w, d) => blocked.push({ type: "rect", x, z, w, d });
      const blockCircle = (x, z, r) => blocked.push({ type: "circle", x, z, r });

      // ---------------- ground, avenue, plaza floor ----------------
      const STAGE_Z = -16;
      flat(160, 140, lam(0x15281f), 0, -0.03, 0);
      const paving = pavingTexture();
      const marble = marbleTexture();
      const stoneMat = lam(0xffffff, { map: paving });
      const marbleMat = lam(0xffffff, { map: marble, emissive: 0x0b1020 });
      flat(6, 28, marbleMat, 0, 0.012, 8);
      flat(2.5, 28, stoneMat, -4.25, 0.014, 8);
      flat(2.5, 28, stoneMat, 4.25, 0.014, 8);
      const edge = basic(COL.teal, { transparent: true, opacity: 0.8 });
      [-3, 3].forEach((x) => box(0.07, 0.03, 28, edge, x, 0.035, 8));
      const fl = plazaFloorTextures();
      const plazaMat = lam(0xffffff, { map: fl.diffuse, emissive: 0xffffff, emissiveMap: fl.emissive, emissiveIntensity: 0.85 });
      disc(13.5, plazaMat, 0, 0.016, -8, 96);

      // stage deck (flush with the floor so avatars can dance on it)
      const deckMat = lam(0x1a1d33, { emissive: 0x120a2c });
      disc(8.4, deckMat, 0, 0.024, STAGE_Z, 64);
      [[7.4, COL.mag], [6.0, COL.cyan], [4.6, COL.vio]].forEach(([rad, col], i) => {
        const ring = add(new THREE.RingGeometry(rad - 0.07, rad, 72), basic(col), 0, 0.03 + i * 0.002, STAGE_Z);
        ring.rotation.x = -Math.PI / 2;
      });
      const deckRim = add(new THREE.TorusGeometry(8.45, 0.06, 6, 80), basic(COL.cyan), 0, 0.05, STAGE_Z);
      deckRim.rotation.x = Math.PI / 2;

      // ---------------- dome, backdrop, signage ----------------
      const domeMat = lam(0x241a4d, { emissive: 0x160d34, side: THREE.DoubleSide });
      const dome = add(new THREE.SphereGeometry(10.6, 40, 20, Math.PI, Math.PI, 0, Math.PI / 2), domeMat, 0, 0, STAGE_Z);
      dome.scale.y = 0.92;
      const rimMat = basic(0xe8fbff);
      add(new THREE.TorusGeometry(10.6, 0.16, 8, 72, Math.PI), rimMat, 0, 0, STAGE_Z).scale.y = 0.92;
      add(new THREE.TorusGeometry(9.8, 0.07, 6, 72, Math.PI), basic(COL.mag), 0, 0, STAGE_Z - 0.35).scale.y = 0.92;
      for (let k = 1; k < 6; k++) {
        const rib = add(new THREE.TorusGeometry(10.55, 0.07, 5, 40, Math.PI / 2), basic(0x6f5bd6), 0, 0, STAGE_Z, { ry: k * Math.PI / 6 });
        rib.scale.y = 0.92;
      }
      const backdrop = add(new THREE.PlaneGeometry(14, 7.2), basic(0xffffff, { map: backdropTexture() }), 0, 3.9, STAGE_Z - 8.3);
      add(new THREE.PlaneGeometry(14.4, 7.6), basic(0x0a0618), 0, 3.88, STAGE_Z - 8.34);
      const wvSign = add(new THREE.PlaneGeometry(5.2, 1.0), basic(0xffffff, { map: signTexture("WorldVibe", null, 512, 100), transparent: true }), 0, 10.7, STAGE_Z + 0.05);
      wvSign.material.side = THREE.DoubleSide;
      addGlow("lg", 0, 10.7, STAGE_Z + 0.5, 0x7fe8ff);

      // hanging neon rings
      const ringDefs = [[4.6, COL.cyan, 15.6], [3.4, COL.vio, 14.2], [2.2, COL.teal, 12.9]];
      const ringMeshes = ringDefs.map(([rad, col, y]) => {
        const m = add(new THREE.TorusGeometry(rad, 0.1, 8, 72), basic(col), 0, y, STAGE_Z + 1.5);
        m.rotation.x = Math.PI / 2 - 0.22;
        for (let i = 0; i < 6; i++) { const a = i * 1.0472; addGlow("md", Math.cos(a) * rad, y, STAGE_Z + 1.5 + Math.sin(a) * rad * 0.97, col); }
        return m;
      });
      updaters.push((t) => ringMeshes.forEach((m, i) => { m.rotation.z = t * 0.00012 * (i % 2 ? -1 : 1); }));

      // truss + speaker stacks
      const metal = lam(0x15172b, { emissive: 0x05060f });
      [-14, 14].forEach((x) => {
        box(0.55, 16, 0.55, metal, x, 8, STAGE_Z + 6);
        const spk = box(1.8, 5.8, 1.7, lam(0x0b0c16), x * 0.93, 2.9, STAGE_Z + 3.4);
        [1.1, 3.9].forEach((y) => { const cone = add(new THREE.CircleGeometry(0.62, 20), basic(0x2a2f4c), x * 0.93, y, STAGE_Z + 4.26); cone.rotation.y = 0; });
        blockRect(x * 0.93, STAGE_Z + 3.4, 2.0, 1.9); blockRect(x, STAGE_Z + 6, 0.8, 0.8);
      });
      box(28, 0.5, 0.5, metal, 0, 15.9, STAGE_Z + 6);
      box(28, 0.3, 0.3, metal, 0, 14.9, STAGE_Z + 6);

      // sweeping light beams
      const beamColors = [COL.cyan, COL.mag, COL.vio, COL.teal, COL.mag, COL.cyan, COL.vio, COL.teal];
      const beams = beamColors.map((col, i) => {
        const len = 22;
        const g = new THREE.ConeGeometry(1.7, len, 14, 1, true);
        g.translate(0, -len / 2, 0); g.rotateX(-Math.PI / 2);
        const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: lin(col), transparent: true, opacity: 0.11, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
        const x = -12 + i * (24 / 7);
        m.position.set(x, 15.3, STAGE_Z + 6);
        m.frustumCulled = false;
        group.add(m);
        box(0.5, 0.4, 0.5, lam(0x222544), x, 15.3, STAGE_Z + 6);
        addGlow("sm", x, 15.05, STAGE_Z + 6, col);
        return { m, i, x };
      });
      updaters.push((t) => beams.forEach((b) => {
        const sw = Math.sin(t * 0.0006 + b.i * 0.9) * 6.5;
        b.m.lookAt(b.x * 0.35 + sw, 0.2, STAGE_Z - 1 + Math.cos(t * 0.0005 + b.i) * 3);
      }));

      // haze over the stage
      const hazeMat = new THREE.MeshBasicMaterial({ map: glowTex, color: lin(0xd78cff), transparent: true, opacity: 0.30, blending: THREE.AdditiveBlending, depthWrite: false });
      [[-6, 1.4, 0], [5, 1.8, 0.8], [0, 2.4, -1.2]].forEach(([dx, y, dz]) => {
        const h = add(new THREE.PlaneGeometry(12, 5), hazeMat, dx, y, STAGE_Z + 3 + dz); h.renderOrder = 4;
      });

      // ---------------- tiered crowd seating (two wings) ----------------
      const wingMat = lam(0x2a2f4a), seatTop = lam(0x3a4268);
      const crowd = [];
      [-1, 1].forEach((side) => {
        const phi0 = side > 0 ? 0.70 : -1.48, span = 0.78;
        for (let tier = 0; tier < 4; tier++) {
          const r = 12.4 + tier * 1.7, h = 0.38 * (tier + 1);
          const cyl = add(new THREE.CylinderGeometry(r, r, h, 40, 1, true, side > 0 ? 0.70 : -1.48, span), wingMat, 0, h / 2, STAGE_Z); cyl.material.side = THREE.DoubleSide;
          const top = add(new THREE.RingGeometry(r, r + 1.6, 28, 1, (side > 0 ? 0.70 : -1.48) - Math.PI / 2, span), seatTop, 0, h, STAGE_Z);
          top.rotation.x = -Math.PI / 2;
          const n = 6 + tier;
          for (let k = 0; k < n; k++) {
            if (rand() < 0.2) continue;
            const phi = phi0 + 0.06 + (k + 0.5) * (span - 0.12) / n;
            crowd.push({ x: Math.sin(phi) * (r + 0.85), z: STAGE_Z + Math.cos(phi) * (r + 0.85), y: h + 0.52, ry: phi + Math.PI });
          }
        }
        blockRect(side * 13.6, STAGE_Z + 5.6, 10.8, 9.6);
      });

      // seated people (cheap capsules) shared with lounge seating
      const lounges = [];
      const pad = lam(0x2b3340);
      const wood = lam(0x6b4a33), woodDark = lam(0x3a2a22);
      const fireFlames = [];
      [[-13, 12], [13, 12], [-13.5, 3.2], [13.5, 3.2]].forEach(([px, pz]) => {
        disc(3.1, pad, px, 0.02, pz, 36);
        const rim = add(new THREE.TorusGeometry(3.1, 0.05, 5, 40), basic(COL.teal, { transparent: true, opacity: 0.6 }), px, 0.04, pz); rim.rotation.x = Math.PI / 2;
        const bowl = add(new THREE.CylinderGeometry(0.62, 0.52, 0.42, 16), lam(0x1e1a20), px, 0.21, pz);
        for (let f = 0; f < 3; f++) {
          const flame = add(new THREE.ConeGeometry(0.2 - f * 0.03, 0.6 + f * 0.1, 6), basic(f === 1 ? 0xffd27a : 0xff7a2a), px + (f - 1) * 0.16, 0.62, pz + (f % 2) * 0.08);
          fireFlames.push({ m: flame, ph: rand() * 6, base: 0.6 + f * 0.1 });
        }
        addGlow("lg", px, 0.9, pz, 0xff8a3a); addGlow("md", px, 0.6, pz, 0xffc27a);
        blockCircle(px, pz, 0.95);
        for (let b = 0; b < 4; b++) {
          const a = b * 1.5708 + 0.78 + (px > 0 ? 0 : 0.3);
          const bx = px + Math.cos(a) * 2.15, bz = pz + Math.sin(a) * 2.15;
          box(1.8, 0.1, 0.55, wood, bx, 0.46, bz, { ry: -a + Math.PI / 2 });
          box(1.7, 0.42, 0.4, woodDark, bx, 0.22, bz, { ry: -a + Math.PI / 2 });
          blockCircle(bx, bz, 0.72);
          if (rand() < 0.75) lounges.push({ x: bx + (rand() - 0.5) * 0.5, z: bz, y: 0.46 + 0.45, ry: -a - Math.PI / 2 + Math.PI });
          if (rand() < 0.5) lounges.push({ x: bx + 0.55 * Math.cos(a + 1.57), z: bz + 0.55 * Math.sin(a + 1.57), y: 0.46 + 0.45, ry: -a - Math.PI / 2 + Math.PI });
        }
      });
      updaters.push((t) => fireFlames.forEach((f) => { const s = 0.88 + 0.22 * Math.sin(t * 0.012 + f.ph) + 0.08 * Math.sin(t * 0.03 + f.ph * 2); f.m.scale.set(s, s * 1.1, s); }));

      const people = crowd.concat(lounges);
      const outfit = [0x1c2233, 0x5b3a8a, 0x2a7f86, 0xc4456a, 0xe0b04a, 0x3b6dd9, 0x2f2f3a, 0xe8e8f0, 0x4a9a63];
      const skin = [0xf1c7a1, 0xd6a07a, 0xa8714f, 0x7a4b32, 0x4b2f22];
      instanced(new THREE.CapsuleGeometry(0.19, 0.42, 3, 8), lam(0xffffff), people.map((p) => ({ x: p.x, y: p.y, z: p.z, ry: p.ry, c: outfit[(rand() * outfit.length) | 0] })));
      instanced(new THREE.SphereGeometry(0.15, 10, 8), lam(0xffffff), people.map((p) => ({ x: p.x, y: p.y + 0.52, z: p.z, c: skin[(rand() * skin.length) | 0] })));

      // ---------------- walkway lamps, string lights, flower beds ----------------
      const bollards = [], lampXs = [-5.8, 5.8];
      for (let z = 19; z >= -3; z -= 4) lampXs.forEach((x) => { bollards.push({ x, y: 0.5, z }); addGlow("md", x, 1.08, z, COL.warm); });
      instanced(new THREE.CylinderGeometry(0.1, 0.12, 1.0, 8), lam(0x20222e), bollards);
      instanced(new THREE.SphereGeometry(0.15, 8, 6), basic(0xffe2b0), bollards.map((b) => ({ x: b.x, y: 1.05, z: b.z })));

      // tall lamp poles + catenary string lights
      const poles = [];
      [18, 9, 0, -7].forEach((z) => [-7.2, 7.2].forEach((x) => poles.push({ x, z })));
      instanced(new THREE.CylinderGeometry(0.07, 0.09, 4.6, 6), lam(0x181a26), poles.map((p) => ({ x: p.x, y: 2.3, z: p.z })));
      function stringLight(a, b, sag, n) {
        for (let i = 0; i <= n; i++) {
          const t = i / n;
          addGlow("sm", a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - Math.sin(Math.PI * t) * sag, a.z + (b.z - a.z) * t, COL.warm);
        }
      }
      [18, 9, 0].forEach((z, i) => { // along each side
        [-7.2, 7.2].forEach((x) => stringLight({ x, y: 4.5, z }, { x, y: 4.5, z: z - 9 }, 0.7, 16));
      });
      [18, 9, 0, -7].forEach((z) => stringLight({ x: -7.2, y: 4.5, z }, { x: 7.2, y: 4.5, z }, 0.9, 22));

      // flower beds (instanced blooms) + hedges
      const flowers = [], bushes = [], bedMat = lam(0x3a3548), soilMat = lam(0x1d1b25);
      const bloomCols = [0xff5fd0, 0xc78bff, 0x7b9bff, 0xffffff, 0xff8cb0, 0x5be0ff, 0xffb85c];
      [-1, 1].forEach((side) => {
        [[14.5, 4.2], [6.0, 5.2], [-1.5, 4.0]].forEach(([z0, len]) => {
          const cx = side * 7.2, cz = z0;
          box(2.6, 0.36, len, bedMat, cx, 0.18, cz);
          box(2.3, 0.06, len - 0.3, soilMat, cx, 0.39, cz);
          blockRect(cx, cz, 2.6, len);
          for (let i = 0; i < 34; i++) flowers.push({ x: cx + (rand() - 0.5) * 2.2, y: 0.5 + rand() * 0.3, z: cz + (rand() - 0.5) * (len - 0.4), sx: 1, c: bloomCols[(rand() * bloomCols.length) | 0] });
          for (let i = 0; i < 3; i++) bushes.push({ x: cx + (rand() - 0.5) * 1.6, y: 0.6, z: cz - len / 2 + 0.7 + i * (len - 1.4) / 2, sx: 1, sy: 0.8, sz: 1, c: 0x1f5a45 });
          for (let i = 0; i < 4; i++) addGlow("sm", cx + (rand() - 0.5) * 2, 0.7, cz + (rand() - 0.5) * len, 0xd9a6ff);
        });
      });
      instanced(new THREE.IcosahedronGeometry(0.11, 0), lam(0xffffff, { emissive: 0x331133 }), flowers);
      instanced(new THREE.IcosahedronGeometry(0.5, 1), lam(0xffffff), bushes);

      // wooden benches along the avenue (some occupied)
      [[-8.9, 15.2], [8.9, 15.2], [-8.9, 6.6], [8.9, 6.6]].forEach(([x, z], i) => {
        const ry = x < 0 ? Math.PI / 2 : -Math.PI / 2;
        box(0.55, 0.1, 1.8, wood, x, 0.46, z, { ry: 0 });
        box(0.4, 0.42, 1.7, woodDark, x, 0.22, z);
        blockRect(x, z, 0.8, 1.9);
      });

      // ---------------- glowing crystal trees + park trees ----------------
      const glowTrunks = [], glowCanopy = [];
      [[-11.5, 16], [11.5, 16], [-11.5, 8.6], [11.5, 8.6], [-19, 6.5], [19, 6.5], [-18, 17], [18, 17]].forEach(([x, z], i) => {
        glowTrunks.push({ x, y: 1.4, z, sy: 1 });
        [[0, 3.6, 0, 1.25], [0.8, 3.1, 0.4, 0.9], [-0.7, 3.0, -0.5, 1.0]].forEach(([dx, y, dz, s]) => glowCanopy.push({ x: x + dx, y, z: z + dz, sx: s, sy: s * 0.85, sz: s }));
        addGlow("lg", x, 3.4, z, 0x8fdcff); addGlow("md", x + 0.8, 3.0, z + 0.3, 0xc7f4ff);
        blockCircle(x, z, 0.55);
      });
      instanced(new THREE.CylinderGeometry(0.16, 0.26, 2.8, 7), lam(0x2a2230), glowTrunks);
      instanced(new THREE.IcosahedronGeometry(1, 1), basic(0x57b4f5), glowCanopy);

      const parkTrunks = [], parkCanopy = [];
      for (let i = 0; i < 34; i++) {
        let x = 0, z = 0, tries = 0;
        do { // keep trees outside the playable plaza and clear of the dome footprint
          const a = rand() * Math.PI * 2, rr = 25 + rand() * 9;
          x = Math.cos(a) * rr * 1.05; z = Math.sin(a) * rr * 0.9;
        } while ((Math.abs(x) < 15 && z < -9) && ++tries < 30);
        if (Math.abs(x) < 15 && z < -9) continue;
        const s = 0.9 + rand() * 0.8;
        parkTrunks.push({ x, y: 1.3 * s, z, sy: s });
        parkCanopy.push({ x, y: 3.6 * s, z, sx: 1.9 * s, sy: 1.6 * s, sz: 1.9 * s, c: [0x1b4d3d, 0x24604a, 0x1a3f46][i % 3] });
        if (i % 4 === 0) addGlow("sm", x + 0.6, 3.2 * s, z + 0.6, COL.warm);
      }
      instanced(new THREE.CylinderGeometry(0.2, 0.3, 2.6, 6), lam(0x2a2018), parkTrunks);
      instanced(new THREE.IcosahedronGeometry(1, 1), lam(0xffffff), parkCanopy);

      // ---------------- welcome gate ----------------
      const GZ = 21.4, neon = basic(COL.cyan);
      [-6.2, 6.2].forEach((x) => {
        box(0.5, 5.4, 0.5, lam(0x151a2e), x, 2.7, GZ);
        box(0.12, 5.0, 0.12, neon, x * 0.955, 2.55, GZ + 0.28);
        addGlow("md", x, 1.0, GZ + 0.3, COL.cyan); addGlow("md", x, 3.4, GZ + 0.3, COL.cyan);
        blockRect(x, GZ, 0.8, 0.8);
      });
      box(12.9, 0.5, 0.5, lam(0x151a2e), 0, 5.4, GZ);
      box(11.7, 0.12, 0.12, neon, 0, 5.0, GZ + 0.28);
      const gateSign = add(new THREE.PlaneGeometry(8.4, 1.15), basic(0xffffff, { map: signTexture("PULSE COMMONS", "WELCOME", 1024, 140) }), 0, 6.15, GZ + 0.05);
      gateSign.material.side = THREE.DoubleSide;
      addGlow("lg", 0, 6.1, GZ + 0.6, COL.cyan); addGlow("lg", -4, 5.3, GZ + 0.3, COL.cyan); addGlow("lg", 4, 5.3, GZ + 0.3, COL.cyan);
      const gatePulse = [neon];
      updaters.push((t) => { const k = 0.82 + 0.18 * Math.sin(t * 0.003); neon.color.copy(lin(0x41f2ff)).multiplyScalar(k); });

      // ---------------- light pools on the ground (fake reflections) ----------------
      const poolMat = (c, o) => new THREE.MeshBasicMaterial({ map: glowTex, color: lin(c), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false });
      [[0, GZ - 1.5, 9, COL.cyan, 0.4], [0, 12, 8, COL.teal, 0.14], [0, 2, 9, COL.vio, 0.2], [0, -8, 20, COL.mag, 0.34], [0, STAGE_Z + 1, 14, COL.cyan, 0.3],
        [-13, 12, 7, 0xff8a3a, 0.3], [13, 12, 7, 0xff8a3a, 0.3], [-13.5, 3.2, 7, 0xff8a3a, 0.28], [13.5, 3.2, 7, 0xff8a3a, 0.28]].forEach(([x, z, s, c, o]) => {
        const p = add(new THREE.PlaneGeometry(s, s), poolMat(c, o), x, 0.05, z); p.rotation.x = -Math.PI / 2; p.renderOrder = 3;
      });

      // ---------------- fireworks ----------------
      const FW = 3, PER = 64, fwPos = new Float32Array(FW * PER * 3), fwCol = new Float32Array(FW * PER * 3);
      const fwGeo = new THREE.BufferGeometry();
      fwGeo.setAttribute("position", new THREE.BufferAttribute(fwPos, 3));
      fwGeo.setAttribute("color", new THREE.BufferAttribute(fwCol, 3));
      const fwPts = new THREE.Points(fwGeo, new THREE.PointsMaterial({ size: 0.9, map: glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      fwPts.frustumCulled = false; group.add(fwPts);
      const bursts = [];
      const fwPalette = [[1, 0.1, 0.7], [0.05, 0.9, 1], [1, 0.7, 0.12], [0.3, 0.2, 1]];
      for (let b = 0; b < FW; b++) {
        const vel = [];
        for (let i = 0; i < PER; i++) {
          const th = rand() * 6.283, ph = Math.acos(2 * rand() - 1), sp = 3.5 + rand() * 4.5;
          vel.push([Math.sin(ph) * Math.cos(th) * sp, Math.cos(ph) * sp, Math.sin(ph) * Math.sin(th) * sp]);
        }
        bursts.push({ vel, t0: -1 - b * 1500, cx: 0, cy: 0, cz: 0, col: fwPalette[0] });
      }
      updaters.push((t) => {
        bursts.forEach((bu, b) => {
          const age = (t - bu.t0) / 1000;
          if (age > 3.8 + b * 0.6) {
            bu.t0 = t; bu.cx = (rand() - 0.5) * 34; bu.cy = 20 + rand() * 9; bu.cz = STAGE_Z - 6 - rand() * 14; bu.col = fwPalette[(rand() * 4) | 0];
          }
          const a = Math.max(0, (t - bu.t0) / 1000), fade = Math.max(0, 1 - a / 2.6);
          for (let i = 0; i < PER; i++) {
            const o = (b * PER + i) * 3, v = bu.vel[i];
            fwPos[o] = bu.cx + v[0] * a * 0.8; fwPos[o + 1] = bu.cy + v[1] * a * 0.8 - 2.2 * a * a; fwPos[o + 2] = bu.cz + v[2] * a * 0.8;
            fwCol[o] = bu.col[0] * fade; fwCol[o + 1] = bu.col[1] * fade; fwCol[o + 2] = bu.col[2] * fade;
          }
        });
        fwGeo.attributes.position.needsUpdate = true; fwGeo.attributes.color.needsUpdate = true;
      });

      // ---------------- glow layers (fake bloom) ----------------
      function glowPoints(list, size, opacity) {
        if (!list.length) return;
        const pos = new Float32Array(list.length * 3), col = new Float32Array(list.length * 3), c = new THREE.Color();
        list.forEach((p, i) => { pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; c.copy(lin(p.c)); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; });
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
        const pts = new THREE.Points(g, new THREE.PointsMaterial({ size, map: glowTex, vertexColors: true, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
        pts.frustumCulled = false; group.add(pts);
      }
      glowPoints(glows.sm, 0.5, 0.9);
      glowPoints(glows.md, 1.1, 0.5);
      glowPoints(glows.lg, 2.3, 0.3);

      // ---------------- sky + skyline ----------------
      const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 20), new THREE.MeshBasicMaterial({ map: skyTexture(), side: THREE.BackSide, depthWrite: false, fog: false }));
      sky.frustumCulled = false; sky.renderOrder = -100; group.add(sky);
      const city = new THREE.Mesh(new THREE.CylinderGeometry(118, 118, 42, 48, 1, true), new THREE.MeshBasicMaterial({ map: skylineTexture(), side: THREE.BackSide, transparent: true, depthWrite: false, fog: false }));
      city.position.y = 19; city.frustumCulled = false; city.renderOrder = -90; group.add(city);

      return {
        boundary: [[-24, -21], [-18, -23.5], [18, -23.5], [24, -21], [26, 18], [22, 23], [-22, 23], [-26, 18]],
        update(time) { for (let i = 0; i < updaters.length; i++) updaters[i](time); }
      };
    }
  };
})();
