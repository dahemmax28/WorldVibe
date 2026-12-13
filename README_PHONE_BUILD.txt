WORLDVIBE - FREE ANDROID APK BUILD

This project wraps the current WorldVibe HTML prototype in a simple Android WebView app.
It is NOT yet the full online multiplayer game. Online multiplayer and global chat still need a server and new game code.

PHONE-ONLY BUILD STEPS (GitHub Actions):
1. Create/sign in to a free GitHub account in your phone browser.
2. Create a NEW PUBLIC repository named WorldVibe (public makes GitHub Actions easier to use within free limits).
3. Upload all files and folders from this project into the repository root. Make sure .github/workflows/build-apk.yml is included.
4. Open the repository's Actions tab. If asked, enable workflows.
5. Select "Build WorldVibe APK" and tap "Run workflow" (or wait for the first push build).
6. Open the completed workflow run. Under Artifacts, download "WorldVibe-debug-APK".
7. Extract the downloaded artifact ZIP and install app-debug.apk. Android may ask permission to install unknown apps; only install APKs you built from this repository.

If the build fails, open the failed Actions run and share the error text.

COST: GitHub offers free usage subject to account/usage limits. This project does not require a paid build service.


WORLDVIBE CAMERA UPDATE (v0.2)
- In the world, drag on the RIGHT half of the screen to orbit the third-person camera.
- Use the LEFT joystick to move relative to the camera direction.
- Tap the LEFT half of the world to use the existing tap-to-walk option.
- Character creator drag-to-spin remains unchanged.

\nWORLDVIBE v0.3 - REAL 3D CHARACTERS
- Added the supplied Sports_Male_01.glb and Sports_Female_01.glb files under app/src/main/assets/models/.
- Male body type A loads Sports_Male_01.glb; female body type B loads Sports_Female_01.glb.
- Added MeshoptDecoder support for the compressed GLB geometry.
- These GLB files contain skinned meshes but no embedded animation clips. Walking/idle animation clips need to be added separately in a later update.


WORLDVIBE v0.3.1 - REALISTIC GLB CHARACTER FIX
- The old Three.js r160 examples/js/GLTFLoader URL was invalid because Three.js removed examples/js in r148.
- The project now imports the matching r160 ES-module GLTFLoader and MeshoptDecoder and loads scripts after the 3D engine is ready.
- Skinned GLB characters are cloned with SkeletonUtils to keep each online player independent.
- Male Body A and Female Body B use the supplied realistic GLB models.
- Added simple procedural walk/run limb movement to the supplied skeletons; the GLB files themselves contain no animation clips, so this is a starter gait, not a finished motion-capture animation.
- Build from the extracted project folder containing settings.gradle, build.gradle and app/. Do not upload only the ZIP as a repository file and expect the workflow to extract it automatically.

\nWORLDVIBE v0.3.2 - ANDROID WEBVIEW 3D STARTUP FIX
- Android now serves local game files through AndroidX WebViewAssetLoader at an HTTPS-style appassets origin rather than file://.
- This is designed to make Three.js ES-module imports work under Android WebView without enabling unsafe universal file URL access.
- Enabled hardware acceleration explicitly for WebGL.
- Added on-screen JavaScript, module-loading and WebGL startup diagnostics.
- AndroidX WebKit 1.15.0 is used because it supports the project's minSdk 23.
- External Three.js and Firebase CDN resources still require an internet connection.


WORLDVIBE v0.3.2.1 - CLASSIC THREE.JS WEBVIEW REPAIR
- Removed remote ES-module bootstrap.
- Loads matching Three.js r147 global build + its r147 GLTFLoader as classic scripts; r148 removed the examples/js legacy addon path.
- Loads MeshoptDecoder as a classic global script and waits for decoder initialization before loading the character code.
- Firebase is now optional at startup; failure to load the Firebase CDN starts Local Demo mode rather than aborting the game engine.
- Added r147-compatible sRGB texture/output encoding.
- Kept AndroidX WebViewAssetLoader, the original lobby, map, camera controls, and both supplied GLB files.
- App versionCode 5 / versionName 0.3.2.1.


WORLDVIBE v0.3.3 - CHARACTER ANIMATION + WORKING SPORTSWEAR CUSTOMIZER
- Fixed the realistic GLB bind-pose arms by rotating the actual Bip01 upper-arm bones around the character's model-space Z axis.
- Added procedural idle breathing and an alternating walk cycle to the supplied GLB skeletons; the GLB files themselves contain no embedded animation clips.
- Added unique per-player GLB materials and per-character canvas texture variants, so changing a costume updates the rendered GLB and does not recolor other players.
- Male costume choices recolor the male shorts UV islands only. Female costume choices recolor the existing underwear UV islands and update a simple sports-bra overlay attached to the female model. Skin pixels are excluded from the texture masks.
- Costume labels are now body-specific sportswear variants. The supplied GLB models do not include separate hoodie, jacket, T-shirt or jeans meshes, so this update provides visible sportswear colour variants rather than claiming those extra garment silhouettes are included.
- Saved old costume settings are migrated to the new wardrobe palette.
- Existing Android WebView AssetLoader setup and current GitHub Actions workflow filename are retained; no YAML edit is required when replacing the ZIP with the same filename.

\nWORLDVIBE v0.3.4 - SKELETON MOVEMENT AND REAL GLB WARDROBE
- Loaded the Three.js r147 SkeletonUtils helper alongside GLTFLoader.
- Every player model is cloned with SkeletonUtils.clone so skinned meshes point to that player's own cloned bones. Plain Object3D.clone(true) is not used for skinned GLBs.
- Added a runtime skeleton binding check before showing a model.
- Procedural arm-down, idle breathing, and alternating walk cycle animate the supplied GLB bones; the supplied GLBs contain no baked animation clips.
- Costume palette selection recolours the supplied male shorts atlas or female sports-bra / panties atlas regions on the real GLB body material. The palette applies to the actual GLB, not just the placeholder/cartoon character.
- Female top and bottom garment colours are independent. Six sportswear colour palettes are available.
- No new GitHub Actions YAML is required. Replace the existing ZIP file using the exact filename already referenced by your current workflow.


WORLDVIBE v0.3.5 GAMEPLAY FIXES
- Replaced unskinned Box3 normalization with skinned-vertex bounds so the character's lowest deformed vertex is aligned to the floor.
- Removed whole-body vertical hopping while walking/dancing.
- Procedural bone animation now aligns upper arms down from the real shoulder/elbow vectors and animates thighs, calves, feet, upper arms and forearms.
- Skin tone changes are applied only to skin UV regions on body and head atlases.
- Male shorts and female briefs are recoloured through garment-specific UV masks; the female model receives a separate 3D sports-bra mesh coloured by the selected outfit.
- Right-side drag-to-look camera control now works in My Home as well as other world districts.
- Updated Android versionName to 0.3.5. Existing GitHub Actions workflow is retained unchanged.

WORLDVIBE v0.3.5 - FLOOR, RIG ANIMATION, WARDROBE AND HOME CAMERA FIX
- Rig animation now derives side/up/forward axes from actual clavicle, pelvis, spine and head joints.
- Uses explicit world-space rotations for shoulder, hip, knee, ankle and arm swing.
- Snaps left/right toe joints to the floor after GLB normalization to prevent a floating base pose.
- Male shorts texture mask recolours the actual shorts UV islands. Female upper garment UV strips and briefs UV islands use separate top/bottom palette colours.
- Uses an explicit CanvasTexture for updated WebP atlases.
- Added a visible 3D bra overlay at the female chest position.
- Home/Lobby camera drag is captured from window-level pointer events; buttons, map, profile and joystick remain interactive.
- Existing GitHub Actions workflow/YAML is intentionally unchanged; keep using the same ZIP filename.


WORLDVIBE v0.3.6 - AVATAR/GROUND/CAMERA FIX
- Home lobby now has a transparent right-side camera-look touch zone.
- Camera pointer handling uses capture phase, while buttons and joystick remain excluded.
- Avatar floor correction uses the actual skinned mesh vertex bounds after cloning, not toe-joint pivot height.
- Walk gait has clearer alternating hip/knee/foot and opposite arm swing, with bind-pose-safe arm lowering only if a model is actually horizontal.
- Body texture recolouring has a wider male shorts mask and preserves the source texture colour encoding.
- Version bumped to 0.3.6 (versionCode 9).
- No GitHub Actions YAML file is changed.


WORLDVIBE v0.3.7 - ANIMATION AND WARDROBE REPAIR
- Uses a corrected lowered-arm bind pose stored as the animation rest pose.
- Stronger alternating procedural thigh/calf/foot and opposite arm gait.
- Explicit skeleton matrix updates after procedural bone changes.
- Toe-pivot floor contact compensation keeps the lowest foot at the floor during walk cycles.
- Wardrobe images are pre-generated for all 5 skin tones x 6 sportswear palettes for male and female body atlases, plus head skin variants. This avoids runtime canvas pixel readback on Android WebView.
- Bra overlay follows the female Spine2 bone.
- APK versionName is 0.3.7; workflow filename is unchanged.

WORLDVIBE v0.3.8 - CHARACTER ANIMATION / HAIR / BODY MORPH FIX
- Replaced the previous generic-axis gait with segment-direction animation based on the Bip01 skeleton's actual joint landmarks.
- Corrected standing arm pose and added opposing arm/leg swing plus knee bend and foot direction control.
- Added real GLB-attached hair meshes for crop, spiky, long and bun styles. Hair colour now recolours the visible GLB hair material.
- Added GLB bone cross-section scaling for physique options (athletic, muscular, slim, curvy, broad) and head morph options.
- Removed the duplicate female bra overlay; the supplied female GLB already contains bra and briefs on its body texture atlas.
- Removed per-frame whole-model foot compensation that could move the avatar vertically during gait.
- Kept the existing YAML / Android WebView loader / Three.js r147 stack unchanged.

WORLDVIBE v0.3.8 FOLLOW-UP VALIDATION
- Preserved the normalized GLB holder scale; do not reset activeGlb.scale because activeGlb is the scale/offset holder, not the unscaled raw mesh.
- Removed the old per-frame toe-pivot floor compensation helper to prevent the avatar root from being adjusted during animation.
- Lowered the movement-animation threshold so small joystick movements also activate the gait.
- No GitHub Actions YAML changes are included or required.


WORLDVIBE v0.4.0 - REAL GLB AVATAR ONLY BUILD
================================================
This update replaces the previous cartoon/sculpted fallback character system.
The only player avatars created by character.js are the supplied skinned GLB
models: Sports_Male_01.glb and Sports_Female_01.glb. If either model fails to
load or its skeleton is invalid, the game displays a diagnostic error rather
than silently drawing the old cartoon avatar.

Character system changes:
- Uses SkeletonUtils.clone for independent player skeletons.
- Procedural Bip01 skeletal idle/walk movement is used because both supplied
  GLB files contain a skeleton but no embedded animation clips.
- The standing pose is configured on the GLB bones.
- Body morph scales are persistent and are no longer reset every animation
  frame.
- Hair style meshes are attached to the actual GLB Head bone. Hair colour
  updates the attached hair material.
- Skin/outfit appearance maps are applied to the actual GLB body/head
  materials. Original head atlas textures are retained to avoid broken UV
  alpha cut-outs.
- The female character uses its model's existing sports set; no second bra
  strap mesh is added.

IMPORTANT GITHUB ACTIONS NOTE
The existing repository workflow selects this exact archive filename:
WorldVibe_v0.3.2_AndroidWebView3DFix.zip
To build this v0.4.0 source without editing the workflow YAML, replace the
existing repository file with a new archive of that exact same filename. The Android
Gradle app version inside this archive is 0.4.0 / versionCode 13.


WORLDVIBE v0.4.1 - GLB BONE NAME MAPPING FIX
- Root cause: Three.js r147 GLTFLoader sanitizes Object3D.name by replacing spaces with underscores for animation binding (for example, Bip01 Head -> Bip01_Head). The exact source name remains in bone.userData.name.
- The previous character cache searched only node.isBone and node.name with a whitespace-only normaliser, so required Bip01 bones were not found and both real characters were rejected.
- The repaired cache reads both userData.name and sanitised name, canonicalises spaces/underscores/punctuation, and also enumerates each SkinnedMesh.skeleton.bones array.
- Required runtime joints are validated against the supplied male and female GLB skeleton manifests before build.
- Existing GLB loading, procedural Idle/Walk animation, body morphing, hairstyle, skin and clothing texture systems are retained.
- App version bumped to 0.4.1 (versionCode 14).


WORLDVIBE v0.4.2 - WALK CYCLE & CREATOR CLEANUP
- Removed unsupported head-shape, body-shape, hair-style, and hair-colour controls. The supplied GLBs do not provide proper morph targets or separate hairstyle meshes; their original hair is already baked into the head textures.
- Removed the additional procedural hair cap/sphere/capsule meshes which created an unwanted object above the scalp.
- Kept the supported male/female selection, skin-tone texture sets, and sportswear colour presets.
- Replaced time-only walk phase with distance-synchronised stride timing.
- Reduced travel speed to a normal walking speed and matched animation cycle progression to actual movement distance to reduce foot sliding.
- Added softer knee lift, ankle compensation, opposite arm swing, subtle hip/chest counter-rotation, and low-amplitude centre-of-mass motion.
- Kept the same ZIP filename expected by the existing GitHub Actions workflow.


WORLDVIBE v0.4.3 - WALK / RUN GAIT REWORK
- Added separate continuous walk and run gait profiles, blended by measured player speed.
- Walk profile follows heel contact, loading response, mid-stance, heel rise/toe-off, and swing.
- Run profile uses greater hip excursion, deeper knee flexion, stronger reciprocal arm swing, forward trunk lean and short flight/bounce peaks.
- Gait phase advances by actual travelled distance and interpolates stride length between walk and run to reduce foot sliding.
- Joystick strength is now applied once to direction/speed; gentle input walks and a near-full stick transitions to run.
- Fixed duplicate createCharacterMesh() call found in the previous game loop.
- Updated lobby hint to explain walk/run input.
- Procedural animation is used because the supplied GLB files contain no baked animation clips.

GAIT REFERENCE NOTES
- Walking cycle uses stance about 60-62% and swing about 38-40%, with heel contact, foot loading, mid-stance, heel rise/toe-off and swing.
- Running uses a shorter stance and a brief flight interval; the animation adds greater knee lift, arm swing and forward lean.
- References: Kevin Kirby, Phases of Walking Gait (slow-motion video); DEDD / Federal University of Minas Gerais, Normal Gait: Cycles and Phases; A Review of the Potential of Virtual Walking Techniques for Gait Rehabilitation (PMC8595292); three-procedural-locomotion docs for speed-blended locomotion design.


WORLDVIBE v0.4.4 - FULL-BODY WALK/RUN GAIT REFINEMENT
- Reworked the procedural gait using normal-walk stance/swing timing (~60/40) and a distinct running contact/flight cycle (~36% stance at recreational run speed).
- Added coordinated pelvis obliquity/rotation, spine counter-rotation, neck/head gaze damping, clavicle motion, arm swing, elbow flex, wrist/hand follow-through, and support-side weight shift.
- Improved heel-to-toe walk roll and run toe-off/flight timing; walk and run now use separate phase curves.
- Added smooth walk/run blending using a smoothed speed estimate while retaining distance-based phase advancement so gait cadence follows actual player displacement.
- Added a short anticipatory lean at movement start and a smoother turn-to-facing transition.
- No motion-capture clip is embedded; the character GLBs have no animation clips, so this is procedural skeletal animation.
- Reference basis: normal gait phase timing and full-body compensation patterns; running uses a shorter stance period and flight phase.


WORLDVIBE v0.5.0 - SOLARA BAY ORIGINAL OPEN WORLD
- Replaced the enclosed box-style home room and isolated district scenes with one continuous open island world.
- Original WorldVibe setting: Solara Bay, with Home Grove, Pulse Commons, Tideglass Boardwalk, Skygarden Deck and Canopy Garden.
- Added a connected promenade, island coastline, lagoon garden, open-air villa, central Pulse Beacon, coastal cafe/boardwalk and glass garden pavilion.
- Replaced the destination list with a full-screen illustrated atlas matching the in-world district layout.
- Reworked the home lobby with a scenic-world overlay, map access and open-world entry panel.
- All districts remain in the same scene; map selections travel the player to district spawn points.
- Online presence/chat use a shared world key so players in different districts can still meet on the same island.
- Repeated foliage and lamps use InstancedMesh to limit draw calls on Android.
- Added island polygon walkability checks so joystick and tap-to-walk do not send players into the sea.
- Android app version: 0.5.0.


WORLDVIBE v0.5.1 - SOLARA BAY TERRAIN / PATH RENDER FIX
- Corrected island ShapeGeometry contour winding after X/Z -> X/-Z conversion so island surfaces face upward.
- Corrected custom promenade ribbon triangle winding so paths render from the top with upward-facing normals.
- Kept one connected island scene, map atlas, destination spawns, and the current GitHub ZIP filename contract.
- No workflow/YAML changes are required.
- Android app version: 0.5.1.


WORLDVIBE v0.6.0 - SEPARATE HOME + DESTINATIONS
- Added six standalone destinations, including Willowglass Estate:
  1. Willowglass Estate - separate two-storey home, garden court, pool and grounds.
  2. Pulse Commons - open social square and central Pulse Beacon landmark.
  3. Tideglass Beach - standalone cove, sand shore, beach club, cabanas and pier.
  4. Emberline Market - evening market with eight stalls, lanterns and a small performance corner.
  5. Canopy Retreat - botanical garden, reflecting pond, bridge and pavilion.
  6. Cloudline Observatory - highland switchback trail, pine ridge, lookout deck and telescope.
- Solara Bay was restored as an additional separate flagship destination in v0.6.1; its original connected island with five internal districts is preserved.
- Each destination is built in its own scene root. Only the active destination is kept
  in the Three.js scene; the previous map's geometry, materials and textures are disposed
  when a new place is entered. This limits mobile memory use.
- Replaced the old map-style lobby language with a private-home landing screen and a
  destination directory: private home first, then social, coast, nature and highland places.
- Added destination category filters and original CSS preview art for each destination.
- Added Cloudline Observatory as an additional original highland destination.
- Added flat ribbon paths and thin sea-glint lines instead of thick tube-like map paths.
- Firebase player presence and chat now use the selected destination ID so players are
  visible to other players in the same destination, not in unrelated maps.
- No external game map assets or copied layouts are included. Names, scene layouts and
  destination art are original WorldVibe concepts. High-level UX patterns (private home,
  social destinations, activity-based place categories) were used as research references.
- Android version: 0.6.0 / versionCode 20.
- GitHub Actions workflow filename remains unchanged. Replace the existing
  WorldVibe_v0.3.2_AndroidWebView3DFix.zip file in the repository; no YAML edit is needed.


WORLDVIBE v0.6.1 - ORIGINAL SOLARA BAY RESTORED AS A SEPARATE DESTINATION
- Restored the original Solara Bay island source from the earlier WorldVibe project archive and preserved it as its own playable destination. Its five connected internal districts remain within that single map.
- Kept Willowglass Estate as a different standalone Home map with its own large villa, courtyard, pool and garden.
- The destination directory now presents Home first, then six separate public destinations: Solara Bay, Pulse Commons, Tideglass Beach, Emberline Market, Canopy Retreat and Cloudline Observatory.
- Added/retained distinct category filters: My Home, Social, Coast, Nature and Highlands.
- Each destination builds into its own Three.js scene root; switching destinations removes and disposes the previous root before adding the next.
- Expanded the invisible tap-to-walk plane to cover the full restored Solara Bay island bounds.
- No third-party map, environment art, names or layouts were copied. Genre research informed only broad UX patterns such as a clearly separated home base, social destinations, place categories and activity-based destination discovery.
- Android version: 0.6.1 / versionCode 21.
- Existing GitHub workflow filename contract is unchanged; replace the existing WorldVibe_v0.3.2_AndroidWebView3DFix.zip archive. Do not change the workflow YAML for this package replacement.

WORLDVIBE v0.7.0 - FIRST ARRIVAL + PRIVATE HOME INTERACTIONS
- New/returning profiles enter the shared Pulse Commons arrival scene first.
- Removed the pre-world destination picker from the launch lobby; the Enter World action goes directly into the shared hub.
- Added an in-world travel route guide and a physical wayfinding gate in Pulse Commons.
- Added a private Willowglass Estate interior scene reached through the exterior front door.
- Interior includes living room, kitchen/dining, bedroom, double bed, wardrobe and exit interaction.
- Wardrobe changes use the existing supported GLB sportswear colour presets; the UI clearly explains these are texture colour sets, not separate 3D garments.
- Bed interaction enables a local lying/rest pose; Wake Up restores the standing gait.
- Private home and homeInterior sessions are hidden from other players' public destination visibility.
- Preserved the current GitHub Actions workflow and Android WebView loader.


WORLDVIBE v0.8.0 - GAME-FIRST ARRIVAL AND PRIVATE HOME FLOW
- New and returning profiles begin at the shared Pulse Commons arrival flow. The profile editor no longer switches the active world.
- Each player's Home estate and Home interior are treated as private room channels in Firebase state and chat filtering.
- Remote avatars are removed from the public player list when they enter a private home.
- The in-world travel panel copy is clarified; the location guide remains accessible from the HUD or the physical travel gate.
- The Home exterior has a physical front-door interaction leading to a separately loaded interior with living, kitchen, bedroom, wardrobe and bed interactions.
- Bedroom wardrobe applies available sportswear colour presets; bed interaction enters a rest state.
- No workflow YAML changes are required.


WORLDVIBE v0.8.1 - GAME-FIRST LAUNCH FLOW
- Removed the cinematic marketing-style first-arrival hero and large Enter World CTA.
- Returning profiles enter the playable shared arrival plaza automatically on boot.
- New profiles enter the playable shared arrival plaza automatically immediately after profile creation.
- Moved Profile into the in-game HUD; retained Home and Places navigation.
- Added a compact game-native boot screen which fades after the Three.js engine and local game scripts are ready.
- Added a one-time contextual control hint for joystick movement and right-side camera look.
- No YAML/workflow changes; the existing ZIP filename contract is unchanged.
- Android version: 0.8.1 / versionCode 24.


WORLDVIBE v0.8.2 - CREATOR PREVIEW / HOME MATERIALS / SLEEP / COLLISION POLISH
- Version bumped to 0.8.2 (versionCode 25) so Android can distinguish this package from older installs.
- Creator overlay now hides all gameplay HUD elements using both body and html state; it also hides the avatar nameplate after every preview update.
- Full-body creator camera framing is calculated from skinned-mesh bounds so the avatar's feet do not clip and the right settings panel does not cover the model.
- Creator UI includes an explicit BUILD 0.8.2 marker for stale-build diagnosis.
- Home wall/warm-wall materials now use subtle PBR surface textures; roof materials use a low-contrast roof tile texture.
- Home daylight was reduced slightly to avoid the washed-out bright-grey look in the supplied screenshot.
- Auto collision registration now includes long, thin walls (such as the home interior side/back walls) instead of dropping all objects with either dimension over 14.5.
- Sleep and wake now blend smoothly between standing and lying poses; the existing no-dialogue sleep UI remains a quiet wake control only.
- The existing GitHub Actions workflow file is intentionally unchanged.


WORLDVIBE v0.8.3 - DESTINATION ATLAS + PULSE COMMONS CITY POLISH
- Replaced the basic route list with an original illustrated island atlas, selectable map pins, destination cards and category filters.
- Destination filters cover private home, social places, coast, nature and highlands.
- Expanded Pulse Commons with three original modern civic buildings, storefront glazing, roof details, pedestrian routes and crossing bands.
- Preserved the existing GLB avatars, profile creator, private home/interior, Firebase presence/chat and Android WebView loading.
- Android version: 0.8.3 / versionCode 26.
- No GitHub Actions workflow or YAML files were created or modified.


WORLDVIBE 3D ENVIRONMENT POLISH
- Added original procedural 3D contemporary buildings with glass shopfronts, framed upper windows, sunshades, balconies and rooftop details.
- Expanded Pulse Commons with civic buildings, crossing markings, street bollards, planters, lamps and public-space props.
- Reworked broadleaf trees into layered low-poly canopy meshes with visible trunks and branches.
- Added poolside loungers, outdoor dining details and architectural screens to Willowglass Estate.
- Added beach equipment and coastal planters, market-stall produce/menu details, and extra botanical garden objects.
- Improved renderer pixel-ratio handling and conditionally increased shadow-map detail on capable devices.
- 3D additions are procedural Three.js geometry, so they do not require large OBJ downloads.


WORLDVIBE v0.9.0 - 3D ENVIRONMENT UPGRADE
- Replaced the simple civic building blocks with original procedural 3D multi-storey architecture, glass shopfronts, mullioned windows, balconies, sunshades, roof parapets and mechanical details.
- Expanded Pulse Commons with road/crossing markings, raised curbs, street bollards, planters, decorative lamps and public-space props.
- Rebuilt broadleaf trees with visible trunks, branches and layered low-poly foliage clusters.
- Added poolside loungers, dining details, architectural screens and warm exterior accents to Willowglass Estate.
- Added surfboards, outdoor shower, shoreline planters and beach steps at Tideglass Beach.
- Added produce, menu boards and counter stools to Emberline Market stalls.
- Added extra botanical planters, pond edging and seating to Canopy Retreat.
- Kept all world objects as procedural Three.js geometry to avoid large external OBJ packs.
- Improved adaptive pixel-ratio handling and conditionally increased shadow detail on capable devices.
- Android version: 0.9.0 / versionCode 27.
- Existing GitHub Actions workflow and YAML file were preserved.


WORLDVIBE v0.10.0 - 3D ENVIRONMENT & WORLD DETAIL UPGRADE
- Expanded Pulse Commons into a more complete modern district with additional architecture, side-facade glazing, signage, rooftop services, solar details, marked lanes, compact cars, a glass transit shelter, traffic lights, bicycle racks and outdoor café seating.
- Expanded Tideglass Beach with a small sailboat, tide/wave details, coastal boulder formations, dune grass, lifeguard signage and animated seagulls.
- Expanded Emberline Market with a crafted entrance arch, dining pockets, storage crates and animated fountain jets.
- Expanded Canopy Retreat with botanical arches, layered pond dressing and animated water jets.
- Expanded Willowglass Estate and its interior with outdoor dining and additional room dressing.
- Added lightweight procedural sign textures and geometry-based vehicles/props. No large OBJ pack is required.
- Added device-aware renderer pixel ratio and shadow-map selection. The renderer adapts the high-detail setting to device memory instead of forcing the same GPU load on every phone.
- Kept the existing Android WebView entry point, Firebase setup, character GLBs and GitHub Actions workflow. The workflow YAML was not changed.
- JavaScript syntax checks passed for the updated source files. A full Android APK build and on-device visual/performance test have not yet been run in this environment.

WORLDVIBE v0.12.0 - NATURE-FIRST WORLDS / AVATAR STUDIO / COLLISION REPAIR
- Reworked Pulse Commons as a forest-lagoon gathering grove with a natural waterfall, heartwood tree, timber pavilion, ferns, layered foliage, rocks, flowers and a walkable footbridge instead of a dense urban block.
- Redesigned the Solara Bay central gathering area as Heartwood Spring, with a spring basin, small cascade, broadleaf landmark tree, stepping stones, natural seating and woodland planting.
- Reworked Emberline Market as a woodland clearing with a stream, lantern-lit stalls, campfire gathering spot, ferns, trees and boulders.
- Increased procedural surface texture resolution and organic mesh detail for ground, stone, sand, timber, rocks, trees and planting.
- Improved the destination atlas toward a natural island map with winding woodland trails, water features, topographic contours and original WorldVibe destination pins.
- Repaired the first-arrival/profile avatar studio layout so the real skinned GLB character is visible beside the controls on desktop and above them on portrait phones; improved camera framing for narrow screens and made load failures explicit instead of leaving an unexplained blank preview.
- Improved generated-object collision so beds, bedside units, ottomans, stalls and other low furniture block movement; kept the Commons footbridge walkable while water remains blocked; moved the beach spawn clear of a bench.
- Checked scene creation and navigation connectivity for all eight destinations; verified selected furniture/water/stall blockers and the walkable bridge.
- Android version: 0.12.0 / versionCode 29.
- Existing GitHub Actions workflow YAML was compared with the 0.10.0 source archive and is byte-for-byte unchanged. No new YAML file was added.
- JavaScript syntax checks and automated world/navigation/collision tests passed. This source archive has not yet been built into an APK or visually benchmarked on an Android device.


WORLDVIBE v0.13.0 - AVATAR STUDIO + DESTINATION SELECTION FIX
- Creator/profile GLB rendering is restricted to the actual preview panel using WebGL viewport/scissor rendering; camera framing follows the preview panel aspect ratio.
- Transparent WebGL canvas remains interactive, preserving tap-to-walk and avatar drag-to-rotate while staying behind UI overlays.
- Added a live player identity strip and improved portrait layout for the profile/creator screen.
- Destination cards and map pins now select a location first; an information panel shows the selected place and a separate Explore button confirms travel.
- Reopening the map resets filters and selects the player's current location; filters keep cards and pins synchronized.
- Corrected WebGL preview scissor Y to use bottom-origin drawing-buffer coordinates; this was the cause of the avatar preview being drawn outside its visible panel on some layouts.
- Kept the full-screen WebGL canvas interactive so world tap-to-walk and creator drag-to-rotate continue to receive pointer input.
- Kept the live player-name / avatar-type identity plate synchronized while typing in the creator.
- Expanded collision footprints for outdoor table sets and chairs, thin structural posts, garden planters, bus-shelter glass walls, private-home sun loungers and the interior dining table/chairs.
- Existing Three.js, GLB avatar files, Firebase setup, Android WebView asset loading and GitHub Actions workflow are retained.
- App versionCode 30 / versionName 0.13.0.


WORLDVIBE v0.14.0 - REAL 3D WORLD MODELS, PEOPLE STUDIO + EXPLORE PATHING
- Added original multi-part GLB landmark models to the outdoor destinations: trees, tropical palms, forest ferns, mossy rocks, waterfall rocks, timber pavilion, beach cabana, fountain and woodland market cart.
- World model assets are loaded lazily per destination and cached. Their shared geometry/materials/textures are protected when switching maps.
- Added collision footprints for solid GLB world props so players cannot walk through the major models.
- Added an actual People page with online public-world roster and a live rendered GLB avatar preview. The online indicator in the HUD opens the page.
- Added safe text-node rendering for player names, same-world labels and live roster refresh.
- Refined avatar horizontal body silhouette slightly without changing vertical scale or skeletal rig.
- Added A* tap-to-walk routing across walkable areas, with diagonal corner-cut prevention and segment simplification, plus WASD/arrow-key movement for desktop testing.
- Reduced player collision radius slightly to improve movement through naturally narrow paths while retaining object collision.
- Added People-page viewport pointer routing, avatar rotation drag and responsive roster layout.
- Android versionCode 31 / versionName 0.14.0. Existing GitHub Actions workflow retained unchanged.
- Validation: JavaScript syntax, HTML parse, CSS parse, GLB integrity, walk-path algorithm tests, and ZIP integrity. No APK/device visual test was performed in this environment.


WorldVibe v0.14.1 update notes
- Added ten original multi-part GLB environment landmarks across outdoor worlds.
- Added cached world-model loading and model collision footprints.
- Added A* click-to-walk routes with obstacle avoidance and diagonal corner protection.
- Added People page with online roster and live 3D avatar preview.
- Refined avatar silhouette width while retaining original skeleton and height.
- Added collision/path checks for all outdoor destination spawn and model landmark routes.
- Source/JavaScript tests were run; Android APK/device rendering still requires testing in Android Studio/on a device.


WorldVibe v0.15.0 update notes
- Added six selectable baked hair colour atlas choices for male/female avatars.
- Added shared profile state for hair colour, including Firebase player sync.
- Added GLB bedroom lounge chair and linen-shade bedside lamps.
- Added a sit/stand interaction with a skeleton-based seated pose and social emote gestures.
- Added 3D natural props across public worlds and dedicated material height/roughness maps.
- Fixed the world-model collision registration timing during destination construction.
- Preserved the existing GitHub Actions workflow.


WorldVibe v0.15.0 update notes
- Improved original environment GLB models with 768px PBR albedo, normal and metallic/roughness maps, detailed foliage, weathered bark/wood, natural stone and upholstery fabrics.
- Corrected procedural frustum cap axis and rotated the monstera ceramic planter to its intended upright orientation.
- Added a detailed luxury bedroom bed GLB with upholstered headboard, stitched fabric, textured duvet drape, pillows, folded throw and timber base; replaced the previous simple bed blocks while retaining a dedicated collision footprint.
- Added six selectable baked hair colour atlas choices for male/female avatars, saved through account/profile state and shared through Firebase. These recolour existing baked hair UV regions; they do not claim to add new hair geometry/styles.
- Added a seated lounge pose, sit/stand control and skeleton-driven wave, heart, celebration, fire and laugh emotes.
- Improved world-model material anisotropy/environment lighting and retained ACES tone mapping, sRGB output, soft shadows and mobile pixel-ratio caps.
- Preserved the existing GitHub Actions YAML and Firebase configuration.
- JavaScript syntax, HTML/CSS parse, PBR GLB integrity, collision registration and selected pathfinding tests were run. APK compilation and real-device visual/performance testing remain required.
