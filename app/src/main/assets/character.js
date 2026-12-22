// ============================================================================
// WORLDVIBE REAL 3D CHARACTER SYSTEM
// The old sculpted/cartoon avatar has been removed. Players are rendered only
// from Sports_Male_01.glb or Sports_Female_01.glb. If a GLB fails to load, the
// app reports the real error instead of silently substituting a cartoon.
// ============================================================================

const SKINS = ["#f1c29b", "#dca77e", "#b87a56", "#8c5638", "#5b3727"];
const OUTFITS = ["#202b3c", "#5265a8", "#9d344b", "#176e68", "#a66b2e", "#49346c"];

const GLB_SOURCES = {
  A: "models/Sports_Male_01.glb",
  B: "models/Sports_Female_01.glb"
};

const glbTemplateCache = new Map();
const glbLoadingCache = new Map();
const WV_OUTFIT_IDS = ["base", "midnight", "crimson", "teal", "amber", "violet"];
const WV_HAIR_COLOR_IDS = ["natural", "espresso", "raven", "auburn", "honey", "silver"];
const WV_APPEARANCE_TEXTURE_CACHE = new Map();
const WV_APPEARANCE_TEXTURE_LOADER = new THREE.TextureLoader();

// Reusable scratch math objects to eliminate per-frame GC pressure on mobile WebView
const _wvV1 = new THREE.Vector3();
const _wvV2 = new THREE.Vector3();
const _wvV3 = new THREE.Vector3();
const _wvV4 = new THREE.Vector3();
const _wvAxis = new THREE.Vector3();
const _wvUp = new THREE.Vector3();
const _wvSide = new THREE.Vector3();
const _wvForward = new THREE.Vector3();
const _wvQ1 = new THREE.Quaternion();
const _wvQ2 = new THREE.Quaternion();
const _wvQ3 = new THREE.Quaternion();

function makeTextSprite(text, bgColor, textColor, scaleX = 2.2, scaleY = 0.55) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (text) {
    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(24, 18, 464, 92, 36);
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.fillStyle = textColor;
    ctx.font = "bold 44px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(text).slice(0, 22), 256, 66);
  }
  const texture = new THREE.CanvasTexture(canvas);
  if (typeof setWorldVibeSRGB === "function") setWorldVibeSRGB(texture);
  else if (THREE.sRGBEncoding !== undefined) texture.encoding = THREE.sRGBEncoding;
  texture.minFilter = THREE.LinearFilter;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texture, transparent: true, depthTest: false, depthWrite: false
  }));
  sprite.scale.set(scaleX, scaleY, 1);
  return sprite;
}

function normaliseBoneName(name) {
  // GLTFLoader sanitizes Object3D.name for animation-track binding (spaces
  // become underscores). The source glTF name is also preserved in
  // bone.userData.name. Canonicalise both forms to the same lookup key.
  return String(name || "")
    .toLowerCase()
    .replace(/[\s_]+/g, " ")
    .replace(/[.\[\]\/:\-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getSkinnedModelBounds(modelRoot) {
  const bounds = new THREE.Box3();
  let foundSkinnedMesh = false;
  modelRoot.updateMatrixWorld(true);
  modelRoot.traverse((node) => {
    if (!node.isSkinnedMesh || !node.geometry || !node.geometry.attributes || !node.geometry.attributes.position) return;
    foundSkinnedMesh = true;
    if (node.skeleton && typeof node.skeleton.update === "function") node.skeleton.update();
    const positions = node.geometry.attributes.position;
    const vertex = new THREE.Vector3();
    for (let i = 0; i < positions.count; i++) {
      vertex.fromBufferAttribute(positions, i);
      if (typeof node.applyBoneTransform === "function") node.applyBoneTransform(i, vertex);
      else if (typeof node.boneTransform === "function") node.boneTransform(i, vertex);
      vertex.applyMatrix4(node.matrixWorld);
      bounds.expandByPoint(vertex);
    }
  });
  if (!foundSkinnedMesh || !Number.isFinite(bounds.min.y) || !Number.isFinite(bounds.max.y) || bounds.max.y - bounds.min.y < 0.05) {
    bounds.setFromObject(modelRoot);
  }
  return { bounds, foundSkinnedMesh };
}

function loadBodyGlb(bodyType) {
  const key = bodyType === "B" ? "B" : "A";
  if (glbTemplateCache.has(key)) return Promise.resolve(glbTemplateCache.get(key));
  if (glbLoadingCache.has(key)) return glbLoadingCache.get(key);
  if (typeof THREE.GLTFLoader !== "function") {
    return Promise.reject(new Error("GLTFLoader is not available. Check the Three.js loader scripts."));
  }

  const url = GLB_SOURCES[key];
  const loader = new THREE.GLTFLoader();
  if (typeof MeshoptDecoder !== "undefined" && typeof loader.setMeshoptDecoder === "function") {
    loader.setMeshoptDecoder(MeshoptDecoder);
  }

  const promise = new Promise((resolve, reject) => {
    loader.load(url, (gltf) => {
      try {
        const raw = gltf.scene || (gltf.scenes && gltf.scenes[0]);
        if (!raw) throw new Error("The GLB file has no scene: " + url);
        raw.updateMatrixWorld(true);
        const measured = getSkinnedModelBounds(raw);
        if (!measured.foundSkinnedMesh) throw new Error("The GLB has no skinned mesh: " + url);
        const bounds = measured.bounds;
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        bounds.getSize(size);
        bounds.getCenter(center);
        if (!Number.isFinite(size.y) || size.y < 0.2) throw new Error("The GLB model has invalid height bounds: " + url);

        // Scale once to a common 1.78 m height and put the real skinned-vertex
        // minimum at floor level. No cartoon model or stand-in is generated.
        const scale = 1.78 / size.y;
        const holder = new THREE.Group();
        holder.scale.setScalar(scale);
        holder.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
        holder.add(raw);
        holder.userData.animations = gltf.animations || [];
        holder.userData.worldVibeRawBounds = {
          minY: bounds.min.y, maxY: bounds.max.y, height: size.y
        };
        glbTemplateCache.set(key, holder);
        console.info("WorldVibe: loaded real GLB avatar", key, holder.userData.worldVibeRawBounds);
        resolve(holder);
      } catch (error) {
        reject(error);
      }
    }, undefined, (error) => {
      reject(new Error("Could not load " + url + ": " + (error && error.message ? error.message : String(error))));
    });
  });
  glbLoadingCache.set(key, promise);
  promise.catch(() => glbLoadingCache.delete(key));
  return promise;
}

function cloneGlbMaterialsForPlayer(modelRoot) {
  modelRoot.traverse((node) => {
    if (!node.isMesh || !node.material) return;
    const copyMaterial = (source) => {
      const material = source.clone();
      material.userData = { ...(source.userData || {}) };
      material.userData.worldVibeBaseMap = source.map || null;
      material.userData.worldVibeBaseColor = source.color ? source.color.clone() : new THREE.Color(0xffffff);
      // Keep the creator's baked texture/roughness maps, but let the avatar
      // pick up the shared prefiltered world lighting like a proper PBR asset.
      if (material.isMeshStandardMaterial || material.isMeshPhysicalMaterial) {
        material.envMapIntensity = 1.16;
        if (material.roughnessMap) material.roughness = Math.max(0.36, material.roughness || 0.72);
        material.needsUpdate = true;
      }
      return material;
    };
    node.material = Array.isArray(node.material)
      ? node.material.map(copyMaterial)
      : copyMaterial(node.material);
    node.castShadow = true;
    node.receiveShadow = true;
  });
}

function cacheGlbBones(modelRoot) {
  const bones = Object.create(null);
  const registered = new Set();

  const registerBone = (bone) => {
    if (!bone || registered.has(bone)) return;
    registered.add(bone);
    if (!bone.userData) bone.userData = {};

    // In Three.js r147 GLTFLoader, node.name is passed through
    // PropertyBinding.sanitizeNodeName(), so "Bip01 Head" becomes
    // "Bip01_Head". GLTFLoader preserves the exact glTF name in userData.name.
    const originalName = bone.userData.name || bone.userData.worldVibeBoneName || bone.name;
    bone.userData.worldVibeBoneName = originalName;
    const candidates = [originalName, bone.name];
    candidates.forEach((candidate) => {
      const key = normaliseBoneName(candidate);
      if (key) bones[key] = bone;
    });

    bone.userData.worldVibeRestQuaternion = bone.quaternion.clone();
    bone.userData.worldVibeRestScale = bone.scale.clone();
  };

  // Walk the hierarchy, then also enumerate every actual Skeleton.bones array.
  // The latter is authoritative and avoids depending only on isBone flags.
  modelRoot.traverse((node) => {
    if (node.isBone || node.type === "Bone") registerBone(node);
    if (node.isSkinnedMesh && node.skeleton && Array.isArray(node.skeleton.bones)) {
      node.skeleton.bones.forEach(registerBone);
    }
  });

  modelRoot.updateMatrixWorld(true);
  return bones;
}

function getGlbBone(entry, name) {
  if (!entry || !entry.glbBones) return null;
  const key = normaliseBoneName(name);
  if (entry.glbBones[key]) return entry.glbBones[key];
  // Defensive fallback: consult the model's real skeleton list using both
  // original glTF userData.name and Three.js's sanitised Object3D.name.
  const values = Object.values(entry.glbBones);
  return values.find((bone) =>
    normaliseBoneName(bone.userData && (bone.userData.worldVibeBoneName || bone.userData.name)) === key ||
    normaliseBoneName(bone.name) === key
  ) || null;
}

function getWorldBonePosition(entry, name, outVec) {
  const bone = getGlbBone(entry, name);
  if (!bone || !entry.activeGlb) return null;
  const target = outVec || new THREE.Vector3();
  return bone.getWorldPosition(target);
}

function getCharacterRigAxes(entry) {
  entry.activeGlb.updateMatrixWorld(true);
  const pelvis = getWorldBonePosition(entry, "Bip01 Pelvis", _wvV1);
  const spine2 = getWorldBonePosition(entry, "Bip01 Spine2", _wvV2);
  if (pelvis && spine2) _wvUp.copy(spine2).sub(pelvis).normalize();
  else _wvUp.set(0, 1, 0);

  const head = getWorldBonePosition(entry, "Bip01 Head", _wvV1);
  const nose = getWorldBonePosition(entry, "Bip01 MNose", _wvV2);
  if (head && nose) _wvForward.copy(nose).sub(head);
  else _wvForward.set(0, 0, 1);
  _wvForward.addScaledVector(_wvUp, -_wvForward.dot(_wvUp)).normalize();
  if (_wvForward.lengthSq() < 0.5) _wvForward.set(0, 0, 1);

  const leftClav = getWorldBonePosition(entry, "Bip01 L Clavicle", _wvV1);
  const rightClav = getWorldBonePosition(entry, "Bip01 R Clavicle", _wvV2);
  if (leftClav && rightClav) _wvSide.copy(leftClav).sub(rightClav);
  else _wvSide.set(1, 0, 0);
  _wvSide.addScaledVector(_wvUp, -_wvSide.dot(_wvUp));
  _wvSide.addScaledVector(_wvForward, -_wvSide.dot(_wvForward)).normalize();
  if (_wvSide.lengthSq() < 0.5) _wvSide.crossVectors(_wvUp, _wvForward).normalize();
  return { side: _wvSide.normalize(), up: _wvUp.normalize(), forward: _wvForward.normalize() };
}

function alignBoneToWorldDirection(entry, boneName, childName, desiredWorldDirection) {
  const bone = getGlbBone(entry, boneName);
  const child = getGlbBone(entry, childName);
  if (!bone || !child || !bone.parent || !entry.activeGlb) return false;
  entry.activeGlb.updateMatrixWorld(true);
  const start = bone.getWorldPosition(new THREE.Vector3());
  const end = child.getWorldPosition(new THREE.Vector3());
  const current = end.sub(start).normalize();
  const target = desiredWorldDirection.clone().normalize();
  if (current.lengthSq() < 0.5 || target.lengthSq() < 0.5) return false;
  const deltaWorld = new THREE.Quaternion().setFromUnitVectors(current, target);
  const parentWorld = bone.parent.getWorldQuaternion(new THREE.Quaternion());
  const localDelta = parentWorld.clone().invert().multiply(deltaWorld).multiply(parentWorld);
  bone.quaternion.premultiply(localDelta).normalize();
  bone.updateMatrix();
  entry.activeGlb.updateMatrixWorld(true);
  return true;
}

function rotateBoneAroundWorldAxis(entry, boneName, axisWorld, angle) {
  if (Math.abs(angle) < 0.00001) return;
  const bone = getGlbBone(entry, boneName);
  if (!bone || !bone.parent || !entry.activeGlb) return;
  bone.parent.updateWorldMatrix(true, false);
  bone.parent.getWorldQuaternion(_wvQ1).invert();
  _wvAxis.copy(axisWorld).applyQuaternion(_wvQ1).normalize();
  _wvQ2.setFromAxisAngle(_wvAxis, angle);
  bone.quaternion.premultiply(_wvQ2).normalize();
  bone.updateMatrix();
  bone.updateMatrixWorld(false);
}

function rotateBoneAroundWorldAxes(entry, boneName, rotations) {
  const bone = getGlbBone(entry, boneName);
  if (!bone || !bone.parent || !entry.activeGlb || !rotations || !rotations.length) return;
  bone.parent.updateWorldMatrix(true, false);
  bone.parent.getWorldQuaternion(_wvQ1).invert();
  for (let i = 0; i < rotations.length; i++) {
    const item = rotations[i];
    const axisWorld = item[0];
    const angle = item[1];
    if (!axisWorld || Math.abs(angle) < 0.00001) continue;
    _wvAxis.copy(axisWorld).applyQuaternion(_wvQ1).normalize();
    _wvQ2.setFromAxisAngle(_wvAxis, angle);
    bone.quaternion.premultiply(_wvQ2).normalize();
  }
  bone.updateMatrix();
  bone.updateMatrixWorld(false);
}

function updateGlbSkeletonMatrices(entry) {
  if (!entry.activeGlb) return;
  entry.activeGlb.updateMatrixWorld(true);
  entry.activeGlb.traverse((node) => {
    if (node.isSkinnedMesh && node.skeleton) node.skeleton.update();
  });
}

function configureGlbStandingPose(entry) {
  if (!entry.activeGlb || !entry.glbBones) throw new Error("The imported avatar has no Bip01 skeleton.");
  const axes = getCharacterRigAxes(entry);
  const down = axes.up.clone().negate();
  const side = axes.side;
  const forward = axes.forward;

  // Rest-pose the actual GLB's arms down beside the torso. Both upper arms and
  // forearms are corrected; correcting only the upper arm leaves a T-like pose.
  const armSets = [
    { upper: "Bip01 L UpperArm", elbow: "Bip01 L Forearm", forearm: "Bip01 L Forearm", hand: "Bip01 L Hand", sign: 1 },
    { upper: "Bip01 R UpperArm", elbow: "Bip01 R Forearm", forearm: "Bip01 R Forearm", hand: "Bip01 R Hand", sign: -1 }
  ];
  armSets.forEach((arm) => {
    const upperTarget = down.clone().addScaledVector(side, 0.14 * arm.sign).normalize();
    alignBoneToWorldDirection(entry, arm.upper, arm.elbow, upperTarget);
    const forearmTarget = down.clone()
      .addScaledVector(forward, 0.11)
      .addScaledVector(side, 0.025 * arm.sign)
      .normalize();
    alignBoneToWorldDirection(entry, arm.forearm, arm.hand, forearmTarget);
  });

  updateGlbSkeletonMatrices(entry);
  Object.values(entry.glbBones).forEach((bone) => {
    bone.userData.worldVibeRestQuaternion = bone.quaternion.clone();
    bone.userData.worldVibeRestScale = bone.scale.clone();
  });
  entry.glbStandingPoseConfigured = true;
}

// Smooth periodic Hermite curves avoid the robotic, stop-start feel of a
// single sine wave. Each curve describes one complete same-foot-to-same-foot
// gait cycle (phase 0..1). The walk keys include heel contact, loading,
// mid-stance, heel rise, toe-off and swing; run keys add a flight interval.
function sampleGaitCurve(keys, phase) {
  const t = ((phase % 1) + 1) % 1;
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;

  const a = keys[i];
  const b = keys[i + 1];
  let prev;
  if (i > 0) prev = keys[i - 1];
  else prev = [keys[keys.length - 2][0] - 1, keys[keys.length - 2][1]];
  let next;
  if (i + 2 < keys.length) next = keys[i + 2];
  else next = [keys[1][0] + 1, keys[1][1]];

  const span = Math.max(0.0001, b[0] - a[0]);
  const u = THREE.MathUtils.clamp((t - a[0]) / span, 0, 1);
  const m0 = (b[1] - prev[1]) / Math.max(0.0001, b[0] - prev[0]);
  const m1 = (next[1] - a[1]) / Math.max(0.0001, next[0] - a[0]);
  const u2 = u * u;
  const u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1;
  const h10 = u3 - 2 * u2 + u;
  const h01 = -2 * u3 + 3 * u2;
  const h11 = u3 - u2;
  return h00 * a[1] + h10 * span * m0 + h01 * b[1] + h11 * span * m1;
}

const WV_WALK_GAIT = {
  // One same-foot-to-same-foot stride. Key timing follows the eight normal
  // gait sub-phases: initial contact, loading, mid-stance, terminal stance,
  // pre-swing, initial swing, mid-swing and terminal swing.
  hip:   [[0,0.34],[0.10,0.27],[0.28,0.05],[0.48,-0.14],[0.62,-0.24],[0.74,0.08],[0.88,0.30],[1,0.34]],
  knee:  [[0,0.04],[0.05,0.16],[0.12,0.25],[0.26,0.10],[0.40,0.06],[0.52,0.08],[0.62,0.28],[0.72,0.92],[0.83,0.63],[0.93,0.14],[1,0.04]],
  ankle: [[0,0.00],[0.08,0.09],[0.18,0.02],[0.34,-0.05],[0.48,-0.18],[0.58,-0.10],[0.68,0.16],[0.84,0.11],[0.94,-0.08],[1,0.00]],
  toe:   [[0,0.00],[0.42,0.00],[0.52,0.25],[0.60,0.15],[0.68,0.00],[1,0.00]]
};

const WV_RUN_GAIT = {
  // The run uses a shorter contact window and an explicit airborne interval.
  // It is not a sped-up walk: knee flexion, arm carriage and trunk pitch change.
  hip:   [[0,0.38],[0.12,0.25],[0.26,0.02],[0.36,-0.26],[0.48,-0.42],[0.56,-0.28],[0.70,0.05],[0.84,0.28],[0.94,0.43],[1,0.38]],
  knee:  [[0,0.12],[0.08,0.32],[0.22,0.18],[0.34,0.22],[0.42,0.78],[0.54,1.55],[0.66,1.25],[0.80,0.58],[0.92,0.18],[1,0.12]],
  ankle: [[0,-0.03],[0.08,0.12],[0.22,0.18],[0.34,0.24],[0.43,0.30],[0.54,-0.20],[0.68,-0.13],[0.82,0.08],[0.94,0.04],[1,-0.03]],
  toe:   [[0,0.00],[0.28,0.00],[0.36,0.30],[0.44,0.18],[0.56,0.00],[1,0.00]]
};

function smoothUnit(value, edge0, edge1) {
  const x = THREE.MathUtils.clamp((value - edge0) / Math.max(0.0001, edge1 - edge0), 0, 1);
  return x * x * (3 - 2 * x);
}

function gaitSegmentPulse(phase, start, end) {
  const p = ((phase % 1) + 1) % 1;
  if (p < start || p > end) return 0;
  return Math.sin(Math.PI * (p - start) / Math.max(0.0001, end - start));
}

function animateGlbBones(entry, time, movedDistance, deltaSeconds, activeEmote) {
  if (!entry.activeGlb || !entry.glbBones || !entry.glbStandingPoseConfigured) return;

  const dt = Math.max(0.001, deltaSeconds || 1 / 60);
  const frameDistance = Math.max(0, movedDistance || 0);
  const measuredSpeed = frameDistance / dt;
  const sitting = !!(entry.currentAvatar && entry.currentAvatar.isSitting);
  const isDancing = activeEmote === "💃" && !sitting;
  const moving = !sitting && measuredSpeed > 0.08;

  // Restore the exact bind/standing pose, then layer this frame's gait on top.
  // This prevents accumulated quaternion drift over long play sessions.
  const boneList = entry.glbBoneList || (entry.glbBoneList = Object.values(entry.glbBones));
  for (let i = 0; i < boneList.length; i++) {
    const bone = boneList[i];
    if (bone.userData.worldVibeRestQuaternion) bone.quaternion.copy(bone.userData.worldVibeRestQuaternion);
    if (bone.userData.worldVibeRestScale) bone.scale.copy(bone.userData.worldVibeRestScale);
  }

  // Smooth the animation speed independently from player translation. The
  // cycle phase itself still advances from actual distance, so the feet do not
  // get out of sync when the joystick is moved between walk and run.
  const speedAlpha = 1 - Math.exp(-dt * 8.0);
  entry.smoothedAnimSpeed = (entry.smoothedAnimSpeed || 0) + (measuredSpeed - (entry.smoothedAnimSpeed || 0)) * speedAlpha;
  const runTarget = smoothUnit(entry.smoothedAnimSpeed, 1.85, 2.85);
  const runAlpha = 1 - Math.exp(-dt * 5.0);
  entry.runBlend = (entry.runBlend || 0) + (runTarget - (entry.runBlend || 0)) * runAlpha;
  const runBlend = THREE.MathUtils.clamp(entry.runBlend, 0, 1);

  const targetBlend = moving || isDancing ? 1 : 0;
  const gaitAlpha = 1 - Math.exp(-dt * 5.2);
  entry.gaitBlend = (entry.gaitBlend || 0) + (targetBlend - (entry.gaitBlend || 0)) * gaitAlpha;
  const blend = THREE.MathUtils.clamp(entry.gaitBlend, 0, 1);

  // A short anticipatory lean makes the first step start from the torso rather
  // than instantly switching the legs from idle to a loop.
  if (moving && !entry.wasMoving) entry.startPulse = 1;
  if (moving) entry.startPulse = (entry.startPulse || 0) * Math.exp(-dt * 2.7);
  else entry.startPulse = 0;
  entry.wasMoving = moving;
  const startPulse = entry.startPulse || 0;

  // A walk stride is about 1.42 m at 1.42 m/s (~1 s per stride). A 2.48 m run
  // stride at 3.55 m/s gives ~0.70 s per stride. Cross-fading the stride length
  // without resetting phase avoids a pop when walk turns into a run.
  const strideLength = THREE.MathUtils.lerp(1.42, 2.48, runBlend);
  if (moving && !isDancing) {
    entry.gaitPhase = ((entry.gaitPhase || 0) + frameDistance * Math.PI * 2 / strideLength) % (Math.PI * 2);
  }
  const phase = (((entry.gaitPhase || 0) / (Math.PI * 2)) % 1 + 1) % 1;
  const rightPhase = (phase + 0.5) % 1;
  const phaseAngle = phase * Math.PI * 2;
  const axes = getCharacterRigAxes(entry);
  const side = axes.side;
  const up = axes.up;
  const forward = axes.forward;

  const curve = (name, p) => THREE.MathUtils.lerp(
    sampleGaitCurve(WV_WALK_GAIT[name], p),
    sampleGaitCurve(WV_RUN_GAIT[name], p),
    runBlend
  );

  // Stance/swing timing is explicitly different for walking and running:
  // roughly 60% stance for walking, about 36% for a recreational run.
  const stanceRatio = THREE.MathUtils.lerp(0.60, 0.36, runBlend);
  const supportAt = (p) => 1 - smoothUnit(stanceRatio - 0.018, stanceRatio + 0.018, p);
  const leftSupport = supportAt(phase);
  const rightSupport = supportAt(rightPhase);
  const supportBalance = leftSupport - rightSupport;

  // Lower body: hip swing, loading-response knee compression, swing clearance,
  // ankle dorsiflexion and toe-off. Both legs use the same continuous curve,
  // offset by half a cycle so one leg's landing always matches the other leg's
  // push-off rather than producing a double-step at the cycle boundary.
  const hipBase = curve("hip", phase);
  const leftHip = -hipBase * blend;
  const rightHip = hipBase * blend;
  const leftKnee = curve("knee", phase) * blend;
  const rightKnee = curve("knee", rightPhase) * blend;
  const leftAnkle = curve("ankle", phase) * blend;
  const rightAnkle = curve("ankle", rightPhase) * blend;
  const leftToe = curve("toe", phase) * blend;
  const rightToe = curve("toe", rightPhase) * blend;

  rotateBoneAroundWorldAxis(entry, "Bip01 L Thigh", side, leftHip);
  rotateBoneAroundWorldAxis(entry, "Bip01 R Thigh", side, rightHip);
  rotateBoneAroundWorldAxis(entry, "Bip01 L Calf", side, leftKnee);
  rotateBoneAroundWorldAxis(entry, "Bip01 R Calf", side, rightKnee);

  // Counter-rotate the foot against the thigh/shin so it remains close to level
  // during loading and mid-stance; ankle/toe profiles then roll the weight
  // through heel -> flat foot -> forefoot -> toe-off.
  const leftFoot = THREE.MathUtils.clamp(-leftHip - leftKnee * 0.72 + leftAnkle, -0.58, 0.58);
  const rightFoot = THREE.MathUtils.clamp(-rightHip - rightKnee * 0.72 + rightAnkle, -0.58, 0.58);
  rotateBoneAroundWorldAxes(entry, "Bip01 L Foot", [[side, leftFoot], [up, -0.012 * leftSupport * blend]]);
  rotateBoneAroundWorldAxes(entry, "Bip01 R Foot", [[side, rightFoot], [up, 0.012 * rightSupport * blend]]);
  rotateBoneAroundWorldAxis(entry, "Bip01 L Toe0", side, leftToe);
  rotateBoneAroundWorldAxis(entry, "Bip01 R Toe0", side, rightToe);

  // Mild inward leg tracking and pelvic weight transfer keep the knees/feet
  // from looking like two rails. The pelvis shifts toward the loaded leg.
  const inward = THREE.MathUtils.lerp(0.018, 0.012, runBlend) * blend;
  rotateBoneAroundWorldAxis(entry, "Bip01 L Thigh", forward, -inward);
  rotateBoneAroundWorldAxis(entry, "Bip01 R Thigh", forward, inward);

  // Upper body: shoulders lead the opposite arm swing; elbows are relaxed on a
  // walk and more compact on a run. Wrists/hands get a small follow-through.
  const armGain = THREE.MathUtils.lerp(0.88, 0.98, runBlend);
  const leftArm = -leftHip * armGain;
  const rightArm = -rightHip * armGain;
  const shoulderLift = (0.012 + 0.045 * Math.max(Math.abs(leftArm), Math.abs(rightArm))) * blend;
  rotateBoneAroundWorldAxes(entry, "Bip01 L Clavicle", [[up, leftArm * 0.08], [forward, shoulderLift]]);
  rotateBoneAroundWorldAxes(entry, "Bip01 R Clavicle", [[up, rightArm * 0.08], [forward, -shoulderLift]]);
  rotateBoneAroundWorldAxes(entry, "Bip01 L UpperArm", [[side, leftArm], [forward, 0.035 * blend]]);
  rotateBoneAroundWorldAxes(entry, "Bip01 R UpperArm", [[side, rightArm], [forward, -0.035 * blend]]);
  const elbowBase = THREE.MathUtils.lerp(0.20, 0.92, runBlend);
  const leftElbow = (elbowBase + 0.045 * Math.sin(phaseAngle + 0.5)) * blend;
  const rightElbow = (elbowBase + 0.045 * Math.sin(phaseAngle + Math.PI + 0.5)) * blend;
  rotateBoneAroundWorldAxes(entry, "Bip01 L Forearm", [[side, -leftElbow], [forward, 0.025 * blend]]);
  rotateBoneAroundWorldAxes(entry, "Bip01 R Forearm", [[side, -rightElbow], [forward, -0.025 * blend]]);
  rotateBoneAroundWorldAxes(entry, "Bip01 L Hand", [[forward, -leftArm * 0.08], [up, 0.025 * Math.sin(phaseAngle) * blend]]);
  rotateBoneAroundWorldAxes(entry, "Bip01 R Hand", [[forward, -rightArm * 0.08], [up, -0.025 * Math.sin(phaseAngle) * blend]]);

  // Whole-body counter-rotation: pelvis turns with the advancing leg, chest
  // counters it, and neck/head damp the remaining motion to keep the gaze
  // steady. Lateral pelvic obliquity follows the supporting foot.
  const pelvisYaw = Math.sin(phaseAngle) * THREE.MathUtils.lerp(0.040, 0.060, runBlend) * blend;
  const pelvisRoll = supportBalance * THREE.MathUtils.lerp(0.032, 0.045, runBlend) * blend;
  const forwardLean = (THREE.MathUtils.lerp(0.022, 0.090, runBlend) + startPulse * 0.050) * blend;
  const spineYaw1 = -pelvisYaw * 0.28;
  const spineYaw2 = -pelvisYaw * 0.40;
  rotateBoneAroundWorldAxes(entry, "Bip01 Pelvis", [[up, pelvisYaw], [forward, pelvisRoll], [side, forwardLean * 0.12]]);
  rotateBoneAroundWorldAxes(entry, "Bip01 Spine", [[side, -forwardLean * 0.12], [up, -pelvisYaw * 0.16], [forward, -pelvisRoll * 0.08]]);
  rotateBoneAroundWorldAxes(entry, "Bip01 Spine1", [[side, -forwardLean * 0.28], [up, spineYaw1], [forward, -pelvisRoll * 0.16]]);
  rotateBoneAroundWorldAxes(entry, "Bip01 Spine2", [[side, -forwardLean * 0.48], [up, spineYaw2], [forward, -pelvisRoll * 0.24]]);
  rotateBoneAroundWorldAxes(entry, "Bip01 Neck", [[side, forwardLean * 0.10], [up, -pelvisYaw * 0.08], [forward, -pelvisRoll * 0.18]]);
  rotateBoneAroundWorldAxes(entry, "Bip01 Head", [[side, forwardLean * 0.08], [up, -pelvisYaw * 0.08], [forward, -pelvisRoll * 0.10]]);

  // Standing breathing and dance remain available without leaving a locomotion
  // pose frozen on the last frame.
  if (!moving && !isDancing) {
    const breath = Math.sin(time * 0.0017) * 0.010;
    rotateBoneAroundWorldAxis(entry, "Bip01 Spine2", side, breath);
    rotateBoneAroundWorldAxis(entry, "Bip01 Head", side, -breath * 0.15);
  } else if (isDancing) {
    rotateBoneAroundWorldAxis(entry, "Bip01 Spine2", side, Math.sin(time * 0.004) * 0.045);
    rotateBoneAroundWorldAxis(entry, "Bip01 Pelvis", up, Math.sin(time * 0.004) * 0.035);
  }

  // Seated pose for the Willowglass lounge chair. Bones are reset to their
  // authored standing transforms at the start of each frame, so this pose is
  // deterministic and blends cleanly back to standing when the player moves.
  const sitTarget = sitting ? 1 : 0;
  const sitAlpha = 1 - Math.exp(-dt * 6.5);
  entry.sitBlend = THREE.MathUtils.clamp((entry.sitBlend || 0) + (sitTarget - (entry.sitBlend || 0)) * sitAlpha, 0, 1);
  const sitBlend = entry.sitBlend;
  if (sitBlend > 0.005) {
    rotateBoneAroundWorldAxes(entry, "Bip01 L Thigh", [[side, -1.10 * sitBlend], [forward, -0.04 * sitBlend]]);
    rotateBoneAroundWorldAxes(entry, "Bip01 R Thigh", [[side, -1.10 * sitBlend], [forward, 0.04 * sitBlend]]);
    rotateBoneAroundWorldAxis(entry, "Bip01 L Calf", side, 1.26 * sitBlend);
    rotateBoneAroundWorldAxis(entry, "Bip01 R Calf", side, 1.26 * sitBlend);
    rotateBoneAroundWorldAxes(entry, "Bip01 L Foot", [[side, -0.20 * sitBlend]]);
    rotateBoneAroundWorldAxes(entry, "Bip01 R Foot", [[side, -0.20 * sitBlend]]);
    rotateBoneAroundWorldAxes(entry, "Bip01 L UpperArm", [[side, 0.18 * sitBlend], [forward, 0.12 * sitBlend]]);
    rotateBoneAroundWorldAxes(entry, "Bip01 R UpperArm", [[side, 0.18 * sitBlend], [forward, -0.12 * sitBlend]]);
    rotateBoneAroundWorldAxes(entry, "Bip01 L Forearm", [[side, -0.78 * sitBlend]]);
    rotateBoneAroundWorldAxes(entry, "Bip01 R Forearm", [[side, -0.78 * sitBlend]]);
    rotateBoneAroundWorldAxis(entry, "Bip01 Spine2", side, (-0.025 + Math.sin(time * 0.0015) * 0.006) * sitBlend);
  }

  // Social emotes use the actual imported skeleton rather than only floating
  // emoji labels, keeping nearby players' reactions readable at a distance.
  if (!sitting && activeEmote === "👋") {
    rotateBoneAroundWorldAxes(entry, "Bip01 R Clavicle", [[up, -0.10], [forward, -0.10]]);
    rotateBoneAroundWorldAxes(entry, "Bip01 R UpperArm", [[side, -0.95], [forward, -0.18]]);
    rotateBoneAroundWorldAxes(entry, "Bip01 R Forearm", [[side, -1.25]]);
    rotateBoneAroundWorldAxes(entry, "Bip01 R Hand", [[up, Math.sin(time * 0.013) * 0.38], [forward, Math.cos(time * 0.013) * 0.12]]);
  } else if (!sitting && activeEmote === "❤️") {
    rotateBoneAroundWorldAxes(entry, "Bip01 L UpperArm", [[side, -0.52], [forward, 0.34]]);
    rotateBoneAroundWorldAxes(entry, "Bip01 R UpperArm", [[side, -0.52], [forward, -0.34]]);
    rotateBoneAroundWorldAxis(entry, "Bip01 L Forearm", side, -0.92);
    rotateBoneAroundWorldAxis(entry, "Bip01 R Forearm", side, -0.92);
  } else if (!sitting && (activeEmote === "🎉" || activeEmote === "🔥")) {
    rotateBoneAroundWorldAxes(entry, "Bip01 L UpperArm", [[side, -1.22], [forward, 0.16]]);
    rotateBoneAroundWorldAxes(entry, "Bip01 R UpperArm", [[side, -1.22], [forward, -0.16]]);
    rotateBoneAroundWorldAxis(entry, "Bip01 L Forearm", side, -0.35);
    rotateBoneAroundWorldAxis(entry, "Bip01 R Forearm", side, -0.35);
  } else if (!sitting && activeEmote === "😂") {
    const laughBeat = Math.sin(time * 0.017);
    rotateBoneAroundWorldAxis(entry, "Bip01 Spine2", side, -0.075 + Math.abs(laughBeat) * 0.035);
    rotateBoneAroundWorldAxis(entry, "Bip01 Head", side, 0.11 + laughBeat * 0.045);
    rotateBoneAroundWorldAxis(entry, "Bip01 L UpperArm", forward, 0.13 + Math.abs(laughBeat) * 0.08);
    rotateBoneAroundWorldAxis(entry, "Bip01 R UpperArm", forward, -0.13 - Math.abs(laughBeat) * 0.08);
    rotateBoneAroundWorldAxis(entry, "Bip01 L Forearm", side, -0.36);
    rotateBoneAroundWorldAxis(entry, "Bip01 R Forearm", side, -0.36);
  }

  // COM motion: a restrained two-peak walk bob; running adds a true flight
  // interval when neither leg is in stance, with a small landing compression.
  const walkBob = 0.002 + 0.010 * (0.5 - 0.5 * Math.cos(phaseAngle * 2));
  const flight1 = gaitSegmentPulse(phase, 0.36, 0.50);
  const flight2 = gaitSegmentPulse(phase, 0.86, 1.00);
  const flightPulse = Math.max(flight1, flight2);
  const runBob = 0.002 + 0.044 * flightPulse - 0.006 * Math.max(leftSupport, rightSupport) * (1 - flightPulse);
  const standBobY = 0.002 + THREE.MathUtils.lerp(walkBob, runBob, runBlend) * blend;
  const seatOffsetY = (entry.currentAvatar && typeof entry.currentAvatar.seatY === "number") ? entry.currentAvatar.seatY : -0.12;
  entry.bodyPivot.position.x = THREE.MathUtils.lerp(supportBalance * 0.010 * blend, 0, sitBlend);
  entry.bodyPivot.position.y = THREE.MathUtils.lerp(standBobY, seatOffsetY, sitBlend);
  entry.bodyPivot.position.z = THREE.MathUtils.lerp(Math.sin(phaseAngle) * 0.0035 * blend, 0, sitBlend);

  updateGlbSkeletonMatrices(entry);
}

function snapCharacterFeetToFloor(entry, characterRoot) {
  if (!characterRoot) return;
  characterRoot.updateMatrixWorld(true);
  const measured = getSkinnedModelBounds(characterRoot);
  const bounds = measured.bounds;
  if (!Number.isFinite(bounds.min.y) || !Number.isFinite(bounds.max.y)) return;
  const parentFloorY = characterRoot.parent
    ? characterRoot.parent.getWorldPosition(new THREE.Vector3()).y
    : 0;
  const parentScaleY = characterRoot.parent
    ? Math.max(0.0001, characterRoot.parent.getWorldScale(new THREE.Vector3()).y)
    : 1;
  const correction = (parentFloorY - bounds.min.y) / parentScaleY;
  if (Number.isFinite(correction) && Math.abs(correction) < 0.75) {
    characterRoot.position.y += correction;
    characterRoot.updateMatrixWorld(true);
  }
}

// The supplied head textures already contain the correct baked hair.
// Do not add procedural cap/sphere hair meshes: they float above the scalp and
// create the extra object the player reported. Hair colour uses the existing baked UV atlas; unsupported morph sliders remain hidden.

function cloneAppearanceTexture(url, baseTexture) {
  if (WV_APPEARANCE_TEXTURE_CACHE.has(url)) return WV_APPEARANCE_TEXTURE_CACHE.get(url);
  const promise = new Promise((resolve, reject) => {
    WV_APPEARANCE_TEXTURE_LOADER.load(url, (texture) => {
      texture.mapping = baseTexture.mapping;
      texture.wrapS = baseTexture.wrapS;
      texture.wrapT = baseTexture.wrapT;
      texture.magFilter = baseTexture.magFilter;
      texture.minFilter = baseTexture.minFilter;
      texture.anisotropy = Math.max(1, baseTexture.anisotropy || 1);
      texture.flipY = baseTexture.flipY;
      texture.generateMipmaps = baseTexture.generateMipmaps;
      texture.premultiplyAlpha = baseTexture.premultiplyAlpha;
      if (baseTexture.encoding !== undefined) texture.encoding = baseTexture.encoding;
      if (baseTexture.colorSpace !== undefined) texture.colorSpace = baseTexture.colorSpace;
      if (THREE.sRGBEncoding !== undefined && texture.encoding === undefined) texture.encoding = THREE.sRGBEncoding;
      texture.needsUpdate = true;
      resolve(texture);
    }, undefined, (error) => {
      WV_APPEARANCE_TEXTURE_CACHE.delete(url);
      reject(new Error("Cannot load appearance texture " + url + ": " + String(error && error.message || error)));
    });
  });
  WV_APPEARANCE_TEXTURE_CACHE.set(url, promise);
  return promise;
}

function getWorldVibeSkinIndex(skinHex) {
  const i = SKINS.findIndex((value) => String(value).toLowerCase() === String(skinHex || SKINS[0]).toLowerCase());
  return i < 0 ? 0 : i;
}

function getWorldVibeOutfitId(p) {
  const id = String(p.outfitId || "base").toLowerCase();
  return WV_OUTFIT_IDS.includes(id) ? id : "base";
}

function applyGlbAppearance(entry, p) {
  if (!entry.activeGlb) return;
  const bodyType = p.bodyType === "B" ? "B" : "A";
  if (entry.activeGlbType !== bodyType) return;
  const skinIndex = getWorldVibeSkinIndex(p.skin);
  const outfitId = getWorldVibeOutfitId(p);
  const gender = bodyType === "B" ? "female" : "male";
  const rawHairColorId = String(p.hairColorId || "natural").toLowerCase();
  const hairColorId = WV_HAIR_COLOR_IDS.includes(rawHairColorId) ? rawHairColorId : "natural";
  const key = `${gender}|${skinIndex}|${outfitId}|${hairColorId}`;
  if (entry.lastGlbAppearanceKey === key) return;

  entry.lastGlbAppearanceKey = key;
  const token = (entry.glbAppearanceRequestToken || 0) + 1;
  entry.glbAppearanceRequestToken = token;
  const modelAtRequest = entry.activeGlb;
  const bodyPath = `models/appearance/${gender}-skin${skinIndex}-${outfitId}.webp`;
  // Hair is already baked into the supplied head UV atlas. Recolour only its
  // hair islands; never attach detached cap/sphere geometry to the scalp.
  const headPath = hairColorId === "natural"
    ? `models/appearance/${gender}-head-skin${skinIndex}.webp`
    : `models/appearance/${gender}-head-skin${skinIndex}-hair-${hairColorId}.webp`;
  let bodyCount = 0;
  let headCount = 0;

  modelAtRequest.traverse((node) => {
    if (!node.isMesh || !node.material) return;
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    materials.forEach((material) => {
      const name = String(material.name || node.name || "").toLowerCase();
      const baseMap = material.userData.worldVibeBaseMap || material.map;
      if (!baseMap) return;
      const isBody = name.includes("body") || name.includes("hipoly");
      const isHead = name.includes("head");
      if (!isBody && !isHead) return;
      const path = isBody ? bodyPath : headPath;
      cloneAppearanceTexture(path, baseMap).then((texture) => {
        if (entry.activeGlb !== modelAtRequest || entry.glbAppearanceRequestToken !== token) return;
        material.map = texture;
        if (material.color) material.color.set(0xffffff);
        material.needsUpdate = true;
      }).catch((error) => {
        console.error("WorldVibe: appearance asset could not be applied", path, error);
        if (entry.isLocal && window.__worldVibeShowError) window.__worldVibeShowError("Avatar appearance file missing", error.message);
      });
      if (isBody) bodyCount++;
      if (isHead) headCount++;
    });
  });

  if (!bodyCount || !headCount) {
    throw new Error(`GLB materials did not match expected body/head maps (body=${bodyCount}, head=${headCount}).`);
  }
}

function reportCharacterError(entry, error) {
  entry.loadState = "error";
  entry.loadError = String(error && error.message ? error.message : error);
  console.error("WorldVibe: real character load failed; no fallback character will be shown.", entry.loadError);
  if (entry.isLocal) {
    if (typeof creatorModeActive !== "undefined" && creatorModeActive) {
      const accOpen = document.getElementById("accountModal")?.classList.contains("open");
      const loading = document.getElementById(accOpen ? "creatorPreviewLoadingAcc" : "creatorPreviewLoadingProfile");
      if (loading) {
        loading.textContent = "3D AVATAR COULD NOT LOAD · CHECK CONNECTION";
        loading.style.display = "block";
      }
    }
    if (window.__worldVibeShowError) {
      window.__worldVibeShowError("WorldVibe real 3D character could not load", entry.loadError);
    }
  }
}

let worldVibeContactShadowTexture = null;
function getWorldVibeContactShadowTexture() {
  if (worldVibeContactShadowTexture) return worldVibeContactShadowTexture;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(64, 64, 5, 64, 64, 62);
  gradient.addColorStop(0, "rgba(4,12,14,0.34)");
  gradient.addColorStop(0.32, "rgba(4,12,14,0.19)");
  gradient.addColorStop(0.70, "rgba(4,12,14,0.055)");
  gradient.addColorStop(1, "rgba(4,12,14,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  worldVibeContactShadowTexture = new THREE.CanvasTexture(canvas);
  if (THREE.sRGBEncoding !== undefined) worldVibeContactShadowTexture.encoding = THREE.sRGBEncoding;
  worldVibeContactShadowTexture.minFilter = THREE.LinearFilter;
  worldVibeContactShadowTexture.magFilter = THREE.LinearFilter;
  return worldVibeContactShadowTexture;
}

function createCharacterMesh(p, targetScene) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.22, 0.78),
    new THREE.MeshBasicMaterial({ map: getWorldVibeContactShadowTexture(), transparent: true, opacity: 0.92, depthWrite: false, toneMapped: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.012;
  shadow.renderOrder = 2;
  root.add(shadow);

  // The only avatar object in the scene is the real imported GLB.
  const glbGroup = new THREE.Group();
  glbGroup.visible = false;
  bodyPivot.add(glbGroup);

  const nameSprite = makeTextSprite(p.name || "Player", "rgba(15,20,30,0.82)", "#ffffff", 1.9, 0.42);
  nameSprite.position.set(0, 2.2, 0);
  root.add(nameSprite);
  const bubbleSprite = makeTextSprite("", "rgba(255,255,255,0.96)", "#101827", 2.6, 0.62);
  bubbleSprite.position.set(0, 2.7, 0);
  bubbleSprite.visible = false;
  root.add(bubbleSprite);

  targetScene.add(root);
  const entry = {
    root, bodyPivot, glbGroup,
    currentAvatar: p,
    activeGlb: null, glbBones: null, activeGlbType: null, loadedType: null,
    loadState: "loading", loadError: "", loadRequestToken: 0,
    glbStandingPoseConfigured: false,
    gaitPhase: 0, gaitBlend: 0, runBlend: 0, sleepBlend: 0,
    glbAppearanceRequestToken: 0, lastGlbAppearanceKey: null,
    isLocal: typeof myAvatar !== "undefined" && !!myAvatar && p.id === myAvatar.id,
    nameSprite, bubbleSprite, lastName: p.name || "Player", lastBubble: "",
    lastBodyType: p.bodyType, lastSkin: p.skin,
    lastOutfitId: p.outfitId, lastHairColorId: p.hairColorId || "natural"
  };
  syncGlbModel(entry, p);
  return entry;
}

function syncGlbModel(entry, p) {
  entry.currentAvatar = p;
  const targetType = p.bodyType === "B" ? "B" : "A";
  if (entry.loadedType === targetType && (entry.loadState === "loading" || entry.loadState === "ready")) return;
  const requestToken = ++entry.loadRequestToken;
  entry.loadedType = targetType;
  entry.loadState = "loading";
  entry.loadError = "";
  entry.activeGlb = null;
  entry.glbBones = null;
  entry.lastGlbAppearanceKey = null;
  entry.glbGroup.visible = false;
  while (entry.glbGroup.children.length) {
    const child = entry.glbGroup.children[0];
    entry.glbGroup.remove(child);
  }

  loadBodyGlb(targetType).then((template) => {
    if (entry.loadRequestToken !== requestToken) return;
    const cloneFn = typeof WorldVibeCloneSkinnedModel === "function"
      ? WorldVibeCloneSkinnedModel
      : (THREE.SkeletonUtils && THREE.SkeletonUtils.clone);
    if (typeof cloneFn !== "function") throw new Error("SkeletonUtils.clone is not loaded. A skinned GLB cannot be displayed safely.");
    const clone = cloneFn(template);
    clone.userData.animations = template.userData.animations || [];
    // Refine the supplied sports-avatar silhouette slightly. Keep Y scale and
    // the skeleton untouched so height, gait and joint motion remain natural.
    // This is a subtle proportional correction, not a body-type replacement.
    const silhouetteX = targetType === "A" ? 0.88 : 0.92;
    const silhouetteZ = targetType === "A" ? 0.93 : 0.96;
    clone.scale.x *= silhouetteX;
    clone.scale.z *= silhouetteZ;
    cloneGlbMaterialsForPlayer(clone);

    let skinnedMeshes = 0;
    let skeletonOk = true;
    clone.traverse((node) => {
      if (!node.isSkinnedMesh) return;
      skinnedMeshes++;
      if (!node.skeleton || !node.skeleton.bones || !node.skeleton.bones.length) skeletonOk = false;
      else if (node.skeleton.bones.some((bone) => !clone.getObjectById(bone.id))) skeletonOk = false;
    });
    if (!skinnedMeshes || !skeletonOk) throw new Error("The cloned GLB does not have a valid independent skinned skeleton.");

    entry.glbGroup.add(clone);
    entry.activeGlb = clone;
    entry.activeGlbType = targetType;
    entry.glbBones = cacheGlbBones(clone);
    entry.glbBoneList = Object.values(entry.glbBones);
    const requiredBones = [
      "Bip01 Head", "Bip01 Pelvis", "Bip01 Spine2",
      "Bip01 L Clavicle", "Bip01 R Clavicle",
      "Bip01 L UpperArm", "Bip01 R UpperArm",
      "Bip01 L Forearm", "Bip01 R Forearm",
      "Bip01 L Hand", "Bip01 R Hand",
      "Bip01 L Thigh", "Bip01 R Thigh",
      "Bip01 L Calf", "Bip01 R Calf",
      "Bip01 L Foot", "Bip01 R Foot"
    ];
    const missingBones = requiredBones.filter((name) => !getGlbBone(entry, name));
    if (missingBones.length) {
      const foundBones = Object.values(entry.glbBones)
        .map((bone) => bone.userData.worldVibeBoneName || bone.name)
        .sort();
      throw new Error(
        "The GLB skeleton was decoded, but these required bones were not mapped: " +
        missingBones.join(", ") + ". Found bones: " + foundBones.join(" | ")
      );
    }
    console.info("WorldVibe: mapped original and sanitised GLB bone names", Object.keys(entry.glbBones).length);

    // Use the latest player snapshot in case gender, skin or outfit changed
    // while the asynchronous GLB download was in progress.
    const liveAvatar = entry.currentAvatar || p;
    configureGlbStandingPose(entry);
    snapCharacterFeetToFloor(entry, clone);
    entry.glbGroup.visible = true;
    entry.loadState = "ready";
    applyGlbAppearance(entry, liveAvatar);

    console.info("WorldVibe real GLB avatar ready", {
      bodyType: targetType,
      boneCount: Object.keys(entry.glbBones).length,
      animationClips: (clone.userData.animations || []).length,
      skinnedMeshes
    });
  }).catch((error) => {
    if (entry.loadRequestToken !== requestToken) return;
    entry.glbGroup.visible = false;
    reportCharacterError(entry, error);
  });
}

function applyAppearanceToEntry(entry, p) {
  // Only live supported appearance controls are gender, skin tone and outfit.
  entry.currentAvatar = p;
  if (entry.lastBodyType !== p.bodyType) {
    entry.lastBodyType = p.bodyType;
    syncGlbModel(entry, p);
  }
  if (entry.lastSkin !== p.skin || entry.lastOutfitId !== p.outfitId || entry.lastHairColorId !== (p.hairColorId || "natural")) {
    entry.lastSkin = p.skin;
    entry.lastOutfitId = p.outfitId;
    entry.lastHairColorId = p.hairColorId || "natural";
    entry.lastGlbAppearanceKey = null;
    applyGlbAppearance(entry, p);
  }

  const newName = p.name || "Player";
  if (entry.lastName !== newName) {
    entry.root.remove(entry.nameSprite);
    if (entry.nameSprite.material.map) entry.nameSprite.material.map.dispose();
    entry.nameSprite.material.dispose();
    entry.nameSprite = makeTextSprite(newName, "rgba(15,20,30,0.82)", "#ffffff", 1.9, 0.42);
    entry.nameSprite.position.set(0, 2.2, 0);
    entry.root.add(entry.nameSprite);
    entry.nameSprite.visible = !(typeof creatorModeActive !== "undefined" && creatorModeActive);
    entry.lastName = newName;
  }
}

function updateCharacterVisual(entry, p, time, movedDistance = 0, deltaSeconds = 1 / 60) {
  applyAppearanceToEntry(entry, p);
  const activeEmote = p.emote && p.emoteTime > Date.now() ? p.emote : "";
  const activeBubble = !p.isSleeping && p.bubble && p.bubbleTime > Date.now() ? p.bubble : "";
  const labelText = activeEmote ? `${activeEmote} ${activeBubble}`.trim() : activeBubble;
  if (labelText !== entry.lastBubble) {
    entry.root.remove(entry.bubbleSprite);
    if (entry.bubbleSprite.material.map) entry.bubbleSprite.material.map.dispose();
    entry.bubbleSprite.material.dispose();
    entry.bubbleSprite = makeTextSprite(labelText, "rgba(255,255,255,0.96)", "#101827", 2.7, 0.65);
    entry.bubbleSprite.position.set(0, 2.7, 0);
    entry.bubbleSprite.visible = !!labelText;
    entry.root.add(entry.bubbleSprite);
    entry.lastBubble = labelText;
  }
  if (entry.loadState === "ready" && entry.activeGlb) {
    animateGlbBones(entry, time, movedDistance, deltaSeconds, activeEmote);
    const dt = Math.max(0.001, deltaSeconds || 1 / 60);
    const targetSleep = p.isSleeping ? 1 : 0;
    const sleepAlpha = 1 - Math.exp(-dt * 3.8);
    entry.sleepBlend = THREE.MathUtils.clamp((entry.sleepBlend || 0) + (targetSleep - (entry.sleepBlend || 0)) * sleepAlpha, 0, 1);
    const sleepBlend = entry.sleepBlend;
    // Ease the whole imported body down onto the mattress, rather than snapping
    // instantly into a horizontal pose. On wake the same blend returns it to
    // the normal standing transform without a sudden pop.
    const standX = entry.bodyPivot.position.x;
    const standY = entry.bodyPivot.position.y;
    const standZ = entry.bodyPivot.position.z;
    entry.bodyPivot.position.set(
      THREE.MathUtils.lerp(standX, 0, sleepBlend),
      THREE.MathUtils.lerp(standY, 0.88, sleepBlend),
      THREE.MathUtils.lerp(standZ, 0, sleepBlend)
    );
    entry.bodyPivot.rotation.x = -Math.PI * 0.5 * sleepBlend;
    entry.glbGroup.position.y = -0.88 * sleepBlend;
    entry.sleepPoseApplied = sleepBlend > 0.01;
  }
  if (entry.nameSprite && typeof creatorModeActive !== "undefined" && creatorModeActive && entry.isLocal) {
    entry.nameSprite.visible = false;
  }
}
