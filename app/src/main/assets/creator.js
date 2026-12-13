// ============================================================================
// WORLDVIBE CHARACTER CREATOR
// Supported appearance controls use the actual supplied skinned GLB models:
// gender, skin tone, baked outfit presets and baked hair-atlas colour variants.
// Hair colour is edited on the existing UV islands; no detached fake hair mesh
// is added to the head, and unsupported body/head morph sliders are omitted.
// ============================================================================

const HAIR_OPTIONS = [
  { id: "natural", label: "Natural", swatch: "linear-gradient(135deg,#5d3a2b,#b17a4d)" },
  { id: "espresso", label: "Espresso", swatch: "linear-gradient(135deg,#211813,#66412f)" },
  { id: "raven", label: "Raven", swatch: "linear-gradient(135deg,#0d1118,#59616b)" },
  { id: "auburn", label: "Auburn", swatch: "linear-gradient(135deg,#6a281b,#c16a3d)" },
  { id: "honey", label: "Honey", swatch: "linear-gradient(135deg,#9b6a2f,#f0c879)" },
  { id: "silver", label: "Silver", swatch: "linear-gradient(135deg,#59606b,#d6d9d5)" }
];

const CLOTHES_OPTIONS = [
  { id: "base", maleLabel: "Original Shorts", femaleLabel: "Rose Sports Set", maleBottom: "#202b3c", femaleTop: "#c52e83", femaleBottom: "#c52e83" },
  { id: "midnight", maleLabel: "Midnight Shorts", femaleLabel: "Midnight Sports Set", maleBottom: "#17223a", femaleTop: "#25375f", femaleBottom: "#111827" },
  { id: "crimson", maleLabel: "Crimson Shorts", femaleLabel: "Crimson Sports Set", maleBottom: "#991b1b", femaleTop: "#e11d48", femaleBottom: "#9f1239" },
  { id: "teal", maleLabel: "Teal Shorts", femaleLabel: "Teal Sports Set", maleBottom: "#115e59", femaleTop: "#0d9488", femaleBottom: "#115e59" },
  { id: "amber", maleLabel: "Amber Shorts", femaleLabel: "Amber Sports Set", maleBottom: "#92400e", femaleTop: "#d97706", femaleBottom: "#92400e" },
  { id: "violet", maleLabel: "Violet Shorts", femaleLabel: "Violet Sports Set", maleBottom: "#581c87", femaleTop: "#9333ea", femaleBottom: "#581c87" }
];

function getClothesColors(item, bodyType) {
  if (bodyType === "B") {
    return { top: item.femaleTop, bottom: item.femaleBottom };
  }
  return { top: "#202b3c", bottom: item.maleBottom };
}

function buildCreatorPanelHTML(prefix, bodyType) {
  const firstTime = prefix === "acc";
  return `
    <div class="creatorPanelTopline"><span class="creatorLiveDot"></span><span>AVATAR STUDIO</span><span class="creatorPanelBuild">BUILD 0.15.0</span></div>
    <div class="modalHeader creatorPanelHeader">
      <div><span class="modalTitle">${firstTime ? "Create your avatar" : "Edit your avatar"}</span><small class="creatorPanelSub">${firstTime ? "Set up your avatar before entering the world." : "Your saved character and appearance."}</small></div>
      ${!firstTime ? `<button type="button" class="closeBtn" id="closeProfileBtn" aria-label="Close avatar editor">✕</button>` : ""}
    </div>

    <label class="creatorFieldLabel" for="${prefix}NameInput">PLAYER NAME</label>
    <input class="creatorNameInput" type="text" id="${prefix}NameInput" placeholder="Choose a nickname" maxlength="14" autocomplete="nickname" />
    <small class="creatorFieldHint">This is the name other players will see above your avatar.</small>
    <div class="creatorProfileHint"><span class="creatorProfileHintMark">✦</span><span><b>YOUR WORLDVIBE ID</b><small>One name. One avatar. Your own story.</small></span></div>

    <div class="creatorSection creatorChoiceSection">
      <div class="creatorSectionHeading"><span class="creatorStepNumber">01</span><div><div class="secTitle">CHARACTER</div><small>Choose your base avatar</small></div></div>
      <div class="bodyChoiceRow" id="${prefix}BodyChoice">
        <button type="button" class="bodyChoiceBtn" data-body="A"><span class="creatorGenderIcon">♂</span><span>Male</span></button>
        <button type="button" class="bodyChoiceBtn" data-body="B"><span class="creatorGenderIcon">♀</span><span>Female</span></button>
      </div>
    </div>

    <div class="creatorSection">
      <div class="creatorSectionHeading"><span class="creatorStepNumber">02</span><div><div class="secTitle">SKIN TONE</div><small>Choose a natural tone</small></div></div>
      <div class="skinGrid" id="${prefix}SkinGrid"></div>
    </div>

    <div class="creatorSection">
      <div class="creatorSectionHeading"><span class="creatorStepNumber">03</span><div><div class="secTitle">OUTFIT</div><small>Sportswear colour set</small></div></div>
      <div class="clothesGrid" id="${prefix}ClothesGrid"></div>
    </div>

    <div class="creatorSection">
      <div class="creatorSectionHeading"><span class="creatorStepNumber">04</span><div><div class="secTitle">HAIR COLOUR</div><small>Choose a natural hair shade</small></div></div>
      <div class="hairGrid" id="${prefix}HairGrid"></div>
    </div>

    <div class="creatorPanelFooter">
      ${firstTime
        ? `<button type="button" class="primaryBtn creatorSaveBtn" id="createAccountBtn"><span>CREATE PROFILE</span><span aria-hidden="true">→</span></button><small>Your first stop is Pulse Commons. Move freely as soon as setup is saved.</small>`
        : `<button type="button" class="primaryBtn creatorSaveBtn" id="saveProfileBtn"><span>SAVE CHANGES</span><span aria-hidden="true">✓</span></button>
           <button type="button" class="secondaryBtn" id="resetAccountBtn">Create a new character</button>`}
    </div>
  `;
}

function initCreatorPanels(avatar, onChange) {
  ["acc", "prof"].forEach((prefix) => {
    const host = document.getElementById(prefix === "acc" ? "accPanelHost" : "profPanelHost");
    if (!host) return;
    host.innerHTML = buildCreatorPanelHTML(prefix, avatar.bodyType);

    const nameInput = document.getElementById(`${prefix}NameInput`);
    if (nameInput) {
      nameInput.value = avatar.name || "";
      nameInput.addEventListener("input", () => {
        // Keep user-entered text (including Sinhala) but strip control characters.
        const clean = nameInput.value.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 14);
        if (clean !== nameInput.value) nameInput.value = clean;
        avatar.name = clean.trim() || "Player";
        // Keep the live identity plate above the 3D preview in sync as the
        // player types, without replacing the focused name input.
        syncCreatorUI(avatar);
        onChange();
      });
    }

    const skinGrid = document.getElementById(`${prefix}SkinGrid`);
    SKINS.forEach((hex) => {
      const swatch = document.createElement("button");
      swatch.type = "button";
      swatch.className = "skinTile";
      swatch.style.background = hex;
      swatch.dataset.skin = hex;
      swatch.setAttribute("aria-label", `Skin tone ${hex}`);
      swatch.addEventListener("click", () => {
        avatar.skin = hex;
        syncCreatorUI(avatar);
        onChange();
      });
      skinGrid.appendChild(swatch);
    });

    const hairGrid = document.getElementById(`${prefix}HairGrid`);
    HAIR_OPTIONS.forEach((item) => {
      const swatch = document.createElement("button");
      swatch.type = "button";
      swatch.className = "hairTile";
      swatch.dataset.hairColorId = item.id;
      swatch.style.background = item.swatch;
      swatch.title = item.label;
      swatch.setAttribute("aria-label", `Hair colour ${item.label}`);
      swatch.addEventListener("click", () => {
        avatar.hairColorId = item.id;
        syncCreatorUI(avatar);
        onChange();
      });
      hairGrid.appendChild(swatch);
    });

    const clothesGrid = document.getElementById(`${prefix}ClothesGrid`);
    CLOTHES_OPTIONS.forEach((item) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "clothTile";
      card.dataset.clothId = item.id;
      const colors = getClothesColors(item, avatar.bodyType);
      card.innerHTML = `
        <span class="clothSwatchPair">
          <i class="clothSwatchTop" style="background:${colors.top}"></i>
          <i class="clothSwatchBottom" style="background:${colors.bottom}"></i>
        </span>
        <span class="clothLabel">${avatar.bodyType === "B" ? item.femaleLabel : item.maleLabel}</span>
      `;
      card.addEventListener("click", () => {
        const selected = getClothesColors(item, avatar.bodyType);
        avatar.outfitId = item.id;
        avatar.outfit = selected.top;
        avatar.bottomColor = selected.bottom;
        avatar.clothStyle = "sportswear";
        syncCreatorUI(avatar);
        onChange();
      });
      clothesGrid.appendChild(card);
    });

    document.querySelectorAll(`#${prefix}BodyChoice .bodyChoiceBtn`).forEach((button) => {
      button.addEventListener("click", () => {
        avatar.bodyType = button.dataset.body;
        const selected = CLOTHES_OPTIONS.find((item) => item.id === avatar.outfitId) || CLOTHES_OPTIONS[0];
        const colors = getClothesColors(selected, avatar.bodyType);
        avatar.outfitId = selected.id;
        avatar.outfit = colors.top;
        avatar.bottomColor = colors.bottom;
        avatar.clothStyle = "sportswear";
        syncCreatorUI(avatar);
        onChange();
      });
    });
  });

  syncCreatorUI(avatar);
}

function syncCreatorUI(avatar) {
  const identityName = (avatar.name || "Your avatar").trim() || "Your avatar";
  if (!HAIR_OPTIONS.some((item) => item.id === avatar.hairColorId)) avatar.hairColorId = "natural";
  ["Acc", "Profile"].forEach((suffix) => {
    const name = document.getElementById(`creatorPreviewName${suffix}`);
    const meta = document.getElementById(`creatorPreviewMeta${suffix}`);
    if (name) name.textContent = identityName.toUpperCase();
    if (meta) meta.textContent = `${avatar.bodyType === "B" ? "FEMALE" : "MALE"} AVATAR · LEVEL 01`;
  });
  document.querySelectorAll(".bodyChoiceBtn").forEach((button) => {
    button.classList.toggle("active", button.dataset.body === avatar.bodyType);
  });
  document.querySelectorAll(".skinTile[data-skin]").forEach((button) => {
    button.classList.toggle("active", button.dataset.skin === avatar.skin);
  });
  document.querySelectorAll(".hairTile[data-hair-color-id]").forEach((button) => {
    button.classList.toggle("active", button.dataset.hairColorId === (avatar.hairColorId || "natural"));
  });
  document.querySelectorAll(".clothTile").forEach((button) => {
    button.classList.toggle("active", button.dataset.clothId === (avatar.outfitId || "base"));
    const item = CLOTHES_OPTIONS.find((option) => option.id === button.dataset.clothId);
    if (!item) return;
    const label = button.querySelector(".clothLabel");
    if (label) label.textContent = avatar.bodyType === "B" ? item.femaleLabel : item.maleLabel;
    const colors = getClothesColors(item, avatar.bodyType);
    const top = button.querySelector(".clothSwatchTop");
    const bottom = button.querySelector(".clothSwatchBottom");
    if (top) top.style.background = colors.top;
    if (bottom) bottom.style.background = colors.bottom;
  });
}
