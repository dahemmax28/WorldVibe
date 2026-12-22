// =========================================================================
// WORLDVIBE MAIN ENGINE: MULTIPLAYER ONLINE, JOYSTICK, CREATOR & WORLDS
// =========================================================================
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyA52sAyFDCf_gs8nJNncVpbkkNt-kRFd34",
  authDomain: "worldvibe-4ccda.firebaseapp.com",
  databaseURL: "https://worldvibe-4ccda-default-rtdb.firebaseio.com",
  projectId: "worldvibe-4ccda",
  storageBucket: "worldvibe-4ccda.firebasestorage.app",
  messagingSenderId: "128159649420",
  appId: "1:128159649420:web:7b4a7f79c57231ad8535a9"
};

const firebaseSDKReady =
  typeof window.firebase !== "undefined" &&
  typeof window.firebase.initializeApp === "function" &&
  typeof window.firebase.database === "function" &&
  typeof window.firebase.auth === "function";

const isFirebaseConfigured =
  firebaseSDKReady &&
  FIREBASE_CONFIG.apiKey !== "YOUR_API_KEY" &&
  FIREBASE_CONFIG.databaseURL.includes("firebaseio.com");

let db = null;
let auth = null;
let authReady = Promise.resolve(false);
let multiplayerEnabled = false;

if (isFirebaseConfigured) {
  try {
    if (!window.firebase.apps || window.firebase.apps.length === 0) {
      window.firebase.initializeApp(FIREBASE_CONFIG);
    }

    db = window.firebase.database();
    auth = window.firebase.auth();
    multiplayerEnabled = !!db && !!auth;

    if (auth && auth.currentUser) {
      authReady = Promise.resolve(true);
    } else if (auth) {
      authReady = auth.signInAnonymously()
        .then(() => {
          console.info("WorldVibe: Anonymous authentication successful.");
          return true;
        })
        .catch((error) => {
          console.warn("WorldVibe: Anonymous authentication failed.", error);
          return false;
        });
    }
  } catch (firebaseError) {
    db = null;
    auth = null;
    multiplayerEnabled = false;
    console.warn(
      "WorldVibe: Firebase initialization failed; continuing in Local Demo mode.",
      firebaseError
    );
  }
}

const STORAGE_KEY = "worldvibe_account_v4";
const STALE_PLAYER_MS = 35000;
const MAX_X = typeof WORLD_BOUNDS !== "undefined" ? WORLD_BOUNDS.maxX : 7.4;
const MAX_Z = typeof WORLD_BOUNDS !== "undefined" ? WORLD_BOUNDS.maxZ : 6.2;
const WV_WALK_SPEED = 1.42; // relaxed walking pace, metres per second
const WV_RUN_SPEED = 3.55;  // full-stick running pace, metres per second
const WV_RUN_INPUT_START = 0.82;
const WV_COLLISION_RADIUS = 0.32;

function worldVibeSmoothStep(edge0, edge1, value) {
  const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function getJoystickMoveSpeed(magnitude) {
  const m = Math.max(0, Math.min(1, magnitude));
  const walkInput = Math.max(0, Math.min(1, (m - 0.10) / (WV_RUN_INPUT_START - 0.10)));
  const walkSpeed = 0.35 + (WV_WALK_SPEED - 0.35) * walkInput;
  const runBlend = worldVibeSmoothStep(WV_RUN_INPUT_START, 0.99, m);
  return walkSpeed + (WV_RUN_SPEED - walkSpeed) * runBlend;
}

function loadSavedAccount() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function saveAccountToStorage() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        id: myAvatar.id,
        name: myAvatar.name,
        bodyType: myAvatar.bodyType,
        outfitId: myAvatar.outfitId,
        wardrobeVersion: 1,
        clothStyle: myAvatar.clothStyle,
        bottomColor: myAvatar.bottomColor,
        skin: myAvatar.skin,
        outfit: myAvatar.outfit,
        hairColorId: myAvatar.hairColorId || "natural"
      })
    );
  } catch (e) {}
}

const savedAcc = loadSavedAccount();
const savedOutfitPreset = (typeof CLOTHES_OPTIONS !== "undefined" && savedAcc)
  ? (CLOTHES_OPTIONS.find((item) => item.id === savedAcc.outfitId) || CLOTHES_OPTIONS[0])
  : (typeof CLOTHES_OPTIONS !== "undefined" ? CLOTHES_OPTIONS[0] : null);
const wardrobeNeedsMigration = !!(savedAcc && savedOutfitPreset &&
  (savedAcc.wardrobeVersion !== 1 || !CLOTHES_OPTIONS.some((item) => item.id === savedAcc.outfitId)));
const initialOutfitColors = savedOutfitPreset
  ? getClothesColors(savedOutfitPreset, (savedAcc && savedAcc.bodyType) || "A")
  : { top: "#202b3c", bottom: "#202b3c" };

let myAvatar = {
  id: (savedAcc && savedAcc.id) || "user_" + Math.random().toString(36).substring(2, 9),
  name: (savedAcc && savedAcc.name) || "Player",
  bodyType: (savedAcc && savedAcc.bodyType) || "A",
  outfitId: (savedAcc && !wardrobeNeedsMigration && savedAcc.outfitId) || (savedOutfitPreset && savedOutfitPreset.id) || "base",
  clothStyle: "sportswear",
  bottomColor: (savedAcc && !wardrobeNeedsMigration && savedAcc.bottomColor) || initialOutfitColors.bottom,
  skin: (savedAcc && savedAcc.skin) || SKINS[0],
  outfit: (savedAcc && !wardrobeNeedsMigration && savedAcc.outfit) || initialOutfitColors.top,
  hairColorId: (savedAcc && savedAcc.hairColorId) || "natural",
  room: "plaza",
  x: 0,
  z: 18,
  targetX: 0,
  targetZ: 18,
  bubble: "",
  bubbleTime: 0,
  emote: "",
  emoteTime: 0,
  isSleeping: false,
  isSitting: false,
  seatId: "",
  seatY: -0.12,
  yaw: 0
};

const players = {};
const chatBox = document.getElementById("chatBox");

function isPrivateHomeRoom(room) {
  return room === "home" || room === "homeInterior" || (typeof room === "string" && room.startsWith("private-home:"));
}

function getAvatarWorldChannel(avatar) {
  if (!avatar) return "plaza";
  return isPrivateHomeRoom(avatar.room) ? `private-home:${avatar.id}` : avatar.room;
}

function getPlayerWorldId(player) {
  if (!player) return "";
  // Home is personal. Never show another player's avatar or public presence
  // inside someone else's estate or bedroom instance.
  if (isPrivateHomeRoom(player.room) || isPrivateHomeRoom(player.worldId) || isPrivateHomeRoom(player.district)) return "";
  if (player.worldId && WORLD_DESTINATIONS.includes(player.worldId)) return player.worldId;
  if (player.district && WORLD_DESTINATIONS.includes(player.district)) return player.district;
  if (player.room === "world") return player.district || "plaza";
  if (WORLD_DESTINATIONS.includes(player.room)) return player.room;
  // Keep older saved sessions visible in the original public destinations.
  if (player.room === "pier") return "beach";
  if (player.room === "terrace") return "garden";
  return "";
}

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, (m) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[m]));
}

function addChatMessage(sender, text) {
  const div = document.createElement("div");
  div.className = "chatLine";
  div.innerHTML = `<b>${escapeHtml(sender)}:</b> ${escapeHtml(text)}`;
  chatBox.appendChild(div);
  chatBox.scrollTop = chatBox.scrollHeight;
  if (chatBox.children.length > 30) chatBox.removeChild(chatBox.firstChild);
}

function updateOnlineCount() {
  const sameRoomCount = Object.values(players).filter((p) => getPlayerWorldId(p) === myAvatar.room).length;
  const count = 1 + sameRoomCount;
  const el = document.getElementById("onlineCount");
  if (el) el.textContent = count;
  if (typeof peopleModeActive !== "undefined" && peopleModeActive) renderPeopleRoster();
}

function syncMyState() {
  if (!multiplayerEnabled || !auth || !auth.currentUser) return;

  return db.ref("players/" + myAvatar.id).set({
    id: myAvatar.id,
    authUid: auth.currentUser.uid,
    name: myAvatar.name,
    bodyType: myAvatar.bodyType,
    outfitId: myAvatar.outfitId,
    clothStyle: myAvatar.clothStyle,
    bottomColor: myAvatar.bottomColor,
    skin: myAvatar.skin,
    outfit: myAvatar.outfit,
    hairColorId: myAvatar.hairColorId || "natural",
    isSitting: !!myAvatar.isSitting,
    seatId: myAvatar.seatId || "",
    yaw: Number((myAvatar.yaw || 0).toFixed(2)),
    room: myAvatar.room,
    worldId: getAvatarWorldChannel(myAvatar),
    district: getAvatarWorldChannel(myAvatar),
    targetX: Number(myAvatar.targetX.toFixed(2)),
    targetZ: Number(myAvatar.targetZ.toFixed(2)),
    moveSpeed: Number((myAvatar.moveSpeed || WV_WALK_SPEED).toFixed(2)),
    emote: myAvatar.emote,
    emoteTime: myAvatar.emoteTime,
    updatedAt: Date.now()
  }).catch((error) => {
    console.warn("WorldVibe: Player sync failed.", error);
  });
}

let multiplayerStarted = false;
let multiplayerStartPromise = null;
let heartbeatTimer = null;

function startMultiplayer() {
  if (multiplayerStarted) {
    syncMyState();
    updateOnlineCount();
    return Promise.resolve();
  }

  if (multiplayerStartPromise) return multiplayerStartPromise;

  const dot = document.getElementById("connDot");
  const text = document.getElementById("connText");

  if (!multiplayerEnabled || !auth) {
    if (dot) dot.classList.add("offline");
    if (text) text.textContent = "Local Demo";
    updateOnlineCount();
    return Promise.resolve();
  }

  if (dot) dot.classList.add("offline");
  if (text) text.textContent = "Connecting...";

  multiplayerStartPromise = (async () => {
    let signedIn = false;

    try {
      signedIn = await authReady;
    } catch (error) {
      console.warn("WorldVibe: Authentication check failed.", error);
    }

    if (!signedIn || !auth.currentUser) {
      multiplayerEnabled = false;
      if (dot) dot.classList.add("offline");
      if (text) text.textContent = "Local Demo";
      updateOnlineCount();
      multiplayerStartPromise = null;
      return;
    }

    multiplayerStarted = true;

    db.ref(".info/connected").on("value", (snapshot) => {
      const connected = snapshot.val() === true;
      if (dot) dot.classList.toggle("offline", !connected);
      if (text) text.textContent = connected ? "Live Online" : "Reconnecting...";
      if (connected) syncMyState();
    });

    const playerRef = db.ref("players/" + myAvatar.id);

    try {
      await playerRef.onDisconnect().remove();
    } catch (error) {
      console.warn("WorldVibe: Disconnect cleanup registration failed.", error);
    }

    syncMyState();

    if (heartbeatTimer) clearInterval(heartbeatTimer);
    heartbeatTimer = setInterval(() => {
      if (multiplayerStarted) syncMyState();

      const now = Date.now();
      for (let id in players) {
        if (players[id].updatedAt && now - players[id].updatedAt > STALE_PLAYER_MS) {
          delete players[id];
        }
      }
      updateOnlineCount();
    }, 8000);

    db.ref("players").on("value", (snap) => {
      const data = snap.val() || {};
      const now = Date.now();

      for (let id in players) {
        if (!data[id]) delete players[id];
      }

      for (let id in data) {
        if (id === myAvatar.id) continue;

        if (data[id].updatedAt && now - data[id].updatedAt > STALE_PLAYER_MS) {
          delete players[id];
          continue;
        }

        const roomId = getPlayerWorldId(data[id]);
        if (!roomId) {
          delete players[id];
          continue;
        }

        const tx = typeof data[id].targetX === "number" ? data[id].targetX : 0;
        const tz = typeof data[id].targetZ === "number" ? data[id].targetZ : 0;
        const normalized = {
          ...data[id],
          room: roomId,
          worldId: roomId,
          district: roomId,
          moveSpeed: Number(data[id].moveSpeed) || WV_WALK_SPEED
        };

        if (!players[id]) {
          players[id] = { ...normalized, x: tx, z: tz, targetX: tx, targetZ: tz };
        } else {
          Object.assign(players[id], normalized, { targetX: tx, targetZ: tz });
        }
      }

      updateOnlineCount();
    });

    db.ref("chat").limitToLast(20).on("child_added", (snap) => {
      const msg = snap.val();
      const messageWorld = msg && (
        msg.worldId ||
        msg.district ||
        (msg.room === "world" ? "plaza" : msg.room)
      );

      if (msg && messageWorld === getAvatarWorldChannel(myAvatar)) {
        addChatMessage(msg.name, msg.text);

        if (msg.senderId === myAvatar.id) {
          myAvatar.bubble = msg.text;
          myAvatar.bubbleTime = Date.now() + 5000;
        } else if (players[msg.senderId]) {
          players[msg.senderId].bubble = msg.text;
          players[msg.senderId].bubbleTime = Date.now() + 5000;
        }
      }
    });
  })().catch((error) => {
    console.warn("WorldVibe: Multiplayer startup failed.", error);
    multiplayerStarted = false;
    multiplayerEnabled = false;
    if (dot) dot.classList.add("offline");
    if (text) text.textContent = "Local Demo";
    multiplayerStartPromise = null;
    updateOnlineCount();
  });

  return multiplayerStartPromise;
}

// =========================================================================
// THREE.JS RENDERER, SCENE, SHADOWS, TONE MAPPING & LIGHTING
// =========================================================================
const canvas = document.getElementById("gameCanvas");
let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance"
  });
} catch (error) {
  console.error("WorldVibe WebGL initialization failed:", error);
  if (window.__worldVibeShowError) {
    window.__worldVibeShowError(
      "This phone's WebGL graphics engine did not start.",
      error && (error.message || String(error))
    );
  }
  throw error;
}
// Render as sharply as the device can sustain. Mobile devices with limited
// memory retain a safe scale; stronger phones and desktop receive higher detail.
const worldVibeMobile = /Android|iPhone|iPad/i.test(navigator.userAgent);
const worldVibeMemory = Number(navigator.deviceMemory || 4);
const worldVibePixelCap = worldVibeMobile ? (worldVibeMemory >= 6 ? 1.65 : 1.45) : 2.0;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, worldVibePixelCap));
renderer.setSize(window.innerWidth, window.innerHeight);
if ("outputColorSpace" in renderer && THREE.SRGBColorSpace) {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
} else if ("outputEncoding" in renderer && THREE.sRGBEncoding !== undefined) {
  renderer.outputEncoding = THREE.sRGBEncoding;
}
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.98;

const scene = new THREE.Scene();
scene.background = new THREE.Color("#1f1612");

const camera = new THREE.PerspectiveCamera(
  46,
  window.innerWidth / window.innerHeight,
  0.1,
  190
);

const hemiLight = new THREE.HemisphereLight(0xfff5e8, 0x3b281c, 1.12);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xfff0d8, 1.38);
dirLight.position.set(5.5, 11.5, 7.5);
dirLight.castShadow = true;
dirLight.shadow.mapSize.width = 1024;
dirLight.shadow.mapSize.height = 1024;
// Keep shadows crisp enough for architectural detail while remaining mobile-safe.
if (renderer.capabilities && renderer.capabilities.maxTextureSize >= 2048) {
  dirLight.shadow.mapSize.set(worldVibeMobile && worldVibeMemory < 6 ? 1536 : 2048, worldVibeMobile && worldVibeMemory < 6 ? 1536 : 2048);
}
dirLight.shadow.camera.near = 1;
dirLight.shadow.camera.far = 95;
dirLight.shadow.camera.left = -46;
dirLight.shadow.camera.right = 46;
dirLight.shadow.camera.top = 38;
dirLight.shadow.camera.bottom = -38;
dirLight.shadow.bias = -0.0005;
scene.add(dirLight);

const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.72);
rimLight.position.set(-6, 5, -5);
scene.add(rimLight);

// One modest prefiltered environment map gives the PBR world surfaces and
// supplied GLB materials believable soft reflections without realtime probes.
function createWorldVibeEnvironment(rendererRef) {
  if (!THREE.PMREMGenerator) return null;
  let generator = null;
  try {
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x203a40);
    const panels = [
      { p: [0, 2.7, 3.4], r: [0, 0, 0], size: [4.6, 2.2], color: 0xf4e8d3 },
      { p: [-3.4, 1.7, 0], r: [0, Math.PI / 2, 0], size: [3.2, 2.5], color: 0x88c9bd },
      { p: [3.4, 1.6, 0], r: [0, -Math.PI / 2, 0], size: [3.0, 2.2], color: 0xc3dbe0 },
      { p: [0, 3.5, -1.5], r: [0, Math.PI, 0], size: [4.5, 2.8], color: 0x416b71 },
      { p: [0, -2.2, 0], r: [-Math.PI / 2, 0, 0], size: [4.0, 3.2], color: 0x5b7468 }
    ];
    panels.forEach((panel) => {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(panel.size[0], panel.size[1]),
        new THREE.MeshBasicMaterial({ color: panel.color, side: THREE.DoubleSide })
      );
      mesh.position.set(panel.p[0], panel.p[1], panel.p[2]);
      mesh.rotation.set(panel.r[0], panel.r[1], panel.r[2]);
      envScene.add(mesh);
    });
    generator = new THREE.PMREMGenerator(rendererRef);
    generator.compileEquirectangularShader?.();
    const target = generator.fromScene(envScene, 0.06, 0.1, 28);
    scene.environment = target.texture;
    envScene.traverse((node) => {
      if (node.geometry) node.geometry.dispose();
      if (node.material) node.material.dispose();
    });
    generator.dispose();
    return target;
  } catch (error) {
    if (generator) generator.dispose();
    console.warn("WorldVibe: optional PBR environment map could not be generated.", error);
    return null;
  }
}
const worldVibeEnvironmentTarget = createWorldVibeEnvironment(renderer);

const worlds = createWorlds(scene, hemiLight, dirLight);
// Keep the first-time/profile backdrop and the actual initial avatar position
// in the shared arrival plaza. Private Home is entered only after the player
// chooses My Home and physically interacts with the front door.
const arrivalSpawn = worlds.spawnPoints.plaza;
myAvatar.x = arrivalSpawn.x;
myAvatar.z = arrivalSpawn.z;
myAvatar.targetX = arrivalSpawn.x;
myAvatar.targetZ = arrivalSpawn.z;
worlds.targetRing.position.set(arrivalSpawn.x, 0.09, arrivalSpawn.z);

function createCreatorStudioStage(targetScene) {
  const stage = new THREE.Group();
  stage.name = "WorldVibeAvatarStudio";
  stage.visible = false;

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.MeshStandardMaterial({ color: 0x10232a, roughness: 0.92, metalness: 0.04 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.18;
  floor.receiveShadow = true;
  stage.add(floor);

  const backdropCanvas = document.createElement("canvas");
  backdropCanvas.width = 512;
  backdropCanvas.height = 768;
  const ctx = backdropCanvas.getContext("2d");
  const gradient = ctx.createLinearGradient(0, 0, 0, 768);
  gradient.addColorStop(0, "#152d36");
  gradient.addColorStop(0.52, "#1c3d43");
  gradient.addColorStop(1, "#0b1a22");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 512, 768);
  const glow = ctx.createRadialGradient(256, 315, 24, 256, 315, 330);
  glow.addColorStop(0, "rgba(129,205,188,.30)");
  glow.addColorStop(0.55, "rgba(89,159,153,.10)");
  glow.addColorStop(1, "rgba(9,25,33,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 768);
  ctx.strokeStyle = "rgba(173,221,204,.09)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.ellipse(256, 360, 92 + i * 31, 142 + i * 39, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  const backdropTexture = new THREE.CanvasTexture(backdropCanvas);
  if (THREE.sRGBEncoding !== undefined) backdropTexture.encoding = THREE.sRGBEncoding;
  const backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(15, 10),
    new THREE.MeshBasicMaterial({ map: backdropTexture, side: THREE.DoubleSide, depthWrite: false, fog: false })
  );
  backdrop.position.set(0, 3.55, -2.9);
  backdrop.renderOrder = -5;
  stage.add(backdrop);

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(2.05, 2.20, 0.16, 72),
    new THREE.MeshStandardMaterial({ color: 0x1b343b, roughness: 0.46, metalness: 0.28 })
  );
  base.position.y = -0.095;
  base.receiveShadow = true;
  base.castShadow = true;
  stage.add(base);
  const top = new THREE.Mesh(
    new THREE.CylinderGeometry(1.94, 2.03, 0.045, 72),
    new THREE.MeshStandardMaterial({ color: 0x355b5b, roughness: 0.34, metalness: 0.34 })
  );
  top.position.y = 0.008;
  top.receiveShadow = true;
  stage.add(top);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.78, 0.027, 8, 80),
    new THREE.MeshStandardMaterial({ color: 0x9bdac8, emissive: 0x2b786f, emissiveIntensity: 0.48, metalness: 0.55, roughness: 0.28 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.035;
  stage.add(ring);

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(1.30, 0.018, 8, 72),
    new THREE.MeshBasicMaterial({ color: 0x9ad9ca, transparent: true, opacity: 0.42 })
  );
  halo.position.set(0, 1.22, -2.48);
  stage.add(halo);

  const key = new THREE.PointLight(0xffe5c8, 2.25, 11, 2);
  key.position.set(-2.5, 3.3, 3.1);
  stage.add(key);
  const fill = new THREE.PointLight(0x8bd8cd, 1.35, 9, 2);
  fill.position.set(2.7, 2.3, 1.3);
  stage.add(fill);
  const back = new THREE.PointLight(0x8aa8ec, 1.65, 8, 2);
  back.position.set(0, 3.1, -2.2);
  stage.add(back);

  targetScene.add(stage);
  return stage;
}
const creatorStudioStage = createCreatorStudioStage(scene);
let creatorPreviousWorldRootVisible = true;
let creatorPreviousBackground = null;
let creatorPreviousLighting = null;
const characterMeshes = {};

function getMyMeshEntry() {
  if (!characterMeshes[myAvatar.id]) {
    characterMeshes[myAvatar.id] = createCharacterMesh(myAvatar, scene);
  }
  return characterMeshes[myAvatar.id];
}


const WV_CREATOR_BUILD = "0.15.0";
const WV_CREATOR_HIDDEN_IDS = [
  "hudTop", "roomBar", "chatBox", "bottomBar", "emoteMenu",
  "interactionPrompt", "firstPlayHint", "joystickZone", "cameraLookZone",
  "mapModal", "wardrobeModal", "sleepModal", "emoteFab"
];
function setCreatorChromeHidden(hidden) {
  document.body.classList.toggle("creator-open", !!hidden);
  document.documentElement.classList.toggle("wv-creator-open", !!hidden);
  // Inline !important is deliberate: it prevents any older HUD stylesheet from
  // appearing over the avatar studio on Android WebView builds.
  WV_CREATOR_HIDDEN_IDS.forEach((id) => {
    const element = document.getElementById(id);
    if (!element) return;
    if (hidden) {
      if (!element.dataset.wvCreatorPreviousDisplay) element.dataset.wvCreatorPreviousDisplay = element.style.getPropertyValue("display") || "__empty__";
      element.style.setProperty("display", "none", "important");
    } else {
      const previous = element.dataset.wvCreatorPreviousDisplay;
      if (previous !== undefined) {
        element.style.removeProperty("display");
        if (previous !== "__empty__") element.style.setProperty("display", previous);
        delete element.dataset.wvCreatorPreviousDisplay;
      }
    }
  });
}

function getCreatorPreviewRect() {
  const peoplePreview = peopleModeActive && document.getElementById("peoplePreviewArea");
  const activeModal = document.querySelector(".creatorModal.open");
  const preview = peoplePreview || (activeModal && activeModal.querySelector(".creatorPreviewArea"));
  if (!preview) return { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
  const r = preview.getBoundingClientRect();
  return { left: r.left, top: r.top, width: Math.max(1, r.width), height: Math.max(1, r.height) };
}

function frameCreatorAvatar(entry) {
  if (!entry || !entry.activeGlb || typeof getSkinnedModelBounds !== "function") return false;
  entry.root.updateMatrixWorld(true);
  let measured = getSkinnedModelBounds(entry.activeGlb);
  let bounds = measured && measured.bounds;
  if (!bounds || !Number.isFinite(bounds.min.y) || !Number.isFinite(bounds.max.y) || bounds.max.y - bounds.min.y < 0.2) {
    bounds = new THREE.Box3().setFromObject(entry.activeGlb);
  }
  if (!Number.isFinite(bounds.min.y) || !Number.isFinite(bounds.max.y) || bounds.max.y - bounds.min.y < 0.2) return false;
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const height = THREE.MathUtils.clamp(size.y, 1.35, 2.3);
  const width = Math.max(0.42, size.x);
  const fov = 32;
  const halfAngle = THREE.MathUtils.degToRad(fov * 0.5);
  const previewRect = getCreatorPreviewRect();
  const aspect = Math.max(0.45, previewRect.width / Math.max(1, previewRect.height));
  const verticalDistance = height / (2 * Math.tan(halfAngle) * 0.70);
  const horizontalDistance = width / (2 * Math.tan(halfAngle) * aspect * 0.68);
  const distance = THREE.MathUtils.clamp(Math.max(verticalDistance, horizontalDistance, 3.2), 3.2, 5.8);

  // The character is now rendered in a dedicated viewport whose center is the
  // left/top preview card. No full-screen NDC offset can hide it under the form.
  camera.fov = fov;
  camera.aspect = aspect;
  camera.position.set(center.x, center.y + height * 0.025, center.z + distance);
  camera.lookAt(center.x, center.y + height * 0.015, center.z);
  camera.updateProjectionMatrix();
  entry.creatorFramingKey = `${entry.activeGlb.uuid}|${Math.round(aspect * 1000)}|${Math.round(previewRect.width)}x${Math.round(previewRect.height)}`;
  return true;
}

function renderCreatorPreviewViewport() {
  const rect = getCreatorPreviewRect();
  const pixelRatio = renderer.getPixelRatio ? renderer.getPixelRatio() : 1;
  const left = Math.max(0, Math.round(rect.left * pixelRatio));
  const bottom = Math.max(0, Math.round((window.innerHeight - (rect.top + rect.height)) * pixelRatio));
  const width = Math.max(1, Math.round(rect.width * pixelRatio));
  const height = Math.max(1, Math.round(rect.height * pixelRatio));
  const bufferWidth = renderer.domElement.width || Math.round(window.innerWidth * pixelRatio);
  const bufferHeight = renderer.domElement.height || Math.round(window.innerHeight * pixelRatio);
  // DOMRect coordinates start at the top-left, while WebGL viewport/scissor Y
  // coordinates start at the bottom-left. `bottom` is already the correct GL Y.
  const viewportY = Math.max(0, Math.min(bufferHeight - height, bottom));

  // Clear the whole alpha canvas first. Render the actual GLB/studio only inside
  // the preview card, leaving form and information areas as normal HTML.
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, bufferWidth, bufferHeight);
  renderer.setClearColor(0x000000, 0);
  renderer.clear(true, true, true);
  renderer.setScissorTest(true);
  renderer.setViewport(left, viewportY, width, height);
  renderer.setScissor(left, viewportY, width, height);
  renderer.render(scene, camera);
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, bufferWidth, bufferHeight);
}

let creatorModeActive = false;
let peopleModeActive = false;
let peopleSelectedId = "";
let peoplePreviousWorldRootVisible = true;
let peoplePreviousBackground = null;
let peoplePreviousLighting = null;
let creatorSpinOffset = 0.25;
let isDraggingCreator = false;
let lastPointerX = 0;

function syncLobbyHeader() {
  const h = document.getElementById("lobbyHeaderName");
  if (h) h.textContent = "WORLDVIBE";
}

function refreshCharacterPreview() {
  const entry = getMyMeshEntry();
  entry.lastGlbAppearanceKey = null;
  applyAppearanceToEntry(entry, myAvatar);
  syncLobbyHeader();
}

const accountModal = document.getElementById("accountModal");
const profileModal = document.getElementById("profileModal");
const mapModal = document.getElementById("mapModal");

initCreatorPanels(myAvatar, refreshCharacterPreview);

function openCreatorView(isFirstTime) {
  creatorModeActive = true;
  console.info("WorldVibe Avatar Studio build", WV_CREATOR_BUILD);
  creatorSpinOffset = 0.25;
  // The avatar creator is a dedicated 3D studio, not a translucent web panel
  // laid over the current game scene. Hide the active destination while editing.
  creatorPreviousWorldRootVisible = worlds.worldRoot ? worlds.worldRoot.visible : true;
  if (worlds.worldRoot) worlds.worldRoot.visible = false;
  creatorPreviousBackground = scene.background && scene.background.clone ? scene.background.clone() : scene.background;
  creatorPreviousLighting = {
    hemi: hemiLight.intensity,
    sun: dirLight.intensity,
    rim: rimLight.intensity,
    exposure: renderer.toneMappingExposure,
    fov: camera.fov
  };
  scene.background = new THREE.Color(0x10232b);
  hemiLight.intensity = 1.48;
  dirLight.intensity = 1.42;
  rimLight.intensity = 1.05;
  renderer.toneMappingExposure = 0.96;
  camera.fov = 34;
  camera.updateProjectionMatrix();
  creatorStudioStage.visible = true;
  Object.values(characterMeshes).forEach((entry) => {
    if (entry && entry.root) entry.root.visible = false;
  });
  const previewHero = getMyMeshEntry();
  previewHero.root.visible = true;
  previewHero.root.position.set(0, 0.04, 0.12);
  if (previewHero.nameSprite) previewHero.nameSprite.visible = false;
  if (previewHero.bubbleSprite) previewHero.bubbleSprite.visible = false;

  setCreatorChromeHidden(true);
  // Never let a world nameplate or speech bubble appear over the studio preview.
  if (previewHero.nameSprite) previewHero.nameSprite.visible = false;
  if (previewHero.bubbleSprite) previewHero.bubbleSprite.visible = false;
  const loadingAcc = document.getElementById("creatorPreviewLoadingAcc");
  const loadingProfile = document.getElementById("creatorPreviewLoadingProfile");
  if (loadingAcc) loadingAcc.style.display = isFirstTime ? "block" : "none";
  if (loadingProfile) loadingProfile.style.display = isFirstTime ? "none" : "block";
  previewHero.creatorFramingKey = "";
  camera.aspect = Math.max(0.45, window.innerWidth / Math.max(1, window.innerHeight));
  camera.updateProjectionMatrix();
  syncCreatorUI(myAvatar);

  if (isFirstTime) {
    const accName = document.getElementById("accNameInput");
    if (accName) accName.value = "";
    accountModal.classList.add("open");
    document.getElementById("createAccountBtn").onclick = () => {
      myAvatar.name = ((accName && accName.value.replace(/[\u0000-\u001f\u007f]/g, "").trim()) || "WorldVibe Player").slice(0, 14);
      // All newly created profiles wait at the shared arrival plaza.
      myAvatar.room = "plaza";
      saveAccountToStorage();
      closeCreatorView();
      refreshCharacterPreview();
      // Profile saved: enter the live shared world immediately.
      enterWorld();
    };
  } else {
    const profName = document.getElementById("profNameInput");
    if (profName) profName.value = myAvatar.name === "Player" ? "" : myAvatar.name;
    profileModal.classList.add("open");
    document.getElementById("closeProfileBtn").onclick = () => closeCreatorView();
    document.getElementById("saveProfileBtn").onclick = () => {
      const updated = profName && profName.value.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 14);
      if (updated) myAvatar.name = updated;
      saveAccountToStorage();
      closeCreatorView();
      refreshCharacterPreview();
      syncMyState();
    };
    document.getElementById("resetAccountBtn").onclick = () => {
      localStorage.removeItem(STORAGE_KEY);
      myAvatar.id = "user_" + Math.random().toString(36).substring(2, 9);
      myAvatar.name = "Player";
      myAvatar.hairColorId = "natural";
      myAvatar.outfitId = "base";
      myAvatar.isSitting = false;
      profileModal.classList.remove("open");
      openCreatorView(true);
    };
  }

  refreshCharacterPreview();
}

function closeCreatorView() {
  creatorModeActive = false;
  isDraggingCreator = false;
  renderer.setScissorTest(false);
  camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
  camera.updateProjectionMatrix();
  creatorStudioStage.visible = false;
  if (worlds.worldRoot) worlds.worldRoot.visible = creatorPreviousWorldRootVisible;
  if (creatorPreviousBackground) scene.background = creatorPreviousBackground;
  if (creatorPreviousLighting) {
    hemiLight.intensity = creatorPreviousLighting.hemi;
    dirLight.intensity = creatorPreviousLighting.sun;
    rimLight.intensity = creatorPreviousLighting.rim;
    renderer.toneMappingExposure = creatorPreviousLighting.exposure;
    camera.fov = creatorPreviousLighting.fov || 46;
    camera.updateProjectionMatrix();
  }
  const hero = characterMeshes[myAvatar.id];
  if (hero) {
    hero.root.visible = true;
    if (hero.nameSprite) hero.nameSprite.visible = true;
    if (hero.bubbleSprite) hero.bubbleSprite.visible = !!hero.lastBubble;
  }
  document.querySelectorAll(".creatorModal").forEach((modal) => modal.classList.remove("open"));
  setCreatorChromeHidden(false);
  if (typeof setWorldCameraToSpawn === "function") {
    setWorldCameraToSpawn({ x: myAvatar.x, z: myAvatar.z });
  }
}

const peopleModal = document.getElementById("peopleModal");
const peopleList = document.getElementById("peopleList");
const peoplePreviewName = document.getElementById("peoplePreviewName");
const peoplePreviewMeta = document.getElementById("peoplePreviewMeta");
const peoplePreviewLoading = document.getElementById("peoplePreviewLoading");
const peopleRosterSub = document.getElementById("peopleRosterSub");
const peopleCountLabel = document.getElementById("peopleCount");
let peopleLastRosterSignature = "";

function peopleWorldLabel(room) {
  const labels = { plaza: "Pulse Commons", solara: "Solara Bay", beach: "Tideglass Beach", market: "Emberline Market", garden: "Canopy Retreat", ridge: "Cloudline Observatory" };
  if (room === "home" || room === "homeInterior") return "Private home";
  return labels[room] || "WorldVibe";
}

function peopleRoster() {
  const currentWorld = getPlayerWorldId(myAvatar) || myAvatar.room;
  const roster = [{ ...myAvatar, isLocal: true, worldId: currentWorld }];
  Object.values(players).forEach((player) => {
    if (!player || player.id === myAvatar.id) return;
    const world = getPlayerWorldId(player);
    if (!world) return;
    roster.push({ ...player, worldId: world, isLocal: false });
  });
  roster.sort((a, b) => {
    if (a.id === peopleSelectedId) return -1;
    if (b.id === peopleSelectedId) return 1;
    if (a.worldId === currentWorld && b.worldId !== currentWorld) return -1;
    if (b.worldId === currentWorld && a.worldId !== currentWorld) return 1;
    return String(a.name || "Player").localeCompare(String(b.name || "Player"));
  });
  return roster;
}

function peopleInitials(name) {
  const parts = String(name || "WV").trim().split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : parts[0].slice(0, 2)).toUpperCase();
}

function renderPeopleRoster() {
  if (!peopleList) return;
  const roster = peopleRoster();
  const signature = roster.map((p) => `${p.id}|${p.name}|${p.worldId}|${p.bodyType}`).join(";");
  if (signature === peopleLastRosterSignature && peopleList.children.length === roster.length) {
    if (peopleCountLabel) peopleCountLabel.textContent = String(roster.length);
    if (peopleRosterSub) peopleRosterSub.textContent = `${roster.filter((p) => p.worldId === (getPlayerWorldId(myAvatar) || myAvatar.room)).length} in your place · ${Math.max(0, roster.length - 1)} other online`;
    return;
  }
  peopleLastRosterSignature = signature;
  peopleList.replaceChildren();
  roster.forEach((player) => {
    let entry = characterMeshes[player.id];
    if (!entry) { entry = createCharacterMesh(player, scene); characterMeshes[player.id] = entry; }
    const button = document.createElement("button");
    button.type = "button";
    button.className = "peoplePlayer" + (player.id === peopleSelectedId ? " active" : "");
    button.setAttribute("role", "listitem");
    button.setAttribute("aria-pressed", player.id === peopleSelectedId ? "true" : "false");
    const token = document.createElement("span"); token.className = "peopleAvatarToken"; token.textContent = peopleInitials(player.name);
    const copy = document.createElement("span"); copy.className = "peoplePlayerCopy";
    const name = document.createElement("strong"); name.textContent = player.name || "WorldVibe Player";
    const meta = document.createElement("small"); meta.textContent = `${peopleWorldLabel(player.worldId)}${player.id === myAvatar.id ? " · YOU" : ""}`;
    copy.append(name, meta);
    const status = document.createElement("i"); status.className = "peoplePlayerStatus"; status.setAttribute("aria-label", "Online");
    button.append(token, copy, status);
    button.addEventListener("click", () => selectPeoplePlayer(player.id));
    peopleList.appendChild(button);
  });
  if (peopleCountLabel) peopleCountLabel.textContent = String(roster.length);
  if (peopleRosterSub) peopleRosterSub.textContent = `${roster.filter((p) => p.worldId === (getPlayerWorldId(myAvatar) || myAvatar.room)).length} in your place · ${Math.max(0, roster.length - 1)} other online`;
  const empty = document.getElementById("peopleEmptyState");
  if (empty) empty.hidden = roster.length > 1;
}

function selectPeoplePlayer(playerId) {
  const player = playerId === myAvatar.id ? myAvatar : players[playerId];
  if (!player) return;
  peopleSelectedId = playerId;
  let entry = characterMeshes[playerId];
  if (!entry) { entry = createCharacterMesh(player, scene); characterMeshes[playerId] = entry; }
  entry.currentAvatar = player;
  if (peoplePreviewName) peoplePreviewName.textContent = player.name || "WorldVibe Player";
  if (peoplePreviewMeta) peoplePreviewMeta.textContent = `${peopleWorldLabel(getPlayerWorldId(player) || player.room).toUpperCase()} · ${playerId === myAvatar.id ? "YOUR AVATAR" : "ONLINE PLAYER"}`;
  if (peoplePreviewLoading) peoplePreviewLoading.style.display = entry.activeGlb ? "none" : "block";
  peopleLastRosterSignature = "";
  renderPeopleRoster();
  entry.creatorFramingKey = "";
}

function setPeopleChromeHidden(hidden) {
  document.body.classList.toggle("people-open", !!hidden);
  const ids = ["hudTop", "roomBar", "chatBox", "bottomBar", "emoteMenu", "interactionPrompt", "firstPlayHint", "joystickZone", "cameraLookZone", "mapModal", "wardrobeModal", "sleepModal", "emoteFab"];
  ids.forEach((id) => {
    const element = document.getElementById(id);
    if (!element) return;
    if (hidden) {
      if (element.dataset.wvPeoplePreviousDisplay === undefined) element.dataset.wvPeoplePreviousDisplay = element.style.getPropertyValue("display") || "__empty__";
      element.style.setProperty("display", "none", "important");
    } else {
      const previous = element.dataset.wvPeoplePreviousDisplay;
      if (previous !== undefined) { element.style.removeProperty("display"); if (previous !== "__empty__") element.style.setProperty("display", previous); delete element.dataset.wvPeoplePreviousDisplay; }
    }
  });
}

function openPeoplePage() {
  if (creatorModeActive || peopleModeActive || !peopleModal) return;
  peopleModeActive = true;
  peopleSelectedId = myAvatar.id;
  peopleLastRosterSignature = "";
  peoplePreviousWorldRootVisible = worlds.worldRoot ? worlds.worldRoot.visible : true;
  if (worlds.worldRoot) worlds.worldRoot.visible = false;
  peoplePreviousBackground = scene.background && scene.background.clone ? scene.background.clone() : scene.background;
  peoplePreviousLighting = { hemi: hemiLight.intensity, sun: dirLight.intensity, rim: rimLight.intensity, exposure: renderer.toneMappingExposure, fov: camera.fov };
  scene.background = new THREE.Color(0x10232b);
  hemiLight.intensity = 1.48; dirLight.intensity = 1.42; rimLight.intensity = 1.05;
  renderer.toneMappingExposure = 0.96; camera.fov = 34; camera.updateProjectionMatrix();
  creatorStudioStage.visible = true;
  Object.values(characterMeshes).forEach((entry) => { if (entry && entry.root) entry.root.visible = false; });
  setPeopleChromeHidden(true);
  peopleModal.classList.add("open");
  peopleModal.setAttribute("aria-hidden", "false");
  selectPeoplePlayer(myAvatar.id);
  if (worlds.worldRoot) worlds.worldRoot.visible = false;
}

function closePeoplePage() {
  if (!peopleModeActive) return;
  peopleModeActive = false; isDraggingCreator = false;
  renderer.setScissorTest(false);
  creatorStudioStage.visible = false;
  if (worlds.worldRoot) worlds.worldRoot.visible = peoplePreviousWorldRootVisible;
  if (peoplePreviousBackground) scene.background = peoplePreviousBackground;
  if (peoplePreviousLighting) {
    hemiLight.intensity = peoplePreviousLighting.hemi; dirLight.intensity = peoplePreviousLighting.sun; rimLight.intensity = peoplePreviousLighting.rim;
    renderer.toneMappingExposure = peoplePreviousLighting.exposure; camera.fov = peoplePreviousLighting.fov || 46; camera.updateProjectionMatrix();
  }
  peopleModal.classList.remove("open"); peopleModal.setAttribute("aria-hidden", "true");
  setPeopleChromeHidden(false);
  Object.values(characterMeshes).forEach((entry) => { if (entry && entry.root) entry.root.visible = false; });
  if (typeof setWorldCameraToSpawn === "function") setWorldCameraToSpawn({ x: myAvatar.x, z: myAvatar.z });
}

document.getElementById("openPeopleBtn")?.addEventListener("click", openPeoplePage);
document.getElementById("closePeopleBtn")?.addEventListener("click", closePeoplePage);
peopleModal?.addEventListener("click", (event) => { if (event.target === peopleModal) closePeoplePage(); });

if (!savedAcc) {
  openCreatorView(true);
} else {
  // A returning player sees the same shared arrival screen/world before entering.
  worlds.applyRoomTheme("plaza");
  refreshCharacterPreview();
}

document.getElementById("openProfileBtn").onclick = () => { if (peopleModeActive) closePeoplePage(); openCreatorView(false); };

// =========================================================================
// RELIABLE GTA-STYLE VIRTUAL JOYSTICK + TAP-TO-WALK + CREATOR DRAG SPIN
// =========================================================================
const joystickZone = document.getElementById("joystickZone");
const joystickKnob = document.getElementById("joystickKnob");
let joyActive = false;
let joyPointerId = null;
let joyVecX = 0;
let joyVecY = 0;
const JOY_MAX_RADIUS = 36;

function updateJoystickKnob(clientX, clientY) {
  const rect = joystickZone.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  let dx = clientX - cx;
  let dy = clientY - cy;
  const dist = Math.hypot(dx, dy);
  if (dist > JOY_MAX_RADIUS) {
    dx = (dx / dist) * JOY_MAX_RADIUS;
    dy = (dy / dist) * JOY_MAX_RADIUS;
  }
  joystickKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  joyVecX = dx / JOY_MAX_RADIUS;
  joyVecY = dy / JOY_MAX_RADIUS;
}

function resetJoystick() {
  joyActive = false;
  joyPointerId = null;
  joyVecX = 0;
  joyVecY = 0;
  joystickKnob.style.transform = "translate(-50%, -50%)";
}

joystickZone.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  try {
    joystickZone.setPointerCapture(e.pointerId);
  } catch (err) {}
  joyActive = true;
  joyPointerId = e.pointerId;
  updateJoystickKnob(e.clientX, e.clientY);
});

joystickZone.addEventListener("pointermove", (e) => {
  if (!joyActive) return;
  if (joyPointerId !== null && e.pointerId !== joyPointerId) return;
  e.preventDefault();
  updateJoystickKnob(e.clientX, e.clientY);
});

window.addEventListener("pointermove", (e) => {
  if (cameraDragPointerId === e.pointerId) {
    const dx = e.clientX - cameraLastPointerX;
    const dy = e.clientY - cameraLastPointerY;
    cameraLastPointerX = e.clientX;
    cameraLastPointerY = e.clientY;
    cameraYaw -= dx * CAMERA_DRAG_SENSITIVITY;
    cameraPitch = Math.max(0.08, Math.min(0.72, cameraPitch + dy * CAMERA_DRAG_SENSITIVITY));
    e.preventDefault();
    return;
  }
  if (joyActive && (joyPointerId === null || e.pointerId === joyPointerId)) {
    updateJoystickKnob(e.clientX, e.clientY);
    return;
  }
  if ((creatorModeActive || peopleModeActive) && isDraggingCreator) {
    const dx = e.clientX - lastPointerX;
    lastPointerX = e.clientX;
    creatorSpinOffset += dx * 0.014;
  }
});

function handlePointerRelease(e) {
  if (joyActive && (joyPointerId === null || e.pointerId === joyPointerId)) {
    resetJoystick();
    if (multiplayerStarted) {
      syncMyState();
    }
  }
  if (cameraDragPointerId === e.pointerId) cameraDragPointerId = null;
  isDraggingCreator = false;
}

joystickZone.addEventListener("pointerup", handlePointerRelease);
joystickZone.addEventListener("pointercancel", handlePointerRelease);
window.addEventListener("pointerup", handlePointerRelease);
window.addEventListener("pointercancel", handlePointerRelease);

const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();

// Third-person orbit camera: drag on the RIGHT half of the screen to look around.
// The left half remains available for tap-to-walk and the virtual joystick.
let cameraYaw = 0;
let cameraPitch = 0.28;
const CAMERA_DISTANCE = 5.8;
const CAMERA_TARGET_HEIGHT = 1.18;
const CAMERA_MIN_DISTANCE = 1.65;
const CAMERA_COLLISION_PAD = 0.34;
let currentCameraDist = CAMERA_DISTANCE;

function resolveThirdPersonCameraDistance(ox, oy, oz, dx, dy, dz, maxDist) {
  const colliders = (worlds && worlds.cameraColliders) ? worlds.cameraColliders : null;
  if (!colliders || !colliders.length) return maxDist;
  const step = 0.22;
  const steps = Math.ceil(maxDist / step);
  for (let i = 1; i <= steps; i++) {
    const t = Math.min(maxDist, i * step);
    if (t < CAMERA_MIN_DISTANCE) continue;
    const px = ox + dx * t;
    const pz = oz + dz * t;
    const py = oy + dy * t;
    // Prevent camera from entering behind the Pulse Commons curved dome shell (z < -16.4 inside radius)
    if (myAvatar.room === "plaza" && pz < -23.2 && Math.abs(px) < 12) {
      return Math.max(CAMERA_MIN_DISTANCE, t - CAMERA_COLLISION_PAD);
    }
    // Check world ground collision
    const floorH = (worlds && typeof worlds.getGroundHeight === "function") ? worlds.getGroundHeight(px, pz) : 0;
    if (py < floorH + 0.36) {
      return Math.max(CAMERA_MIN_DISTANCE, t - step);
    }
    // Check solid obstacle primitives
    for (let j = 0; j < colliders.length; j++) {
      const ob = colliders[j];
      if (!ob) continue;
      if (ob.type === "circle") {
        const ddx = px - ob.x;
        const ddz = pz - ob.z;
        const r = ob.r + CAMERA_COLLISION_PAD;
        if (ddx * ddx + ddz * ddz < r * r) {
          // Only block camera for taller/solid structures (ignore low fire-pit benches when camera is high above them)
          if (py < 2.2 || ob.r >= 0.85) {
            return Math.max(CAMERA_MIN_DISTANCE, t - step);
          }
        }
      } else {
        const hw = ob.w * 0.5 + CAMERA_COLLISION_PAD;
        const hd = ob.d * 0.5 + CAMERA_COLLISION_PAD;
        if (Math.abs(px - ob.x) < hw && Math.abs(pz - ob.z) < hd) {
          // Always block walls/wings/speakers/pillars/stairs; allow looking cleanly over low benches if well above
          if (py < 2.8 || ob.w >= 1.8 || ob.d >= 1.8) {
            return Math.max(CAMERA_MIN_DISTANCE, t - step);
          }
        }
      }
    }
  }
  return maxDist;
}
let cameraDragPointerId = null;
let cameraLastPointerX = 0;
let cameraLastPointerY = 0;
const CAMERA_DRAG_SENSITIVITY = 0.006;

function isWorldVibeInteractiveTarget(target) {
  if (!target || !target.closest) return false;
  if (target.closest('button, input, textarea, select, a, #joystickZone, .creatorRightPanel, .mapPanel, .worldActionModal, .worldInteractionPrompt, .travelPanel')) {
    return true;
  }
  // The left half of the open character-creator modal is deliberately draggable.
  if ((creatorModeActive && target.closest('.modalBackdrop.open, .creatorLayout, .creatorLeftHint')) ||
      (peopleModeActive && target.closest('#peoplePreviewArea'))) {
    return false;
  }
  return !!target.closest('.modalBackdrop.open');
}

// Use window-level pointer capture so right-side camera look also works while
// the Home/Lobby overlay is visible above the canvas.
window.addEventListener("pointerdown", (e) => {
  if (isWorldVibeInteractiveTarget(e.target)) return;

  if (creatorModeActive || peopleModeActive) {
    if (e.target === canvas || e.target.closest?.(".creatorPreviewArea, .creatorLayout, .creatorLeftHint, .modalBackdrop.open, #peoplePreviewArea")) {
      isDraggingCreator = true;
      lastPointerX = e.clientX;
      e.preventDefault();
    }
    return;
  }

  const isHomeLookZone = !!(e.target && e.target.closest && e.target.closest("#cameraLookZone"));
  if (isHomeLookZone || e.clientX >= window.innerWidth * 0.62) {
    cameraDragPointerId = e.pointerId;
    cameraLastPointerX = e.clientX;
    cameraLastPointerY = e.clientY;
    try { (e.target.setPointerCapture ? e.target : canvas).setPointerCapture?.(e.pointerId); } catch (err) {}
    e.preventDefault();
    return;
  }

  // Tap-to-walk remains on the left half of the actual 3D canvas only.
  if (e.target !== canvas) return;
  const rect = canvas.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObject(worlds.walkPlane);
  if (hits.length > 0) {
    const pt = hits[0].point;
    const tapX = Math.max(-MAX_X, Math.min(MAX_X, pt.x));
    const tapZ = Math.max(-MAX_Z, Math.min(MAX_Z, pt.z));
    if (worlds.isWalkable(tapX, tapZ, WV_COLLISION_RADIUS)) {
      const route = typeof worlds.findWalkPath === "function"
        ? worlds.findWalkPath(myAvatar.x, myAvatar.z, tapX, tapZ, WV_COLLISION_RADIUS)
        : [];
      if (route && route.length) {
        autoWalkPath = route; autoWalkPathIndex = 0;
        myAvatar.moveSpeed = WV_WALK_SPEED;
        myAvatar.targetX = route[0].x; myAvatar.targetZ = route[0].z;
        worlds.targetRing.position.set(tapX, 0.09, tapZ);
        if (multiplayerStarted) syncMyState();
      } else {
        autoWalkPath = []; autoWalkPathIndex = 0;
        myAvatar.targetX = myAvatar.x; myAvatar.targetZ = myAvatar.z;
      }
    }
  }
}, true);

function releaseCameraDrag(e) {
  if (cameraDragPointerId === e.pointerId) cameraDragPointerId = null;
  if (isDraggingCreator && (creatorModeActive || peopleModeActive)) isDraggingCreator = false;
}
window.addEventListener("pointerup", releaseCameraDrag);
window.addEventListener("pointercancel", releaseCameraDrag);

window.addEventListener("resize", () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  if (creatorModeActive) {
    const entry = characterMeshes[myAvatar.id];
    if (entry) entry.creatorFramingKey = "";
    const preview = getCreatorPreviewRect();
    camera.aspect = preview.width / Math.max(1, preview.height);
  } else {
    camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
  }
  camera.updateProjectionMatrix();
});

// =========================================================================
// NAVIGATION: SHARED FIRST ARRIVAL, PRIVATE HOME, IN-WORLD INTERACTIONS
// =========================================================================
function normaliseDestination(room) {
  if (room === "pier") return "beach";
  if (room === "terrace") return "garden";
  return WORLD_DESTINATIONS.includes(room) ? room : "plaza";
}

function setWorldCameraToSpawn(spawn) {
  cameraYaw = 0;
  cameraPitch = 0.26;
  const horizontal = CAMERA_DISTANCE * Math.cos(cameraPitch);
  camera.position.set(
    spawn.x + Math.sin(cameraYaw) * horizontal,
    CAMERA_TARGET_HEIGHT + Math.sin(cameraPitch) * CAMERA_DISTANCE,
    spawn.z + Math.cos(cameraYaw) * horizontal
  );
  camera.lookAt(spawn.x, CAMERA_TARGET_HEIGHT, spawn.z);
}

function sharedArrivalSpawn() {
  const base = worlds.spawnPoints.plaza;
  // Keep every newcomer in the same shared arrival court while spreading
  // avatars slightly so they do not all spawn on the exact same point.
  let hash = 0;
  for (const ch of String(myAvatar.id || "player")) hash = ((hash * 31) + ch.charCodeAt(0)) >>> 0;
  const angle = (hash % 360) * Math.PI / 180;
  const radius = 0.45 + ((hash >>> 8) % 100) / 100 * 1.05;
  return { x: base.x + Math.cos(angle) * radius, z: base.z + Math.sin(angle) * radius };
}

const FIRST_PLAY_HINT_KEY = "worldvibe_first_play_hint_v1";
let firstPlayHintTimer = null;
function showFirstPlayHint() {
  const hint = document.getElementById("firstPlayHint");
  if (!hint) return;
  let alreadySeen = false;
  try { alreadySeen = localStorage.getItem(FIRST_PLAY_HINT_KEY) === "1"; } catch (e) {}
  if (alreadySeen) return;
  hint.classList.add("visible");
  try { localStorage.setItem(FIRST_PLAY_HINT_KEY, "1"); } catch (e) {}
  const dismiss = () => {
    hint.classList.remove("visible");
    if (firstPlayHintTimer) clearTimeout(firstPlayHintTimer);
    firstPlayHintTimer = null;
  };
  const closeButton = document.getElementById("dismissFirstPlayHint");
  if (closeButton) closeButton.onclick = dismiss;
  if (firstPlayHintTimer) clearTimeout(firstPlayHintTimer);
  firstPlayHintTimer = setTimeout(dismiss, 9000);
}

function finishSceneEntry(roomId, spawn, welcomeText) {
  resetJoystick();
  autoWalkPath = []; autoWalkPathIndex = 0;
  myAvatar.isSleeping = false;
  myAvatar.isSitting = false;
  document.body.classList.remove("sleeping");
  myAvatar.room = roomId;
  myAvatar.x = myAvatar.targetX = spawn.x;
  myAvatar.z = myAvatar.targetZ = spawn.z;
  worlds.targetRing.position.set(spawn.x, 0.095, spawn.z);
  mapModal.classList.remove("open");
  mapModal.setAttribute("aria-hidden", "true");
  document.getElementById("wardrobeModal").classList.remove("open");
  document.getElementById("sleepModal").classList.remove("open");
  const setup = document.getElementById("setupScreen");
  if (setup) setup.style.display = "none";
  document.body.classList.remove("in-lobby");
  setWorldCameraToSpawn(spawn);
  startMultiplayer();
  updateOnlineCount();
  chatBox.innerHTML = "";
  if (welcomeText) addChatMessage("WorldVibe", welcomeText);
  syncMyState();
  if (roomId === "plaza") {
    if (typeof wvGfxProfile !== "undefined" && worlds && typeof worlds.setPlazaQuality === "function") worlds.setPlazaQuality(wvGfxProfile);
    showFirstPlayHint();
  }
}

function goToDestination(targetRoom) {
  const roomId = normaliseDestination(targetRoom);
  const spawn = worlds.loadDestination(roomId);
  finishSceneEntry(roomId, spawn, `Arrived at ${PLACE_LABELS[roomId] || "your destination"}`);
}

function enterWorld() {
  const spawn = sharedArrivalSpawn();
  worlds.loadDestination("plaza");
  finishSceneEntry("plaza", spawn, "Welcome to Pulse Commons. Your WorldVibe journey starts here.");
}

function enterPrivateHome() {
  const spawn = worlds.loadDestination("homeInterior");
  finishSceneEntry("homeInterior", spawn, "Welcome home. Your bedroom and wardrobe are inside.");
}

function exitPrivateHome() {
  const spawn = worlds.loadDestination("home");
  // Place the player just outside the front door rather than back at the gate.
  spawn.x = 0;
  spawn.z = 6.7;
  finishSceneEntry("home", spawn, "You are back in your home garden.");
}

const DIRECTORY_DESTINATIONS = {
  home: { title: "Willowglass Estate", type: "YOUR PRIVATE ESTATE · ONLY YOU", description: "A peaceful private home with a warm interior, garden paths, pool terrace and a bedroom you can make your own.", tags: ["⌂ Private home", "🌿 Garden", "✦ Personal space"] },
  solara: { title: "Solara Bay", type: "FLAGSHIP ISLAND · SHARED WORLD", description: "Follow winding coastal trails through hidden coves, a natural spring, shaded groves and small gathering places around the island.", tags: ["🌊 Island", "🌴 Coastal trails", "◉ Social"] },
  plaza: { title: "Pulse Commons", type: "FOREST GATHERING GROVE · SHARED WORLD", description: "Meet friends beneath the heartwood canopy, explore the lagoon paths and gather around the timber pavilion and clear spring.", tags: ["🌳 Forest", "💧 Lagoon", "◉ Meet friends"] },
  beach: { title: "Tideglass Beach", type: "COASTAL ESCAPE · SHARED WORLD", description: "A sunlit turquoise cove with palms, smooth rocks, soft sand, a boardwalk and quiet beach-club corners.", tags: ["🏖 Beach", "🌊 Ocean", "✦ Relax"] },
  market: { title: "Emberline Market", type: "WOODLAND MARKET · SHARED WORLD", description: "A lantern-lit clearing by the stream, with handmade stalls, warm firelight, outdoor tables and music corners.", tags: ["🏮 Night market", "🍃 Woodland", "◉ Social"] },
  garden: { title: "Canopy Retreat", type: "BOTANICAL SANCTUARY · SHARED WORLD", description: "Wander through layered tropical greenery, quiet water features, stone paths and a pavilion tucked into the garden.", tags: ["🌺 Botanical", "💧 Water", "✦ Quiet escape"] },
  ridge: { title: "Cloudline Observatory", type: "HIGHLAND LOOKOUT · SHARED WORLD", description: "A winding mountain trail leads past wind-shaped pines and rocky ledges to an open viewing deck beneath the stars.", tags: ["⛰ Highlands", "🌲 Forest trail", "✦ Scenic view"] }
};
let selectedDirectoryRoom = "plaza";
function selectDirectoryDestination(targetRoom) {
  const roomId = targetRoom === "homeInterior" ? "home" : (DIRECTORY_DESTINATIONS[targetRoom] ? targetRoom : "plaza");
  selectedDirectoryRoom = roomId;
  const data = DIRECTORY_DESTINATIONS[roomId];
  const setText = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = value; };
  setText("atlasSelectionName", data.title);
  setText("atlasSelectionType", data.type);
  setText("atlasSelectionDescription", data.description);
  setText("atlasSelectionTagOne", data.tags[0]);
  setText("atlasSelectionTagTwo", data.tags[1]);
  setText("atlasSelectionTagThree", data.tags[2]);
  const travel = document.getElementById("travelToSelectedBtn");
  if (travel) travel.innerHTML = `${roomId === "home" ? "RETURN HOME" : "EXPLORE PLACE"} <b>↗</b>`;
  document.querySelectorAll(".destinationCard[data-room], .atlasPin[data-room]").forEach((button) => {
    const active = button.dataset.room === roomId;
    button.classList.toggle("selected", active);
    button.setAttribute("aria-pressed", active ? "true" : "false");
  });
}

function openDestinationDirectory() {
  const current = document.getElementById("directoryCurrentName");
  if (current) current.textContent = (PLACE_LABELS[myAvatar.room] || "Pulse Commons").replace(/^[^ ]+ /, "");
  const mode = document.getElementById("directoryCurrentMode");
  if (mode) mode.textContent = isPrivateHomeRoom(myAvatar.room) ? "PRIVATE HOME · ONLY YOU" : "SHARED WORLD";
  // Reopen on All places and preselect where the player is standing.
  document.querySelectorAll(".directoryFilter[data-filter]").forEach((button) => {
    const active = button.dataset.filter === "all";
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", active ? "true" : "false");
  });
  document.querySelectorAll(".destinationCard[data-room], .atlasPin[data-room]").forEach((item) => { item.hidden = false; });
  document.querySelectorAll(".directorySection").forEach((section) => { section.hidden = false; });
  selectDirectoryDestination(myAvatar.room);
  mapModal.classList.add("open");
  mapModal.setAttribute("aria-hidden", "false");
}

// Category filters stay synchronized across the map pins and destination cards.
document.querySelectorAll(".directoryFilter[data-filter]").forEach((filterButton) => {
  filterButton.addEventListener("click", () => {
    const category = filterButton.dataset.filter || "all";
    document.querySelectorAll(".directoryFilter[data-filter]").forEach((button) => {
      const active = button === filterButton;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", active ? "true" : "false");
    });
    document.querySelectorAll(".destinationCard[data-category], .atlasPin[data-category]").forEach((item) => {
      item.hidden = category !== "all" && item.dataset.category !== category;
    });
    const homeSection = document.querySelector('[data-section="home"]');
    const publicSection = document.querySelector('[data-section="public"]');
    if (homeSection) homeSection.hidden = category !== "all" && category !== "home";
    if (publicSection) publicSection.hidden = category === "home";
    const selectedVisible = document.querySelector(`.destinationCard[data-room="${selectedDirectoryRoom}"]:not([hidden])`);
    if (!selectedVisible) {
      const firstVisible = document.querySelector('.destinationCard[data-room]:not([hidden])');
      if (firstVisible) selectDirectoryDestination(firstVisible.dataset.room);
    }
  });
});

document.querySelectorAll(".destBtn[data-room]").forEach((button) => {
  button.addEventListener("click", () => selectDirectoryDestination(button.dataset.room));
});
const travelSelectedButton = document.getElementById("travelToSelectedBtn");
if (travelSelectedButton) travelSelectedButton.addEventListener("click", () => goToDestination(selectedDirectoryRoom));

document.getElementById("hudHomeBtn").onclick = () => goToDestination("home");
document.getElementById("openMapBtn").onclick = openDestinationDirectory;
document.getElementById("closeMapBtn").onclick = () => {
  mapModal.classList.remove("open");
  mapModal.setAttribute("aria-hidden", "true");
};
mapModal.addEventListener("click", (e) => {
  if (e.target === mapModal) {
    mapModal.classList.remove("open");
    mapModal.setAttribute("aria-hidden", "true");
  }
});

const interactionPrompt = document.getElementById("interactionPrompt");
const interactionLabel = document.getElementById("interactionLabel");
let nearbyInteractionId = "";
let lastNearbyInteractionCheck = 0;

function hideInteractionPrompt() {
  nearbyInteractionId = "";
  interactionPrompt.hidden = true;
}

function updateNearbyInteraction(time) {
  if (time - lastNearbyInteractionCheck < 100) return;
  lastNearbyInteractionCheck = time;
  if (!multiplayerStarted || creatorModeActive || myAvatar.isSleeping || mapModal.classList.contains("open") ||
      document.getElementById("wardrobeModal").classList.contains("open") ||
      document.getElementById("sleepModal").classList.contains("open")) {
    hideInteractionPrompt();
    return;
  }
  if (myAvatar.isSitting) {
    nearbyInteractionId = "standUp";
    interactionLabel.textContent = "STAND UP";
    interactionPrompt.hidden = false;
    return;
  }
  const interactions = worlds.interactions || [];
  let nearest = null;
  let best = Infinity;
  for (const item of interactions) {
    const distance = Math.hypot(myAvatar.x - item.x, myAvatar.z - item.z);
    if (distance <= item.radius && distance < best) { nearest = item; best = distance; }
  }
  if (!nearest) { hideInteractionPrompt(); return; }
  nearbyInteractionId = nearest.id;
  interactionLabel.textContent = nearest.label;
  interactionPrompt.hidden = false;
}

function openWardrobe() {
  const modal = document.getElementById("wardrobeModal");
  const host = document.getElementById("wardrobeOptions");
  host.innerHTML = "";
  CLOTHES_OPTIONS.forEach((item) => {
    const colors = getClothesColors(item, myAvatar.bodyType);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "wardrobeChoice" + (item.id === (myAvatar.outfitId || "base") ? " active" : "");
    button.innerHTML = `<span class="wardrobeChoiceSwatches"><i style="background:${colors.top}"></i><i style="background:${colors.bottom}"></i></span><strong>${myAvatar.bodyType === "B" ? item.femaleLabel : item.maleLabel}</strong>`;
    button.addEventListener("click", () => {
      const selected = getClothesColors(item, myAvatar.bodyType);
      myAvatar.outfitId = item.id;
      myAvatar.outfit = selected.top;
      myAvatar.bottomColor = selected.bottom;
      myAvatar.clothStyle = "sportswear";
      saveAccountToStorage();
      syncCreatorUI(myAvatar);
      refreshCharacterPreview();
      syncMyState();
      host.querySelectorAll(".wardrobeChoice").forEach((entry) => entry.classList.toggle("active", entry === button));
    });
    host.appendChild(button);
  });
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  hideInteractionPrompt();
}

function closeWardrobe() {
  const modal = document.getElementById("wardrobeModal");
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
}

document.getElementById("closeWardrobeBtn").onclick = closeWardrobe;
document.getElementById("wardrobeModal").addEventListener("click", (e) => { if (e.target.id === "wardrobeModal") closeWardrobe(); });

let activeSeat = null;

function beginSitting(seat) {
  resetJoystick();
  autoWalkPath = []; autoWalkPathIndex = 0;
  myAvatar.isSleeping = false;
  myAvatar.isSitting = true;
  const isCustomSeat = !!(seat && typeof seat.seatX === "number" && typeof seat.seatZ === "number");
  activeSeat = isCustomSeat ? seat : {
    id: "sitLounge",
    seatX: 10.6, seatZ: 2.55, seatY: -0.12,
    facingYaw: 0, standX: 10.6, standZ: 3.55
  };
  myAvatar.seatId = activeSeat.id || "sitLounge";
  myAvatar.seatY = typeof activeSeat.seatY === "number" ? activeSeat.seatY : -0.12;
  myAvatar.x = myAvatar.targetX = activeSeat.seatX;
  myAvatar.z = myAvatar.targetZ = activeSeat.seatZ;
  myAvatar.yaw = typeof activeSeat.facingYaw === "number" ? activeSeat.facingYaw : 0;
  myAvatar.moveSpeed = 0;
  const entry = characterMeshes[myAvatar.id];
  if (entry && entry.bodyPivot) entry.bodyPivot.rotation.y = myAvatar.yaw;
  if (worlds.targetRing) worlds.targetRing.position.set(myAvatar.x, 0.095, myAvatar.z);
  syncMyState();
}

function standFromChair() {
  const standX = activeSeat && typeof activeSeat.standX === "number" ? activeSeat.standX : 10.6;
  const standZ = activeSeat && typeof activeSeat.standZ === "number" ? activeSeat.standZ : 3.55;
  const exitYaw = activeSeat && typeof activeSeat.exitYaw === "number" ? activeSeat.exitYaw : 0;
  myAvatar.isSitting = false;
  myAvatar.seatId = "";
  myAvatar.yaw = exitYaw;
  activeSeat = null;
  myAvatar.x = myAvatar.targetX = standX;
  myAvatar.z = myAvatar.targetZ = standZ;
  myAvatar.moveSpeed = 0;
  const entry = characterMeshes[myAvatar.id];
  if (entry && entry.bodyPivot) entry.bodyPivot.rotation.y = exitYaw;
  if (worlds.targetRing) worlds.targetRing.position.set(myAvatar.x, 0.095, myAvatar.z);
  syncMyState();
}

function beginRest() {
  resetJoystick();
  autoWalkPath = []; autoWalkPathIndex = 0;
  // The avatar lies down on the bed. No blocking message or dialogue is shown;
  // a small in-world wake control remains available in the corner.
  myAvatar.x = myAvatar.targetX = 8.1;
  myAvatar.z = myAvatar.targetZ = -6.0;
  myAvatar.moveSpeed = 0;
  myAvatar.isSleeping = true;
  myAvatar.isSitting = false;
  myAvatar.wakeTargetPending = false;
  myAvatar.bubble = "";
  myAvatar.bubbleTime = 0;
  myAvatar.emote = "";
  myAvatar.emoteTime = 0;
  document.body.classList.add("sleeping");
  const modal = document.getElementById("sleepModal");
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  hideInteractionPrompt();
  syncMyState();
}

function wakeFromRest() {
  // Keep the avatar on the mattress while the upper body rises. Once the
  // sleep blend reaches standing, place the player on the floor beside the bed.
  myAvatar.isSleeping = false;
  myAvatar.isSitting = false;
  myAvatar.wakeTargetPending = true;
  myAvatar.moveSpeed = 0;
  document.body.classList.remove("sleeping");
  const modal = document.getElementById("sleepModal");
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  syncMyState();
}

document.getElementById("wakeUpBtn").onclick = wakeFromRest;

document.getElementById("interactBtn").onclick = () => {
  const action = nearbyInteractionId;
  hideInteractionPrompt();
  if (action === "enterHome") enterPrivateHome();
  else if (action === "exitHome") exitPrivateHome();
  else if (action === "wardrobe") openWardrobe();
  else if (action === "sleep") beginRest();
  else if (action === "sitLounge") beginSitting(null);
  else if (action === "standUp") standFromChair();
  else if (action && action.startsWith("pc_")) {
    const seatObj = (worlds.interactions || []).find((item) => item.id === action && item.type === "seat");
    if (seatObj) beginSitting(seatObj);
  }
  else if (action === "travel") openDestinationDirectory();
};

const worldKeysDown = new Set();
window.addEventListener("keydown", (event) => {
  const movementKey = ["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(event.key.toLowerCase());
  if (movementKey && !creatorModeActive && !peopleModeActive && !isWorldVibeInteractiveTarget(event.target)) {
    worldKeysDown.add(event.key.toLowerCase()); event.preventDefault();
  }
  if ((event.key === "e" || event.key === "E") && nearbyInteractionId && !event.repeat) {
    document.getElementById("interactBtn").click();
  }
  if (event.key === "Escape") {
    if (peopleModeActive) closePeoplePage();
    if (mapModal.classList.contains("open")) {
      mapModal.classList.remove("open");
      mapModal.setAttribute("aria-hidden", "true");
    }
    if (document.getElementById("wardrobeModal").classList.contains("open")) closeWardrobe();
    if (document.getElementById("sleepModal").classList.contains("open")) wakeFromRest();
  }
});
window.addEventListener("keyup", (event) => worldKeysDown.delete(event.key.toLowerCase()));
window.addEventListener("blur", () => worldKeysDown.clear());

// =========================================================================
// CHAT & EMOTES
// =========================================================================
function sendChat() {
  const input = document.getElementById("chatInput");
  const text = input.value.trim();
  if (!text) return;

  input.value = "";

  if (multiplayerEnabled && multiplayerStarted && auth && auth.currentUser) {
    db.ref("chat").push({
      senderId: myAvatar.id,
      senderUid: auth.currentUser.uid,
      name: myAvatar.name,
      room: myAvatar.room,
      worldId: getAvatarWorldChannel(myAvatar),
      district: getAvatarWorldChannel(myAvatar),
      text: text,
      ts: Date.now()
    }).catch((error) => {
      console.warn("WorldVibe: Chat send failed.", error);
      addChatMessage(myAvatar.name, text);
      myAvatar.bubble = text;
      myAvatar.bubbleTime = Date.now() + 5000;
    });
  } else {
    addChatMessage(myAvatar.name, text);
    myAvatar.bubble = text;
    myAvatar.bubbleTime = Date.now() + 5000;
  }
}

document.getElementById("sendBtn").onclick = sendChat;
document.getElementById("chatInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") sendChat();
});

const emoteMenu = document.getElementById("emoteMenu");
const emoteToggleBtn = document.getElementById("emoteToggle");
if (emoteToggleBtn) {
  emoteToggleBtn.onclick = (e) => {
    e.stopPropagation();
    const open = emoteMenu.classList.toggle("show");
    emoteToggleBtn.setAttribute("aria-expanded", open ? "true" : "false");
  };
}
document.addEventListener("pointerdown", (e) => {
  if (!emoteMenu.classList.contains("show")) return;
  if (e.target.closest("#emoteMenu") || e.target.closest("#emoteToggle")) return;
  emoteMenu.classList.remove("show");
  if (emoteToggleBtn) emoteToggleBtn.setAttribute("aria-expanded", "false");
});
document.querySelectorAll(".emoteItem").forEach((btn) => {
  btn.onclick = () => {
    myAvatar.emote = btn.dataset.emote;
    myAvatar.emoteTime = Date.now() + 4000;
    emoteMenu.classList.remove("show");
    syncMyState();
  };
});

// =========================================================================
// ADAPTIVE GRAPHICS QUALITY (LOW / BALANCED / HIGH) & DEV FPS OVERLAY
// =========================================================================
const WV_GFX_STORAGE_KEY = "worldvibe_gfx_profile_v1";
const WV_GRAPHICS_PROFILES = {
  LOW:      { pixelCap: 1.0,  shadows: false, shadowSize: 512,  far: 150 },
  BALANCED: { pixelCap: 1.25, shadows: true,  shadowSize: 1024, far: 175 },
  HIGH:     { pixelCap: 1.85, shadows: true,  shadowSize: 2048, far: 190 }
};
const WV_GFX_ORDER = ["LOW", "BALANCED", "HIGH"];
let wvGfxMode = "AUTO";
try {
  const savedGfx = localStorage.getItem(WV_GFX_STORAGE_KEY);
  if (savedGfx === "LOW" || savedGfx === "BALANCED" || savedGfx === "HIGH" || savedGfx === "AUTO") wvGfxMode = savedGfx;
} catch (e) {}

let wvGfxProfile = (wvGfxMode !== "AUTO")
  ? wvGfxMode
  : (worldVibeMobile ? (worldVibeMemory >= 6 ? "HIGH" : "BALANCED") : "HIGH");

function applyGraphicsProfile(profile, isManual) {
  const next = WV_GRAPHICS_PROFILES[profile] ? profile : "BALANCED";
  wvGfxProfile = next;
  const cfg = WV_GRAPHICS_PROFILES[next];
  const dpr = Math.min(window.devicePixelRatio || 1, cfg.pixelCap);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = cfg.shadows;
  dirLight.castShadow = cfg.shadows;
  if (cfg.shadows && dirLight.shadow && dirLight.shadow.mapSize.width !== cfg.shadowSize) {
    dirLight.shadow.mapSize.set(cfg.shadowSize, cfg.shadowSize);
    if (dirLight.shadow.map) { dirLight.shadow.map.dispose(); dirLight.shadow.map = null; }
  }
  camera.far = cfg.far;
  camera.updateProjectionMatrix();
  if (worlds && typeof worlds.setPlazaQuality === "function") worlds.setPlazaQuality(next);
  syncDevProfileButtons();
  if (isManual) console.info("WorldVibe graphics profile set to", next);
}

const wvDevOverlayEl = document.getElementById("wvDevOverlay");
const wvDevMetricsEl = document.getElementById("wvDevMetrics");
const wvDevProfilesEl = document.getElementById("wvDevProfiles");
let wvDevOverlayEnabled = false;
try {
  if (/[?&]dev=1\b/.test(window.location.search)) wvDevOverlayEnabled = true;
} catch (e) {}

function syncDevProfileButtons() {
  if (!wvDevProfilesEl) return;
  wvDevProfilesEl.querySelectorAll("button[data-gfx]").forEach((btn) => {
    const val = btn.dataset.gfx;
    btn.classList.toggle("active", val === (wvGfxMode === "AUTO" ? "AUTO" : wvGfxProfile));
  });
}

function setDevOverlayVisible(visible) {
  wvDevOverlayEnabled = !!visible;
  if (wvDevOverlayEl) wvDevOverlayEl.hidden = !wvDevOverlayEnabled;
  syncDevProfileButtons();
}

if (document.getElementById("wvDevClose")) {
  document.getElementById("wvDevClose").onclick = () => setDevOverlayVisible(false);
}
if (wvDevProfilesEl) {
  wvDevProfilesEl.querySelectorAll("button[data-gfx]").forEach((btn) => {
    btn.onclick = () => {
      const val = btn.dataset.gfx;
      wvGfxMode = val;
      try { localStorage.setItem(WV_GFX_STORAGE_KEY, val); } catch (e) {}
      if (val === "AUTO") {
        applyGraphicsProfile(worldVibeMobile ? (worldVibeMemory >= 6 ? "HIGH" : "BALANCED") : "HIGH", true);
      } else {
        applyGraphicsProfile(val, true);
      }
      syncDevProfileButtons();
    };
  });
}
window.addEventListener("keydown", (event) => {
  if (event.key === "F3") {
    event.preventDefault();
    setDevOverlayVisible(!wvDevOverlayEnabled);
  }
});
window.WorldVibeDev = {
  toggleOverlay: () => setDevOverlayVisible(!wvDevOverlayEnabled),
  setProfile: (p) => {
    if (WV_GRAPHICS_PROFILES[p]) { wvGfxMode = p; applyGraphicsProfile(p, true); }
    else if (p === "AUTO") { wvGfxMode = "AUTO"; applyGraphicsProfile("BALANCED", true); }
  },
  getStats: () => ({ ...wvPerfSnapshot, profile: wvGfxProfile, mode: wvGfxMode })
};

// Apply initial profile (defaults to BALANCED on Galaxy A05-class Android)
applyGraphicsProfile(wvGfxProfile, false);
setDevOverlayVisible(wvDevOverlayEnabled);

// Rolling performance window & sustained auto-scaling (no frame-by-frame thrashing)
const wvFrameSamples = [];
const WV_PERF_MAX_SAMPLES = 90;
let wvPerfLastOverlayUpdate = 0;
let wvPerfLastAutoSwitch = 0;
const wvBootPerfTime = performance.now();
let wvPerfSnapshot = { fps: 0, avgFps: 0, minFps: 0, frameMs: 0, calls: 0, triangles: 0, avatars: 0, memoryMB: null };

function updatePerfMonitor(time, dtSeconds) {
  const ms = dtSeconds * 1000;
  if (ms > 0 && ms < 5000) {
    wvFrameSamples.push(ms);
    if (wvFrameSamples.length > WV_PERF_MAX_SAMPLES) wvFrameSamples.shift();
  }
  if (time - wvPerfLastOverlayUpdate < 500) return;
  wvPerfLastOverlayUpdate = time;
  if (!wvFrameSamples.length) return;

  let sum = 0, maxMs = 0;
  for (let i = 0; i < wvFrameSamples.length; i++) {
    sum += wvFrameSamples[i];
    if (wvFrameSamples[i] > maxMs) maxMs = wvFrameSamples[i];
  }
  const avgMs = sum / wvFrameSamples.length;
  const avgFps = avgMs > 0 ? 1000 / avgMs : 0;
  const minFps = maxMs > 0 ? 1000 / maxMs : 0;
  const curFps = ms > 0 ? 1000 / ms : 0;
  const info = renderer && renderer.info ? renderer.info.render : { calls: 0, triangles: 0 };
  let visibleAvatars = 0;
  for (const id in characterMeshes) {
    if (characterMeshes[id] && characterMeshes[id].root && characterMeshes[id].root.visible) visibleAvatars++;
  }
  const memMB = (window.performance && performance.memory && performance.memory.usedJSHeapSize)
    ? (performance.memory.usedJSHeapSize / (1024 * 1024))
    : null;

  wvPerfSnapshot = {
    fps: Math.round(curFps),
    avgFps: Math.round(avgFps),
    minFps: Math.round(minFps),
    frameMs: Number(avgMs.toFixed(1)),
    calls: info.calls || 0,
    triangles: info.triangles || 0,
    avatars: visibleAvatars,
    memoryMB: memMB !== null ? Number(memMB.toFixed(1)) : null
  };

  // Auto-adjust only in AUTO mode, after 4s grace, with 15s cooldown & >=45 samples
  if (wvGfxMode === "AUTO" && wvFrameSamples.length >= 45 &&
      (performance.now() - wvBootPerfTime > 4000) &&
      (time - wvPerfLastAutoSwitch > 15000)) {
    const idx = WV_GFX_ORDER.indexOf(wvGfxProfile);
    if (avgFps < 22 && idx > 0) {
      wvPerfLastAutoSwitch = time;
      applyGraphicsProfile(WV_GFX_ORDER[idx - 1], false);
    } else if (avgFps > 48 && idx < WV_GFX_ORDER.length - 1) {
      wvPerfLastAutoSwitch = time;
      applyGraphicsProfile(WV_GFX_ORDER[idx + 1], false);
    }
  }

  if (wvDevOverlayEnabled && wvDevMetricsEl) {
    const memText = wvPerfSnapshot.memoryMB !== null ? wvPerfSnapshot.memoryMB + " MB" : "n/a";
    wvDevMetricsEl.innerHTML =
      "<span>FPS (cur/avg/min)</span><b>" + wvPerfSnapshot.fps + " / " + wvPerfSnapshot.avgFps + " / " + wvPerfSnapshot.minFps + "</b>" +
      "<span>Frame time</span><b>" + wvPerfSnapshot.frameMs + " ms</b>" +
      "<span>Draw calls</span><b>" + wvPerfSnapshot.calls + "</b>" +
      "<span>Triangles</span><b>" + wvPerfSnapshot.triangles + "</b>" +
      "<span>Active avatars</span><b>" + wvPerfSnapshot.avatars + "</b>" +
      "<span>JS Heap</span><b>" + memText + "</b>" +
      "<span>Profile</span><b>" + wvGfxProfile + (wvGfxMode === "AUTO" ? " (A)" : "") + "</b>";
  }
}

// =========================================================================
// MAIN LOOP
// =========================================================================
let lastSyncTime = 0;
let lastFrameTime = null;
let autoWalkPath = [];
let autoWalkPathIndex = 0;

function loop(time) {
  const rawDt = lastFrameTime !== null
    ? Math.max(0.001, (time - lastFrameTime) / 1000)
    : 0.016;
  const dt = Math.min(0.05, rawDt);
  lastFrameTime = time;
  const frameScale = dt * 60;

  if (worlds && worlds.targetRing) {
    const pulseScale = 1 + 0.08 * Math.sin(time * 0.007);
    worlds.targetRing.scale.set(pulseScale, 1, pulseScale);
  }

  if (creatorModeActive || peopleModeActive) {
    const previewPlayer = creatorModeActive ? myAvatar : (peopleSelectedId === myAvatar.id ? myAvatar : players[peopleSelectedId]);
    const hero = previewPlayer ? (characterMeshes[previewPlayer.id] || (characterMeshes[previewPlayer.id] = createCharacterMesh(previewPlayer, scene))) : getMyMeshEntry();
    Object.entries(characterMeshes).forEach(([id, entry]) => { if (entry && entry.root) entry.root.visible = id === previewPlayer.id; });
    hero.root.visible = true;
    hero.root.position.set(0, 0.025, 0.12);
    hero.bodyPivot.rotation.y = creatorSpinOffset;
    hero.currentAvatar = previewPlayer;
    if (hero.nameSprite) hero.nameSprite.visible = false;
    if (hero.bubbleSprite) hero.bubbleSprite.visible = false;
    updateCharacterVisual(hero, previewPlayer, time, 0, dt);
    if (hero.nameSprite) hero.nameSprite.visible = false;
    if (hero.bubbleSprite) hero.bubbleSprite.visible = false;

    const previewRect = getCreatorPreviewRect();
    const previewAspect = previewRect.width / Math.max(1, previewRect.height);
    const frameKey = hero.activeGlb ? `${hero.activeGlb.uuid}|${Math.round(previewAspect * 1000)}|${Math.round(previewRect.width)}x${Math.round(previewRect.height)}` : "";
    if (hero.activeGlb && hero.creatorFramingKey !== frameKey) {
      if (frameCreatorAvatar(hero)) {
        const loadingId = creatorModeActive
          ? (document.getElementById("accountModal").classList.contains("open") ? "creatorPreviewLoadingAcc" : "creatorPreviewLoadingProfile")
          : "peoplePreviewLoading";
        const loading = document.getElementById(loadingId);
        if (loading) loading.style.display = "none";
      }
    }
    renderCreatorPreviewViewport();
    requestAnimationFrame(loop);
    return;
  }

  rimLight.intensity = 0.72;

  worlds.update(time, dt);

  let inputX = joyVecX;
  let inputY = joyVecY;
  const keyX = (worldKeysDown.has("d") || worldKeysDown.has("arrowright") ? 1 : 0) - (worldKeysDown.has("a") || worldKeysDown.has("arrowleft") ? 1 : 0);
  const keyY = (worldKeysDown.has("s") || worldKeysDown.has("arrowdown") ? 1 : 0) - (worldKeysDown.has("w") || worldKeysDown.has("arrowup") ? 1 : 0);
  if (Math.hypot(keyX, keyY) > 0) { inputX = keyX; inputY = keyY; }
  let joyMag = Math.min(1, Math.hypot(inputX, inputY));
  if (myAvatar.isSitting && joyMag > 0.1) standFromChair();
  if (joyMag < 0.1 && autoWalkPath.length && !myAvatar.isSleeping && !myAvatar.wakeTargetPending) {
    while (autoWalkPathIndex < autoWalkPath.length && Math.hypot(autoWalkPath[autoWalkPathIndex].x - myAvatar.x, autoWalkPath[autoWalkPathIndex].z - myAvatar.z) < 0.42) autoWalkPathIndex++;
    if (autoWalkPathIndex >= autoWalkPath.length) {
      autoWalkPath = []; autoWalkPathIndex = 0;
    } else {
      const waypoint = autoWalkPath[autoWalkPathIndex];
      myAvatar.targetX = waypoint.x; myAvatar.targetZ = waypoint.z; myAvatar.moveSpeed = WV_WALK_SPEED;
    }
  }
  if (joyMag > 0.1 && !myAvatar.isSleeping && !myAvatar.wakeTargetPending) {
    if (autoWalkPath.length) {
      autoWalkPath = []; autoWalkPathIndex = 0;
      myAvatar.targetX = myAvatar.x; myAvatar.targetZ = myAvatar.z;
    }
    // The same physical speed drives the target and the avatar chase, so gait
    // cadence now matches actual travel speed instead of sprinting to a slow target.
    const moveSpeed = getJoystickMoveSpeed(joyMag);
    myAvatar.moveSpeed = moveSpeed;
    const stepDistance = moveSpeed * dt;
    inputX = inputX / Math.max(0.0001, joyMag);
    inputY = inputY / Math.max(0.0001, joyMag);
    const cosYaw = Math.cos(cameraYaw);
    const sinYaw = Math.sin(cameraYaw);
    const moveX = inputX * cosYaw + inputY * sinYaw;
    const moveZ = -inputX * sinYaw + inputY * cosYaw;
    const nextX = Math.max(-MAX_X, Math.min(MAX_X, myAvatar.targetX + moveX * stepDistance));
    const nextZ = Math.max(-MAX_Z, Math.min(MAX_Z, myAvatar.targetZ + moveZ * stepDistance));
    const safeTarget = worlds.resolveWalkPosition(myAvatar.targetX, myAvatar.targetZ, nextX, nextZ, WV_COLLISION_RADIUS);
    if (safeTarget) {
      myAvatar.targetX = safeTarget.x;
      myAvatar.targetZ = safeTarget.z;
      worlds.targetRing.position.set(safeTarget.x, 0.09, safeTarget.z);
    }
  }

  const all = [myAvatar, ...Object.values(players)];
  const activeIds = new Set(all.map((p) => p.id));

  for (let id in characterMeshes) {
    if (!activeIds.has(id)) {
      scene.remove(characterMeshes[id].root);
      delete characterMeshes[id];
    }
  }

  for (let p of all) {
    const dx = p.targetX - p.x;
    const dz = p.targetZ - p.z;
    const dist = Math.hypot(dx, dz);
    let movedDistance = 0;

    if (dist > 0.001 && !p.isSleeping && !p.isSitting && !(p.id === myAvatar.id && myAvatar.wakeTargetPending)) {
      const requestedSpeed = Math.max(0.28, Math.min(WV_RUN_SPEED, Number(p.moveSpeed) || WV_WALK_SPEED));
      const wantedStep = Math.min(dist, requestedSpeed * dt);
      const nextX = p.x + (dx / dist) * wantedStep;
      const nextZ = p.z + (dz / dist) * wantedStep;
      const safeStep = worlds.resolveWalkPosition(p.x, p.z, nextX, nextZ, WV_COLLISION_RADIUS);
      if (safeStep) {
        movedDistance = Math.hypot(safeStep.x - p.x, safeStep.z - p.z);
        p.x = safeStep.x;
        p.z = safeStep.z;
      } else {
        // Collision is authoritative for local and remote avatars. The server
        // target is discarded at solid geometry instead of letting characters
        // visually pass through furniture, trunks, walls or market stalls.
        p.targetX = p.x;
        p.targetZ = p.z;
      }
    }
    const isMoving = movedDistance > 0.0001;

    const visibleInRoom = p.id === myAvatar.id || getPlayerWorldId(p) === myAvatar.room;
    let entry = characterMeshes[p.id];
    if (!entry) {
      entry = createCharacterMesh(p, scene);
      characterMeshes[p.id] = entry;
    }

    entry.root.visible = visibleInRoom;
    if (visibleInRoom) {
      const targetGroundY = (worlds && typeof worlds.getGroundHeight === "function") ? worlds.getGroundHeight(p.x, p.z) : 0;
      const curY = entry.root.position.y || 0;
      const nextY = curY + (targetGroundY - curY) * (1 - Math.exp(-dt * 14.0));
      entry.root.position.set(p.x, nextY, p.z);
      if (p.id === myAvatar.id) myAvatar.groundY = nextY;
      if (isMoving) {
        const targetYaw = Math.atan2(dx, dz);
        const currentYaw = entry.bodyPivot.rotation.y;
        const yawDelta = Math.atan2(Math.sin(targetYaw - currentYaw), Math.cos(targetYaw - currentYaw));
        const turnAlpha = 1 - Math.exp(-dt * 10.0);
        entry.bodyPivot.rotation.y = currentYaw + yawDelta * turnAlpha;
        entry.turnRate = yawDelta / Math.max(0.001, dt);
      } else {
        entry.turnRate = (entry.turnRate || 0) * Math.exp(-dt * 6.0);
        if (p.isSitting && typeof p.yaw === "number") {
          entry.bodyPivot.rotation.y = p.yaw;
        } else if (p.id === myAvatar.id) {
          myAvatar.yaw = entry.bodyPivot.rotation.y;
        }
      }
      updateCharacterVisual(entry, p, time, movedDistance, dt);
      if (p.id === myAvatar.id && myAvatar.wakeTargetPending && (entry.sleepBlend || 0) < 0.035) {
        myAvatar.x = myAvatar.targetX = 8.1;
        myAvatar.z = myAvatar.targetZ = -2.7;
        myAvatar.moveSpeed = WV_WALK_SPEED;
        myAvatar.wakeTargetPending = false;
        worlds.targetRing.position.set(myAvatar.x, 0.09, myAvatar.z);
        syncMyState();
      }
    }
  }

  if (multiplayerStarted && (joyMag > 0.1 || autoWalkPath.length > 0) && time - lastSyncTime > 180) {
    lastSyncTime = time;
    syncMyState();
  }

  // Physical in-world prompts: front door, wardrobe, bed and the Commons travel gate.
  updateNearbyInteraction(time);

  const restingCamera = myAvatar.isSleeping || myAvatar.wakeTargetPending;
  const avatarBaseY = typeof myAvatar.groundY === "number" ? myAvatar.groundY : 0;
  const targetDistance = restingCamera ? 4.1 : CAMERA_DISTANCE;
  const cameraTargetHeight = avatarBaseY + (restingCamera ? 0.62 : CAMERA_TARGET_HEIGHT);
  const cosPitch = Math.cos(cameraPitch);
  const sinPitch = Math.sin(cameraPitch);
  const dirX = Math.sin(cameraYaw) * cosPitch;
  const dirY = sinPitch;
  const dirZ = Math.cos(cameraYaw) * cosPitch;

  // Sweep ray against active world colliders so the camera never enters walls, stairs, pillars, or stage structures
  const safeDistance = resolveThirdPersonCameraDistance(
    myAvatar.x, cameraTargetHeight, myAvatar.z,
    dirX, dirY, dirZ,
    targetDistance
  );
  // Fast pull-in on obstacle hit (zero wall clipping), smooth ease-out when clearing
  const distRate = safeDistance < currentCameraDist ? 18.0 : 5.2;
  const distAlpha = 1 - Math.exp(-dt * distRate);
  currentCameraDist = currentCameraDist + (safeDistance - currentCameraDist) * distAlpha;

  const closeness = Math.max(0, 1 - currentCameraDist / Math.max(1, targetDistance));
  const desiredCameraX = myAvatar.x + dirX * currentCameraDist;
  const rawCameraY = cameraTargetHeight + dirY * currentCameraDist + closeness * 0.28;
  const camGroundY = (worlds && typeof worlds.getGroundHeight === "function") ? worlds.getGroundHeight(desiredCameraX, myAvatar.z + dirZ * currentCameraDist) : 0;
  const desiredCameraY = Math.max(camGroundY + 0.48, rawCameraY);
  const desiredCameraZ = myAvatar.z + dirZ * currentCameraDist;

  const camLerp = 1 - Math.exp(-dt * 12.0);
  camera.position.x += (desiredCameraX - camera.position.x) * camLerp;
  camera.position.y += (desiredCameraY - camera.position.y) * camLerp;
  camera.position.z += (desiredCameraZ - camera.position.z) * camLerp;
  camera.lookAt(myAvatar.x, cameraTargetHeight, myAvatar.z);

  renderer.render(scene, camera);
  updatePerfMonitor(time, rawDt);
  requestAnimationFrame(loop);
}

// Returning profiles resume directly in the playable shared arrival world.
// First-time profiles enter from the create-profile callback above.
if (savedAcc) {
  enterWorld();
}

requestAnimationFrame(loop);
