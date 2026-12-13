// Support both legacy Three.js r147 encoding and newer colorSpace APIs.
function setWorldVibeSRGB(texture) {
  if (!texture) return texture;
  if ("colorSpace" in texture && THREE.SRGBColorSpace) {
    texture.colorSpace = THREE.SRGBColorSpace;
  } else if ("encoding" in texture && THREE.sRGBEncoding !== undefined) {
    texture.encoding = THREE.sRGBEncoding;
  }
  return texture;
}

// =========================================================================
// WORLDVIBE PROCEDURAL TEXTURES & CUSTOM SHADERS
// =========================================================================
function createWoodTextureSet() {
  const diffCanvas = document.createElement("canvas");
  diffCanvas.width = 512;
  diffCanvas.height = 512;
  const ctx = diffCanvas.getContext("2d");

  ctx.fillStyle = "#7e4d2b";
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 64) {
    ctx.fillStyle = y % 128 === 0 ? "rgba(55,29,12,0.32)" : "rgba(165,108,62,0.18)";
    ctx.fillRect(0, y, 512, 62);
    ctx.fillStyle = "rgba(28,14,6,0.52)";
    ctx.fillRect(0, y + 62, 512, 2);

    for (let i = 0; i < 60; i++) {
      const gx = (i * 41 + y * 11) % 512;
      const gw = 36 + ((i * 23) % 95);
      ctx.fillStyle = i % 2 === 0 ? "rgba(42,20,8,0.16)" : "rgba(205,145,92,0.10)";
      ctx.fillRect(gx, y + 5 + ((i * 7) % 50), gw, 2);
    }
  }

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bctx = bumpCanvas.getContext("2d");
  bctx.fillStyle = "#808080";
  bctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    bctx.fillStyle = "#3a3a3a";
    bctx.fillRect(0, y + 30, 256, 2);
    bctx.fillStyle = "#9a9a9a";
    bctx.fillRect(0, y + 4, 256, 22);
  }

  const map = new THREE.CanvasTexture(diffCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(5, 5);
  setWorldVibeSRGB(map);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(5, 5);

  return { map, bumpMap };
}

function createGrittyGroundTexture(baseHex = "#252932", grainHex = "#64748b", repeatX = 10, repeatY = 10) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 5500; i++) {
    const x = (i * 97) % 512;
    const y = (i * 193) % 512;
    const sz = 1 + (i % 3);
    ctx.globalAlpha = 0.06 + ((i % 10) * 0.015);
    ctx.fillStyle = i % 3 === 0 ? "#090d16" : grainHex;
    ctx.fillRect(x, y, sz, sz);
  }
  ctx.globalAlpha = 1.0;

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  setWorldVibeSRGB(tex);
  return tex;
}

function createFabricWeaveTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#888888";
  ctx.fillRect(0, 0, 128, 128);

  for (let y = 0; y < 128; y += 4) {
    for (let x = 0; x < 128; x += 4) {
      const alt = ((x + y) / 4) % 2 === 0;
      ctx.fillStyle = alt ? "#b0b0b0" : "#5e5e5e";
      ctx.fillRect(x, y, 2, 2);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 12);
  return tex;
}

function createPlasterBumpTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 2400; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    const v = 105 + (i % 46);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 3);
  return tex;
}

function applyStylizedRimShader(material, rimColorHex = 0xffe4b5, rimStrength = 0.22, rimPower = 3.0) {
  const rimCol = new THREE.Color(rimColorHex);
  const cacheHex = rimCol.getHexString();

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRimColor = { value: rimCol };
    shader.uniforms.uRimStrength = { value: rimStrength };
    shader.uniforms.uRimPower = { value: rimPower };

    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <common>",
      `
      #include <common>
      uniform vec3 uRimColor;
      uniform float uRimStrength;
      uniform float uRimPower;
      `
    );

    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <dithering_fragment>",
      `
      vec3 viewDirW = normalize(vViewPosition);
      vec3 normalW = normalize(normal);
      float fresnel = pow(1.0 - clamp(abs(dot(normalW, viewDirW)), 0.0, 1.0), uRimPower);
      gl_FragColor.rgb += uRimColor * fresnel * uRimStrength;
      #include <dithering_fragment>
      `
    );
  };
  material.customProgramCacheKey = () => `wv_rim_${cacheHex}_${rimStrength}_${rimPower}`;
  return material;
}
