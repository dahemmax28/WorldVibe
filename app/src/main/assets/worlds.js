// ============================================================================
// WORLDVIBE DESTINATION ENGINE
// Seven independent destinations, loaded one at a time for Android memory use.
// Willowglass Estate is the separate home destination. The original Solara Bay
// connected island is preserved as a standalone flagship map; five other public
// destinations provide different social, coast, nature and highland experiences.
// No copied game map layouts, names or assets.
// ============================================================================

const PLACE_LABELS = {
  home: "⌂ Willowglass Estate",
  solara: "◈ Solara Bay",
  plaza: "✦ Pulse Commons",
  beach: "≈ Tideglass Beach",
  market: "✧ Emberline Market",
  garden: "❀ Canopy Retreat",
  ridge: "⌁ Cloudline Observatory",
  homeInterior: "⌂ Willowglass Estate · Inside"
};
const PLACE_DESCRIPTIONS = {
  home: "Your own home estate, garden and pool",
  solara: "The original connected WorldVibe island with five distinct districts",
  plaza: "A forest lagoon, waterfall and heartwood gathering grove",
  beach: "A relaxed cove, boardwalk and beach club",
  market: "A lantern-lit woodland market beside a winding stream",
  garden: "A quiet botanical retreat beside the water",
  ridge: "A mountain lookout, astronomy deck and winding highland trail",
  homeInterior: "Your private home interior, bedroom and wardrobe"
};
const WORLD_BOUNDS = { maxX: 42, maxZ: 34 };
const WORLD_DESTINATIONS = ["home", "solara", "plaza", "beach", "market", "garden", "ridge"];

function createWorlds(scene, hemiLight, directionalLight) {
  const SPAWNS = {
    home: { x: 0, z: 17 },
    homeInterior: { x: 0, z: 3.0 },
    solara: { x: 0, z: 11.5 },
    plaza: { x: 0, z: 18 },
    beach: { x: 0, z: 10.5 },
    market: { x: 0, z: 17 },
    garden: { x: 0, z: 17 },
    ridge: { x: 0, z: 20 }
  };

  let activeRoot = null;
  let activeRoom = "home";
  let activeWalkPlane = null;
  let activeTargetRing = null;
  let activeBoundary = [];
  let activeBlocked = [];
  let activeGeneratedBlocked = [];
  let activeCollisionSet = [];
  let activeAnimations = [];
  let activeInteractions = [];
  let activeTheme = null;
  const worldModelTemplates = new Map();
  const worldModelRequests = new Map();

  // Authored, real GLB landmark models. They supplement procedural terrain
  // with textured, multi-part 3D assets while keeping each destination distinct.
  const WORLD_MODEL_LAYOUT = {
    home: [
      { file: "tropical_palm.glb", x: 20.2, z: 13.2, scale: 0.92, rotation: -0.45, collider: { type: "circle", x: 20.2, z: 13.2, r: 0.82 } },
      { file: "garden_fountain.glb", x: -19.2, z: 11.4, scale: 0.82, rotation: 0.2, collider: { type: "circle", x: -19.2, z: 11.4, r: 1.18 } },
      { file: "tropical_fern_cluster.glb", x: 17.3, z: -15.5, scale: 0.9, rotation: 0.7, collider: { type: "circle", x: 17.3, z: -15.5, r: 0.82 } },
      { file: "rainforest_canopy_tree.glb", x: -21.8, z: -15.0, scale: 1.05, rotation: 0.18, collider: { type: "circle", x: -21.8, z: -15.0, r: 2.35 } },
      { file: "flowering_shrub.glb", x: 9.0, z: 15.2, scale: 0.72, rotation: -0.35, collider: { type: "circle", x: 9.0, z: 15.2, r: 0.92 } },
      { file: "monstera_planter.glb", x: -18.2, z: -1.8, scale: 0.62, rotation: 0.4, collider: { type: "circle", x: -18.2, z: -1.8, r: 1.0 } }
    ],
    homeInterior: [
      { file: "luxury_bed.glb", x: 8.1, y: 0, z: -6.4, scale: 1, rotation: 0, collider: { type: "rect", x: 8.1, z: -6.4, w: 4.6, d: 5.56 } },
      { file: "bedside_lamp.glb", x: 5.1, y: 0.86, z: -8.12, scale: 0.82, rotation: 0 },
      { file: "bedside_lamp.glb", x: 11.1, y: 0.86, z: -8.12, scale: 0.82, rotation: 0 },
      { file: "luxury_lounge_chair.glb", x: 10.6, y: 0, z: 2.55, scale: 0.92, rotation: 0, collider: { type: "rect", x: 10.6, z: 2.55, w: 2.05, d: 1.55 } }
    ],
    solara: [
      { file: "heartwood_tree.glb", x: 22.2, z: -17.5, scale: 0.94, rotation: -0.25, collider: { type: "circle", x: 22.2, z: -17.5, r: 1.75 } },
      { file: "waterfall_rock_stack.glb", x: -20.5, z: -13.2, scale: 1.0, rotation: 0.25, collider: { type: "circle", x: -20.5, z: -13.2, r: 1.35 } },
      { file: "tropical_fern_cluster.glb", x: -24.0, z: 12.2, scale: 0.92, rotation: -0.6, collider: { type: "circle", x: -24.0, z: 12.2, r: 0.92 } },
      { file: "rainforest_canopy_tree.glb", x: -14.2, z: -19.0, scale: 0.98, rotation: 0.3, collider: { type: "circle", x: -14.2, z: -19.0, r: 2.25 } },
      { file: "flowering_shrub.glb", x: 15.2, z: 15.0, scale: 0.68, rotation: 0.4, collider: { type: "circle", x: 15.2, z: 15.0, r: 0.9 } },
      { file: "coastal_driftwood.glb", x: -22.0, z: 2.0, scale: 0.72, rotation: 0.75, collider: { type: "rect", x: -22.0, z: 2.0, w: 2.8, d: 1.0 } }
    ],
    plaza: [
      { file: "timber_pavilion.glb", x: 21.0, z: -15.2, scale: 0.76, rotation: -0.3, collider: { type: "rect", x: 21.0, z: -15.2, w: 5.8, d: 5.0 } },
      { file: "mossy_rock_cluster.glb", x: -22.2, z: 11.8, scale: 1.1, rotation: 0.3, collider: { type: "circle", x: -22.2, z: 11.8, r: 1.35 } },
      { file: "tropical_palm.glb", x: -21.2, z: -15.6, scale: 0.82, rotation: 0.6, collider: { type: "circle", x: -21.2, z: -15.6, r: 0.76 } },
      { file: "rainforest_canopy_tree.glb", x: 14.5, z: 15.2, scale: 0.96, rotation: -0.25, collider: { type: "circle", x: 14.5, z: 15.2, r: 2.2 } },
      { file: "flowering_shrub.glb", x: -12.8, z: -16.0, scale: 0.7, rotation: 0.2, collider: { type: "circle", x: -12.8, z: -16.0, r: 0.9 } },
      { file: "monstera_planter.glb", x: 17.6, z: 4.5, scale: 0.58, rotation: -0.4, collider: { type: "circle", x: 17.6, z: 4.5, r: 0.95 } },
    { file: "grass_optimized.glb", x: -12.0, z: 12.0, scale: 1.8, rotation: 0 },
    { file: "grass_optimized.glb", x: -15.0, z: 13.0, scale: 1.7, rotation: 0.7 },
    { file: "grass_optimized.glb", x: -5.0, z: 22.0, scale: 1.9, rotation: 1.4 },
    { file: "grass_optimized.glb", x: 15.0, z: 22.0, scale: 1.8, rotation: 2.1 },
    { file: "grass_optimized.glb", x: 24.0, z: 14.0, scale: 1.6, rotation: 0.4 },
    { file: "grass_optimized.glb", x: -24.0, z: -13.0, scale: 1.8, rotation: 2.7 },
    { file: "grass_optimized.glb", x: -8.0, z: -15.0, scale: 1.7, rotation: 1.1 }
    ],
    beach: [
      { file: "beach_cabana.glb", x: -17.8, z: 12.2, scale: 0.92, rotation: -0.2, collider: { type: "rect", x: -17.8, z: 12.2, w: 4.4, d: 5.0 } },
      { file: "tropical_palm.glb", x: -21.2, z: -12.5, scale: 0.82, rotation: 0.5, collider: { type: "circle", x: -21.2, z: -12.5, r: 0.75 } },
      { file: "mossy_rock_cluster.glb", x: 21.8, z: -14.2, scale: 1.08, rotation: -0.4, collider: { type: "circle", x: 21.8, z: -14.2, r: 1.12 } },
      { file: "coastal_driftwood.glb", x: 15.8, z: 12.4, scale: 0.86, rotation: -0.4, collider: { type: "rect", x: 15.8, z: 12.4, w: 3.7, d: 1.15 } },
      { file: "flowering_shrub.glb", x: -15.8, z: -14.0, scale: 0.62, rotation: 0.5, collider: { type: "circle", x: -15.8, z: -14.0, r: 0.82 } },
      { file: "monstera_planter.glb", x: 20.3, z: 10.5, scale: 0.48, rotation: 0.2, collider: { type: "circle", x: 20.3, z: 10.5, r: 0.8 } }
    ],
    market: [
      { file: "market_table.glb", x: 7.4, y: 0.22, z: -2.0, scale: 1.0, rotation: 0, collider: { type: "rect", x: 7.4, z: -2.0, w: 1.3, d: 2.2 } },
      { file: "woodland_market_cart.glb", x: 21.0, z: 12.8, scale: 1.0, rotation: -0.35, collider: { type: "rect", x: 21.0, z: 12.8, w: 2.7, d: 2.3 } },
      { file: "tropical_palm.glb", x: -22.2, z: 12.8, scale: 0.8, rotation: 0.3, collider: { type: "circle", x: -22.2, z: 12.8, r: 0.72 } },
      { file: "tropical_fern_cluster.glb", x: 19.5, z: -16.0, scale: 0.85, rotation: 0.8, collider: { type: "circle", x: 19.5, z: -16.0, r: 0.82 } },
      { file: "rainforest_canopy_tree.glb", x: -17.0, z: -17.2, scale: 0.84, rotation: 0.4, collider: { type: "circle", x: -17.0, z: -17.2, r: 2.0 } },
      { file: "flowering_shrub.glb", x: 16.0, z: 0.8, scale: 0.64, rotation: -0.3, collider: { type: "circle", x: 16.0, z: 0.8, r: 0.86 } },
      { file: "monstera_planter.glb", x: -19.6, z: -1.8, scale: 0.52, rotation: 0.5, collider: { type: "circle", x: -19.6, z: -1.8, r: 0.88 } }
    ],
    garden: [
      { file: "garden_fountain.glb", x: 19.4, z: 12.8, scale: 0.86, rotation: 0.2, collider: { type: "circle", x: 19.4, z: 12.8, r: 1.25 } },
      { file: "tropical_fern_cluster.glb", x: -22.0, z: 5.0, scale: 1.0, rotation: -0.4, collider: { type: "circle", x: -22.0, z: 5.0, r: 0.95 } },
      { file: "mossy_rock_cluster.glb", x: 19.0, z: -13.8, scale: 0.9, rotation: 0.6, collider: { type: "circle", x: 19.0, z: -13.8, r: 0.98 } },
      { file: "rainforest_canopy_tree.glb", x: -15.0, z: -16.0, scale: 0.92, rotation: -0.2, collider: { type: "circle", x: -15.0, z: -16.0, r: 2.15 } },
      { file: "flowering_shrub.glb", x: -20.0, z: -14.4, scale: 0.62, rotation: 0.3, collider: { type: "circle", x: -20.0, z: -14.4, r: 0.82 } },
      { file: "monstera_planter.glb", x: 12.8, z: 8.5, scale: 0.54, rotation: 0.6, collider: { type: "circle", x: 12.8, z: 8.5, r: 0.9 } }
    ],
    ridge: [
      { file: "mountain_pine.glb", x: -20.0, z: 12.2, scale: 1.0, rotation: 0.2, collider: { type: "circle", x: -20.0, z: 12.2, r: 0.82 } },
      { file: "mountain_pine.glb", x: 21.2, z: 11.0, scale: 0.9, rotation: -0.3, collider: { type: "circle", x: 21.2, z: 11.0, r: 0.76 } },
      { file: "waterfall_rock_stack.glb", x: 18.8, z: -15.2, scale: 0.95, rotation: -0.2, collider: { type: "circle", x: 18.8, z: -15.2, r: 1.28 } },
      { file: "rainforest_canopy_tree.glb", x: -17.0, z: -15.8, scale: 0.8, rotation: 0.2, collider: { type: "circle", x: -17.0, z: -15.8, r: 1.9 } },
      { file: "flowering_shrub.glb", x: 17.2, z: 17.0, scale: 0.58, rotation: -0.3, collider: { type: "circle", x: 17.2, z: 17.0, r: 0.78 } },
      { file: "coastal_driftwood.glb", x: -3.0, z: -22.2, scale: 0.68, rotation: 0.3, collider: { type: "rect", x: -3.0, z: -22.2, w: 2.4, d: 0.9 } }
    ]
  };

  function getWorldModelTemplate(file) {
    if (worldModelTemplates.has(file)) return Promise.resolve(worldModelTemplates.get(file));
    if (worldModelRequests.has(file)) return worldModelRequests.get(file);
    const request = new Promise((resolve, reject) => {
      if (typeof THREE.GLTFLoader !== "function") { reject(new Error("GLTFLoader is unavailable for world model " + file)); return; }
      const loader = new THREE.GLTFLoader();
      if (typeof MeshoptDecoder !== "undefined" &&
          typeof loader.setMeshoptDecoder === "function") {
        loader.setMeshoptDecoder(MeshoptDecoder);
      }
      loader.load("models/world/" + file, (gltf) => {
        if (!gltf || !gltf.scene) { reject(new Error("Invalid WorldVibe world model: " + file)); return; }
        gltf.scene.traverse((node) => {
          if (!node.isMesh) return;
          node.castShadow = true;
          node.receiveShadow = true;
          node.frustumCulled = true;
        });
        worldModelTemplates.set(file, gltf.scene);
        resolve(gltf.scene);
      }, undefined, reject);
    }).finally(() => worldModelRequests.delete(file));
    worldModelRequests.set(file, request);
    return request;
  }

  function mountWorldModels(root, room) {
    const layouts = WORLD_MODEL_LAYOUT[room] || [];
    layouts.forEach((descriptor) => {
      // Register the solid footprint immediately, before the GLB finishes
      // decoding. This closes the short loading window where a player could
      // otherwise route through a landmark on a slower Android device.
      const collision = descriptor.collider ? { ...descriptor.collider } : null;
      if (collision) {
        activeGeneratedBlocked.push(collision);
        activeCollisionSet.push(collision);
      }
      getWorldModelTemplate(descriptor.file).then((template) => {
        if (!root || root.userData.worldVibeDisposed || activeRoot !== root) return;
        const instance = template.clone(true);
        instance.name = "WorldVibeAsset_" + descriptor.file.replace(/\.glb$/i, "");
        instance.position.set(descriptor.x, descriptor.y || 0, descriptor.z);
        instance.rotation.y = descriptor.rotation || 0;
        instance.scale.setScalar(descriptor.scale || 1);
        instance.traverse((node) => {
          if (node.isMesh) {
            node.castShadow = true;
            node.receiveShadow = true;
            node.userData.wvSharedModelAsset = true;
            const materials = Array.isArray(node.material) ? node.material : [node.material];
            materials.forEach((material) => {
              [material.map, material.normalMap, material.roughnessMap, material.metalnessMap].forEach((texture) => {
                if (texture && renderer && renderer.capabilities) texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
              });
              if (material && "envMapIntensity" in material) material.envMapIntensity = 0.9;
            });
          }
        });
        root.add(instance);
      }).catch((error) => {
        if (collision && activeRoot === root) {
          activeGeneratedBlocked = activeGeneratedBlocked.filter((item) => item !== collision);
          activeCollisionSet = activeCollisionSet.filter((item) => item !== collision);
        }
        console.warn("WorldVibe: world model could not load:", descriptor.file, error);
      });
    });
  }

  function makeMaterial(color, roughness = 0.78, metalness = 0.02, extra = {}) {
    return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  }

  function makePhysical(color, roughness = 0.3, metalness = 0.05, extra = {}) {
    return new THREE.MeshPhysicalMaterial({ color, roughness, metalness, ...extra });
  }

  function asSurfaceCssColor(value) {
    if (typeof value === "number" && Number.isFinite(value)) return `#${Math.max(0, value >>> 0).toString(16).padStart(6, "0").slice(-6)}`;
    return String(value || "#777777");
  }

  function makeRoofTexture(base, seed = 1) {
    const canvas = document.createElement("canvas");
    canvas.width = 512; canvas.height = 512;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = asSurfaceCssColor(base);
    ctx.fillRect(0, 0, 512, 512);
    // Low-contrast tile seams add a believable roof finish without heavy maps.
    for (let row = 0; row < 16; row++) {
      const y = row * 32;
      ctx.strokeStyle = "rgba(255,255,255,.075)";
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(0, y + 1); ctx.lineTo(512, y + 1); ctx.stroke();
      ctx.strokeStyle = "rgba(0,0,0,.12)";
      ctx.beginPath(); ctx.moveTo(0, y + 3); ctx.lineTo(512, y + 3); ctx.stroke();
      const offset = row % 2 ? 16 : 0;
      for (let x = offset; x < 512; x += 64) {
        ctx.strokeStyle = "rgba(0,0,0,.11)";
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 32); ctx.stroke();
      }
    }
    let value = seed >>> 0;
    const rand = () => { value = (value * 1664525 + 1013904223) >>> 0; return value / 4294967296; };
    for (let i = 0; i < 1400; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.012 + rand() * 0.028})`;
      ctx.fillRect(rand() * 512, rand() * 512, 1 + rand() * 2, 1 + rand() * 2);
    }
    const color = new THREE.CanvasTexture(canvas);
    color.wrapS = color.wrapT = THREE.RepeatWrapping;
    color.repeat.set(3, 3);
    if (THREE.sRGBEncoding !== undefined) color.encoding = THREE.sRGBEncoding;
    color.anisotropy = 4;
    return color;
  }

  function makeSurfaceTexture(base, fleck, seed = 1, repeat = 5, surfaceType = 'generic') {
    // 512px seeded micro-detail gives grass, stone, sand and timber visible
    // surface character at close camera distance without external texture packs.
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);
    let value = seed >>> 0;
    const rand = () => {
      value = (value * 1664525 + 1013904223) >>> 0;
      return value / 4294967296;
    };
    for (let i = 0; i < 7200; i++) {
      const size = 0.45 + rand() * 2.8;
      ctx.globalAlpha = 0.025 + rand() * 0.095;
      ctx.fillStyle = fleck;
      ctx.fillRect(rand() * 512, rand() * 512, size * (0.55 + rand()), size);
    }
    // Subtle broad variation adds depth without noisy, high-contrast tiling.
    ctx.globalAlpha = 1;
    const wash = ctx.createLinearGradient(0, 0, 512, 512);
    wash.addColorStop(0, "rgba(255,255,255,.06)");
    wash.addColorStop(0.5, "rgba(255,255,255,0)");
    wash.addColorStop(1, "rgba(0,0,0,.075)");
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, 512, 512);

    const color = new THREE.CanvasTexture(canvas);
    color.wrapS = color.wrapT = THREE.RepeatWrapping;
    color.repeat.set(repeat, repeat);
    if (THREE.sRGBEncoding !== undefined) color.encoding = THREE.sRGBEncoding;
    color.anisotropy = 4;

    // Build a dedicated height field: the colour canvas is sRGB art, not a
    // physically meaningful bump map. A greyscale height map gives stones,
    // sand and timber believable grazing-light relief without hue artefacts.
    const heightCanvas = document.createElement("canvas");
    heightCanvas.width = heightCanvas.height = 512;
    const heightCtx = heightCanvas.getContext("2d");
    heightCtx.fillStyle = "rgb(128,128,128)";
    heightCtx.fillRect(0, 0, 512, 512);
    value = seed >>> 0;
    for (let i = 0; i < 10400; i++) {
      const shade = Math.round(92 + rand() * 112);
      const size = 0.5 + rand() * (surfaceType === 'grass' ? 2.6 : 3.8);
      heightCtx.fillStyle = `rgba(${shade},${shade},${shade},${0.08 + rand() * 0.18})`;
      heightCtx.fillRect(rand() * 512, rand() * 512, size * (0.7 + rand()), size);
    }
    const heightWash = heightCtx.createLinearGradient(0, 0, 512, 512);
    heightWash.addColorStop(0, "rgba(235,235,235,.10)");
    heightWash.addColorStop(1, "rgba(45,45,45,.12)");
    heightCtx.fillStyle = heightWash;
    heightCtx.fillRect(0, 0, 512, 512);

    const bump = new THREE.CanvasTexture(heightCanvas);
    bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
    bump.repeat.set(repeat, repeat);
    if (THREE.LinearEncoding !== undefined) bump.encoding = THREE.LinearEncoding;
    bump.anisotropy = 4;

    // A separate greyscale roughness texture keeps wet stone and foliage from
    // looking plastic while allowing subtle polished/dry material variation.
    const roughCanvas = document.createElement("canvas");
    roughCanvas.width = roughCanvas.height = 256;
    const roughCtx = roughCanvas.getContext("2d");
    roughCtx.fillStyle = "rgb(218,218,218)";
    roughCtx.fillRect(0, 0, 256, 256);
    value = (seed ^ 0x9e3779b9) >>> 0;
    for (let i = 0; i < 4200; i++) {
      const shade = Math.round(145 + rand() * 95);
      roughCtx.fillStyle = `rgba(${shade},${shade},${shade},${0.12 + rand() * 0.20})`;
      roughCtx.fillRect(rand() * 256, rand() * 256, 1 + rand() * 2.5, 1 + rand() * 2.5);
    }
    const roughness = new THREE.CanvasTexture(roughCanvas);
    roughness.wrapS = roughness.wrapT = THREE.RepeatWrapping;
    roughness.repeat.set(repeat, repeat);
    if (THREE.LinearEncoding !== undefined) roughness.encoding = THREE.LinearEncoding;
    roughness.anisotropy = 4;
    return { color, bump, roughness };
  }

  function createMaterials(theme) {
    const grassTexture = makeSurfaceTexture(asSurfaceCssColor(theme.grass), "#ffffff", 31, 7);
    const stoneTexture = makeSurfaceTexture(asSurfaceCssColor(theme.stone), "#18242a", 51, 8);
    const sandTexture = makeSurfaceTexture(asSurfaceCssColor(theme.sand), "#fff7df", 71, 7);
    const woodTexture = makeSurfaceTexture(asSurfaceCssColor(theme.wood), "#f5dcc0", 91, 6);
    const wallTexture = makeSurfaceTexture(asSurfaceCssColor(theme.wall), "#ffffff", 111, 3);
    const warmWallTexture = makeSurfaceTexture(asSurfaceCssColor(theme.wallWarm), "#1b1b1b", 131, 3);
    const roofTexture = makeRoofTexture(theme.roof, 151);
    return {
      grass: new THREE.MeshStandardMaterial({ map: grassTexture.color, bumpMap: grassTexture.bump, bumpScale: 0.045, roughnessMap: grassTexture.roughness, color: 0xffffff, roughness: 0.96 }),
      grassPlain: makeMaterial(theme.grass, 0.95),
      grassLight: makeMaterial(theme.grassLight, 0.94),
      stone: new THREE.MeshStandardMaterial({ map: stoneTexture.color, bumpMap: stoneTexture.bump, bumpScale: 0.034, roughnessMap: stoneTexture.roughness, color: 0xffffff, roughness: 0.9 }),
      path: makeMaterial(theme.path, 0.88),
      pathLight: makeMaterial(theme.pathLight, 0.84),
      sand: new THREE.MeshStandardMaterial({ map: sandTexture.color, bumpMap: sandTexture.bump, bumpScale: 0.028, roughnessMap: sandTexture.roughness, color: 0xffffff, roughness: 0.98 }),
      water: makePhysical(theme.water, 0.2, 0.12, { transparent: true, opacity: 0.94, clearcoat: 0.8, clearcoatRoughness: 0.15 }),
      waterLight: makePhysical(theme.waterLight, 0.18, 0.08, { transparent: true, opacity: 0.72, clearcoat: 1 }),
      wood: new THREE.MeshStandardMaterial({ map: woodTexture.color, bumpMap: woodTexture.bump, bumpScale: 0.035, roughnessMap: woodTexture.roughness, color: 0xffffff, roughness: 0.78 }),
      woodDark: makeMaterial(theme.woodDark, 0.78),
      wall: new THREE.MeshStandardMaterial({ map: wallTexture.color, bumpMap: wallTexture.bump, bumpScale: 0.010, roughnessMap: wallTexture.roughness, color: 0xffffff, roughness: 0.9 }),
      wallWarm: new THREE.MeshStandardMaterial({ map: warmWallTexture.color, bumpMap: warmWallTexture.bump, bumpScale: 0.012, roughnessMap: warmWallTexture.roughness, color: 0xffffff, roughness: 0.88 }),
      roof: new THREE.MeshStandardMaterial({ map: roofTexture, color: 0xffffff, roughness: 0.82, metalness: 0.025 }),
      dark: makeMaterial(theme.dark, 0.52, 0.16),
      glass: makePhysical(theme.glass, 0.13, 0.08, { transparent: true, opacity: 0.62, clearcoat: 1 }),
      glassDark: makePhysical(theme.glassDark, 0.18, 0.12, { transparent: true, opacity: 0.76 }),
      metal: makeMaterial(theme.metal, 0.34, 0.7),
      foliage: makeMaterial(theme.foliage, 0.95),
      foliageLight: makeMaterial(theme.foliageLight, 0.94),
      foliageDark: makeMaterial(theme.foliageDark, 0.96),
      flowerA: makeMaterial(theme.flowerA, 0.72),
      flowerB: makeMaterial(theme.flowerB, 0.72),
      coral: makeMaterial(theme.coral, 0.76),
      warmLight: new THREE.MeshStandardMaterial({ color: theme.light, emissive: theme.light, emissiveIntensity: 0.38, roughness: 0.35 }),
      emissive: new THREE.MeshStandardMaterial({ color: theme.accent, emissive: theme.accent, emissiveIntensity: 0.46, roughness: 0.32, metalness: 0.3 }),
      accent: makeMaterial(theme.accent, 0.4, 0.28),
      sandEdge: makeMaterial(theme.sandEdge, 0.82)
    };
  }

  const THEMES = {
    solara: {
      sky: "#8fc8c6", fog: 0x8fc8c6, fogDensity: 0.0034,
      hemi: 0xe9fff9, groundColor: 0x355b51, hemiIntensity: 1.2,
      sun: 0xfff0d8, sunIntensity: 1.45, sunPosition: [ -12, 20, 15 ],
      grass: "#618d70", grassLight: "#7da17c", stone: "#8eaaa5", sand: "#e7c99d",
      path: 0xc1b69e, pathLight: 0xd6c8ad, wood: "#805b42", woodDark: "#3b4f4b",
      wall: "#f1eee4", wallWarm: "#e1d8c8", roof: "#344b50", dark: 0x243f4b,
      glass: 0x8ed7d6, glassDark: 0x4d8587, metal: 0x5e7e80,
      foliage: 0x39795c, foliageLight: 0x78a77a, foliageDark: 0x2e5e4b,
      flowerA: 0xd9896e, flowerB: 0xe7c99d, coral: 0xd9896e,
      light: 0xffd89a, accent: 0x6fd5ca, sandEdge: 0xd6c8ad,
      ground: "grass"
    },
    home: {
      sky: "#91b4af", fog: 0x829f99, fogDensity: 0.0065,
      hemi: 0xe1eee5, groundColor: 0x344b40, hemiIntensity: 1.02,
      sun: 0xffe6c5, sunIntensity: 1.28, sunPosition: [ -12, 18, 10 ],
      grass: "#668d68", grassLight: "#88a87a", stone: "#c4c1ad", sand: "#d9c69f",
      path: 0xb8b09c, pathLight: 0xe4dac0, wood: "#8f694d", woodDark: "#574638",
      wall: 0xe6e0d0, wallWarm: 0xc8bca5, roof: 0x3e5554, dark: 0x233d43,
      glass: 0x9ccfc8, glassDark: 0x4a7e7c, metal: 0x617b78,
      foliage: 0x3f805d, foliageLight: 0x7da77b, foliageDark: 0x275d48,
      flowerA: 0xe7a88d, flowerB: 0xe9d08d, coral: 0xc9826e,
      light: 0xffd8a0, accent: 0x70c7b8, sandEdge: 0xc0a982,
      ground: "grass"
    },
    plaza: {
      sky: "#b1c4c7", fog: 0xa8c0c0, fogDensity: 0.009,
      hemi: 0xeaf5f0, groundColor: 0x4c5d57, hemiIntensity: 1.18,
      sun: 0xffefd8, sunIntensity: 1.55, sunPosition: [ -8, 20, 12 ],
      grass: "#6e9475", grassLight: "#91ae83", stone: "#aeb8b5", sand: "#d2c6aa",
      path: 0xbac3bf, pathLight: 0xe7e5d9, wood: "#97785a", woodDark: "#3f5557",
      wall: 0xe6e6dd, wallWarm: 0xd1d3c8, roof: 0x445a60, dark: 0x243e48,
      glass: 0x8fcac8, glassDark: 0x4f8589, metal: 0x67858a,
      foliage: 0x3e775d, foliageLight: 0x83a878, foliageDark: 0x2c5e4b,
      flowerA: 0xd98c82, flowerB: 0xe5cc85, coral: 0xd1846e,
      light: 0xffd995, accent: 0x73c9c0, sandEdge: 0xb5b1a2,
      ground: "stone"
    },
    beach: {
      sky: "#8bcbd4", fog: 0x90cdd2, fogDensity: 0.007,
      hemi: 0xe2f6f4, groundColor: 0x466b69, hemiIntensity: 1.32,
      sun: 0xfff1d5, sunIntensity: 1.82, sunPosition: [ -14, 18, 8 ],
      grass: "#6f9c77", grassLight: "#a4b77e", stone: "#c8c1a9", sand: "#e8d2a6",
      path: 0xc2aa82, pathLight: 0xf3dfb7, wood: "#a87952", woodDark: "#614633",
      wall: 0xf1e6d0, wallWarm: 0xdac7a8, roof: 0x42676b, dark: 0x234b55,
      glass: 0x91d7d7, glassDark: 0x397e86, metal: 0x5b8990,
      foliage: 0x39795a, foliageLight: 0x8eae72, foliageDark: 0x285944,
      flowerA: 0xe58e83, flowerB: 0xf0d17c, coral: 0xdf9279,
      light: 0xffdc9c, accent: 0x63c6c5, sandEdge: 0xc5ae7e,
      ground: "sand"
    },
    market: {
      sky: "#243d49", fog: 0x334a50, fogDensity: 0.012,
      hemi: 0xc6d5d1, groundColor: 0x243a3b, hemiIntensity: 0.78,
      sun: 0xffc68a, sunIntensity: 0.7, sunPosition: [ -6, 14, 9 ],
      grass: "#425e4e", grassLight: "#667b5c", stone: "#555e60", sand: "#86745f",
      path: 0x777b73, pathLight: 0xa79b84, wood: "#744b37", woodDark: "#3c302b",
      wall: 0x76665a, wallWarm: 0x9b7757, roof: 0x343f47, dark: 0x1e3038,
      glass: 0x5e8586, glassDark: 0x2c5058, metal: 0x8e6a47,
      foliage: 0x3b674e, foliageLight: 0x6f885b, foliageDark: 0x284a3b,
      flowerA: 0xd77d61, flowerB: 0xd9b86b, coral: 0xc77753,
      light: 0xffbd70, accent: 0xd88b5f, sandEdge: 0x5c5145,
      ground: "stone"
    },
    garden: {
      sky: "#9fc7bc", fog: 0x9dbcb0, fogDensity: 0.01,
      hemi: 0xe2f0de, groundColor: 0x3a5947, hemiIntensity: 1.2,
      sun: 0xffe7c3, sunIntensity: 1.25, sunPosition: [ -10, 16, 6 ],
      grass: "#517e5d", grassLight: "#84a879", stone: "#b0b9a4", sand: "#cfc8a5",
      path: 0xa8a992, pathLight: 0xd7d1b7, wood: "#786348", woodDark: "#4c4537",
      wall: 0xd4decb, wallWarm: 0xb7c8b0, roof: 0x45665b, dark: 0x29443d,
      glass: 0x85c5b4, glassDark: 0x477c70, metal: 0x678b79,
      foliage: 0x326e50, foliageLight: 0x83a66e, foliageDark: 0x214f3c,
      flowerA: 0xd88e9d, flowerB: 0xe8cc7a, coral: 0xb77e67,
      light: 0xf5d8a0, accent: 0x83c7ac, sandEdge: 0xa9a68d,
      ground: "grass"
    },
    ridge: {
      sky: "#b3c7d2", fog: 0xb8c9ca, fogDensity: 0.011,
      hemi: 0xe5edf2, groundColor: 0x42545a, hemiIntensity: 1.05,
      sun: 0xffdfba, sunIntensity: 1.38, sunPosition: [ -13, 22, 8 ],
      grass: "#667d76", grassLight: "#8ca49a", stone: "#7a8588", sand: "#c2b69c",
      path: 0x8d9895, pathLight: 0xc6c8bc, wood: "#80664f", woodDark: "#453e39",
      wall: 0xd5d9d3, wallWarm: 0xb8c5c0, roof: 0x40535b, dark: 0x263c45,
      glass: 0x91bdc4, glassDark: 0x4c707c, metal: 0x718a91,
      foliage: 0x43685d, foliageLight: 0x789185, foliageDark: 0x2d4d47,
      flowerA: 0xd7a58e, flowerB: 0xe5cf9a, coral: 0xb87864,
      light: 0xffd99b, accent: 0x91c9ca, sandEdge: 0x87908b,
      ground: "stone"
    }
  };

  function addGeneratedBoxCollider(w, h, d, x, y, z, rotationY = 0, force = false) {
    const bottom = y - h * 0.5;
    const top = y + h * 0.5;
    if (!force && (h < 0.22 || bottom > 1.68 || top < 0.38 || (w < 0.24 && d < 0.24) || (w > 14.5 && d > 14.5))) return;
    const c = Math.abs(Math.cos(rotationY));
    const sn = Math.abs(Math.sin(rotationY));
    const boundsW = c * w + sn * d;
    const boundsD = sn * w + c * d;
    activeGeneratedBlocked.push({
      type: "rect", x, z,
      w: Math.max(0.16, boundsW),
      d: Math.max(0.16, boundsD)
    });
  }

  function addGeneratedCylinderCollider(radiusTop, radiusBottom, height, x, y, z, force = false) {
    const bottom = y - height * 0.5;
    const top = y + height * 0.5;
    const radius = Math.max(radiusTop, radiusBottom);
    // Narrow structural posts (lamps, sign supports and pavilion columns)
    // still need a collider: omitting every radius below 0.12 made them
    // visually solid but physically pass-through. Tiny plant stems remain ignored.
    if (!force && (height < 0.30 || radius < 0.07 || bottom > 1.68 || top < 0.38)) return;
    activeGeneratedBlocked.push({ type: "circle", x, z, r: radius + 0.16 });
  }

  function addBox(group, w, h, d, material, x, y, z, opts = {}) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    if (opts.rx) mesh.rotation.x = opts.rx;
    if (opts.ry) mesh.rotation.y = opts.ry;
    if (opts.rz) mesh.rotation.z = opts.rz;
    mesh.castShadow = opts.castShadow !== false;
    mesh.receiveShadow = opts.receiveShadow !== false;
    group.add(mesh);
    if (opts.collider !== false) addGeneratedBoxCollider(w, h, d, x, y, z, opts.ry || 0, opts.collider === true);
    return mesh;
  }

  function addInstancedBoxes(group, entries, material, options = {}) {
    if (!entries || !entries.length) return null;
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, entries.length);
    const dummy = new THREE.Object3D();
    entries.forEach((entry, index) => {
      dummy.position.set(entry.x, entry.y, entry.z);
      dummy.rotation.set(entry.rx || 0, entry.ry || 0, entry.rz || 0);
      dummy.scale.set(entry.w, entry.h, entry.d);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = options.castShadow === true;
    mesh.receiveShadow = options.receiveShadow !== false;
    mesh.frustumCulled = true;
    group.add(mesh);
    return mesh;
  }

  function addCylinder(group, radiusTop, radiusBottom, height, material, x, y, z, segments = 24, rotation = null) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments), material);
    mesh.position.set(x, y, z);
    if (rotation) mesh.rotation.set(rotation[0] || 0, rotation[1] || 0, rotation[2] || 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    addGeneratedCylinderCollider(radiusTop, radiusBottom, height, x, y, z);
    return mesh;
  }

  function addSphere(group, radius, material, x, y, z, sx = 1, sy = 1, sz = 1, segments = 20) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, segments, Math.max(8, Math.round(segments * 0.7))), material);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  function addGround(group, material, width = 64, depth = 52, y = -0.12) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  function addPath(group, points, radius, material, segments = 72) {
    // Flat, smooth ribbon paths sit on the walkable ground. Using a TubeGeometry
    // here made paths look like raised pipes and caused awkward foot placement.
    const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0.035, z)), false, "centripetal", 0.5);
    const divisions = Math.max(36, segments);
    const samples = curve.getPoints(divisions);
    const positions = [];
    const uvs = [];
    const indices = [];
    const halfWidth = Math.max(0.48, radius);
    for (let i = 0; i < samples.length; i++) {
      const t = i / divisions;
      const tangent = curve.getTangent(Math.min(0.9999, t)).normalize();
      const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).multiplyScalar(halfWidth);
      const point = samples[i];
      positions.push(point.x + normal.x, point.y, point.z + normal.z);
      positions.push(point.x - normal.x, point.y, point.z - normal.z);
      uvs.push(0, t * 5, 1, t * 5);
    }
    for (let i = 0; i < samples.length - 1; i++) {
      const a = i * 2;
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.material.side = THREE.DoubleSide;
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    group.add(mesh);
    return mesh;
  }

  function addWaveLine(group, points, color = 0xc5ece8, opacity = 0.34, segments = 48) {
    // Thin line geometry for sea glints; do not use the wide pedestrian ribbon.
    const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0.018, z)), false, "centripetal", 0.5);
    const geometry = new THREE.BufferGeometry().setFromPoints(curve.getPoints(segments));
    const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
    const line = new THREE.Line(geometry, material);
    group.add(line);
    return line;
  }

  function addPine(group, x, z, height, mats, tint = 0) {
    const trunkHeight = height * 0.25;
    addCylinder(group, 0.12, 0.17, trunkHeight, mats.woodDark, x, trunkHeight * 0.5, z, 8);
    for (let layer = 0; layer < 4; layer++) {
      const r = height * (0.29 - layer * 0.045);
      const h = height * 0.34;
      const y = trunkHeight + height * (0.14 + layer * 0.19);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10, 3), layer % 2 ? mats.foliageDark : (tint % 2 ? mats.foliageLight : mats.foliage));
      crown.position.set(x, y, z);
      crown.castShadow = true;
      crown.receiveShadow = true;
      group.add(crown);
    }
  }

  function addRock(group, x, y, z, sx, sy, sz, material, seed = 0) {
    if (y - sy <= 1.4 && Math.max(sx, sz) > 0.46) {
      activeGeneratedBlocked.push({ type: "circle", x, z, r: Math.max(sx, sz) * 0.66 + 0.12 });
    }
    const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), material);
    rock.position.set(x, y, z);
    rock.scale.set(sx, sy, sz);
    rock.rotation.set(seed * 0.07, seed * 0.13, seed * 0.11);
    rock.castShadow = true;
    rock.receiveShadow = true;
    group.add(rock);
    return rock;
  }

  function addPalm(group, x, z, height, mats, lean = 0) {
    const trunk = addCylinder(group, 0.18, 0.28, height, mats.woodDark, x + lean * 0.42, height * 0.5, z, 9, [0, 0, -lean * 0.14]);
    trunk.scale.x = 0.78;
    const top = new THREE.Vector3(x + lean, height, z);
    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * Math.PI * 2;
      const length = 2.1 + (i % 3) * 0.2;
      const end = new THREE.Vector3(top.x + Math.cos(angle) * length, height - 0.68 + (i % 2) * 0.12, top.z + Math.sin(angle) * length);
      const mid = top.clone().lerp(end, 0.5);
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.34, length, 5, 1), i % 3 === 0 ? mats.foliageLight : mats.foliage);
      leaf.position.copy(mid);
      leaf.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().sub(top).normalize());
      leaf.scale.set(0.82, 1, 0.42);
      leaf.castShadow = true;
      group.add(leaf);
    }
    addSphere(group, 0.48, mats.foliageDark, top.x, top.y - 0.18, top.z, 1.0, 0.82, 1.0, 14);
  }

  function addTreeBranch(group, start, end, radius, material) {
    const a = new THREE.Vector3(start[0], start[1], start[2]);
    const b = new THREE.Vector3(end[0], end[1], end[2]);
    const direction = b.clone().sub(a);
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.62, radius, direction.length(), 7, 1), material);
    branch.position.copy(a).add(b).multiplyScalar(0.5);
    branch.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    branch.castShadow = true;
    branch.receiveShadow = true;
    group.add(branch);
    return branch;
  }

  function addBroadleafTree(group, x, z, scale, mats, tint = 0) {
    // A sculpted trunk, exposed branches and several overlapping leaf masses
    // create a fuller tree silhouette than the previous three smooth spheres.
    const trunkH = 3.15 * scale;
    addCylinder(group, 0.16 * scale, 0.29 * scale, trunkH, mats.woodDark, x, trunkH * 0.5, z, 10);
    const crownY = 3.15 * scale;
    const trunkTop = [x, crownY, z];
    const branchTips = [
      [x - 1.02 * scale, crownY + 0.72 * scale, z + 0.18 * scale],
      [x + 0.98 * scale, crownY + 0.62 * scale, z - 0.18 * scale],
      [x - 0.22 * scale, crownY + 0.92 * scale, z - 0.92 * scale],
      [x + 0.25 * scale, crownY + 0.80 * scale, z + 0.95 * scale]
    ];
    branchTips.forEach((tip, i) => addTreeBranch(group, trunkTop, tip, 0.105 * scale, mats.woodDark));
    const clusters = [
      [-0.95, 0.92, 0.10, 0.78, 0], [0.92, 0.78, -0.12, 0.82, 1],
      [-0.18, 1.22, -0.86, 0.78, 2], [0.20, 1.04, 0.88, 0.80, 1],
      [0.02, 1.45, 0.02, 0.98, 0], [-0.62, 0.42, -0.58, 0.57, 2],
      [0.62, 0.48, 0.50, 0.62, 1]
    ];
    clusters.forEach((c, i) => {
      const leafMaterial = c[4] === 1 ? mats.foliageLight : (c[4] === 2 ? mats.foliageDark : (tint % 2 ? mats.foliageLight : mats.foliage));
      const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.92 * c[3] * scale, 2), leafMaterial);
      leaf.position.set(x + c[0] * scale, crownY + c[1] * scale, z + c[2] * scale);
      leaf.scale.set(1.0, 0.82 + (i % 3) * 0.08, 0.94);
      leaf.rotation.set(i * 0.13, i * 0.37, i * 0.09);
      leaf.castShadow = true;
      leaf.receiveShadow = true;
      group.add(leaf);
    });
    // Small under-canopy shrubs visually connect the tree to its planter/ground.
    for (let i = 0; i < 3; i++) {
      const shrub = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42 * scale, 2), i % 2 ? mats.foliageDark : mats.foliageLight);
      shrub.position.set(x + Math.cos(i * 2.1) * 0.72 * scale, 0.48 * scale, z + Math.sin(i * 2.1) * 0.72 * scale);
      shrub.scale.set(1.2, 0.72, 1.0);
      shrub.castShadow = true;
      group.add(shrub);
    }
  }

  function addFernCluster(group, x, z, scale, mats, seed = 0) {
    const base = new THREE.Vector3(x, 0.12, z);
    const frondMat = seed % 2 ? mats.foliageLight : mats.foliage;
    for (let i=0;i<7;i++) {
      const a=(i/7)*Math.PI*2 + seed*0.31;
      const length=scale*(0.68+(i%3)*0.12);
      const tip=new THREE.Vector3(x+Math.cos(a)*length,0.24+length*0.46,z+Math.sin(a)*length);
      const mid=base.clone().lerp(tip,0.54);
      const frond=new THREE.Mesh(new THREE.ConeGeometry(0.13*scale,length,6,1),frondMat);
      frond.position.copy(mid);
      frond.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),tip.clone().sub(base).normalize());
      frond.scale.set(0.72,1,0.48);
      frond.castShadow=true;
      group.add(frond);
      for(let j=1;j<=3;j++){
        const t=j/4;
        const side=(j%2?1:-1)*0.17*scale;
        const leaflet=new THREE.Mesh(new THREE.ConeGeometry(0.105*scale,0.34*scale,5,1),j%2?mats.foliageDark:frondMat);
        leaflet.position.set(mid.x+Math.cos(a)*side*(1-t),mid.y+0.04,mid.z+Math.sin(a)*side*(1-t));
        leaflet.rotation.set(Math.cos(a)*0.65,a+Math.PI/2,Math.sin(a)*0.65);
        leaflet.castShadow=true;
        group.add(leaflet);
      }
    }
  }

  function addPlanter(group, x, z, w, d, mats, accent = false) {
    // Planter walls and soil are intentionally layered decorative meshes;
    // one footprint collider stops the avatar crossing the whole planter.
    activeGeneratedBlocked.push({ type: "rect", x, z, w: w + 0.12, d: d + 0.12 });
    const stone = accent ? mats.pathLight : mats.wallWarm;
    addBox(group, w, 0.46, d, stone, x, 0.23, z, { collider: false });
    addBox(group, w - 0.28, 0.18, d - 0.28, mats.woodDark, x, 0.47, z, { collider: false });
    const soil = makeMaterial(0x4b4032, 0.98);
    addBox(group, w - 0.42, 0.08, d - 0.42, soil, x, 0.57, z, { collider: false, castShadow: false });
    const count = Math.max(3, Math.floor(w / 0.72));
    for (let i = 0; i < count; i++) {
      const px = x - w * 0.36 + (i / Math.max(1, count - 1)) * w * 0.72;
      const height = 0.65 + (i % 3) * 0.16;
      addCylinder(group, 0.035, 0.055, height, mats.foliageDark, px, 0.62 + height * 0.5, z, 6);
      const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28 + (i % 2) * 0.05, 2), i % 2 ? mats.foliageLight : mats.foliage);
      crown.position.set(px, 0.95 + height * 0.5, z);
      crown.scale.set(1.0, 1.2, 0.9);
      crown.castShadow = true;
      group.add(crown);
    }
  }

  function addStreetBollard(group, x, z, mats, height = 0.82) {
    addCylinder(group, 0.11, 0.15, height, mats.metal, x, height * 0.5, z, 10);
    addCylinder(group, 0.125, 0.13, 0.13, mats.pathLight, x, height - 0.07, z, 10);
    addCylinder(group, 0.18, 0.20, 0.12, mats.dark, x, 0.06, z, 10);
  }

  function addContemporaryBuilding(group, x, z, width, depth, floors, mats, style = 0) {
    // Full 3D contemporary architecture. Repeated façade pieces are instanced
    // so detail remains rich without generating hundreds of mobile draw calls.
    const floorH = 2.85;
    const height = floors * floorH;
    const wallMaterial = style % 3 === 0 ? mats.wall : (style % 3 === 1 ? mats.wallWarm : mats.pathLight);
    const glassMaterial = style % 2 === 0 ? mats.glass : mats.glassDark;
    const roofMaterial = style % 2 === 0 ? mats.dark : mats.roof;
    addBox(group, width + 0.8, 0.34, depth + 0.8, mats.pathLight, x, 0.17, z, { collider: false });
    addBox(group, width, height, depth, wallMaterial, x, height * 0.5 + 0.34, z, { collider: true });
    addBox(group, width + 0.42, 0.24, depth + 0.42, roofMaterial, x, height + 0.49, z, { collider: false });
    const frontZ = z + depth * 0.5 + 0.055;

    // Street-level shopfronts: one pane draw and one frame draw per building.
    const bays = Math.max(3, Math.floor(width / 2.0));
    const bayW = (width - 0.8) / bays;
    const shopPanes = [], shopFrames = [], shopCaps = [];
    for (let i = 0; i < bays; i++) {
      const bx = x - width * 0.5 + 0.4 + bayW * (i + 0.5);
      shopPanes.push({ x: bx, y: 1.62, z: frontZ, w: bayW - 0.12, h: 2.05, d: 0.075 });
      shopFrames.push(
        { x: bx - bayW * 0.5, y: 1.62, z: frontZ + 0.035, w: 0.075, h: 2.18, d: 0.11 },
        { x: bx + bayW * 0.5, y: 1.62, z: frontZ + 0.035, w: 0.075, h: 2.18, d: 0.11 }
      );
      if (i % 2 === 0) shopCaps.push({ x: bx, y: 2.72, z: frontZ + 0.035, w: bayW - 0.12, h: 0.07, d: 0.12 });
    }
    addInstancedBoxes(group, shopPanes, glassMaterial, { castShadow: false });
    addInstancedBoxes(group, shopFrames, mats.metal, { castShadow: false });
    addInstancedBoxes(group, shopCaps, mats.pathLight, { castShadow: false });
    addBox(group, width + 0.25, 0.18, 0.26, style % 2 === 0 ? mats.accent : mats.coral, x, 2.82, frontZ + 0.08, { collider: false });

    // Upper-floor windows have continuous slim mullions and projecting sills.
    const upperRows = Math.max(1, floors - 1);
    const upperBayCount = Math.max(3, Math.floor(width / 2.25));
    const upperBayW = (width - 1.0) / upperBayCount;
    const upperPanes = [], upperFrames = [], upperSills = [], floorBands = [];
    for (let row = 0; row < upperRows; row++) {
      const y = 3.55 + row * floorH;
      for (let col = 0; col < upperBayCount; col++) {
        const bx = x - width * 0.5 + 0.5 + upperBayW * (col + 0.5);
        const paneW = upperBayW * 0.74;
        upperPanes.push({ x: bx, y: y + 0.18, z: frontZ, w: paneW, h: 1.58, d: 0.075 });
        upperFrames.push(
          { x: bx - paneW * 0.5, y: y + 0.18, z: frontZ + 0.04, w: 0.055, h: 1.7, d: 0.10 },
          { x: bx + paneW * 0.5, y: y + 0.18, z: frontZ + 0.04, w: 0.055, h: 1.7, d: 0.10 }
        );
        upperSills.push({ x: bx, y: y - 0.68, z: frontZ + 0.08, w: paneW + 0.12, h: 0.09, d: 0.18 });
      }
      floorBands.push({ x, y: y - 0.92, z: frontZ + 0.06, w: width + 0.1, h: 0.09, d: 0.13 });
    }
    addInstancedBoxes(group, upperPanes, glassMaterial, { castShadow: false });
    addInstancedBoxes(group, upperFrames, mats.metal, { castShadow: false });
    addInstancedBoxes(group, upperSills, mats.pathLight, { castShadow: false });
    addInstancedBoxes(group, floorBands, mats.wallWarm, { castShadow: false });

    // Vertical sunshades and first-floor balcony / glass rail.
    const fins = [];
    for (let i = 0; i < 5; i++) fins.push({ x: x - width * 0.43 + i * (width * 0.215), y: height * 0.5 + 0.32, z: frontZ + 0.15, w: 0.11, h: height - 0.4, d: 0.2 });
    addInstancedBoxes(group, fins, mats.woodDark, { castShadow: false });
    if (floors > 1) {
      addBox(group, width * 0.58, 0.17, 1.25, mats.dark, x, 3.15, z + depth * 0.5 + 0.66, { collider: false });
      addBox(group, width * 0.58, 0.72, 0.065, mats.glass, x, 3.58, z + depth * 0.5 + 1.24, { collider: false, castShadow: false });
      const railBars = [];
      for (let i = 0; i <= 8; i++) railBars.push({ x: x - width * 0.29 + i * (width * 0.58 / 8), y: 3.58, z: z + depth * 0.5 + 1.26, w: 0.045, h: 0.72, d: 0.09 });
      addInstancedBoxes(group, railBars, mats.metal, { castShadow: false });
    }

    // Rooftop parapet, service units and solar details.
    const parapets = [];
    for (const side of [-1, 1]) {
      parapets.push(
        { x: x + side * (width * 0.5 - 0.08), y: height + 0.76, z, w: 0.16, h: 0.58, d: depth },
        { x, y: height + 0.76, z: z + side * (depth * 0.5 - 0.08), w: width, h: 0.58, d: 0.16 }
      );
    }
    addInstancedBoxes(group, parapets, mats.wallWarm, { castShadow: false });
    const rooftopUnits = [], rooftopCaps = [];
    for (let i = 0; i < 2; i++) {
      const ux = x - width * 0.22 + i * width * 0.44;
      rooftopUnits.push({ x: ux, y: height + 0.86, z: z - depth * 0.17, w: 1.25, h: 0.72, d: 0.95 });
      rooftopCaps.push({ x: ux, y: height + 1.28, z: z - depth * 0.17, w: 1.34, h: 0.12, d: 1.04 });
    }
    addInstancedBoxes(group, rooftopUnits, mats.dark, { castShadow: false });
    addInstancedBoxes(group, rooftopCaps, mats.metal, { castShadow: false });
    addBox(group, Math.min(3.6, width * 0.36), 0.62, 1.15, mats.wallWarm, x - width * 0.22, height + 0.83, z - depth * 0.18, { collider: false });
    addBox(group, Math.min(3.8, width * 0.38), 0.10, 1.28, mats.pathLight, x - width * 0.22, height + 1.18, z - depth * 0.18, { collider: false });

    // Side elevations are detailed too, but repeated side windows are instanced.
    const sidePanes = [], sideFrames = [], sideBands = [], cornerPiers = [];
    const sideWindowW = Math.min(1.62, depth * 0.34);
    for (const side of [-1, 1]) {
      const sideX = x + side * (width * 0.5 + 0.055);
      for (let floor = 0; floor < floors; floor++) {
        const yy = 1.72 + floor * floorH;
        for (let bay = 0; bay < 2; bay++) {
          const zz = z - depth * 0.25 + bay * depth * 0.5;
          sidePanes.push({ x: sideX, y: yy, z: zz, w: 0.075, h: 1.52, d: sideWindowW });
          sideFrames.push(
            { x: sideX + side * 0.055, y: yy, z: zz - sideWindowW * 0.5, w: 0.11, h: 1.68, d: 0.075 },
            { x: sideX + side * 0.055, y: yy, z: zz + sideWindowW * 0.5, w: 0.11, h: 1.68, d: 0.075 }
          );
        }
        sideBands.push({ x: sideX + side * 0.04, y: 0.40 + floor * floorH, z, w: 0.12, h: 0.12, d: depth + 0.12 });
      }
      cornerPiers.push({ x: sideX + side * 0.04, y: height * 0.5 + 0.34, z, w: 0.2, h: height + 0.2, d: 0.24 });
    }
    addInstancedBoxes(group, sidePanes, glassMaterial, { castShadow: false });
    addInstancedBoxes(group, sideFrames, mats.metal, { castShadow: false });
    addInstancedBoxes(group, sideBands, mats.pathLight, { castShadow: false });
    addInstancedBoxes(group, cornerPiers, mats.woodDark, { castShadow: false });

    // Retail identity and rooftop solar panels finish the silhouette.
    addBox(group, width + 0.18, 0.10, 0.20, mats.metal, x, 2.9, frontZ + 0.10, { collider: false });
    addSignPanel(group, x, 2.48, frontZ + 0.18, Math.min(width * 0.68, 5.4), 0.50, style % 3 === 0 ? "VIBE HOUSE" : (style % 3 === 1 ? "SOLARA" : "COMMONS"), "LIVE • MEET • EXPLORE", mats, style % 2 === 0 ? "#173b43" : "#342c3e");
    const solar = [];
    for (let i = 0; i < Math.max(3, Math.floor(width / 2.4)); i++) {
      const count = Math.max(3, Math.floor(width / 2.4));
      const px = x - width * 0.38 + i * (width * 0.76 / Math.max(1, count - 1));
      solar.push({ x: px, y: height + 1.48, z: z - depth * 0.28, w: 0.55, h: 0.12, d: 0.32 });
    }
    addInstancedBoxes(group, solar, mats.accent, { castShadow: false });
  }

  function makeSignTexture(title, subtitle = "WORLDVIBE DISTRICT", background = "#17353a", accent = "#83d5c7") {
    const canvas = document.createElement("canvas");
    canvas.width = 768; canvas.height = 224;
    const ctx = canvas.getContext("2d");
    const gradient = ctx.createLinearGradient(0, 0, 768, 224);
    gradient.addColorStop(0, background);
    gradient.addColorStop(1, "#101f2b");
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, 768, 224);
    ctx.fillStyle = accent; ctx.fillRect(0, 0, 13, 224);
    ctx.fillStyle = "rgba(255,255,255,.10)"; ctx.fillRect(28, 26, 712, 2);
    ctx.font = "700 66px Arial, sans-serif";
    ctx.fillStyle = "#f5f7f2"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText(String(title).toUpperCase(), 42, 104, 680);
    ctx.font = "500 25px Arial, sans-serif";
    ctx.fillStyle = accent; ctx.fillText(String(subtitle).toUpperCase(), 44, 176, 680);
    const texture = new THREE.CanvasTexture(canvas);
    if (THREE.sRGBEncoding !== undefined) texture.encoding = THREE.sRGBEncoding;
    texture.anisotropy = 4;
    return texture;
  }

  function addSignPanel(group, x, y, z, width, height, title, subtitle, mats, background = "#17353a") {
    addBox(group, width + 0.22, height + 0.22, 0.18, mats.dark, x, y, z - 0.06, { collider: false });
    const texture = makeSignTexture(title, subtitle, background, "#83d5c7");
    const material = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    panel.position.set(x, y, z + 0.04);
    panel.castShadow = false;
    group.add(panel);
    return panel;
  }

  function addStreetCar(group, x, z, rotation, bodyColor = 0x5b8f91, variant = 0) {
    const car = new THREE.Group();
    car.position.set(x, 0, z);
    car.rotation.y = rotation;
    const paint = makePhysical(bodyColor, 0.24, 0.38, { clearcoat: 0.92, clearcoatRoughness: 0.16 });
    const glass = makePhysical(0x294b59, 0.12, 0.18, { transparent: true, opacity: 0.88, clearcoat: 1 });
    const tire = makeMaterial(0x171d20, 0.94, 0.02);
    const rubber = makeMaterial(0x30383a, 0.78, 0.08);
    const chrome = makeMaterial(0xb9c9c7, 0.25, 0.78);
    const lamp = new THREE.MeshStandardMaterial({ color: 0xffefce, emissive: 0xffc96c, emissiveIntensity: 0.48, roughness: 0.28 });
    const tail = new THREE.MeshStandardMaterial({ color: 0xa93232, emissive: 0x7e1111, emissiveIntensity: 0.22, roughness: 0.36 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.58, 4.25), paint);
    body.position.y = 0.72; body.castShadow = true; body.receiveShadow = true; car.add(body);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.25, 1.32), paint);
    hood.position.set(0, 1.02, 1.27); hood.castShadow = true; car.add(hood);
    const trunk = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.22, 0.82), paint);
    trunk.position.set(0, 0.98, -1.62); trunk.castShadow = true; car.add(trunk);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.82, 1.92), paint);
    cabin.position.set(0, 1.39, -0.12); cabin.castShadow = true; car.add(cabin);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.11, 1.72), paint);
    roof.position.set(0, 1.84, -0.16); roof.castShadow = true; car.add(roof);
    // Dark panoramic glazing, split into windshield, rear glass and side windows.
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.58, 0.045), glass);
    windshield.position.set(0, 1.42, 0.86); windshield.rotation.x = -0.13; car.add(windshield);
    const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.54, 0.045), glass);
    rearGlass.position.set(0, 1.42, -1.10); rearGlass.rotation.x = 0.12; car.add(rearGlass);
    for (const side of [-1, 1]) {
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.5, 1.6), glass);
      pane.position.set(side * 0.82, 1.43, -0.12); car.add(pane);
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.2), paint);
      mirror.position.set(side * 1.12, 1.31, 0.63); car.add(mirror);
      for (const wz of [-1.28, 1.3]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.22, 20), tire);
        wheel.rotation.z = Math.PI / 2; wheel.position.set(side * 1.02, 0.43, wz); wheel.castShadow = true; car.add(wheel);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.235, 16), chrome);
        hub.rotation.z = Math.PI / 2; hub.position.copy(wheel.position); car.add(hub);
        const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.24, 12), rubber);
        hubCap.rotation.z = Math.PI / 2; hubCap.position.copy(wheel.position); car.add(hubCap);
      }
    }
    for (const lx of [-0.69, 0.69]) {
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.17, 0.07), lamp);
      head.position.set(lx, 0.88, 2.14); car.add(head);
      const rear = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.07), tail);
      rear.position.set(lx, 0.86, -2.14); car.add(rear);
    }
    const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.14, 0.14), chrome);
    frontBumper.position.set(0, 0.52, 2.13); car.add(frontBumper);
    const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.14, 0.14), chrome);
    rearBumper.position.set(0, 0.52, -2.13); car.add(rearBumper);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.15, 0.035), makeMaterial(0xe8e5d8, 0.7));
    plate.position.set(0, 0.68, 2.19); car.add(plate);
    const under = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.2, 3.45), tire);
    under.position.y = 0.43; car.add(under);
    car.traverse((node) => { if (node.isMesh) { node.castShadow = true; node.receiveShadow = true; } });
    group.add(car);
    activeGeneratedBlocked.push({ type: "rect", x, z, w: 2.5, d: 4.9 });
    return car;
  }

  function addBusShelter(group, x, z, mats) {
    const glass = makePhysical(0x9ccfd1, 0.12, 0.1, { transparent: true, opacity: 0.42, side: THREE.DoubleSide });
    addBox(group, 5.4, 0.18, 2.25, mats.dark, x, 3.05, z, { collider: false });
    addBox(group, 5.15, 0.08, 2.0, mats.metal, x, 3.17, z, { collider: false });
    for (const dx of [-2.45, 2.45]) {
      addBox(group, 0.12, 3.0, 0.12, mats.metal, x + dx, 1.55, z - 0.92, { collider: false });
      addBox(group, 0.12, 3.0, 0.12, mats.metal, x + dx, 1.55, z + 0.92, { collider: false });
    }
    addBox(group, 4.8, 2.05, 0.055, glass, x, 1.55, z - 0.92, { collider: false, castShadow: false });
    addBox(group, 0.055, 2.05, 1.75, glass, x - 2.45, 1.55, z, { collider: false, castShadow: false });
    addBox(group, 0.055, 2.05, 1.75, glass, x + 2.45, 1.55, z, { collider: false, castShadow: false });
    // Treat the glass walls as real barriers while leaving the front entrance open.
    activeGeneratedBlocked.push(
      { type: "rect", x, z: z - 0.92, w: 4.9, d: 0.18 },
      { type: "rect", x: x - 2.45, z, w: 0.18, d: 1.85 },
      { type: "rect", x: x + 2.45, z, w: 0.18, d: 1.85 }
    );
    addBox(group, 3.55, 0.18, 0.55, mats.wood, x, 0.72, z + 0.42, { collider: false });
    for (const dx of [-1.25, 1.25]) addBox(group, 0.10, 0.7, 0.42, mats.dark, x + dx, 0.36, z + 0.42, { collider: false });
    addSignPanel(group, x + 1.55, 2.1, z - 0.84, 1.15, 0.56, "PULSE", "CITY TRANSIT", mats, "#173a43");
    activeGeneratedBlocked.push({ type: "rect", x, z: z + 0.35, w: 4.6, d: 0.9 });
  }

  function addOutdoorTableSet(group, x, z, mats, chairMaterial = null) {
    const chairs = chairMaterial || mats.dark;
    // The tabletop is thin and the chair parts are decorative meshes, so their
    // geometry-based auto-colliders are intentionally disabled. Register a
    // simple invisible table footprint and one blocker per chair instead.
    activeGeneratedBlocked.push({ type: "circle", x, z, r: 0.86 });
    addCylinder(group, 0.72, 0.8, 0.14, mats.wood, x, 0.88, z, 24);
    addCylinder(group, 0.12, 0.16, 0.78, mats.dark, x, 0.39, z, 12);
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3;
      const cx = x + Math.cos(a) * 1.15, cz = z + Math.sin(a) * 1.15;
      activeGeneratedBlocked.push({ type: "rect", x: cx, z: cz, w: 0.92, d: 0.92 });
      addBox(group, 0.76, 0.14, 0.76, mats.pathLight, cx, 0.52, cz, { ry: -a, collider: false });
      addBox(group, 0.76, 0.72, 0.12, chairs, cx, 0.91, cz - Math.cos(a) * 0.29, { ry: -a, collider: false });
      for (const side of [-1, 1]) addBox(group, 0.08, 0.48, 0.08, mats.dark, cx + side * 0.27, 0.26, cz, { collider: false });
    }
    addCylinder(group, 0.08, 0.08, 0.2, mats.accent, x, 1.04, z, 10);
    addSphere(group, 0.13, mats.flowerA, x, 1.2, z, 1, 0.65, 1, 10);
  }

  function addBikeRack(group, x, z, mats) {
    for (let i = 0; i < 3; i++) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.055, 8, 18, Math.PI), mats.metal);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.set(x + i * 1.0, 0.58, z);
      group.add(hoop);
    }
    addBox(group, 3.2, 0.1, 0.12, mats.dark, x + 1.0, 0.12, z, { collider: false });
  }

  function addTrafficSignal(group, x, z, mats) {
    addCylinder(group, 0.075, 0.10, 3.8, mats.dark, x, 1.9, z, 10);
    addBox(group, 0.48, 1.2, 0.32, mats.dark, x, 3.32, z + 0.18, { collider: false });
    [0.37, 0, -0.37].forEach((dy, i) => {
      const colors = [0xe95e53, 0xe9c35e, 0x5dc28c];
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), new THREE.MeshStandardMaterial({ color: colors[i], emissive: colors[i], emissiveIntensity: 0.32 }));
      bulb.position.set(x, 3.32 + dy, z + 0.36); group.add(bulb);
    });
  }

  function addBeachBoat(group, x, z, mats) {
    const boat = new THREE.Group();
    const hullMat = makePhysical(0xf1e5cf, 0.32, 0.12, { clearcoat: 0.7 });
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.25, 4.4, 12, 1, false, 0, Math.PI), hullMat);
    hull.rotation.x = Math.PI / 2; hull.rotation.z = Math.PI; hull.scale.set(1, 1, 0.48); hull.position.y = 0.45; boat.add(hull);
    addBox(boat, 1.25, 0.42, 1.35, mats.woodDark, 0, 0.76, -0.35, { collider: false });
    addBox(boat, 0.1, 2.5, 0.1, mats.metal, 0, 1.7, 0.45, { collider: false });
    const sail = new THREE.Mesh(new THREE.BufferGeometry(), mats.pathLight);
    const sailGeo = new THREE.BufferGeometry();
    sailGeo.setAttribute("position", new THREE.Float32BufferAttribute([0,2.85,0.45, 0,0.95,0.45, 1.55,1.0,0.45], 3));
    sailGeo.setIndex([0,1,2]); sailGeo.computeVertexNormals(); sail.geometry.dispose(); sail.geometry = sailGeo;
    sail.material.side = THREE.DoubleSide; boat.add(sail);
    boat.position.set(x, 0.08, z); boat.rotation.y = 0.35;
    group.add(boat);
    activeAnimations.push({ type: "float", mesh: boat, speed: 0.75, base: 0.08, amplitude: 0.07 });
    activeAnimations.push({ type: "wave", mesh: boat, speed: 0.65, baseX: x });
    return boat;
  }

  function addFountainJet(group, x, z, height, mats, phase = 0) {
    const streamMaterial = new THREE.MeshPhysicalMaterial({ color: 0xb9edf0, roughness: 0.08, metalness: 0.05, transparent: true, opacity: 0.56, clearcoat: 1, depthWrite: false });
    const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.09, height, 8, 1, true), streamMaterial);
    stream.position.set(x, 0.48 + height * 0.5, z);
    stream.castShadow = false; group.add(stream);
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), mats.waterLight);
    drop.position.set(x, 0.48 + height, z); drop.scale.set(0.78, 1.35, 0.78); group.add(drop);
    const splash = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 6, 20), mats.waterLight);
    splash.rotation.x = Math.PI / 2; splash.position.set(x, 0.32, z); group.add(splash);
    activeAnimations.push({ type: "float", mesh: drop, speed: 1.25 + phase * 0.09, base: 0.48 + height, amplitude: 0.12 });
    activeAnimations.push({ type: "pulse", mesh: splash, speed: 1.1 + phase * 0.07, base: 1, amplitude: 0.12 });
  }

  function addSeagull(group, x, y, z, scale = 1) {
    const bird = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.22 * scale, 10, 8), makeMaterial(0xf2f1e9, 0.82));
    body.scale.set(1.35, 0.55, 0.72); bird.add(body);
    const wingGeo = new THREE.BufferGeometry();
    wingGeo.setAttribute("position", new THREE.Float32BufferAttribute([0,0,0, -0.86,0.12,-0.12, -0.20,0.08,0.26], 3));
    wingGeo.setIndex([0,1,2]); wingGeo.computeVertexNormals();
    const wingMat = new THREE.MeshStandardMaterial({ color: 0xdce4e4, side: THREE.DoubleSide, roughness: 0.9 });
    const left = new THREE.Mesh(wingGeo, wingMat); left.position.x = -0.12 * scale; left.scale.setScalar(scale); bird.add(left);
    const right = new THREE.Mesh(wingGeo, wingMat); right.position.x = 0.12 * scale; right.scale.set(-scale, scale, scale); bird.add(right);
    bird.position.set(x, y, z); bird.rotation.y = -0.2;
    group.add(bird);
    activeAnimations.push({ type: "wing", mesh: left, speed: 2.2, base: 0.12, amplitude: 0.42 });
    activeAnimations.push({ type: "wing", mesh: right, speed: 2.2, base: -0.12, amplitude: -0.42 });
    activeAnimations.push({ type: "wave", mesh: bird, speed: 0.18 + scale * 0.03, baseX: x });
    return bird;
  }

  function addGardenArch(group, x, z, mats) {
    for (const dx of [-1.65, 1.65]) {
      addBox(group, 0.18, 3.35, 0.18, mats.woodDark, x + dx, 1.68, z, { collider: false });
      for (let j = 0; j < 4; j++) addBox(group, 0.08, 1.45, 0.08, mats.wood, x + dx + (j - 1.5) * 0.12, 1.72, z + (j % 2 ? 0.4 : -0.4), { collider: false });
    }
    addBox(group, 3.65, 0.2, 0.22, mats.woodDark, x, 3.35, z, { collider: false });
    addBox(group, 3.9, 0.12, 0.32, mats.wood, x, 3.51, z, { collider: false });
    for (let i = 0; i < 7; i++) {
      const vine = new THREE.Mesh(new THREE.TorusGeometry(0.38 + (i % 3) * 0.08, 0.035, 6, 12), i % 2 ? mats.foliage : mats.foliageLight);
      vine.position.set(x - 1.35 + i * 0.45, 3.18 + Math.sin(i * 0.7) * 0.12, z + (i % 2) * 0.18);
      vine.rotation.x = Math.PI / 2; group.add(vine);
    }
  }

  function addCityStreetDetails(group, mats) {
    // Raised curbs, marked pedestrian crossing, tactile paving and street props.
    addPath(group, [[-27, 12], [-16, 10], [-7, 8], [4, 8], [15, 10], [27, 13]], 2.35, mats.dark, 80);
    addPath(group, [[-27, 15.1], [-16, 13.2], [-7, 11.2], [4, 11.2], [15, 13.2], [27, 16.1]], 0.18, mats.pathLight, 80);
    for (let i = 0; i < 9; i++) {
      addBox(group, 0.54, 0.035, 2.8, mats.pathLight, -2.4 + i * 0.62, 0.075, 8.2, { collider: false, castShadow: false });
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) addStreetBollard(group, side * (18.2 + (i % 2) * 0.2), -4 + i * 3.1, mats, 0.76);
    }
    [[-18, 16], [18, 17], [-9, -19], [9, -19]].forEach(([x,z],i) => addPlanter(group, x, z, 2.7, 1.35, mats, i % 2 === 0));
    [[-24, 5], [24, 5], [-12, 19], [12, 19]].forEach(([x,z]) => addLamp(group, x, z, mats, 4.1));
    // Small public-space kiosks and waste bins give the square believable scale.
    [[-19, -11], [20, 10]].forEach(([x,z], i) => {
      addCylinder(group, 0.42, 0.48, 1.08, mats.dark, x, 0.55, z, 12);
      addCylinder(group, 0.49, 0.49, 0.12, mats.metal, x, 1.1, z, 12);
      addBox(group, 0.32, 0.12, 0.06, mats.pathLight, x, 0.72, z + 0.47, { collider: false });
    });
    // City life: marked curb parking, two original compact cars, a glass bus
    // shelter, traffic signals and a bicycle stand. The main plaza stays open.
    addStreetCar(group, -13.2, 15.3, Math.PI, 0x4f8c91, 0);
    addStreetCar(group, 13.1, 15.4, 0, 0xc58a5f, 1);
    addBusShelter(group, 23.2, 13.0, mats);
    addTrafficSignal(group, -5.3, 9.2, mats);
    addTrafficSignal(group, 5.3, 9.2, mats);
    addBikeRack(group, -19.8, 8.0, mats);
    addBikeRack(group, 19.6, 7.8, mats);
    addOutdoorTableSet(group, -16.2, -4.8, mats);
    addOutdoorTableSet(group, 16.5, -18.0, mats);
    addSignPanel(group, 0, 3.05, 15.72, 4.7, 0.72, "PULSE COMMONS", "THE HEART OF WORLDVIBE", mats, "#102e3b");
    // Fine lane paint, tactile curb points and a fountain shimmer around the
    // main plaza sculpture improve scale cues without covering the walkways.
    for (let i = 0; i < 7; i++) {
      addBox(group, 0.16, 0.035, 1.45, mats.pathLight, -22 + i * 7.1, 0.075, 12.15, { collider: false, castShadow: false });
    }
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4;
      addFountainJet(group, Math.cos(a) * 3.0, Math.sin(a) * 3.0, 0.8 + (i % 2) * 0.22, mats, i);
    }
    addSeagull(group, -8.5, 10.5, -8.0, 0.8);
    addSeagull(group, 6.8, 12.0, -13.5, 0.62);
  }

  function addHedge(group, x, z, length, mats, alongX = true) {
    return addBox(group, alongX ? length : 0.9, 0.92, alongX ? 0.9 : length, mats.foliageDark, x, 0.48, z);
  }

  function addLamp(group, x, z, mats, height = 3.1) {
    addCylinder(group, 0.045, 0.075, height, mats.dark, x, height / 2, z, 9);
    addSphere(group, 0.2, mats.warmLight, x, height + 0.05, z, 1, 0.72, 1, 12);
    activeAnimations.push({ type: "glow", mesh: group.children[group.children.length - 1], speed: 1.5, base: 0.32 });
  }

  function addBench(group, x, z, mats, rotation = 0) {
    activeGeneratedBlocked.push({ type: "rect", x, z, w: 2.25, d: 0.92 });
    const seat = addBox(group, 2.0, 0.16, 0.58, mats.wood, x, 0.52, z, { ry: rotation, collider: false });
    addBox(group, 2.0, 0.12, 0.12, mats.woodDark, x, 1.02, z - Math.cos(rotation) * 0.2, { ry: rotation });
    for (let dx of [-0.72, 0.72]) addBox(group, 0.12, 0.5, 0.12, mats.dark, x + dx, 0.25, z, { ry: rotation });
    return seat;
  }

  function addFlowerBed(group, x, z, radius, mats, count = 14) {
    if (radius > 0.65) activeGeneratedBlocked.push({ type: "circle", x, z, r: radius * 0.58 + 0.12 });
    addCylinder(group, 0.02, 0.03, 0.12, mats.sandEdge, x, 0.06, z, 24);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const r = radius * (0.35 + (i % 4) * 0.13);
      const px = x + Math.cos(angle) * r;
      const pz = z + Math.sin(angle) * r;
      addCylinder(group, 0.018, 0.03, 0.42 + (i % 3) * 0.08, mats.foliage, px, 0.23, pz, 5);
      addSphere(group, 0.13, i % 2 ? mats.flowerA : mats.flowerB, px, 0.49 + (i % 3) * 0.05, pz, 1, 0.72, 1, 16);
    }
  }

  function addPool(group, x, z, w, d, mats) {
    activeGeneratedBlocked.push({ type: "rect", x, z, w: w + 0.72, d: d + 0.72 });
    addBox(group, w + 1.0, 0.34, d + 1.0, mats.pathLight, x, 0.02, z, { collider: false });
    addBox(group, w, 0.2, d, mats.water, x, 0.03, z);
    addBox(group, w - 0.5, 0.035, d - 0.5, mats.waterLight, x, 0.145, z);
    for (let i = 0; i < 3; i++) {
      const wave = new THREE.Mesh(new THREE.TorusGeometry(0.5 + i * 0.34, 0.018, 6, 36), new THREE.MeshBasicMaterial({ color: 0xd7f4eb, transparent: true, opacity: 0.36 }));
      wave.position.set(x - 1.7 + i * 1.3, 0.17, z);
      wave.rotation.x = Math.PI / 2;
      group.add(wave);
      activeAnimations.push({ type: "wave", mesh: wave, speed: 0.7 + i * 0.15, baseX: wave.position.x });
    }
  }

  function addModernVilla(group, mats) {
    // Main two-storey private residence, facing the entry court (+Z).
    addBox(group, 18.6, 0.38, 12.0, mats.dark, 0, 0.18, -5.8);
    addBox(group, 17.8, 4.8, 11.2, mats.wall, 0, 2.75, -5.8);
    addBox(group, 13.8, 3.05, 9.2, mats.wallWarm, 0.35, 6.63, -6.2);
    addBox(group, 14.8, 0.42, 10.0, mats.roof, 0.35, 8.36, -6.2);
    addBox(group, 19.1, 0.22, 12.5, mats.pathLight, 0, 5.1, -5.8);

    // Front glazing and vertical stone piers.
    for (let x of [-7.1, -3.55, 3.55, 7.1]) {
      addBox(group, 2.55, 2.5, 0.12, mats.glass, x, 2.9, -0.14, { castShadow: false });
      addBox(group, 0.14, 2.7, 0.18, mats.metal, x - 1.33, 2.9, -0.22);
      addBox(group, 0.14, 2.7, 0.18, mats.metal, x + 1.33, 2.9, -0.22);
    }
    addBox(group, 2.05, 3.2, 0.18, mats.woodDark, 0, 1.9, -0.04);
    addBox(group, 0.1, 3.2, 0.2, mats.metal, -1.08, 1.9, -0.04);
    addBox(group, 0.1, 3.2, 0.2, mats.metal, 1.08, 1.9, -0.04);
    addSphere(group, 0.08, mats.warmLight, 0.72, 1.95, 0.08, 0.6, 0.6, 0.6, 8);

    // Upper-floor windows, balcony and slim canopy.
    for (let x of [-5.0, -1.7, 1.7, 5.0]) {
      addBox(group, 2.45, 1.75, 0.1, mats.glassDark, x, 6.62, -1.56, { castShadow: false });
      addBox(group, 0.12, 1.9, 0.14, mats.metal, x - 1.27, 6.62, -1.62);
      addBox(group, 0.12, 1.9, 0.14, mats.metal, x + 1.27, 6.62, -1.62);
    }
    addBox(group, 11.2, 0.14, 2.0, mats.dark, 0.35, 5.1, 0.4);
    addBox(group, 11.2, 0.1, 0.1, mats.glass, 0.35, 5.72, 1.3, { castShadow: false });
    for (let x of [-5.0, -2.0, 2.0, 5.0]) addBox(group, 0.08, 0.65, 0.08, mats.metal, x + 0.35, 5.43, 1.3);

    // Entry porch, columns and broad shallow steps.
    addBox(group, 8.2, 0.22, 4.6, mats.pathLight, 0, 0.32, 2.1);
    addBox(group, 8.8, 0.22, 4.9, mats.roof, 0, 4.45, 2.1);
    for (let x of [-3.65, 3.65]) addCylinder(group, 0.18, 0.24, 4.0, mats.wallWarm, x, 2.35, 3.65, 16);
    for (let i = 0; i < 4; i++) addBox(group, 5.0 + i * 1.0, 0.16, 0.58, mats.pathLight, 0, 0.12 + i * 0.15, 4.45 + i * 0.48);

    // Garage wing / side studio.
    addBox(group, 7.2, 3.6, 7.6, mats.wallWarm, -13.1, 1.9, -6.8);
    addBox(group, 7.8, 0.32, 8.1, mats.roof, -13.1, 3.85, -6.8);
    addBox(group, 4.7, 2.7, 0.12, mats.dark, -13.1, 1.75, -2.94);
    addBox(group, 2.1, 2.4, 0.1, mats.glass, -5.5, 2.8, -0.08);

    // Deck, private pool and garden seating.
    addBox(group, 23.0, 0.24, 9.8, mats.wood, 0.0, 0.08, 8.4);
    addPool(group, 13.0, 8.0, 7.8, 4.0, mats);
    for (let x of [-8.5, -4.0, 4.0, 8.5]) {
      addBox(group, 1.8, 0.28, 0.82, mats.coral, x, 0.42, 8.5);
      addBox(group, 1.8, 0.16, 0.82, mats.woodDark, x, 0.65, 8.5);
    }
    addBox(group, 7.0, 0.18, 5.2, mats.pathLight, -13.2, 0.08, 7.8);
    addBox(group, 7.4, 0.2, 0.2, mats.dark, -13.2, 2.8, 5.5);
    for (let x of [-16.2, -13.2, -10.2]) addCylinder(group, 0.08, 0.11, 2.7, mats.woodDark, x, 1.4, 5.5, 10);
    addBench(group, -13.2, 7.2, mats, Math.PI / 2);
  }

  function buildSolaraBay(group) {
    // Preserve the original WorldVibe Solara Bay island as one full destination.
    // Its districts (Home Grove, Pulse Commons, Tideglass Boardwalk, Skygarden Deck
    // and Canopy Garden) remain connected inside this single map.
    const worldRoot = group;
  const homeGroup = new THREE.Group();
  const plazaGroup = new THREE.Group();
  const pierGroup = new THREE.Group();
  const terraceGroup = new THREE.Group();
  const gardenGroup = new THREE.Group();
  worldRoot.add(homeGroup, plazaGroup, pierGroup, terraceGroup, gardenGroup);

  const mats = {
    ocean: new THREE.MeshPhysicalMaterial({ color: 0x247d91, roughness: 0.24, metalness: 0.08, clearcoat: 0.72, clearcoatRoughness: 0.18 }),
    sand: new THREE.MeshStandardMaterial({ color: 0xe7c99d, roughness: 0.94 }),
    grass: new THREE.MeshStandardMaterial({ color: 0x618d70, roughness: 0.96 }),
    grassLight: new THREE.MeshStandardMaterial({ color: 0x7da17c, roughness: 0.95 }),
    pathEdge: new THREE.MeshStandardMaterial({ color: 0xd6c8ad, roughness: 0.9 }),
    path: new THREE.MeshStandardMaterial({ color: 0xc1b69e, roughness: 0.88 }),
    pathAccent: new THREE.MeshStandardMaterial({ color: 0x6dc4be, roughness: 0.7, metalness: 0.08 }),
    stone: new THREE.MeshStandardMaterial({ color: 0x8eaaa5, roughness: 0.78 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x243f4b, roughness: 0.64, metalness: 0.22 }),
    white: new THREE.MeshStandardMaterial({ color: 0xf1eee4, roughness: 0.58 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x8ed7d6, roughness: 0.16, metalness: 0.05, transparent: true, opacity: 0.64, clearcoat: 0.9 }),
    coral: new THREE.MeshStandardMaterial({ color: 0xd9896e, roughness: 0.76 }),
    wood: new THREE.MeshStandardMaterial({ color: 0x805b42, roughness: 0.78 }),
    foliage: new THREE.MeshStandardMaterial({ color: 0x39795c, roughness: 0.9 }),
    foliageLight: new THREE.MeshStandardMaterial({ color: 0x78a77a, roughness: 0.9 }),
    grassPlain: new THREE.MeshStandardMaterial({ color: 0x618d70, roughness: 0.95 }),
    pathLight: new THREE.MeshStandardMaterial({ color: 0xd6c8ad, roughness: 0.84 }),
    woodDark: new THREE.MeshStandardMaterial({ color: 0x3b4f4b, roughness: 0.78 }),
    metal: new THREE.MeshStandardMaterial({ color: 0x5e7e80, roughness: 0.34, metalness: 0.7 }),
    wallWarm: new THREE.MeshStandardMaterial({ color: 0xe1d8c8, roughness: 0.88 }),
    accent: new THREE.MeshStandardMaterial({ color: 0x6fd5ca, roughness: 0.4, metalness: 0.28 }),
    emissiveTeal: new THREE.MeshStandardMaterial({ color: 0x6fd5ca, emissive: 0x237e7b, emissiveIntensity: 0.48, roughness: 0.38, metalness: 0.38 }),
    warmLight: new THREE.MeshBasicMaterial({ color: 0xffd89a })
  };

  function addBox(group, w, h, d, material, x, y, z, opts = {}) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    if (opts.rotationY) mesh.rotation.y = opts.rotationY;
    mesh.castShadow = opts.castShadow !== false;
    mesh.receiveShadow = opts.receiveShadow !== false;
    group.add(mesh);
    if (opts.collider !== false) addGeneratedBoxCollider(w, h, d, x, y, z, opts.rotationY || 0, opts.collider === true);
    return mesh;
  }

  function addCylinder(group, rt, rb, h, material, x, y, z, segments = 24) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segments), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    addGeneratedCylinderCollider(rt, rb, h, x, y, z);
    return mesh;
  }

  function addCircle(group, radius, material, x, y, z, segments = 48) {
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(radius, segments), material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  function polygonGeometry(points) {
    // ShapeGeometry creates its front face toward +Z in the XY plane.
    // The island coordinates are authored in X/Z, then Z is negated before
    // rotating the shape onto the ground. Ensure that transformed contour is
    // counter-clockwise so its visible face points UP (+Y), not underneath.
    const contour = points.map(([x, z]) => [x, -z]);
    let signedArea = 0;
    for (let i = 0; i < contour.length; i++) {
      const a = contour[i];
      const b = contour[(i + 1) % contour.length];
      signedArea += a[0] * b[1] - b[0] * a[1];
    }
    if (signedArea < 0) contour.reverse();

    const shape = new THREE.Shape();
    shape.moveTo(contour[0][0], contour[0][1]);
    for (let i = 1; i < contour.length; i++) shape.lineTo(contour[i][0], contour[i][1]);
    shape.closePath();
    const geometry = new THREE.ShapeGeometry(shape, 2);
    geometry.computeVertexNormals();
    return geometry;
  }

  function addLandPolygon(points, y, material, group) {
    const mesh = new THREE.Mesh(polygonGeometry(points), material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  function addPathRibbon(points, width, material, group, y = 0.006, closed = false) {
    const curvePoints = points.map(([x, z]) => new THREE.Vector3(x, y, z));
    const curve = new THREE.CatmullRomCurve3(curvePoints, closed, "centripetal", 0.5);
    const segments = Math.max(36, points.length * 16);
    const samples = curve.getPoints(segments);
    const positions = [];
    const uvs = [];
    for (let i = 0; i < samples.length; i++) {
      const t = i / segments;
      const tangent = curve.getTangent(Math.min(0.9999, t)).normalize();
      const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).multiplyScalar(width * 0.5);
      const p = samples[i];
      positions.push(p.x + normal.x, p.y, p.z + normal.z);
      positions.push(p.x - normal.x, p.y, p.z - normal.z);
      uvs.push(0, t * 4, 1, t * 4);
    }
    const indices = [];
    for (let i = 0; i < samples.length - 1; i++) {
      const a = i * 2;
      // Vertices are ordered (+side, -side) at each sample. This winding
      // makes the ribbon's front face and normals point upward from the path.
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  function addPath(points, width = 3.4) {
    addPathRibbon(points, width + 0.62, mats.pathEdge, worldRoot, 0.004, false);
    addPathRibbon(points, width, mats.path, worldRoot, 0.014, false);
    addPathRibbon(points, 0.12, mats.pathAccent, worldRoot, 0.024, false);
  }

  // ------------------------------------------------------------------------
  // SOLARA BAY LANDMASS: broad open island, pale shoreline, teal lagoon water.
  // ------------------------------------------------------------------------
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(180, 150), mats.ocean);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -0.48;
  ocean.receiveShadow = false;
  worldRoot.add(ocean);

  // Lightweight Solara Bay ocean details.
  // Reuse the existing wave animation system for mobile performance.
  function addOceanMotionLine(points, color, opacity, y, speed) {
    const line = addWaveLine(worldRoot, points, color, opacity, 20);
    line.position.y = y;
    activeAnimations.push({
      type: "wave",
      mesh: line,
      speed,
      baseX: line.position.x
    });
    return line;
  }

  // Soft moving sunlight glints across the surrounding water.
  const oceanGlints = [
    [[-57, -43], [-52, -42.5], [-47, -43]],
    [[-39, 48], [-34, 48.5], [-29, 48]],
    [[-8, -48], [-2, -47.5], [4, -48]],
    [[28, 45], [33, 45.5], [38, 45]],
    [[51, 27], [56, 27.5], [61, 27]],
    [[-58, 8], [-53, 8.5], [-48, 8]],
    [[45, -39], [50, -38.5], [55, -39]],
    [[-47, -48], [-43, -47.5], [-39, -48]]
  ];

  oceanGlints.forEach((points, i) => {
    addOceanMotionLine(points, 0xd5f5ed, 0.28, -0.455, 0.22 + i * 0.025);
  });

  // Small pale foam strokes just outside the island shoreline.
  const shorelineFoam = [
    [[-38, -22], [-35, -25], [-31, -27]],
    [[-17, -36], [-12, -38], [-7, -38.5]],
    [[12, -36], [17, -34], [21, -32]],
    [[34, -25], [39, -19], [41, -13]],
    [[43, 3], [41, 9], [37, 15]],
    [[28, 29], [22, 33], [16, 35]],
    [[-7, 37], [-14, 35], [-20, 32]],
    [[-32, 25], [-38, 19], [-41, 13]],
    [[-43, -3], [-42, -9], [-40, -15]]
  ];

  shorelineFoam.forEach((points, i) => {
    addOceanMotionLine(points, 0xf4eee0, 0.34, -0.245, 0.18 + i * 0.018);
  });

  const islandOuter = [
    [-41, -7], [-38, -20], [-29, -29], [-16, -34], [-1, -36], [14, -33],
    [29, -25], [39, -13], [42, 1], [39, 15], [29, 26], [15, 32],
    [0, 34], [-14, 31], [-28, 23], [-39, 12]
  ];
  const islandInner = [
    [-37, -7], [-34, -19], [-26, -26], [-14, -30], [-1, -32], [13, -29],
    [26, -22], [35, -12], [38, 1], [35, 13], [26, 22], [14, 28],
    [0, 30], [-13, 27], [-25, 20], [-35, 11]
  ];
  addLandPolygon(islandOuter, -0.27, mats.sand, worldRoot);
  addLandPolygon(islandInner, -0.13, mats.grass, worldRoot);

  // Irregular shoreline rim for a readable coast silhouette.
  const coastPoints = islandOuter.map(([x, z]) => new THREE.Vector3(x, -0.08, z));
  const coastLine = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(coastPoints),
    new THREE.LineBasicMaterial({ color: 0xf4dfb9, transparent: true, opacity: 0.72 })
  );
  worldRoot.add(coastLine);

  // Continuous promenade loop and four clear routes to the districts.
  addPath([[-29, 15], [-19, 13], [-12, 8], [-8, 7], [-6, 4], [-5, 2]], 2.0);
  addPath([[-5, 2], [2, 5], [9, 5], [17, 3], [23, 2], [29, 5]], 1.9);
  addPath([[9, 5], [8, -2], [11, -9], [14, -15], [17, -23]], 1.85);
  addPath([[-6, 2], [-10, -3], [-14, -8], [-20, -13], [-25, -20]], 1.85);
  addPathRibbon([[-27, -17], [-13, -24], [4, -26], [22, -18], [32, -4], [30, 13], [16, 23], [-2, 25], [-21, 20], [-31, 5]], 1.75, mats.pathEdge, worldRoot, 0.003, true);
  addPathRibbon([[-27, -17], [-13, -24], [4, -26], [22, -18], [32, -4], [30, 13], [16, 23], [-2, 25], [-21, 20], [-31, 5]], 1.26, mats.path, worldRoot, 0.012, true);

  // A few route markers: subtle teal pavers, not intrusive arrows.
  const markerGeo = new THREE.BoxGeometry(0.28, 0.035, 0.62);
  const markerMat = new THREE.MeshStandardMaterial({ color: 0x75c8bf, emissive: 0x1c5551, emissiveIntensity: 0.26, roughness: 0.46 });
  const markerPositions = [[-17, 12], [-12, 9], [-7, 5], [7, 3], [14, 1], [22, 2], [5, -9], [11, -16], [-10, -9], [-19, -15]];
  markerPositions.forEach(([x, z], i) => {
    const marker = new THREE.Mesh(markerGeo, markerMat);
    marker.position.set(x, 0.035, z);
    marker.rotation.y = i % 2 ? 0.18 : -0.18;
    worldRoot.add(marker);
  });

  // ------------------------------------------------------------------------
  // HOME GROVE: open-air private villa garden; no enclosing room walls.
  // ------------------------------------------------------------------------
  addBox(homeGroup, 15, 0.16, 11, mats.stone, -28, -0.035, 15);
  addBox(homeGroup, 8.8, 3.4, 6.5, mats.white, -29.2, 1.72, 12.7);
  addBox(homeGroup, 9.2, 0.28, 6.9, mats.dark, -29.2, 3.55, 12.7);
  addBox(homeGroup, 4.0, 0.16, 3.2, mats.coral, -25.3, 0.10, 17.3);
  // Facade glass and entrance, oriented toward the promenade.
  const villaGlass = new THREE.MeshPhysicalMaterial({ color: 0x83c8c8, roughness: 0.18, metalness: 0.1, transparent: true, opacity: 0.76 });
  for (let i = 0; i < 3; i++) addBox(homeGroup, 1.7, 1.8, 0.08, villaGlass, -32.0 + i * 2.7, 1.95, 9.42, { castShadow: false });
  addBox(homeGroup, 1.2, 2.2, 0.1, mats.wood, -28.2, 1.12, 9.36);
  // Pergola lounge and low furniture.
  addBox(homeGroup, 5.8, 0.16, 3.1, mats.wood, -22.0, 0.11, 16.5);
  for (let x of [-24.6, -22.0, -19.4]) addBox(homeGroup, 0.16, 2.5, 0.16, mats.dark, x, 1.32, 15.2);
  addBox(homeGroup, 5.9, 0.18, 3.3, mats.wood, -22.0, 2.62, 16.5);
  addBox(homeGroup, 3.8, 0.44, 1.1, mats.coral, -22.2, 0.44, 18.0);
  addBox(homeGroup, 4.4, 0.12, 2.5, mats.dark, -33.5, 0.06, 18.0);
  addBox(homeGroup, 4.0, 0.08, 2.1, new THREE.MeshStandardMaterial({ color: 0x5aa9ae, roughness: 0.18, metalness: 0.12 }), -33.5, 0.12, 18.0);
  addCircle(homeGroup, 0.48, mats.warmLight, -34.1, 0.18, 12.4, 24);

  // ------------------------------------------------------------------------
  // HEARTWOOD SPRING: a natural social sanctuary at the centre of Solara Bay.
  // This replaces the old paved amphitheatre with a spring-fed lagoon, a
  // giant landmark tree, a short cascade and open clearings for social play.
  // ------------------------------------------------------------------------
  const plazaBeacons = [];
  const plazaGridTiles = [];
  const groveMats = {
    ...mats,
    woodDark: new THREE.MeshStandardMaterial({ color: 0x4a3a2d, roughness: 0.94 }),
    foliageDark: new THREE.MeshStandardMaterial({ color: 0x28583f, roughness: 0.96 }),
    pathLight: mats.pathEdge,
    sandEdge: mats.sand,
    flowerA: mats.coral,
    flowerB: mats.warmLight
  };

  // Irregular spring basin, with shallow stone shelves and a clear central pool.
  const springBank = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.15, 0.34, 88), mats.sand);
  springBank.scale.set(1.12, 1, 0.88);
  springBank.position.set(0, 0.025, -1.2);
  springBank.receiveShadow = true;
  plazaGroup.add(springBank);
  addCircle(plazaGroup, 5.0, mats.ocean, 0, 0.205, -1.2, 88);
  const springRim = new THREE.Mesh(new THREE.RingGeometry(5.15, 5.52, 88), mats.pathEdge);
  springRim.rotation.x = -Math.PI / 2;
  springRim.position.set(0, 0.235, -1.2);
  plazaGroup.add(springRim);
  activeGeneratedBlocked.push({ type: "circle", x: 0, z: -1.2, r: 5.25 });

  // A low cascade spills out of a mossy rock shelf behind the spring.
  const springRockA = new THREE.MeshStandardMaterial({ color: 0x637b70, roughness: 0.98 });
  const springRockB = new THREE.MeshStandardMaterial({ color: 0x89988a, roughness: 0.98 });
  [[-4.2,0.55,-7.2,2.4,1.35,1.5],[-1.3,0.85,-8.1,2.5,1.9,1.6],[1.8,0.72,-7.8,2.6,1.6,1.5],[4.2,0.50,-6.8,2.1,1.2,1.4]].forEach((r,i)=>addRock(plazaGroup,r[0],r[1],r[2],r[3],r[4],r[5],i%2?springRockA:springRockB,i+18));
  const springFall = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.7, 8, 10), new THREE.MeshPhysicalMaterial({ color: 0xa8e7dd, transparent: true, opacity: 0.62, roughness: 0.12, metalness: 0.03, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }));
  springFall.position.set(0, 1.12, -6.85);
  plazaGroup.add(springFall);
  const springRipple = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.022, 7, 48), new THREE.MeshBasicMaterial({ color: 0xd5f4e9, transparent: true, opacity: 0.45 }));
  springRipple.rotation.x = Math.PI / 2;
  springRipple.position.set(0, 0.23, -5.1);
  plazaGroup.add(springRipple);
  activeAnimations.push({ type: "pulse", mesh: springRipple, speed: 0.62, base: 1, amplitude: 0.12 });

  // WorldVibe's central landmark: a broad, branching heartwood tree with a
  // floating seed-light above the canopy. The trunk is a physical obstacle.
  addBroadleafTree(plazaGroup, 0.5, -14.5, 1.52, groveMats, 1);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI * 2 / 6;
    addTreeBranch(plazaGroup,
      [0.5, 0.5, -14.5],
      [0.5 + Math.cos(a) * 1.22, 0.45, -14.5 + Math.sin(a) * 1.22],
      0.18, groveMats.woodDark);
  }
  const pulseOrb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 18), new THREE.MeshPhysicalMaterial({ color: 0xc7f2d9, emissive: 0x3d9b77, emissiveIntensity: 0.72, roughness: 0.22, metalness: 0.22, clearcoat: 1 }));
  pulseOrb.position.set(0.5, 7.2, -14.5);
  pulseOrb.castShadow = true;
  plazaGroup.add(pulseOrb);
  activeAnimations.push({ type: "float", mesh: pulseOrb, speed: 0.82, base: 7.2, amplitude: 0.17 });
  const seedHalo = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.035, 8, 52), mats.pathAccent);
  seedHalo.position.set(0.5, 7.2, -14.5);
  seedHalo.rotation.x = 0.74;
  plazaGroup.add(seedHalo);
  activeAnimations.push({ type: "rotateY", mesh: seedHalo, speed: 0.16, base: seedHalo.rotation.y });

  // Curved stepping-stone links and flower pockets guide visitors around the pool.
  [[-7.2,2.9],[-8.8,0.8],[-9.6,-1.3],[-8.0,-3.4],[7.0,3.2],[8.7,1.0],[9.5,-1.4],[8.0,-3.5]].forEach(([x,z],i)=>{
    const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.42,0.50,0.16,12), i%2 ? mats.pathEdge : mats.sand);
    stone.position.set(x,0.08,z);
    stone.rotation.y=i*0.43;
    stone.castShadow=true;
    plazaGroup.add(stone);
    activeGeneratedBlocked.push({type:"circle",x,z,r:0.48});
  });
  [[-10,7],[-12,-5],[10,7],[12,-5],[-8,-14],[9,-17]].forEach(([x,z],i)=>addBroadleafTree(plazaGroup,x,z,0.78+(i%3)*0.09,groveMats,i));
  [[-8,9],[8,9],[-12,-11],[12,-12],[-4,-20],[5,-21]].forEach(([x,z],i)=>addFernCluster(plazaGroup,x,z,0.95+(i%2)*0.18,groveMats,i+4));
  [[-7,8],[7,8],[-11,-7],[11,-8]].forEach(([x,z],i)=>addFlowerBed(plazaGroup,x,z,1.05,groveMats,11));
  addBench(plazaGroup,-10.2,2.8,groveMats,0.55);
  addBench(plazaGroup,10.2,2.8,groveMats,-0.55);

  // ------------------------------------------------------------------------
  // TIDEGLASS BOARDWALK: east coast social promenade, cafe and jetty.
  // ------------------------------------------------------------------------
  addBox(pierGroup, 16.5, 0.14, 7.0, mats.wood, 27.2, -0.02, 4.8);
  addBox(pierGroup, 12.0, 0.12, 0.28, mats.pathEdge, 27.2, 0.19, 1.35);
  addBox(pierGroup, 12.0, 0.12, 0.28, mats.pathEdge, 27.2, 0.19, 8.25);
  for (let x = 20.5; x <= 34.0; x += 2.2) {
    addCylinder(pierGroup, 0.08, 0.11, 1.15, mats.dark, x, 0.02, 1.35, 10);
    addCylinder(pierGroup, 0.08, 0.11, 1.15, mats.dark, x, 0.02, 8.25, 10);
  }
  // Floating cafe pavilion.
  addBox(pierGroup, 5.8, 2.65, 4.4, mats.white, 28.4, 1.42, 4.9);
  addBox(pierGroup, 6.2, 0.24, 4.8, mats.coral, 28.4, 2.9, 4.9);
  addBox(pierGroup, 3.8, 1.55, 0.08, villaGlass, 28.4, 1.55, 2.65, { castShadow: false });
  addBox(pierGroup, 0.2, 1.2, 3.1, mats.dark, 25.2, 1.15, 4.9);
  // Narrow jetty into the water.
  addBox(pierGroup, 4.8, 0.16, 2.6, mats.wood, 35.2, 0.02, 5.0);
  for (let z of [4.0, 6.0]) addCylinder(pierGroup, 0.13, 0.16, 1.05, mats.dark, 37.0, -0.02, z, 12);
  // Shade sails and lounge seats.
  for (let i = 0; i < 3; i++) {
    const x = 21.8 + i * 4.5;
    const pole = addCylinder(pierGroup, 0.055, 0.07, 3.1, mats.dark, x, 1.55, 9.6, 12);
    pole.castShadow = false;
    const sail = new THREE.Mesh(new THREE.ConeGeometry(2.25, 0.18, 4), new THREE.MeshStandardMaterial({ color: i % 2 ? 0x79c9c0 : 0xe7c99d, side: THREE.DoubleSide, roughness: 0.82 }));
    sail.scale.set(1.4, 1, 0.72);
    sail.position.set(x + 0.4, 3.05, 9.5);
    sail.rotation.y = Math.PI / 4;
    pierGroup.add(sail);
    addBox(pierGroup, 1.8, 0.42, 0.72, mats.coral, x, 0.38, 10.8);
  }

  // ------------------------------------------------------------------------
  // SKYGARDEN DECK: glass pavilion and lookout terrace in the north east.
  // ------------------------------------------------------------------------
  addBox(terraceGroup, 13.0, 0.10, 9.2, mats.pathEdge, 16.4, -0.05, -22.2);
  addBox(terraceGroup, 10.4, 0.08, 7.0, mats.stone, 16.4, 0.04, -22.2);
  // Open frame pavilion, with a gently curved translucent roof.
  for (let x of [12.1, 16.4, 20.7]) {
    for (let z of [-24.6, -19.9]) addCylinder(terraceGroup, 0.09, 0.11, 3.15, mats.dark, x, 1.82, z, 12);
  }
  const skyRoof = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.18, 5.2), mats.glass);
  skyRoof.position.set(16.4, 3.48, -22.2);
  skyRoof.castShadow = true;
  terraceGroup.add(skyRoof);
  addBox(terraceGroup, 4.4, 0.18, 1.2, mats.wood, 16.4, 0.36, -18.2);
  addBox(terraceGroup, 4.4, 0.18, 1.2, mats.wood, 16.4, 0.36, -26.2);
  const lookoutRing = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.13, 10, 48), mats.emissiveTeal);
  lookoutRing.position.set(23.4, 0.55, -22.2);
  lookoutRing.rotation.x = Math.PI / 2;
  terraceGroup.add(lookoutRing);
  addCylinder(terraceGroup, 0.65, 0.9, 0.5, mats.coral, 23.4, 0.20, -22.2, 32);

  // ------------------------------------------------------------------------
  // CANOPY GARDEN: quiet green pocket and reflective pool between districts.
  // ------------------------------------------------------------------------
  addCircle(gardenGroup, 6.5, new THREE.MeshStandardMaterial({ color: 0x4c9b9c, roughness: 0.22, metalness: 0.06 }), -23.0, 0.005, -18.2, 56);
  const pondRim = new THREE.Mesh(new THREE.RingGeometry(6.35, 6.65, 56), mats.pathEdge);
  pondRim.rotation.x = -Math.PI / 2;
  pondRim.position.set(-23.0, 0.03, -18.2);
  gardenGroup.add(pondRim);
  // Stone crossing over the garden pool.
  addPathRibbon([[-29, -18.1], [-26, -17.9], [-23, -17.6], [-20, -17.9], [-17, -18.1]], 1.5, mats.pathEdge, gardenGroup, 0.10, false);
  addPathRibbon([[-29, -18.1], [-26, -17.9], [-23, -17.6], [-20, -17.9], [-17, -18.1]], 1.1, mats.path, gardenGroup, 0.13, false);
  addCylinder(gardenGroup, 0.32, 0.46, 0.5, mats.coral, -23, 0.20, -18.2, 24);
  const gardenGlow = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14), new THREE.MeshStandardMaterial({ color: 0x98e1c4, emissive: 0x246c55, emissiveIntensity: 0.34 }));
  gardenGlow.position.set(-23, 0.72, -18.2);
  gardenGroup.add(gardenGlow);

  // ------------------------------------------------------------------------
  // MOBILE-FRIENDLY DRESSING: repeated trees, shrubs and lamps use InstancedMesh.
  // ------------------------------------------------------------------------
  const treeLocations = [
    [-36, -3], [-34, 4], [-33, 23], [-24, 25], [-17, 24], [-12, 18], [-9, -17],
    [-31, -24], [-26, -27], [-16, -29], [-5, -30], [7, -29], [28, -19], [34, -8],
    [37, 12], [28, 21], [18, 26], [4, 27], [-10, 28], [-34, 12], [-37, 9], [9, 18]
  ];
  const dummy = new THREE.Object3D();
  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.25, 2.2, 8);
  const leafGeo = new THREE.IcosahedronGeometry(1.15, 1);
  const trunks = new THREE.InstancedMesh(trunkGeo, mats.wood, treeLocations.length);
  const leaves = new THREE.InstancedMesh(leafGeo, mats.foliage, treeLocations.length);
  trunks.castShadow = true;
  leaves.castShadow = true;
  for (let i = 0; i < treeLocations.length; i++) {
    const [x, z] = treeLocations[i];
    const scale = 0.72 + (i % 4) * 0.12;
    dummy.position.set(x, 1.05 * scale, z);
    dummy.scale.set(scale, scale, scale);
    dummy.rotation.set(0, (i * 0.71) % (Math.PI * 2), 0);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, 2.65 * scale, z);
    dummy.scale.set(1.15 * scale, 1.0 * scale, 1.05 * scale);
    dummy.rotation.set(0.08 * (i % 3), (i * 0.39) % (Math.PI * 2), 0);
    dummy.updateMatrix();
    leaves.setMatrixAt(i, dummy.matrix);
    if (leaves.setColorAt) {
      const tint = [0x4f9a70, 0x78a879, 0x3c8668, 0x91ae7b][i % 4];
      leaves.setColorAt(i, new THREE.Color(tint));
    }
  }
  trunks.instanceMatrix.needsUpdate = true;
  leaves.instanceMatrix.needsUpdate = true;
  if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
  worldRoot.add(trunks, leaves);

  const lampLocations = [[-17, 9], [-10, 4], [9, 5], [17, 4], [24, 1], [11, -12], [17, -17], [-13, -12], [-29, 18], [-23, 20]];
  const lampGeo = new THREE.CylinderGeometry(0.055, 0.08, 3.0, 8);
  const lamps = new THREE.InstancedMesh(lampGeo, mats.dark, lampLocations.length);
  const lampHeads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 10, 8), mats.warmLight, lampLocations.length);
  for (let i = 0; i < lampLocations.length; i++) {
    const [x, z] = lampLocations[i];
    dummy.position.set(x, 1.5, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    lamps.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, 3.0, z);
    dummy.updateMatrix();
    lampHeads.setMatrixAt(i, dummy.matrix);
  }
  lamps.instanceMatrix.needsUpdate = true;
  lampHeads.instanceMatrix.needsUpdate = true;
  worldRoot.add(lamps, lampHeads);


    // Reuse the original island polygon as the walkable destination boundary.
    activeBoundary = islandInner;
    // Keep the original home swimming pool clear of player movement. The garden
    // pond is left visually walkable around its bridge; other new destinations
    // have their own collision definitions.
    activeBlocked = [{ type: "circle", x: -33.5, z: 18.0, r: 1.65 }];
    plazaBeacons.forEach((mesh, i) => activeAnimations.push({
      type: "rotateY", mesh, speed: (i % 2 ? -1 : 1) * (0.13 + i * 0.035), base: mesh.rotation.y
    }));
    activeAnimations.push({ type: "float", mesh: pulseOrb, speed: 1.05, base: 2.35, amplitude: 0.11 });
    activeAnimations.push({ type: "float", mesh: gardenGlow, speed: 0.72, base: 0.72, amplitude: 0.035 });
  }

  function buildHome(group, mats) {
    addGround(group, mats.grass, 62, 52, -0.28);
    const plot = new THREE.Mesh(new THREE.CylinderGeometry(25.5, 25.5, 0.32, 72), mats.grassPlain);
    plot.scale.set(1.06, 1, 0.9);
    plot.position.y = -0.16;
    plot.receiveShadow = true;
    group.add(plot);
    // Curved entry drive and stepping route.
    addPath(group, [[0, 25], [0, 21], [0, 17], [0, 13], [0, 10], [0, 6]], 1.45, mats.pathLight, 60);
    addPath(group, [[-21, 15], [-16, 14], [-12, 12], [-9, 9], [-8, 5]], 0.72, mats.path, 55);
    addModernVilla(group, mats);

    // Architectural accents: timber sun screens, glass balcony edges, roof
    // pergola, wall washers and a furnished pool terrace.
    for (let i = 0; i < 13; i++) {
      const x = -6.0 + i * 1.0;
      addBox(group, 0.10, 2.35, 0.16, mats.woodDark, x, 2.9, -0.04, { collider: false });
    }
    for (let x of [-6.2, -3.1, 0, 3.1, 6.2]) {
      addBox(group, 0.08, 0.9, 0.08, mats.metal, x, 5.55, 1.32, { collider: false });
    }
    for (let i = 0; i < 9; i++) {
      addBox(group, 0.12, 0.12, 4.6, mats.wood, -4.4 + i * 1.1, 8.8, -6.1, { collider: false });
    }
    // Sun loungers and a dining set make the pool terrace feel inhabited.
    // Their cushions are thin meshes, so add capsule-sized footprints.
    for (const x of [-7.0, -3.6, 3.6, 7.0]) {
      activeGeneratedBlocked.push({ type: "rect", x, z: 10.1, w: 2.12, d: 1.02 });
      addBox(group, 1.95, 0.16, 0.82, mats.pathLight, x, 0.46, 10.1, { collider: false });
      addBox(group, 1.75, 0.12, 0.72, mats.coral, x, 0.58, 10.1, { collider: false });
      for (const dx of [-0.72, 0.72]) addCylinder(group, 0.035, 0.045, 0.42, mats.metal, x + dx, 0.22, 10.1, 8);
    }
    activeGeneratedBlocked.push({ type: "rect", x: -13.0, z: 12.5, w: 2.9, d: 1.72 });
    addBox(group, 2.7, 0.16, 1.5, mats.wood, -13.0, 0.88, 12.5, { collider: false });
    for (const x of [-14.0, -12.0]) for (const z of [11.9, 13.1]) addCylinder(group, 0.045, 0.06, 0.72, mats.woodDark, x, 0.42, z, 8);
    addOutdoorTableSet(group, 12.5, 12.0, mats);
    addSignPanel(group, 0, 2.8, 2.55, 3.8, 0.48, "WILLOWGLASS", "PRIVATE ESTATE", mats, "#273f3d");
    for (const x of [-15.5, 15.5]) {
      addBox(group, 0.18, 2.8, 0.18, mats.dark, x, 1.4, 8.0, { collider: false });
      addBox(group, 0.55, 0.11, 0.55, mats.warmLight, x, 2.86, 8.0, { collider: false });
    }

    // Formal garden beds and layered trees frame the private home.
    addHedge(group, -20, -3, 10, mats, false);
    addHedge(group, 20, -3, 10, mats, false);
    addHedge(group, -14, 20, 10, mats, true);
    addHedge(group, 14, 20, 10, mats, true);
    [[-21,-15,1.05],[-18,18,0.9],[19,17,0.95],[22,-13,1.1],[-23,3,0.9],[23,4,0.95]].forEach(([x,z,s],i) => addBroadleafTree(group,x,z,s,mats,i));
    addFlowerBed(group, -19, 5, 2.2, mats, 16);
    addFlowerBed(group, 19, 5, 2.2, mats, 16);
    addFlowerBed(group, -7, 16, 1.4, mats, 12);
    addFlowerBed(group, 8, 16, 1.4, mats, 12);
    for (let x of [-23, -16, 16, 23]) addLamp(group, x, 12, mats, 2.8);
    // Boundary markers and driveway gate.
    addHedge(group, -25, 0, 30, mats, false);
    addHedge(group, 25, 0, 30, mats, false);
    addBox(group, 0.28, 3.1, 0.28, mats.dark, -3.4, 1.55, 22.7);
    addBox(group, 0.28, 3.1, 0.28, mats.dark, 3.4, 1.55, 22.7);
    addBox(group, 7.0, 0.18, 0.18, mats.metal, 0, 2.95, 22.7);
    addBox(group, 0.18, 0.18, 6.4, mats.dark, 0, 1.55, 22.7);
    // The front door opens the player's private, separately loaded home interior.
    activeInteractions.push({ id: "enterHome", label: "ENTER YOUR HOME", x: 0, z: 4.1, radius: 2.7 });
  }

  function buildHomeInterior(group, mats) {
    // Willowglass Estate interior. The roof is open as a third-person camera
    // cutaway, while walls, glazing, furniture and warm materials define rooms.
    addGround(group, mats.wood, 32, 25, -0.08);
    addBox(group, 30.5, 0.22, 24.5, mats.woodDark, 0, -0.22, 0);
    addBox(group, 30, 4.5, 0.42, mats.wallWarm, 0, 2.25, -12.15);
    addBox(group, 0.42, 4.5, 24.2, mats.wallWarm, -15.15, 2.25, 0);
    addBox(group, 0.42, 4.5, 24.2, mats.wallWarm, 15.15, 2.25, 0);
    addBox(group, 11.8, 4.5, 0.42, mats.wallWarm, -9.05, 2.25, 12.15);
    addBox(group, 11.8, 4.5, 0.42, mats.wallWarm, 9.05, 2.25, 12.15);
    for (let x of [-14.7, -7.4, 0, 7.4, 14.7]) addBox(group, 0.16, 0.18, 23.5, mats.woodDark, x, 4.55, 0);
    for (let z of [-11.8, -5.9, 0, 5.9, 11.8]) addBox(group, 29.6, 0.16, 0.16, mats.woodDark, 0, 4.55, z);
    addBox(group, 7.6, 2.4, 0.10, mats.glass, -10.8, 2.65, -11.91, { castShadow: false });
    addBox(group, 7.6, 2.4, 0.10, mats.glass, 10.8, 2.65, -11.91, { castShadow: false });
    addBox(group, 0.1, 2.2, 6.2, mats.glass, -14.91, 2.6, -2.0, { castShadow: false });
    addBox(group, 0.1, 2.2, 6.2, mats.glass, 14.91, 2.6, -2.0, { castShadow: false });
    for (let z = -10.5; z <= 10.5; z += 2.15) addBox(group, 29.2, 0.018, 0.025, mats.woodDark, 0, 0.045, z, { castShadow: false });
    addBox(group, 5.8, 0.035, 4.2, mats.coral, -6.9, 0.065, 2.6, { castShadow: false });
    addBox(group, 5.45, 0.025, 3.85, mats.pathLight, -6.9, 0.09, 2.6, { castShadow: false });

    // Living room: sofa, cushions, coffee table and media wall.
    addBox(group, 6.2, 0.72, 2.0, mats.wallWarm, -7.6, 0.55, -0.3);
    addBox(group, 6.2, 1.75, 0.48, mats.wallWarm, -7.6, 1.12, -1.18);
    for (let x of [-9.75, -7.6, -5.45]) addBox(group, 1.35, 0.24, 1.25, mats.coral, x, 1.05, -0.45);
    addBox(group, 3.2, 0.16, 1.55, mats.woodDark, -7.1, 0.52, 3.55);
    addBox(group, 3.0, 0.13, 1.4, mats.wood, -7.1, 0.66, 3.55);
    for (let x of [-8.25, -5.95]) addBox(group, 0.13, 0.52, 0.13, mats.dark, x, 0.26, 3.55);
    addBox(group, 5.6, 2.6, 0.25, mats.woodDark, -7.6, 1.75, -11.55);
    addBox(group, 4.1, 1.9, 0.16, mats.dark, -7.6, 1.92, -11.36, { castShadow: false });
    addBox(group, 1.8, 0.22, 0.8, mats.wood, -7.6, 0.42, -10.9);
    addCylinder(group, 0.055, 0.065, 2.25, mats.metal, -12.0, 1.12, 1.0, 12);
    addSphere(group, 0.34, mats.warmLight, -12.0, 2.28, 1.0, 1.0, 0.62, 1.0, 14);
    addBox(group, 1.0, 0.62, 0.9, mats.wood, -12.1, 0.34, -1.6);
    addCylinder(group, 0.35, 0.42, 0.6, mats.woodDark, -12.1, 0.3, 5.0, 16);
    for (let i = 0; i < 5; i++) addSphere(group, 0.24, mats.foliage, -12.1 + Math.cos(i * 1.25) * 0.34, 1.0 + (i % 2) * 0.16, 5.0 + Math.sin(i * 1.25) * 0.34, 0.8, 1.45, 0.8, 10);

    // Kitchen and dining area.
    addBox(group, 8.0, 1.8, 1.0, mats.wallWarm, -10.4, 1.05, -7.6);
    addBox(group, 8.25, 0.18, 1.2, mats.pathLight, -10.4, 2.0, -7.6);
    for (let x of [-13.4, -10.4, -7.4]) {
      addBox(group, 2.55, 1.2, 0.10, mats.wood, x, 1.15, -7.05);
      addBox(group, 0.08, 0.42, 0.08, mats.metal, x + 0.92, 1.13, -6.98);
    }
    addBox(group, 4.4, 1.05, 2.2, mats.woodDark, -4.5, 0.66, -7.0);
    addBox(group, 4.55, 0.15, 2.32, mats.pathLight, -4.5, 1.25, -7.0);
    for (let x of [-5.8, -3.2]) {
      addCylinder(group, 0.22, 0.25, 0.72, mats.metal, x, 0.43, -5.1, 14);
      addCylinder(group, 0.48, 0.48, 0.14, mats.wood, x, 0.83, -5.1, 16);
    }
    addBox(group, 4.4, 0.16, 2.4, mats.wood, -3.8, 0.82, -2.0);
    // Dining tabletop/seat geometry is low-profile; give the table and four
    // chairs explicit footprints so the player cannot walk through them.
    activeGeneratedBlocked.push(
      { type: "rect", x: -3.8, z: -2.0, w: 4.48, d: 2.48 },
      ...[-5.35, -2.25].flatMap((cx) => [-2.85, -1.15].map((cz) => ({ type: "rect", x: cx, z: cz, w: 0.98, d: 0.94 })))
    );
    for (let x of [-5.35, -2.25]) for (let z of [-2.85, -1.15]) {
      addCylinder(group, 0.055, 0.07, 0.72, mats.woodDark, x, 0.37, z, 10);
      addBox(group, 0.85, 0.13, 0.82, mats.coral, x, 0.79, z);
    }

    // Bedroom with divider, double bed, wardrobe and mirror.
    addBox(group, 0.18, 2.8, 8.5, mats.woodDark, 2.1, 1.4, -6.9);
    for (let z = -10.7; z <= -3.1; z += 0.75) addBox(group, 0.10, 2.45, 0.12, mats.wood, 2.45, 1.35, z);
    // High-detail, textured luxury bed is mounted as a real GLB asset below.
    // Keep a soft layered rug beneath it; the bed's blocker is registered with
    // the GLB layout before asynchronous decoding begins.
    addBox(group, 6.35, 0.045, 7.25, mats.path, 8.1, 0.035, -5.65, { collider: false, castShadow: false });
    addBox(group, 5.85, 0.025, 6.75, mats.pathLight, 8.1, 0.064, -5.65, { collider: false, castShadow: false });
    // Bedside cabinets, drawer fronts, small lamps and a soft reading nook.
    for (const x of [5.1,11.1]) {
      addBox(group, 1.28, 0.82, 1.12, mats.wood, x, 0.43, -8.12, { collider: true });
      addBox(group, 1.05, 0.10, 0.045, mats.woodDark, x, 0.58, -7.535, { collider: false });
      addBox(group, 1.05, 0.10, 0.045, mats.woodDark, x, 0.34, -7.535, { collider: false });
      // Detailed linen-shade GLB lamps mount over these cabinets after the
      // interior scene is built; the warm point lights remain for soft bounce.
    }
    // A quiet end-of-bed ottoman and layered framed artwork make the bedroom
    // read as a complete personal suite rather than an empty room with a bed.
    addBox(group, 2.45, 0.56, 0.92, mats.woodDark, 8.1, 0.34, -2.95, { collider: true });
    addBox(group, 2.3, 0.15, 0.86, mats.wallWarm, 8.1, 0.68, -2.95, { collider: false });
    addBox(group, 1.45, 1.55, 0.10, mats.dark, 4.45, 2.55, -11.86, { collider: false });
    addBox(group, 1.28, 1.38, 0.05, mats.accent, 4.45, 2.55, -11.79, { collider: false });
    addBox(group, 1.45, 1.55, 0.10, mats.dark, 11.75, 2.55, -11.86, { collider: false });
    addBox(group, 1.28, 1.38, 0.05, mats.coral, 11.75, 2.55, -11.79, { collider: false });
    addCylinder(group, 0.055, 0.075, 0.95, mats.woodDark, 13.4, 0.47, -5.0, 10);
    addSphere(group, 0.22, mats.foliageLight, 13.4, 1.12, -5.0, 1.1,1.3,1.1,12);
    // Window softness and a small dressing nook finish the bedroom as a
    // furnished retreat, not an empty room with a large bed mesh.
    addBox(group, 0.12, 2.45, 0.44, mats.wallWarm, 13.78, 1.68, -4.20, { collider: false });
    addBox(group, 0.12, 2.45, 0.44, mats.coral, 13.78, 1.68, -0.82, { collider: false });
    addBox(group, 1.75, 0.10, 0.18, mats.woodDark, 13.90, 3.04, -2.50, { collider: false });
    addBox(group, 2.1, 0.16, 0.75, mats.woodDark, 4.45, 0.82, -2.05, { collider: true });
    addBox(group, 1.95, 0.10, 0.68, mats.pathLight, 4.45, 0.96, -2.05, { collider: false });
    addBox(group, 1.78, 1.05, 0.07, mats.dark, 4.45, 1.62, -2.36, { collider: false });
    addBox(group, 1.58, 0.85, 0.035, mats.glass, 4.45, 1.62, -2.315, { collider: false });
    for (let x of [3.65, 5.25]) addBox(group, 0.12, 0.52, 0.58, mats.wood, x, 0.27, -2.05, { collider: true });
    addCylinder(group, 0.055, 0.07, 0.58, mats.metal, 4.45, 1.28, -2.04, 10);
    addSphere(group, 0.20, mats.warmLight, 4.45, 1.63, -2.04, 1.2, 0.55, 1.0, 12);
    // Low object proxies are kept separate from the decorative mesh pieces.
    activeGeneratedBlocked.push(
      {type:"rect",x:5.1,z:-8.12,w:1.28,d:1.32},
      {type:"rect",x:11.1,z:-8.12,w:1.28,d:1.32},
      {type:"rect",x:8.1,z:-2.95,w:2.72,d:1.18}
    );
    addBox(group, 4.7, 2.5, 0.28, mats.woodDark, 8.1, 1.5, -9.3);
    addBox(group, 3.6, 3.35, 1.25, mats.woodDark, 12.0, 1.68, -3.2);
    addBox(group, 1.68, 3.05, 0.10, mats.wood, 11.1, 1.68, -2.52);
    addBox(group, 1.68, 3.05, 0.10, mats.wood, 12.9, 1.68, -2.52);
    addBox(group, 0.08, 0.86, 0.08, mats.metal, 11.85, 1.65, -2.42);
    addBox(group, 0.08, 0.86, 0.08, mats.metal, 12.2, 1.65, -2.42);
    addBox(group, 1.15, 2.65, 0.06, mats.glass, 14.0, 1.72, -2.5, { castShadow: false });
    addBox(group, 1.3, 0.12, 0.12, mats.metal, 14.0, 3.2, -2.4);
    for (let x of [-8.0, 0.0, 8.0]) {
      addCylinder(group, 0.025, 0.035, 0.75, mats.metal, x, 4.05, 3.0, 8);
      addSphere(group, 0.20, mats.warmLight, x, 3.55, 3.0, 1.0, 0.55, 1.0, 12);
    }

    // Warm layered interior lighting adds depth to the open-roof third-person
    // cutaway. Point lights illuminate furniture and the avatar, not only bulbs.
    const interiorLights = [
      { c: 0xffd6a2, i: 0.78, d: 12, p: [-7.6, 3.05, -1.0] },
      { c: 0xffe0b7, i: 0.58, d: 10, p: [-4.5, 3.15, -6.8] },
      { c: 0xffd4a0, i: 0.92, d: 11, p: [8.1, 3.1, -6.0] },
      { c: 0xd2e8df, i: 0.46, d: 10, p: [0, 3.4, 5.0] }
    ];
    interiorLights.forEach((light) => {
      const point = new THREE.PointLight(light.c, light.i, light.d, 2);
      point.position.set(light.p[0], light.p[1], light.p[2]);
      point.castShadow = false;
      group.add(point);
    });
    // Fine interior dressing: floating shelves, books, plants and framed art.
    addBox(group, 3.6, 0.12, 0.42, mats.wood, -12.0, 2.65, -10.95, { collider: false });
    for (let i = 0; i < 6; i++) {
      const book = addBox(group, 0.24, 0.72 + (i % 3) * 0.08, 0.28, [mats.coral, mats.accent, mats.wallWarm][i % 3], -13.35 + i * 0.52, 3.05, -10.95, { collider: false });
      book.rotation.z = (i % 2 ? -1 : 1) * 0.06;
    }
    addBox(group, 1.7, 1.25, 0.08, mats.dark, -1.3, 2.65, -11.82, { collider: false });
    addBox(group, 1.48, 1.02, 0.045, mats.accent, -1.3, 2.65, -11.76, { collider: false });
    addCylinder(group, 0.36, 0.48, 0.5, mats.woodDark, 13.7, 0.25, 4.6, 14);
    for (let i = 0; i < 5; i++) addSphere(group, 0.25, i % 2 ? mats.foliageLight : mats.foliage, 13.7 + Math.cos(i * 1.25) * 0.35, 0.9 + (i % 2) * 0.16, 4.6 + Math.sin(i * 1.25) * 0.35, 0.9, 1.25, 0.9, 12);

    activeInteractions.push({ id: "exitHome", label: "EXIT TO GARDEN", x: 0, z: 9.7, radius: 2.2 });
    activeInteractions.push({ id: "wardrobe", label: "CHANGE OUTFIT", x: 12.0, z: -1.6, radius: 2.4 });
    activeInteractions.push({ id: "sleep", label: "REST ON BED", x: 8.1, z: -3.1, radius: 2.4 });
    activeInteractions.push({ id: "sitLounge", label: "SIT AND RELAX", x: 10.6, z: 3.35, radius: 1.75 });
  }

  function buildCommons(group, mats) {
    // Pulse Commons is WorldVibe's signature nature-first social sanctuary:
    // a forest lagoon, ancient heartwood tree, waterfall, timber paths and
    // open-air gathering pavilions. It is deliberately not a city square.
    addGround(group, mats.grass, 62, 54, -0.24);
    const meadow = new THREE.Mesh(new THREE.CylinderGeometry(25.8, 26.2, 0.34, 88), mats.grassPlain);
    meadow.scale.set(1.04, 1, 0.91);
    meadow.position.y = -0.17;
    meadow.receiveShadow = true;
    group.add(meadow);

    // Natural stone paths link the arrival clearing, waterfall pool and grove.
    addPath(group, [[0,23],[0,18],[-2,13],[-5,8],[-4,3],[0,-2],[3,-8],[1,-14],[0,-19]], 1.45, mats.pathLight, 110);
    addPath(group, [[-4,4],[-9,1],[-13,-4],[-15,-10],[-12,-15]], 0.92, mats.path, 76);
    addPath(group, [[3,-5],[9,-7],[14,-12],[16,-18]], 0.86, mats.path, 76);
    addPath(group, [[-2,12],[5,10],[11,6],[16,1],[19,-5]], 0.72, mats.pathLight, 76);

    // The lagoon is a true 3D basin with layered water, a stone lip and a
    // small stepped cascade from the rock garden behind it.
    const pondBank = new THREE.Mesh(new THREE.CylinderGeometry(5.7, 6.0, 0.46, 72), mats.sandEdge);
    pondBank.position.set(-1.0, 0.04, -1.6);
    pondBank.receiveShadow = true;
    group.add(pondBank);
    const pond = new THREE.Mesh(new THREE.CylinderGeometry(5.25, 5.48, 0.18, 72), mats.water);
    pond.position.set(-1.0, 0.22, -1.6);
    group.add(pond);
    const pondSurface = new THREE.Mesh(new THREE.CircleGeometry(4.85, 72), mats.waterLight);
    pondSurface.rotation.x = -Math.PI / 2;
    pondSurface.position.set(-1.0, 0.325, -1.6);
    group.add(pondSurface);
    activeGeneratedBlocked.push({ type: "circle", x: -1.0, z: -1.6, r: 5.15 });

    const cascadeRockA = makeMaterial(0x627a70, 0.98);
    const cascadeRockB = makeMaterial(0x87958a, 0.97);
    [[-5.8,1.0,-10.4,2.2,2.2,1.8],[-3.2,1.2,-11.5,2.1,2.5,1.7],[-0.1,1.4,-11.0,2.0,2.9,1.9],[3.2,1.2,-11.6,2.3,2.4,1.8],[6.0,0.9,-10.2,2.0,2.0,1.7]].forEach((r,i)=>addRock(group,r[0],r[1],r[2],r[3],r[4],r[5],i%2?cascadeRockA:cascadeRockB,i+22));
    const fallMat = new THREE.MeshPhysicalMaterial({ color: 0x8bd6d5, roughness: 0.12, metalness: 0.04, transparent: true, opacity: 0.68, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.65, 8, 14), fallMat);
    fall.position.set(-0.2, 1.65, -10.15);
    fall.rotation.y = 0.02;
    group.add(fall);
    for (let i=0;i<5;i++) {
      const ripple = new THREE.Mesh(new THREE.TorusGeometry(0.45+i*0.23,0.018,6,32), new THREE.MeshBasicMaterial({color:0xd6f5ee,transparent:true,opacity:0.32,depthWrite:false}));
      ripple.rotation.x = Math.PI/2;
      ripple.position.set(-0.8+(i-2)*0.43,0.36,-8.95);
      group.add(ripple);
      activeAnimations.push({type:"pulse",mesh:ripple,speed:0.5+i*0.08,base:1,amplitude:0.13});
    }

    // WorldVibe's own landmark: an ancient heartwood tree with exposed roots,
    // layered canopy and a softly glowing suspended seed pod.
    addBroadleafTree(group, 0.8, -16.0, 2.05, mats, 1);
    for (let i=0;i<7;i++) {
      const a=i*Math.PI*2/7;
      const root = new THREE.Mesh(new THREE.CylinderGeometry(0.13,0.34,2.25,8),mats.woodDark);
      root.position.set(0.8+Math.cos(a)*0.92,0.34,-16.0+Math.sin(a)*0.92);
      root.rotation.z=Math.cos(a)*0.55;
      root.rotation.x=Math.sin(a)*0.55;
      root.castShadow=true;
      group.add(root);
    }
    const seedPod = addSphere(group,0.52,mats.emissive,0.8,7.65,-16.0,1,1.12,1,20);
    activeAnimations.push({type:"float",mesh:seedPod,speed:0.72,base:7.65,amplitude:0.16});
    const podRing = new THREE.Mesh(new THREE.TorusGeometry(1.12,0.055,8,52),mats.accent);
    podRing.position.set(0.8,7.65,-16.0);
    podRing.rotation.x=0.74;
    group.add(podRing);
    activeAnimations.push({type:"rotateY",mesh:podRing,speed:0.09,base:podRing.rotation.y});
    activeGeneratedBlocked.push({type:"circle",x:0.8,z:-16.0,r:1.05});

    // Open timber pavilion at the west edge; low furniture is given explicit
    // blockers so players cannot clip through seats and tables.
    addBox(group,9.2,0.18,6.0,mats.wood,-15.0,0.13,-8.6,{collider:false});
    for (const x of [-19.0,-11.0]) for (const z of [-11.0,-6.2]) addCylinder(group,0.15,0.19,3.35,mats.woodDark,x,1.8,z,12);
    addBox(group,10.0,0.28,6.8,mats.woodDark,-15.0,3.55,-8.6,{collider:false});
    addBox(group,9.65,0.13,6.45,mats.roof,-15.0,3.76,-8.6,{collider:false});
    addBench(group,-15.0,-10.1,mats,0);
    addBench(group,-15.0,-6.8,mats,Math.PI);
    addBox(group,2.1,0.72,1.0,mats.wood,-15.0,0.58,-8.45,{collider:true});
    activeGeneratedBlocked.push({type:"rect",x:-15.0,z:-8.55,w:9.9,d:6.7});

    // A curved timber footbridge crosses a narrow runnel on the east side.
    addPath(group,[[9,2],[11,1],[13,-1],[15,-4],[17,-7]],1.05,mats.water,64);
    activeGeneratedBlocked.push(
      {type:"rect",x:10.35,z:0.30,w:1.30,d:1.55},
      {type:"rect",x:16.15,z:-5.75,w:1.35,d:1.75}
    );
    // The bridge deck is a deliberate walkable surface: do not register the
    // deck itself as a blocking collider. Its posts remain solid obstacles.
    addBox(group,2.7,0.18,5.6,mats.wood,13.2,0.18,-2.0,{ry:0.28,collider:false});
    for (let z of [-4.2,-1.4]) for (let x of [12.0,14.4]) addCylinder(group,0.08,0.10,1.05,mats.woodDark,x,0.72,z,8);
    addBox(group,3.0,0.12,0.12,mats.wood,13.2,1.12,-4.2,{ry:0.28,collider:false});
    addBox(group,3.0,0.12,0.12,mats.wood,13.2,1.12,-1.4,{ry:0.28,collider:false});

    // Dense but readable botanical framing: layered trees, pines, ferns,
    // boulders and flower pockets leave clear routes through the playable area.
    [[-24,-17],[-21,-7],[-24,8],[-19,18],[-11,21],[9,21],[20,16],[24,4],[22,-12],[17,-22],[-14,-21]].forEach(([x,z],i)=>addBroadleafTree(group,x,z,0.95+(i%3)*0.12,mats,i));
    [[-24,-1],[-20,13],[-10,-22],[11,-21],[22,-3],[19,19]].forEach(([x,z],i)=>addPine(group,x,z,4.6+(i%3)*0.55,mats,i));
    [[-20,-14],[-18,-3],[-17,10],[-8,16],[8,17],[18,9],[21,-15],[-7,-20],[7,-19]].forEach(([x,z],i)=>addFernCluster(group,x,z,0.9+(i%3)*0.14,mats,i));
    [[-22,-18,1.25,0.7,1.0],[-18,-12,0.85,0.55,0.75],[19,-16,1.45,0.85,1.05],[23,-9,0.9,0.62,0.8],[-22,15,1.1,0.68,0.9],[20,15,1.2,0.7,0.95]].forEach((r,i)=>addRock(group,r[0],r[3]*0.55,r[1],r[2],r[3],r[4],i%2?cascadeRockA:cascadeRockB,i+40));
    [[-8,8],[9,11],[-21,3],[19,0],[-8,-20],[9,-18]].forEach(([x,z],i)=>addFlowerBed(group,x,z,1.3+(i%2)*0.3,mats,15));
    [[-22,-4],[22,6],[-8,20],[9,19],[-20,18],[20,-19]].forEach(([x,z])=>addLamp(group,x,z,mats,2.7));

    // Low natural seating niches around the lagoon create social gathering
    // points without filling the clearing with buildings.
    addBench(group,-9.2,5.2,mats,0.42);
    addBench(group,8.5,5.0,mats,-0.48);
    addBench(group,7.8,-12.6,mats,Math.PI/2);
    activeInteractions.push({id:"travel",label:"OPEN WORLD GUIDE",x:0,z:10.0,radius:3.0});
  }

  function addUmbrella(group, x, z, mats, colour) {
    addCylinder(group, 0.045, 0.06, 2.6, mats.woodDark, x, 1.3, z, 8);
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.65, 0.58, 10, 1), makeMaterial(colour, 0.75));
    canopy.position.set(x, 2.55, z);
    canopy.scale.set(1, 0.72, 1);
    canopy.castShadow = true;
    group.add(canopy);
    addSphere(group, 0.12, mats.metal, x, 2.28, z, 0.7, 0.7, 0.7, 8);
  }

  function addCabanas(group, x, z, mats, roofColour) {
    for (let dx of [-1.7, 1.7]) for (let dz of [-1.35, 1.35]) addBox(group, 0.13, 2.5, 0.13, mats.woodDark, x + dx, 1.25, z + dz);
    const roof = addBox(group, 4.3, 0.25, 3.7, makeMaterial(roofColour, 0.85), x, 2.55, z);
    roof.castShadow = true;
    addBox(group, 2.7, 0.42, 1.2, mats.wood, x, 0.35, z + 0.5);
    addBox(group, 2.9, 0.14, 1.26, mats.pathLight, x, 0.62, z + 0.5);
  }

  function buildBeach(group, mats) {
    addGround(group, mats.water, 72, 62, -0.32);
    // A standalone crescent cove, surrounded by water; not connected to the other maps.
    const island = new THREE.Mesh(new THREE.CylinderGeometry(24, 24, 0.62, 88), mats.sand);
    island.scale.set(1.12, 1, 0.84);
    island.position.set(0, -0.31, 0);
    island.receiveShadow = true;
    group.add(island);
    const shore = new THREE.Mesh(new THREE.RingGeometry(21.0, 22.3, 88), mats.sandEdge);
    shore.rotation.x = -Math.PI / 2;
    shore.scale.set(1.12, 0.84, 1);
    shore.position.y = 0.025;
    group.add(shore);
    // Sea glints and curved wave lines.
    for (let i = 0; i < 8; i++) {
      const z = -22 - i * 1.3;
      const wave = addWaveLine(group, [[-27,z],[-12,z + Math.sin(i)*0.6],[2,z - 0.35],[17,z + 0.4],[27,z]], 0xd2f2ec, 0.2 + (i % 3) * 0.035, 52);
      activeAnimations.push({ type: "wave", mesh: wave, speed: 0.32 + i * 0.035, baseX: wave.position.x });
    }
    // Broad promenade and timber pier running from the sand into the water.
    addPath(group, [[-20,10],[-12,7],[-3,6],[6,7],[15,11],[22,15]], 1.1, mats.pathLight, 70);
    addBox(group, 5.3, 0.25, 19.0, mats.wood, 18.5, 0.05, -9.7);
    for (let z of [-18.8, -14.5, -10.2, -5.9, -1.6]) for (let x of [16.2,20.8]) addCylinder(group, 0.16, 0.2, 1.1, mats.woodDark, x, -0.2, z, 10);
    for (let x of [16.2,20.8]) addBox(group, 0.16, 1.05, 19.0, mats.woodDark, x, 0.55, -9.7);
    // Open beach club and bar on the high sand terrace.
    addBox(group, 10.4, 0.25, 7.0, mats.wood, -14.6, 0.14, -9.2);
    addBox(group, 8.8, 2.8, 4.4, mats.wallWarm, -14.6, 1.58, -10.2);
    addBox(group, 10.0, 0.32, 5.2, mats.roof, -14.6, 3.12, -10.2);
    addBox(group, 6.2, 1.3, 0.1, mats.glass, -14.6, 1.75, -7.97, { castShadow: false });
    addBox(group, 3.5, 0.8, 0.8, mats.woodDark, -14.6, 0.72, -6.9);
    // Cabanas, umbrellas, loungers, boardwalk seating.
    addCabanas(group, -6.5, 12.4, mats, 0xe8d4b0);
    addCabanas(group, 7.2, 13.8, mats, 0x78b6b0);
    [[-2,2],[4,3],[10,5],[-10,2],[-18,1],[1,17]].forEach(([x,z],i)=>addUmbrella(group,x,z,mats,[0xe17f69,0x4e9e9b,0xe6c887,0x769ca1][i%4]));
    for (let i = 0; i < 5; i++) {
      const x = -17 + i * 5.5;
      addBox(group, 2.1, 0.28, 0.8, mats.pathLight, x, 0.36, 17.2);
      addBox(group, 2.0, 0.14, 0.75, mats.wood, x, 0.56, 17.2);
    }
    // Palm-lined dune edge and a small lifeguard tower.
    [[-22,-2],[-20,13],[-12,20],[0,21],[11,20],[23,8],[24,-7]].forEach(([x,z],i)=>addPalm(group,x,z,5.2 + (i%3)*0.45,mats,(i%2?0.5:-0.4)));
    addBox(group, 3.8, 0.22, 3.4, mats.woodDark, 20.8, 2.7, 9.0);
    addBox(group, 3.3, 1.8, 2.8, mats.coral, 20.8, 1.7, 9.0);
    for (let dx of [-1.4,1.4]) addBox(group, 0.14, 2.5, 0.14, mats.woodDark, 20.8 + dx, 1.3, 9.0);
    addBox(group, 4.3, 0.18, 3.8, mats.pathLight, 20.8, 3.85, 9.0);
    // Shore garden details.
    addFlowerBed(group, -23, 18, 1.5, mats, 12);
    addLamp(group, -17, 8, mats, 2.7);
    addLamp(group, 13, 17, mats, 2.7);
    // Beach amenities: surfboard rack, outdoor shower, low stone planters
    // and timber steps descending from the boardwalk to the shoreline.
    addBox(group, 3.4, 0.16, 0.72, mats.woodDark, -20.0, 0.55, -7.0, { collider: false });
    for (let i = 0; i < 3; i++) {
      const surf = addBox(group, 0.28, 2.0, 0.14, makeMaterial([0xe8d4b0, 0x6db7b0, 0xd8896e][i], 0.58), -21.0 + i * 0.85, 1.62, -7.0, { collider: false });
      surf.rotation.z = (i - 1) * 0.08;
    }
    addCylinder(group, 0.07, 0.09, 2.5, mats.metal, -17.8, 1.25, 16.2, 10);
    addCylinder(group, 0.28, 0.30, 0.12, mats.pathLight, -17.8, 2.5, 16.2, 12);
    for (let i = 0; i < 4; i++) addBox(group, 2.1, 0.13, 0.48, mats.pathLight, -4.5 + i * 1.15, 0.10 + i * 0.04, 19.0 - i * 0.72, { collider: false });
    addPlanter(group, -21.0, 5.8, 2.4, 1.0, mats, true);
    addPlanter(group, 12.2, 18.5, 2.8, 1.0, mats, false);
    // Natural headland boulders, tide pools and a small sailboat add depth to
    // the cove silhouette beyond the walkable sand terrace.
    const coastRockA = makeMaterial(0x687b78, 0.98);
    const coastRockB = makeMaterial(0x8e9b8d, 0.96);
    [[-23,-14,1.5,1.1,1.1],[-21,-17,1.1,0.8,1.5],[-24,-10,1.0,0.8,1.2],[23,-17,1.7,1.1,1.2],[21,-20,1.1,0.9,1.3],[24,-12,0.9,0.7,1.0]].forEach((r,i)=>addRock(group,r[0],r[3]*0.5,r[1],r[2],r[3],r[4],i%2?coastRockA:coastRockB,i+12));
    addBeachBoat(group, -18.8, -17.6, mats);
    addSeagull(group, -9.5, 11.2, -13.5, 0.92);
    addSeagull(group, 3.2, 13.0, -16.5, 0.68);
    addSeagull(group, 10.5, 10.0, -9.5, 0.72);
    for (let i = 0; i < 5; i++) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.7 + i * 0.18, 0.82 + i * 0.18, 28), new THREE.MeshBasicMaterial({ color: 0xc2f0eb, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(-18.8 + i * 0.45, 0.03, -17.6 + Math.sin(i) * 0.52); group.add(ring);
      activeAnimations.push({ type: "pulse", mesh: ring, speed: 0.55 + i * 0.06, base: 1, amplitude: 0.08 });
    }
    addSignPanel(group, 20.8, 4.35, 10.92, 2.5, 0.62, "TIDEGLASS", "LIFEGUARD", mats, "#1e4755");
    // Dune grass clumps and small beach marker flags.
    for (let i = 0; i < 18; i++) {
      const x = -22 + (i % 6) * 1.2; const z = 18.8 + Math.floor(i / 6) * 0.72;
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.75 + (i % 3) * 0.12, 5), i % 2 ? mats.foliage : mats.foliageLight);
      blade.position.set(x, 0.42, z); blade.rotation.z = (i % 2 ? -1 : 1) * 0.22; blade.castShadow = true; group.add(blade);
    }
    for (const x of [-24.0, 24.0]) {
      addCylinder(group, 0.035, 0.05, 2.5, mats.metal, x, 1.25, 16.6, 8);
      addBox(group, 0.95, 0.48, 0.045, mats.coral, x + (x < 0 ? 0.45 : -0.45), 2.18, 16.6, { collider: false });
    }
  }

  function addMarketStall(group, x, z, mats, roofColour, labelOffset = 0) {
    // Timber frame, service counter and striped shade panels.
    for (let dx of [-2.0, 2.0]) for (let dz of [-1.2, 1.2]) addBox(group, 0.13, 2.7, 0.13, mats.woodDark, x + dx, 1.35, z + dz);
    addBox(group, 4.4, 0.23, 2.9, mats.wood, x, 1.0, z);
    addBox(group, 4.8, 0.26, 3.25, makeMaterial(roofColour, 0.78), x, 2.75, z);
    addBox(group, 4.8, 0.16, 0.35, mats.pathLight, x, 2.53, z + 1.52);
    addBox(group, 4.25, 0.7, 0.42, mats.dark, x, 1.68, z + 1.36);
    for (let dx of [-1.3,0,1.3]) addBox(group, 0.06, 0.72, 0.46, mats.metal, x + dx, 1.68, z + 1.58);
    addSphere(group, 0.16, mats.warmLight, x, 3.1, z + 1.7, 1,1,1,10);
    // Counter-top goods, menu board and hanging trim make stalls read as
    // individual food/craft businesses rather than empty geometric booths.
    const produce = [0xe1a15f, 0xd87962, 0x8bb47c, 0xe6c878];
    for (let i = 0; i < 5; i++) {
      const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), makeMaterial(produce[(i + labelOffset) % produce.length], 0.62));
      fruit.position.set(x - 1.55 + i * 0.68, 1.22 + (i % 2) * 0.04, z - 0.25 + (i % 2) * 0.22);
      fruit.castShadow = true;
      group.add(fruit);
    }
    addBox(group, 1.25, 0.78, 0.11, mats.dark, x, 2.0, z - 1.28, { collider: false });
    addBox(group, 0.92, 0.055, 0.035, mats.warmLight, x, 2.12, z - 1.20, { collider: false, castShadow: false });
    for (let dx of [-1.4, 1.4]) {
      addCylinder(group, 0.16, 0.18, 0.5, mats.dark, x + dx, 0.28, z + 2.15, 10);
      addCylinder(group, 0.34, 0.34, 0.10, mats.wood, x + dx, 0.56, z + 2.15, 12);
    }
  }


function addMarketBench(group, x, z, mats, rotation = 0) {
  activeGeneratedBlocked.push({ type: "rect", x, z, w: 2.25, d: 0.92 });
  const bench = new THREE.Group();
  bench.position.set(x, 0, z);
  bench.rotation.y = rotation;
  group.add(bench);

  // Separate timber slats form the seat.
  for (let i = 0; i < 5; i++) {
    addBox(bench, 2.0, 0.075, 0.105, mats.wood, 0, 0.55, -0.22 + i * 0.11, { collider: false });
  }
  for (const zz of [-0.2, 0.2]) {
    addBox(bench, 1.82, 0.09, 0.09, mats.woodDark, 0, 0.43, zz, { collider: false });
  }

  // Four legs and two sturdy back supports.
  for (const xx of [-0.78, 0.78]) {
    for (const zz of [-0.2, 0.2]) {
      addBox(bench, 0.12, 0.46, 0.12, mats.dark, xx, 0.25, zz, { collider: false });
    }
    addBox(bench, 0.11, 0.95, 0.11, mats.woodDark, xx, 0.91, -0.25, { collider: false });
  }

  // Horizontal backrest slats.
  for (let i = 0; i < 4; i++) {
    addBox(bench, 1.72, 0.12, 0.09, mats.wood, 0, 0.68 + i * 0.19, -0.25, { collider: false });
  }
}

function addMarketTableSet(group, x, z, mats) {


  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    const cx = x + Math.cos(a) * 1.15;
    const cz = z + Math.sin(a) * 1.15;
    activeGeneratedBlocked.push({ type: "rect", x: cx, z: cz, w: 0.92, d: 0.92 });

    const chair = new THREE.Group();
    chair.position.set(cx, 0, cz);
    chair.rotation.y = -a;
    group.add(chair);

    // Slatted wooden seat.
    for (let j = 0; j < 4; j++) {
      addBox(chair, 0.76, 0.075, 0.15, mats.wood, 0, 0.57, -0.27 + j * 0.18, { collider: false });
    }
    addBox(chair, 0.68, 0.08, 0.58, mats.woodDark, 0, 0.46, 0, { collider: false });

    // Four legs and rear uprights.
    for (const xx of [-0.28, 0.28]) {
      for (const zz of [-0.25, 0.25]) {
        addBox(chair, 0.085, 0.46, 0.085, mats.dark, xx, 0.25, zz, { collider: false });
      }
      addBox(chair, 0.09, 0.85, 0.09, mats.woodDark, xx, 0.88, -0.31, { collider: false });
    }

    // Three separate backrest slats.
    for (let j = 0; j < 3; j++) {
      addBox(chair, 0.68, 0.13, 0.085, mats.wood, 0, 0.72 + j * 0.22, -0.31, { collider: false });
    }
  }

  addCylinder(group, 0.08, 0.08, 0.2, mats.accent, x, 1.04, z, 10);
  addSphere(group, 0.13, mats.flowerA, x, 1.2, z, 1, 0.65, 1, 10);
}

function buildMarket(group, mats) {
    // Emberline Market is a lantern-lit woodland clearing beside a natural
    // stream: a handful of handmade stalls surrounded by trees and mossy rocks.
    addGround(group,mats.grass,64,56,-0.22);
    const clearing=new THREE.Mesh(new THREE.CylinderGeometry(23.5,24.2,0.32,72),mats.grassPlain);
    clearing.scale.set(1.08,1,0.9); clearing.position.y=-0.16; clearing.receiveShadow=true; group.add(clearing);
    addPath(group,[[-1,24],[-2,17],[-5,10],[-2,4],[4,-2],[8,-9],[5,-16],[2,-22]],1.4,mats.pathLight,104);
    addPath(group,[[-20,7],[-14,5],[-9,2],[-4,1]],0.8,mats.path,60);
    addPath(group,[[8,2],[13,4],[18,8],[22,13]],0.75,mats.path,60);

    // The stream curves behind the glade. Stones, reeds and ripples keep its
    // shoreline readable while the explicit water collider prevents wading.
    addPath(group,[[18,22],[14,15],[13,8],[16,1],[17,-7],[13,-15],[8,-22]],1.55,mats.water,110);
    activeGeneratedBlocked.push({type:"rect",x:15.3,z:0.0,w:3.15,d:39.0});
    const streamEdge=makeMaterial(0x9b9a78,0.92);
    [[12,15],[13,10],[14,4],[14,-4],[11,-12],[9,-18],[19,14],[18,-7]].forEach((v,i)=>addRock(group,v[0],0.28,v[1],0.65+(i%3)*0.18,0.38,0.58+(i%2)*0.2,streamEdge,i+8));
    for(let i=0;i<14;i++){
      const x=11.1+(i%4)*0.62, z=17-Math.floor(i/4)*6.1+(i%2)*0.7;
      const reed=addCylinder(group,0.024,0.04,0.72+(i%3)*0.2,mats.foliage,x,0.38,z,6);
      reed.rotation.z=(i%2?0.16:-0.18);
    }

    // Central fire bowl and timber deck act as the social meeting point.
    addBox(group,8.2,0.18,6.0,mats.wood,-1.6,0.10,-1.3,{collider:false});
    activeGeneratedBlocked.push({type:"rect",x:-1.6,z:-1.3,w:8.2,d:6.0});
    const fireRing=new THREE.Mesh(new THREE.TorusGeometry(1.38,0.2,10,42),mats.sandEdge);
    fireRing.rotation.x=Math.PI/2; fireRing.position.set(-1.6,0.28,-1.3); group.add(fireRing);
    addCylinder(group,0.82,0.94,0.28,mats.dark,-1.6,0.18,-1.3,24);
    const fire=new THREE.Mesh(new THREE.IcosahedronGeometry(0.58,1),new THREE.MeshStandardMaterial({color:0xffad65,emissive:0xff6e27,emissiveIntensity:1.05,roughness:0.38}));
    fire.position.set(-1.6,0.93,-1.3); fire.scale.set(0.72,1.2,0.72); group.add(fire);
    activeAnimations.push({type:"glow",mesh:fire,speed:1.3,base:0.86});
    const fireLight=new THREE.PointLight(0xffa65f,0.85,10,2); fireLight.position.set(-1.6,2.0,-1.3); fireLight.castShadow=false; group.add(fireLight);

    // Three signature stalls with different craft, fruit and tea displays.
    addMarketStall(group,-13.0,-8.8,mats,0x8a6548,0);
    addMarketStall(group,0.0,-11.0,mats,0x607d69,1);
    addMarketStall(group,12.0,-8.0,mats,0x98734f,2);
    activeGeneratedBlocked.push({type:"rect",x:-13,z:-8.8,w:5.0,d:4.0},{type:"rect",x:0,z:-11,w:5.0,d:4.0},{type:"rect",x:12,z:-8,w:5.0,d:4.0});
    addMarketBench(group,-7.2,4.5,mats,0.25);
    addMarketBench(group,5.7,5.8,mats,-0.35);
    addMarketTableSet(group,7.4,-2.0,mats);

    // Lantern strings follow the tree canopy rather than spanning a street.
    const cable=new THREE.CatmullRomCurve3([new THREE.Vector3(-22,7.6,-1),new THREE.Vector3(-13,6.9,1),new THREE.Vector3(-3,7.8,-1),new THREE.Vector3(8,7.0,0),new THREE.Vector3(20,7.7,-2)]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(cable,64,0.026,6,false),mats.dark));
    for(let i=0;i<13;i++){
      const q=cable.getPoint(i/12);
      addCylinder(group,0.024,0.024,0.36,mats.dark,q.x,q.y-0.18,q.z,6);
      const bulb=addSphere(group,0.14,mats.warmLight,q.x,q.y-0.43,q.z,1,1,1,10);
      activeAnimations.push({type:"glow",mesh:bulb,speed:0.8+(i%4)*0.18,base:0.42});
    }
    [[-15,-17],[-4,-20],[9,-19],[22,-13],[-23,10],[-18,20],[0,22],[22,17]].forEach(([x,z],i)=>addBroadleafTree(group,x,z,1.0+(i%3)*0.13,mats,i));
    [[-23,-4],[-18,13],[-7,19],[7,20],[22,4],[20,-19]].forEach(([x,z],i)=>addPine(group,x,z,4.4+(i%2)*0.6,mats,i));
    [[-20,-12],[-17,3],[-8,14],[6,15],[19,11],[20,-14],[-6,-19]].forEach(([x,z],i)=>addFernCluster(group,x,z,0.9+(i%2)*0.16,mats,i));
    const moss=makeMaterial(0x6d7969,0.98);
    [[-21,-18,1.3,0.72,1.1],[-20,8,1.0,0.62,0.8],[21,-18,1.35,0.72,1.05],[22,17,1.05,0.65,0.88],[-7,21,0.9,0.55,0.8]].forEach((r,i)=>addRock(group,r[0],r[3]*0.5,r[1],r[2],r[3],r[4],moss,i+30));
    [[-20,0],[20,0],[-9,19],[9,19],[-18,-18],[18,-18]].forEach(([x,z])=>addFlowerBed(group,x,z,1.25,mats,12));
    [[-20,-6],[20,7],[-9,18],[8,18],[-19,18],[20,-16]].forEach(([x,z])=>addLamp(group,x,z,mats,2.6));
    addSignPanel(group,0,2.4,21.0,4.0,0.55,"EMBERLINE","WOODLAND MARKET",mats,"#344e42");
  }

  function buildGarden(group, mats) {
    addGround(group, mats.grass, 62, 52, -0.2);
    const lawn = new THREE.Mesh(new THREE.CylinderGeometry(24,24,0.32,72), mats.grassPlain);
    lawn.scale.set(1.12,1,0.88);
    lawn.position.y = -0.16;
    group.add(lawn);
    // Reflecting pond, stepping stones and a timber bridge.
    addCylinder(group, 7.4, 7.8, 0.34, mats.sandEdge, -1, 0.06, -2, 64);
    addCylinder(group, 6.9, 7.1, 0.16, mats.water, -1, 0.22, -2, 64);
    addCylinder(group, 5.9, 6.0, 0.03, mats.waterLight, -1, 0.32, -2, 64);
    const pondRing = new THREE.Mesh(new THREE.TorusGeometry(7.35,0.16,8,64), mats.pathLight);
    pondRing.rotation.x = Math.PI/2;
    pondRing.position.set(-1,0.3,-2);
    group.add(pondRing);
    addPath(group, [[-9,1],[-6,0],[-3,-0.5],[1,-0.2],[4,1]],0.65,mats.wood,48);
    for (let i=0;i<7;i++) addBox(group,1.2,0.16,0.72,mats.pathLight,-8+i*1.85,0.42,1.0+Math.sin(i*0.55)*0.22,{ry:0.06});
    // A quiet pavilion, pergola and elevated lookout.
    addBox(group, 11.5, 0.22, 7.2, mats.pathLight, 15, 0.1, -11);
    for(let x of [10.2,15,19.8]) for(let z of [-13.8,-8.2]) addCylinder(group,0.12,0.16,3.5,mats.woodDark,x,1.85,z,12);
    for(let i=0;i<7;i++) addBox(group,0.18,0.18,6.0,mats.wood,15-3.0+i,3.55,-11);
    addBox(group, 7.0, 0.2, 3.4, mats.wood, -16, 0.18, 12);
    for(let x of [-18.8,-16,-13.2]) addCylinder(group,0.08,0.11,3.0,mats.woodDark,x,1.55,12,10);
    // Layered botanical paths and planted clearings.
    addPath(group, [[-23,14],[-18,7],[-12,2],[-10,-5],[-13,-13],[-7,-20],[3,-22],[13,-17],[21,-7],[23,3],[17,14]],1.0,mats.pathLight,100);
    addPath(group, [[-20,-10],[-13,-7],[-7,-8],[-2,-12],[5,-14]],0.55,mats.wood,60);
    [[-22,-18],[-19,17],[-9,20],[9,21],[22,16],[23,-15],[9,-22],[-22,2]].forEach(([x,z],i)=>addBroadleafTree(group,x,z,1.05+(i%3)*0.1,mats,i));
    [[-15,10],[13,8],[-18,-7],[18,-9],[-5,19],[6,-20]].forEach(([x,z])=>addFlowerBed(group,x,z,1.8,mats,16));
    [[-17,2],[17,0],[-8,16],[8,16],[-15,-17],[17,-17]].forEach(([x,z])=>addBench(group,x,z,mats,0.4));
    [[-24,10],[24,10],[-18,-19],[18,-19],[-7,22],[7,22]].forEach(([x,z])=>addLamp(group,x,z,mats,2.8));
    // Layered raised planting, stepping-stone details and a waterside seating nook.
    addPlanter(group, -20.0, -2.0, 4.0, 1.1, mats, true);
    addPlanter(group, 19.2, 4.4, 3.4, 1.0, mats, false);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.58, 0.16, 8), mats.pathLight);
      stone.position.set(-1 + Math.cos(a) * 8.5, 0.09, -2 + Math.sin(a) * 8.5);
      stone.rotation.y = a * 0.2;
      stone.receiveShadow = true;
      group.add(stone);
    }
    addBench(group, 6.2, 6.7, mats, -0.65);
    addBench(group, -8.8, -12.0, mats, 0.5);
    // Botanical entrance arches and a small sculpted water feature.
    addGardenArch(group, 0, 18.8, mats);
    addGardenArch(group, 10.5, -16.6, mats);
    addCylinder(group, 0.34, 0.62, 0.58, mats.pathLight, -1, 0.62, -2, 28);
    addCylinder(group, 0.12, 0.18, 1.15, mats.metal, -1, 1.45, -2, 12);
    addSphere(group, 0.20, mats.waterLight, -1, 2.08, -2, 0.7, 1.35, 0.7, 12);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      addFountainJet(group, -1 + Math.cos(a) * 0.72, -2 + Math.sin(a) * 0.72, 0.65 + (i % 2) * 0.16, mats, i);
    }
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI * 2 / 8;
      const reed = addCylinder(group, 0.025, 0.045, 0.95 + (i % 3) * 0.2, mats.foliage, -1 + Math.cos(a) * 6.9, 0.58, -2 + Math.sin(a) * 6.9, 6, [Math.sin(a) * 0.18, 0, Math.cos(a) * 0.18]);
      reed.castShadow = true;
    }
    // Extra forest-edge depth: fern understory, mossy boulders and a few tall
    // canopy trees frame the garden without closing the walking routes.
    [[-24,-8],[-23,20],[-15,22],[16,21],[24,4],[22,-19],[-21,-20]].forEach(([x,z],i)=>addPine(group,x,z,4.8+(i%3)*0.45,mats,i+10));
    [[-18,-12],[-13,17],[12,18],[20,11],[21,-11],[-7,-22],[8,-22]].forEach(([x,z],i)=>addFernCluster(group,x,z,0.92+(i%3)*0.14,mats,i+4));
    const gardenStone=makeMaterial(0x7f8d7f,0.98);
    [[-23,5,1.15,0.68,0.92],[23,-4,1.05,0.64,0.86],[-16,-19,1.25,0.72,1.0],[17,18,1.1,0.68,0.9]].forEach((r,i)=>addRock(group,r[0],r[3]*0.5,r[1],r[2],r[3],r[4],gardenStone,i+50));
    // Sculptural stone rings that mark the quiet garden's centre.
    for(let i=0;i<3;i++){
      const ring=new THREE.Mesh(new THREE.TorusGeometry(1.3+i*0.55,0.07,8,48),mats.accent);
      ring.position.set(0,2.0+i*0.16,13);
      ring.rotation.set(0.4+i*0.32,0.2,0.3);
      group.add(ring);
      activeAnimations.push({type:"rotateY",mesh:ring,speed:0.1+i*0.04,base:ring.rotation.y});
    }
  }

  function buildRidge(group, mats) {
    // Cloudline Observatory is a separate highland destination with its own
    // switchback trail, rocky skyline, timber lookout and astronomy pavilion.
    addGround(group, mats.grass, 64, 56, -0.22);
    const plateau = new THREE.Mesh(new THREE.CylinderGeometry(23.8, 24.8, 0.52, 72), mats.grassPlain);
    plateau.scale.set(1.08, 1, 0.9);
    plateau.position.y = -0.26;
    plateau.receiveShadow = true;
    group.add(plateau);

    // Layered rock shoulders create a recognisable mountain silhouette.
    const rockMatA = makeMaterial(0x657579, 0.96);
    const rockMatB = makeMaterial(0x7d8c8b, 0.94);
    const rockMatC = makeMaterial(0x485f64, 0.98);
    [[-23,-17,4.8,5.8,4.2],[-18,-22,5.5,7.0,4.4],[-8,-23,4.5,6.2,3.8],[8,-23,5.2,7.2,4.6],[20,-19,5.7,6.4,4.8],[24,-7,4.6,6.1,4.0],[-24,5,4.4,5.8,3.8],[23,12,4.7,5.4,4.1],[-20,18,4.4,5.0,4.0]].forEach((v,i)=>addRock(group,v[0],v[3]*0.32,v[1],v[2],v[3],v[4],i%3===0?rockMatC:(i%2?rockMatA:rockMatB),i+1));

    // Distinctive winding trail with wider landings at each turn.
    addPath(group, [[0,24],[0,20],[-5,17],[-11,13],[-13,8],[-9,3],[-3,0],[4,-4],[10,-9],[13,-15],[10,-20]], 1.35, mats.pathLight, 104);
    addPath(group, [[-13,8],[-18,6],[-20,1],[-17,-4]], 0.72, mats.path, 52);
    addPath(group, [[4,-4],[8,0],[14,2],[20,0]], 0.62, mats.path, 48);

    // Entrance marker and trailhead information plinth.
    addBox(group, 6.4, 0.22, 2.4, mats.pathLight, 0, 0.12, 21.2);
    for (const x of [-2.7,2.7]) addCylinder(group,0.16,0.22,3.4,mats.metal,x,1.8,21.2,12);
    addBox(group,5.7,0.18,0.25,mats.dark,0,3.35,21.2);
    addBox(group,2.4,1.35,0.16,mats.wallWarm,0,2.45,21.06);
    addBox(group,1.85,0.08,0.05,mats.emissive,0,2.78,20.95);

    // Cloudline lookout platform and telescope.
    const lookout = new THREE.Mesh(new THREE.CylinderGeometry(7.2,7.5,0.48,64),mats.pathLight);
    lookout.position.set(10,0.18,-10);
    lookout.receiveShadow=true;
    group.add(lookout);
    addCylinder(group,5.8,6.0,0.12,mats.dark,10,0.48,-10,64);
    addCylinder(group,5.5,5.7,0.07,mats.path,10,0.57,-10,64);
    for(let i=0;i<16;i++){
      const a=(i/16)*Math.PI*2;
      const x=10+Math.cos(a)*6.6, z=-10+Math.sin(a)*6.6;
      addCylinder(group,0.075,0.09,1.15,mats.metal,x,1.12,z,8);
    }
    const telescopeBase=addCylinder(group,0.42,0.52,0.65,mats.dark,10,0.92,-10,16);
    const telescope=new THREE.Mesh(new THREE.CylinderGeometry(0.24,0.32,3.8,16),mats.metal);
    telescope.position.set(10.7,2.7,-10.75);
    telescope.rotation.set(0.6,0.0,-0.58);
    telescope.castShadow=true;
    group.add(telescope);
    addCylinder(group,0.38,0.38,0.22,mats.accent,11.42,3.55,-11.35,16,[0,0,Math.PI/2]);
    addSphere(group,0.2,mats.emissive,10.7,4.55,-10.75,1,1,1,12);

    // Small observatory cabin with a split glass roof and warm interior glow.
    addBox(group,8.2,3.1,6.0,mats.wallWarm,-13.5,1.58,-8.6);
    addBox(group,8.9,0.34,6.7,mats.roof,-13.5,3.25,-8.6);
    addBox(group,5.2,2.0,0.12,mats.glass,-13.5,1.95,-5.52,{castShadow:false});
    addBox(group,1.5,2.6,0.18,mats.woodDark,-13.5,1.45,-5.48);
    addBox(group,0.14,2.3,0.2,mats.metal,-10.85,1.9,-5.48);
    addBox(group,0.14,2.3,0.2,mats.metal,-16.15,1.9,-5.48);
    for(const x of [-16.7,-10.3]) addLamp(group,x,-4.9,mats,2.5);

    // Timber rest deck with wide railing and seats at the western switchback.
    addBox(group,10.5,0.24,6.0,mats.wood,-17,0.22,3.0);
    for(const x of [-21.8,-17,-12.2]){
      addCylinder(group,0.12,0.15,1.45,mats.woodDark,x,0.95,0.15,10);
      addCylinder(group,0.12,0.15,1.45,mats.woodDark,x,0.95,5.85,10);
    }
    addBox(group,10.0,0.14,0.14,mats.pathLight,-17,1.57,0.15);
    addBox(group,10.0,0.14,0.14,mats.pathLight,-17,1.57,5.85);
    addBench(group,-17,3.2,mats,0);
    addBox(group,3.0,0.2,2.1,mats.dark,-17,0.45,3.1);

    // Wind-shaped pines, shrubs, stepping stones and warm trail lights.
    [[-23,-7],[-21,13],[-17,20],[-7,22],[8,21],[19,18],[23,5],[20,-13],[-20,-16],[-8,-18],[1,-22]].forEach(([x,z],i)=>addPine(group,x,z,4.2+(i%3)*0.65,mats,i));
    [[-21,0],[-7,7],[3,10],[18,-4],[18,-17],[-8,-19]].forEach(([x,z],i)=>addRock(group,x,0.42,z,0.7+(i%2)*0.25,0.55,0.65,rockMatB,i+7));
    [[-5,15],[13,7],[21,12],[-21,-11],[3,-18]].forEach(([x,z])=>addFlowerBed(group,x,z,1.25,mats,10));
    [[-8,16],[-16,8],[-14,-1],[-5,-3],[5,-7],[14,-16],[2,19]].forEach(([x,z])=>addLamp(group,x,z,mats,2.9));

    // More alpine edge dressing: wind-pruned shrubs, scattered scree and
    // a few distant conifers give the trail a deeper mountain silhouette.
    [[-24,-12],[-23,8],[-12,22],[7,22],[24,16],[25,-5],[17,-20],[-6,-22]].forEach(([x,z],i)=>addPine(group,x,z,4.0+(i%3)*0.6,mats,i+20));
    [[-19,-12],[-14,16],[-3,19],[17,15],[21,-12],[2,-20]].forEach(([x,z],i)=>addFernCluster(group,x,z,0.78+(i%3)*0.1,mats,i+20));
    // A suspended sky-ring marks the observatory destination from a distance.
    const ring=new THREE.Mesh(new THREE.TorusGeometry(2.9,0.09,10,64),mats.accent);
    ring.position.set(10,6.1,-10);
    ring.rotation.set(0.55,0.24,0.28);
    group.add(ring);
    activeAnimations.push({type:"rotateY",mesh:ring,speed:0.045,base:ring.rotation.y});
  }

  function ellipseBoundary(rx, rz, cx = 0, cz = 0, segments = 36) {
    const points = [];
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      points.push([cx + Math.cos(a) * rx, cz + Math.sin(a) * rz]);
    }
    return points;
  }

  function pointInPolygon(x, z, polygon) {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const xi = polygon[i][0], zi = polygon[i][1];
      const xj = polygon[j][0], zj = polygon[j][1];
      const crosses = ((zi > z) !== (zj > z)) && (x < ((xj - xi) * (z - zi)) / ((zj - zi) || 1e-9) + xi);
      if (crosses) inside = !inside;
    }
    return inside;
  }

  function blockedByObstacle(x, z, obstacles, radius = 0.38) {
    for (const o of obstacles) {
      if (o.type === "rect") {
        const dx = Math.max(Math.abs(x - o.x) - o.w / 2, 0);
        const dz = Math.max(Math.abs(z - o.z) - o.d / 2, 0);
        if (dx * dx + dz * dz < radius * radius) return true;
      } else if (o.type === "circle" && Math.hypot(x - o.x, z - o.z) < o.r + radius) {
        return true;
      }
    }
    return false;
  }

  function distanceToBoundary(x, z, polygon) {
    let minimum = Infinity;
    for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i];
      const b = polygon[(i + 1) % polygon.length];
      const vx = b[0] - a[0];
      const vz = b[1] - a[1];
      const lengthSq = vx * vx + vz * vz || 1e-9;
      const t = THREE.MathUtils.clamp(((x - a[0]) * vx + (z - a[1]) * vz) / lengthSq, 0, 1);
      const px = a[0] + vx * t;
      const pz = a[1] + vz * t;
      minimum = Math.min(minimum, Math.hypot(x - px, z - pz));
    }
    return minimum;
  }

  function disposeRoot(root) {
    if (!root) return;
    root.userData.worldVibeDisposed = true;
    const geometries = new Set();
    const materials = new Set();
    const textures = new Set();
    root.traverse((node) => {
      // GLB world models are shared from an immutable cache. Their geometry,
      // materials and embedded textures must survive destination changes.
      if (node.userData && node.userData.wvSharedModelAsset) return;
      if (node.geometry) geometries.add(node.geometry);
      const mats = Array.isArray(node.material) ? node.material : (node.material ? [node.material] : []);
      mats.forEach((material) => {
        materials.add(material);
        Object.keys(material).forEach((key) => {
          const value = material[key];
          if (value && value.isTexture) textures.add(value);
        });
      });
    });
    textures.forEach((texture) => texture.dispose());
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
  }

  function updateTheme(room) {
    const theme = THEMES[room] || THEMES.home;
    activeTheme = theme;
    scene.background = new THREE.Color(theme.sky);
    scene.fog = new THREE.FogExp2(theme.fog, theme.fogDensity);
    hemiLight.color.setHex(theme.hemi);
    hemiLight.groundColor.setHex(theme.groundColor);
    hemiLight.intensity = theme.hemiIntensity;
    if (directionalLight) {
      directionalLight.color.setHex(theme.sun);
      directionalLight.intensity = theme.sunIntensity;
      directionalLight.position.set(theme.sunPosition[0], theme.sunPosition[1], theme.sunPosition[2]);
    }
    const tag = document.getElementById("currentPlaceTag");
    if (tag) tag.textContent = PLACE_LABELS[room] || PLACE_LABELS.home;
    document.querySelectorAll(".destBtn[data-room]").forEach((button) => {
      button.classList.toggle("active", button.dataset.room === room);
      button.setAttribute("aria-current", button.dataset.room === room ? "true" : "false");
    });
    const name = document.getElementById("lobbyHomeName");
    const detail = document.getElementById("lobbyHomeDetail");
    if (name) name.textContent = room === "home" ? "WILLOWGLASS ESTATE" : (PLACE_LABELS[room] || "WORLDVIBE PLACE").replace(/^[^ ]+ /, "").toUpperCase();
    if (detail) detail.textContent = PLACE_DESCRIPTIONS[room] || "Choose a place to explore";
  }

  function addWorldSky(root, theme, room) {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    const isNight = room === "market";
    const gradient = ctx.createLinearGradient(0, 0, 0, 512);
    gradient.addColorStop(0, isNight ? "#10222f" : "#345b66");
    gradient.addColorStop(0.48, theme.sky);
    gradient.addColorStop(1, isNight ? "#52656a" : "#d6d7c5");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1024, 512);
    // Soft atmospheric cloud masses; deliberately low contrast to avoid a
    // noisy sky on mobile displays and to preserve the destination palette.
    ctx.filter = "blur(18px)";
    for (let i = 0; i < 22; i++) {
      const x = (i * 173 + 67) % 1080 - 28;
      const y = 105 + ((i * 79) % 245);
      const rx = 24 + ((i * 31) % 75);
      const ry = 8 + ((i * 13) % 20);
      ctx.fillStyle = isNight ? "rgba(184,207,207,.045)" : "rgba(255,255,255,.085)";
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, (i % 5 - 2) * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.filter = "none";
    if (isNight) {
      // Deterministic fine stars and a soft moon give Emberline its own night mood.
      for (let i = 0; i < 112; i++) {
        const sx = (i * 193 + 37) % 1024;
        const sy = 28 + ((i * 97 + 19) % 220);
        const size = i % 9 === 0 ? 2.6 : 1.25;
        ctx.globalAlpha = 0.32 + (i % 5) * 0.11;
        ctx.fillStyle = i % 7 === 0 ? "#f6dca7" : "#e5f3f1";
        ctx.fillRect(sx, sy, size, size);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = "rgba(244,233,202,.16)";
      ctx.beginPath(); ctx.ellipse(842, 106, 43, 43, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(250,241,214,.88)";
      ctx.beginPath(); ctx.ellipse(842, 106, 27, 27, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      const sunGlow = ctx.createRadialGradient ? ctx.createRadialGradient(790, 110, 8, 790, 110, 100) : null;
      if (sunGlow) {
        sunGlow.addColorStop(0, "rgba(255,246,215,.42)");
        sunGlow.addColorStop(1, "rgba(255,246,215,0)");
        ctx.fillStyle = sunGlow; ctx.fillRect(690, 10, 200, 200);
      }
    }
    const texture = new THREE.CanvasTexture(canvas);
    if (THREE.sRGBEncoding !== undefined) texture.encoding = THREE.sRGBEncoding;
    texture.anisotropy = 2;
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(150, 32, 20),
      new THREE.MeshBasicMaterial({ map: texture, side: THREE.BackSide, depthWrite: false, fog: false })
    );
    sky.name = "WorldVibeSkyDome";
    sky.frustumCulled = false;
    sky.renderOrder = -100;
    root.add(sky);
  }

  function buildMap(room) {
    const root = new THREE.Group();
    root.name = "WorldVibeMap_" + room;
    const theme = THEMES[room] || THEMES.home;
    const mats = room === "solara" ? null : createMaterials(theme);
    activeGeneratedBlocked = [];
    activeBlocked = [];
    activeCollisionSet = [];
    addWorldSky(root, theme, room);
    activeAnimations = [];
    activeInteractions = [];

    if (room === "homeInterior") {
      buildHomeInterior(root, mats);
      activeBoundary = [[-14.1, 10.9], [-14.7, 8.8], [-14.7, -10.8], [-13.2, -11.9], [13.2, -11.9], [14.7, -10.8], [14.7, 8.8], [14.1, 10.9]];
      activeBlocked = [
        { type: "rect", x: -7.6, z: -0.3, w: 6.6, d: 2.7 },
        { type: "rect", x: -10.4, z: -7.6, w: 8.2, d: 1.5 },
        { type: "rect", x: -4.5, z: -7.0, w: 4.6, d: 2.4 },
        { type: "rect", x: 8.1, z: -6.4, w: 4.5, d: 5.4 },
        { type: "rect", x: 12.0, z: -3.2, w: 3.8, d: 1.5 },
        { type: "rect", x: 8.1, z: -2.85, w: 2.8, d: 1.1 },
        { type: "rect", x: -3.8, z: -2.0, w: 4.8, d: 2.8 },
        { type: "rect", x: -7.1, z: 3.55, w: 3.7, d: 1.9 },
        { type: "rect", x: -12.1, z: -1.6, w: 1.4, d: 1.3 }
      ];
    } else if (room === "solara") {
      buildSolaraBay(root);
    } else if (room === "home") {
      buildHome(root, mats);
      activeBoundary = ellipseBoundary(27, 23, 0, 0, 40);
      activeBlocked = [
        { type: "rect", x: 0, z: -5.8, w: 19.1, d: 12.0 },
        { type: "rect", x: -13.1, z: -6.8, w: 7.7, d: 8.1 },
        { type: "rect", x: 13, z: 8, w: 8.8, d: 5.0 }
      ];
    } else if (room === "plaza") {
      buildCommons(root, mats);
      activeBoundary = [[-27,-21],[-20,-24],[20,-24],[27,-19],[28,14],[20,22],[-20,22],[-28,14]];
      activeBlocked = [
        { type: "circle", x: -1.0, z: -1.6, r: 5.15 },
        { type: "rect", x: -15.0, z: -8.55, w: 9.9, d: 6.7 },
        { type: "rect", x: 10.35, z: 0.30, w: 1.30, d: 1.55 },
        { type: "rect", x: 16.15, z: -5.75, w: 1.35, d: 1.75 }
      ];
    } else if (room === "beach") {
      buildBeach(root, mats);
      activeBoundary = ellipseBoundary(25.3, 21.0, 0, 0, 44);
      activeBlocked = [
        { type: "rect", x: 18.5, z: -9.7, w: 5.5, d: 19.4 },
        { type: "rect", x: -14.6, z: -10.2, w: 10.5, d: 5.5 },
        { type: "rect", x: 20.8, z: 9.0, w: 4.3, d: 4.0 },
        { type: "rect", x: 18.5, z: -9.7, w: 5.5, d: 19.4 }
      ];
    } else if (room === "ridge") {
      buildRidge(root, mats);
      activeBoundary = [[-23,-17],[-18,-24],[0,-25],[19,-22],[27,-12],[27,13],[19,22],[-18,23],[-27,14],[-27,-7]];
      activeBlocked = [
        { type: "rect", x: -13.5, z: -8.6, w: 8.5, d: 6.8 },
        { type: "circle", x: 10, z: -10, r: 1.25 },
        { type: "rect", x: -17, z: 3, w: 2.0, d: 2.0 }
      ];
    } else if (room === "market") {
      buildMarket(root, mats);
      activeBoundary = [[-27,-22],[-21,-25],[21,-25],[27,-21],[28,20],[18,23],[-18,23],[-28,18]];
      activeBlocked = [
        { type: "rect", x: -13.0, z: -8.8, w: 5.0, d: 4.0 },
        { type: "rect", x: 0.0, z: -11.0, w: 5.0, d: 4.0 },
        { type: "rect", x: 12.0, z: -8.0, w: 5.0, d: 4.0 },
        { type: "circle", x: -1.6, z: -1.3, r: 1.55 }
      ];
    } else if (room === "garden") {
      buildGarden(root, mats);
      activeBoundary = ellipseBoundary(26.5, 22.5, 0, 0, 42);
      activeBlocked = [
        { type: "circle", x: -1, z: -2, r: 6.8 },
        { type: "rect", x: 15, z: -11, w: 11.8, d: 7.6 },
        { type: "rect", x: -16, z: 12, w: 7.3, d: 4.0 }
      ];
    }

    // Merge authored critical blockers with object-derived colliders. This
    // prevents players from walking through trunks, columns, benches, furniture,
    // market stalls, the beach club and large display structures.
    activeCollisionSet = activeBlocked.concat(activeGeneratedBlocked);
    // Load real multi-part GLB landmarks after the destination is built.
    // Models mount asynchronously and register solid footprints for movement.
    mountWorldModels(root, room);

    // Every destination gets its own invisible walk plane and its own marker.
    activeWalkPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(104, 84),
      new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide, depthWrite: false })
    );
    activeWalkPlane.rotation.x = -Math.PI / 2;
    activeWalkPlane.position.y = 0.04;
    activeWalkPlane.userData.worldVibeWalkPlane = true;
    root.add(activeWalkPlane);

    activeTargetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.46, 32),
      new THREE.MeshBasicMaterial({ color: 0x8ee2d1, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
    );
    activeTargetRing.rotation.x = -Math.PI / 2;
    activeTargetRing.position.set(SPAWNS[room].x, 0.095, SPAWNS[room].z);
    root.add(activeTargetRing);
    return root;
  }

  function loadDestination(room) {
    const nextRoom = WORLD_DESTINATIONS.includes(room) || room === "homeInterior" ? room : "plaza";
    if (activeRoot) {
      scene.remove(activeRoot);
      disposeRoot(activeRoot);
      activeRoot = null;
    }
    activeRoom = nextRoom;
    activeRoot = buildMap(nextRoom);
    scene.add(activeRoot);
    updateTheme(nextRoom);
    return { ...SPAWNS[nextRoom] };
  }

  function isWalkable(x, z, radius = 0.38) {
    if (Math.abs(x) > WORLD_BOUNDS.maxX - radius || Math.abs(z) > WORLD_BOUNDS.maxZ - radius) return false;
    if (!pointInPolygon(x, z, activeBoundary)) return false;
    // Keep the avatar capsule a little inside the shoreline/fence boundary.
    if (distanceToBoundary(x, z, activeBoundary) < radius * 0.72) return false;
    if (blockedByObstacle(x, z, activeCollisionSet, radius)) return false;
    return true;
  }

  function resolveWalkPosition(fromX, fromZ, toX, toZ, radius = 0.38) {
    if (isWalkable(toX, toZ, radius)) return { x: toX, z: toZ };
    // Axis-separated fallback lets the player slide along walls and furniture
    // instead of either tunnelling through them or getting stuck diagonally.
    const xOnly = isWalkable(toX, fromZ, radius);
    const zOnly = isWalkable(fromX, toZ, radius);
    if (xOnly && zOnly) {
      const dx = Math.abs(toX - fromX);
      const dz = Math.abs(toZ - fromZ);
      return dx >= dz ? { x: toX, z: fromZ } : { x: fromX, z: toZ };
    }
    if (xOnly) return { x: toX, z: fromZ };
    if (zOnly) return { x: fromX, z: toZ };
    return null;
  }

  function findWalkPath(fromX, fromZ, toX, toZ, radius = 0.31) {
    const step = 0.72;
    const maxX = Math.floor((WORLD_BOUNDS.maxX - radius) / step);
    const maxZ = Math.floor((WORLD_BOUNDS.maxZ - radius) / step);
    const toCell = (x, z) => ({ ix: Math.round(x / step), iz: Math.round(z / step) });
    const cellKey = (ix, iz) => ix + "," + iz;
    const pointFor = (ix, iz) => ({ x: ix * step, z: iz * step });
    const snapCell = (x, z) => {
      const origin = toCell(x, z);
      for (let ring = 0; ring <= 5; ring++) {
        for (let dz = -ring; dz <= ring; dz++) {
          for (let dx = -ring; dx <= ring; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dz)) !== ring) continue;
            const ix = origin.ix + dx, iz = origin.iz + dz;
            if (Math.abs(ix) > maxX || Math.abs(iz) > maxZ) continue;
            const point = pointFor(ix, iz);
            if (isWalkable(point.x, point.z, radius)) return { ix, iz, ...point };
          }
        }
      }
      return null;
    };
    const start = snapCell(fromX, fromZ);
    const goal = snapCell(toX, toZ);
    if (!start || !goal) return [];
    const startKey = cellKey(start.ix, start.iz);
    const goalKey = cellKey(goal.ix, goal.iz);
    if (startKey === goalKey) return [{ x: toX, z: toZ }];

    // Compact binary min-heap A* keeps route searches fast on the phone.
    const heap = [];
    const push = (item) => {
      heap.push(item); let i = heap.length - 1;
      while (i > 0) { const parent = (i - 1) >> 1; if (heap[parent].f <= item.f) break; heap[i] = heap[parent]; i = parent; }
      heap[i] = item;
    };
    const pop = () => {
      const first = heap[0], last = heap.pop();
      if (heap.length) { let i = 0; while (true) { let child = i * 2 + 1; if (child >= heap.length) break; if (child + 1 < heap.length && heap[child + 1].f < heap[child].f) child++; if (heap[child].f >= last.f) break; heap[i] = heap[child]; i = child; } heap[i] = last; }
      return first;
    };
    const heuristic = (ix, iz) => Math.hypot(goal.ix - ix, goal.iz - iz);
    const cameFrom = new Map();
    const gScore = new Map([[startKey, 0]]);
    const closed = new Set();
    push({ ix: start.ix, iz: start.iz, key: startKey, f: heuristic(start.ix, start.iz) });
    const directions = [[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.4142],[1,-1,1.4142],[-1,1,1.4142],[-1,-1,1.4142]];
    let found = false, visited = 0;
    while (heap.length && visited < 14000) {
      const current = pop();
      if (closed.has(current.key)) continue;
      closed.add(current.key); visited++;
      if (current.key === goalKey) { found = true; break; }
      for (const [dx, dz, cost] of directions) {
        const ix = current.ix + dx, iz = current.iz + dz;
        if (Math.abs(ix) > maxX || Math.abs(iz) > maxZ) continue;
        const next = pointFor(ix, iz);
        if (!isWalkable(next.x, next.z, radius)) continue;
        // Prevent diagonal corner cutting through furniture, trunks or walls.
        if (dx && dz && (!isWalkable(current.ix * step + dx * step, current.iz * step, radius) || !isWalkable(current.ix * step, current.iz * step + dz * step, radius))) continue;
        const key = cellKey(ix, iz);
        if (closed.has(key)) continue;
        const tentative = (gScore.get(current.key) || 0) + cost;
        if (tentative >= (gScore.get(key) ?? Infinity)) continue;
        cameFrom.set(key, current.key);
        gScore.set(key, tentative);
        push({ ix, iz, key, f: tentative + heuristic(ix, iz) });
      }
    }
    if (!found) return [];
    const reversed = [];
    let key = goalKey;
    while (key !== startKey) {
      const [ix, iz] = key.split(",").map(Number);
      reversed.push(pointFor(ix, iz));
      key = cameFrom.get(key);
      if (!key) return [];
    }
    reversed.reverse();
    // Reduce grid corners into clean straight runs, validating every segment.
    const full = [{ x: fromX, z: fromZ }, ...reversed];
    if (isWalkable(toX, toZ, radius)) full.push({ x: toX, z: toZ });
    const simplified = [];
    let anchor = 0;
    while (anchor < full.length - 1) {
      let furthest = anchor + 1;
      for (let candidate = anchor + 2; candidate < full.length; candidate++) {
        const a = full[anchor], b = full[candidate];
        const distance = Math.hypot(b.x - a.x, b.z - a.z);
        const samples = Math.max(2, Math.ceil(distance / 0.22));
        let clear = true;
        for (let sample = 1; sample < samples; sample++) {
          const t = sample / samples;
          if (!isWalkable(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, radius)) { clear = false; break; }
        }
        if (clear) furthest = candidate; else break;
      }
      simplified.push(full[furthest]);
      anchor = furthest;
    }
    return simplified;
  }

  function update(time, deltaSeconds) {
    if (activeTargetRing) {
      const pulse = 1 + Math.sin(time * 0.005) * 0.08;
      activeTargetRing.scale.set(pulse, pulse, pulse);
    }
    activeAnimations.forEach((item) => {
      if (!item.mesh) return;
      if (item.type === "float") item.mesh.position.y = item.base + Math.sin(time * 0.001 * item.speed) * item.amplitude;
      else if (item.type === "rotateY") item.mesh.rotation.y = item.base + time * 0.00016 * item.speed;
      else if (item.type === "glow") item.mesh.material.emissiveIntensity = item.base + 0.14 * (0.5 + 0.5 * Math.sin(time * 0.001 * item.speed));
      else if (item.type === "wave") item.mesh.position.x = item.baseX + Math.sin(time * 0.001 * item.speed) * 0.12;
      else if (item.type === "pulse") { const pulse = 1 + Math.sin(time * 0.001 * item.speed) * item.amplitude; item.mesh.scale.set(pulse, pulse, pulse); }
      else if (item.type === "wing") item.mesh.rotation.z = item.base + Math.sin(time * 0.001 * item.speed) * item.amplitude;
    });
  }

  function applyRoomTheme(room) {
    const nextRoom = WORLD_DESTINATIONS.includes(room) || room === "homeInterior" ? room : activeRoom;
    if (nextRoom !== activeRoom) loadDestination(nextRoom);
    else updateTheme(activeRoom);
  }

  // Load the shared Pulse Commons behind the first-time profile flow.
  loadDestination("plaza");

  return {
    loadDestination,
    applyRoomTheme,
    isWalkable,
    resolveWalkPosition,
    findWalkPath,
    update,
    get room() { return activeRoom; },
    get worldRoot() { return activeRoot; },
    get walkPlane() { return activeWalkPlane; },
    get targetRing() { return activeTargetRing; },
    get spawnPoints() { return SPAWNS; },
    get interactions() { return activeInteractions; },
    get collisionCount() { return activeCollisionSet.length; },
    get lobbyGroup() { return activeRoot; },
    get plazaGroup() { return activeRoom === "plaza" ? activeRoot : null; },
    get pierGroup() { return activeRoom === "beach" ? activeRoot : null; },
    get terraceGroup() { return activeRoom === "garden" ? activeRoot : null; },
    get gardenGroup() { return activeRoom === "garden" ? activeRoot : null; },
    get plazaGridTiles() { return []; },
    get plazaBeacons() { return activeAnimations.filter((item) => item.type === "rotateY").map((item) => item.mesh); }
  };
}
