import * as THREE from 'three';
import type { BagItemVisual } from '../utils/floatingMascotLogic';
import type { MascotActivityClip } from '../utils/mascotRoutineLogic';
import {
  computeBlinkAndGaze,
  type MascotExpression,
} from '../utils/mascotExpressionLogic';

export type Mascot3DMood =
  | 'wave'
  | 'idle'
  | 'walk-air'
  | 'curious'
  | 'happy'
  | 'celebrate'
  | 'thinking'
  | 'greeting'
  | 'excited'
  | 'sad'
  | 'surprised'
  | 'sleepy'
  | 'working'
  | 'proud';

export interface MascotActivityPropGroups {
  deskGroup: THREE.Group;
  laptopLidPivot: THREE.Group;
  mouseMesh: THREE.Mesh;
  teaCupGroup: THREE.Group;
  teaSteamPuffs: THREE.Mesh[];
  snackGroup: THREE.Group;
  clipboardGroup: THREE.Group;
  dusterGroup: THREE.Group;
  packParcelGroup: THREE.Group;
  sleepZGroup: THREE.Group;
  sleepZItems: THREE.Group[];
  screenTexture: THREE.CanvasTexture;
}

export interface MascotFaceRig {
  leftEyeGroup: THREE.Group;
  rightEyeGroup: THREE.Group;
  leftGazeGroup: THREE.Group;
  rightGazeGroup: THREE.Group;
  leftEyelid: THREE.Mesh;
  rightEyelid: THREE.Mesh;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  smileMouth: THREE.Group;
  poutMouth: THREE.Mesh;
  openOMouth: THREE.Group;
  focusedMouth: THREE.Mesh;
}

export interface BikanerMascotRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftEyelid: THREE.Mesh;
  rightEyelid: THREE.Mesh;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  mouthGroup: THREE.Group;
  faceRig: MascotFaceRig;
  itemsGroup: THREE.Group;
  activityProps: MascotActivityPropGroups;
  updateBagItems: (visuals: readonly BagItemVisual[]) => void;
  dispose: () => void;
}

export interface MascotAnimInput {
  mood: Mascot3DMood;
  /** Explicit facial expression (9 distinct emotional states) */
  expression?: MascotExpression;
  /** Scheduled Asia/Kolkata hourly employee activity clip */
  activityClip?: MascotActivityClip | null;
  /** Whether workspace desk & larger props may be displayed */
  showWorkspaceProps?: boolean;
  /** True while the homepage mascot is actively displaying a speech bubble to the customer */
  speakingToCustomer?: boolean;
  elapsed: number;
  dt: number;
  targetYaw: number;
  targetPitch: number;
  targetRoll: number;
  spinOffsetRad: number;
  reducedMotion: boolean;
}

/**
 * Generates procedural warm kraft paper albedo + bump textures via HTML5 Canvas.
 * Zero external image dependencies, crisp micro-grain at every 360-degree camera angle.
 */
function createKraftPaperTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  // Warm cream kraft paper base gradient matching the exact attached Bikaner House shopping-bag mascot
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#F5DEC0');
  grad.addColorStop(0.5, '#E9C69D');
  grad.addColorStop(1, '#DAB07E');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Fine organic kraft paper fibers & subtle speckles
  let seed = 73856093;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 4200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 2 + rand() * 7;
    const angle = rand() * Math.PI * 2;
    const dark = rand() > 0.48;
    ctx.strokeStyle = dark ? 'rgba(138, 92, 50, 0.11)' : 'rgba(255, 248, 236, 0.16)';
    ctx.lineWidth = 0.75 + rand() * 0.85;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    ctx.stroke();
  }

  // Soft folded paper edge seam shading for 3D sculptural depth
  const edgeGrad = ctx.createLinearGradient(0, 0, size, 0);
  edgeGrad.addColorStop(0, 'rgba(122, 76, 36, 0.17)');
  edgeGrad.addColorStop(0.09, 'rgba(122, 76, 36, 0)');
  edgeGrad.addColorStop(0.91, 'rgba(122, 76, 36, 0)');
  edgeGrad.addColorStop(1, 'rgba(122, 76, 36, 0.17)');
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(0, 0, size, size);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  // Matching grayscale bump map for tactile kraft paper micro-relief
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const lum = Math.floor(105 + rand() * 48);
    bCtx.fillStyle = `rgb(${lum},${lum},${lum})`;
    bCtx.fillRect(x, y, 2, 1 + Math.floor(rand() * 3));
  }

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

/**
 * Creates a rounded tapered 3D kraft shopping bag geometry with realistic beveled corners
 * and slightly wider top opening (faithful to the official Bikaner House mascot proportions).
 */
function createTaperedBagGeometry(
  topW: number,
  botW: number,
  height: number,
  topD: number,
  botD: number
): THREE.BufferGeometry {
  // Start with a subdivided box and smoothly round corners + taper bottom -> top
  const geo = new THREE.BoxGeometry(1, height, 1, 10, 8, 8);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const tY = (v.y + height / 2) / height; // 0 at bottom, 1 at top
    const w = THREE.MathUtils.lerp(botW, topW, tY);
    const d = THREE.MathUtils.lerp(botD, topD, tY);

    // Soft superellipse rounding in XZ so bag edges look folded & sculptural, never razor-sharp
    const nx = v.x * 2; // -1..1
    const nz = v.z * 2; // -1..1
    const cornerBlend = 0.14;
    const rx = nx * (1 - cornerBlend * nz * nz);
    const rz = nz * (1 - cornerBlend * nx * nx);

    // Subtle organic puffiness on front/back faces and inward gusset crease on left/right sides
    const frontPuff = Math.cos(rx * Math.PI * 0.5) * Math.sin(tY * Math.PI) * 0.045;
    const sideGusset =
      Math.abs(nx) > 0.92 && Math.abs(nz) < 0.28 ? -Math.sign(nx) * 0.055 * (1 - Math.abs(nz) / 0.28) : 0;

    // Slight rounding on bottom edge
    const bottomRound = tY < 0.08 ? (0.08 - tY) * 0.35 : 0;

    pos.setXYZ(
      i,
      rx * (w * 0.5) * (1 - bottomRound) + sideGusset,
      v.y,
      rz * (d * 0.5) * (1 - bottomRound) + Math.sign(rz || 1) * frontPuff * Math.abs(rz)
    );
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a single 3D puffy cartoon white glove hand (palm + thumb + 4 curled fingers).
 */
function createGloveHand(
  gloveMat: THREE.Material,
  side: 'left' | 'right',
  thumbsUp: boolean
): THREE.Group {
  const hand = new THREE.Group();
  const sign = side === 'right' ? 1 : -1;

  // Wrist cuff ring
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.036, 10, 20), gloveMat);
  cuff.rotation.y = Math.PI / 2;
  cuff.position.set(-sign * 0.05, 0, 0);
  hand.add(cuff);

  // Puffy palm
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.145, 20, 16), gloveMat);
  palm.scale.set(1.05, 0.95, 0.85);
  palm.position.set(sign * 0.08, 0, 0);
  palm.castShadow = true;
  hand.add(palm);

  // Sculpted thumb (points proudly upward on right hand like the official reference!)
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.14, 6, 12), gloveMat);
  if (thumbsUp) {
    thumb.position.set(sign * 0.08, 0.17, 0.03);
    thumb.rotation.z = -sign * 0.14;
  } else {
    thumb.position.set(sign * 0.06, 0.12, 0.08);
    thumb.rotation.set(0.35, 0, -sign * 0.5);
  }
  thumb.castShadow = true;
  hand.add(thumb);

  // Four stacked puffy cartoon fingers
  for (let i = 0; i < 4; i++) {
    const fy = 0.085 - i * 0.056;
    const fingerLen = i === 1 || i === 2 ? 0.11 : 0.085;
    const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, fingerLen, 5, 10), gloveMat);
    finger.rotation.z = Math.PI / 2;
    finger.position.set(sign * 0.16, fy, 0.045 - Math.abs(i - 1.5) * 0.01);
    finger.castShadow = true;
    hand.add(finger);
  }

  return hand;
}

/**
 * Builds an iconic red-and-white Bikaner House mascot 3D sneaker with rubber toe cap,
 * vulcanized white sole, red leather upper, collar cuff, and 3 sculpted white lace straps.
 */
function createRedSneaker(
  redMat: THREE.Material,
  whiteRubberMat: THREE.Material,
  soleBottomMat: THREE.Material
): THREE.Group {
  const shoe = new THREE.Group();

  // White vulcanized midsole
  const soleGeo = new THREE.CapsuleGeometry(0.165, 0.25, 8, 16);
  soleGeo.rotateX(Math.PI / 2);
  const sole = new THREE.Mesh(soleGeo, whiteRubberMat);
  sole.scale.set(1.0, 0.42, 1.0);
  sole.position.set(0, -0.06, 0.07);
  sole.castShadow = true;
  shoe.add(sole);

  // Subtle dark-grey tread underside so 360-degree view & raised-foot walk look authentic
  const tread = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.42), soleBottomMat);
  tread.position.set(0, -0.125, 0.07);
  shoe.add(tread);

  // Red leather main sneaker body
  const upper = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 14), redMat);
  upper.scale.set(0.95, 0.78, 1.25);
  upper.position.set(0, 0.03, 0.04);
  upper.castShadow = true;
  shoe.add(upper);

  // High-top ankle cuff
  const ankle = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.145, 0.12, 18), redMat);
  ankle.position.set(0, 0.11, -0.03);
  ankle.castShadow = true;
  shoe.add(ankle);

  // Bright white rubber toe cap (signature detail from mascot!)
  const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.145, 18, 14), whiteRubberMat);
  toeCap.scale.set(0.96, 0.64, 0.92);
  toeCap.position.set(0, -0.005, 0.205);
  toeCap.castShadow = true;
  shoe.add(toeCap);

  // Three sculpted white lace bars across the tongue
  for (let i = 0; i < 3; i++) {
    const lace = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.11, 4, 8), whiteRubberMat);
    lace.rotation.z = Math.PI / 2;
    lace.position.set(0, 0.115 - i * 0.028, 0.075 + i * 0.038);
    shoe.add(lace);
  }

  return shoe;
}

/**
 * Builds a multi-part 3D grocery prop for a REAL cart item nestled inside the open shopping bag.
 * Never obscures the mascot's face — sits cleanly inside the open upper rim behind the front handle.
 */
function createGroceryProp3D(item: BagItemVisual, index: number): THREE.Group {
  const prop = new THREE.Group();
  const primaryMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(item.primaryColor),
    roughness: item.kind === 'beverage' || item.kind === 'personal' ? 0.25 : 0.68,
    metalness: 0.05,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(item.accentColor),
    roughness: 0.35,
    metalness: 0.08,
  });
  const labelMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.55,
  });

  if (item.kind === 'beverage' || item.kind === 'personal') {
    // 3D bottle with neck, screw cap, and wrap label
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.155, 0.44, 16), primaryMat);
    body.position.y = 0.22;
    prop.add(body);
    const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.145, 0.12, 16), primaryMat);
    shoulder.position.y = 0.5;
    prop.add(shoulder);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.075, 14), accentMat);
    cap.position.y = 0.59;
    prop.add(cap);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.153, 0.153, 0.16, 16), labelMat);
    band.position.y = 0.24;
    prop.add(band);
  } else if (item.kind === 'dairy') {
    // 3D milk/butter carton with gable roof & blue cap
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.44, 0.24), primaryMat);
    box.position.y = 0.22;
    prop.add(box);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.16, 4), accentMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 0.52;
    prop.add(roof);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.11, 0.25), accentMat);
    stripe.position.y = 0.26;
    prop.add(stripe);
  } else if (item.kind === 'bakery') {
    // Golden baguette / cookie pack sticking playfully upward
    const loaf = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.42, 8, 14), primaryMat);
    loaf.position.y = 0.3;
    prop.add(loaf);
    for (let s = 0; s < 3; s++) {
      const score = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.025, 0.06), accentMat);
      score.position.set(0, 0.22 + s * 0.12, 0.09);
      score.rotation.z = 0.45;
      prop.add(score);
    }
  } else if (item.kind === 'household') {
    // Tall detergent bottle with side grip accent & cap
    const jug = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.46, 0.19), primaryMat);
    jug.position.y = 0.23;
    prop.add(jug);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.09, 14), accentMat);
    cap.position.set(0.05, 0.5, 0);
    prop.add(cap);
    const label = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.2), labelMat);
    label.position.y = 0.24;
    prop.add(label);
  } else {
    // Puffed grocery/snack/chocolate pack with crimped top seal & front banner
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.15), primaryMat);
    pouch.position.y = 0.21;
    prop.add(pouch);
    const topSeal = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.04), accentMat);
    topSeal.position.y = 0.44;
    prop.add(topSeal);
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.165), accentMat);
    badge.position.y = 0.23;
    prop.add(badge);
  }

  // Layered 3D placement rising clearly out of the open top cavity behind the front handle
  const slots: Array<{ x: number; y: number; z: number; rx: number; rz: number }> = [
    { x: -0.32, y: 0.68, z: -0.02, rx: -0.06, rz: 0.18 },
    { x: 0.32, y: 0.68, z: -0.04, rx: -0.05, rz: -0.18 },
    { x: 0.0, y: 0.74, z: -0.12, rx: -0.08, rz: 0.02 },
    { x: -0.42, y: 0.63, z: -0.12, rx: -0.1, rz: 0.26 },
    { x: 0.42, y: 0.63, z: -0.12, rx: -0.1, rz: -0.26 },
    { x: 0.08, y: 0.66, z: 0.06, rx: 0.04, rz: -0.08 },
  ];
  const slot = slots[index % slots.length];
  prop.position.set(slot.x, slot.y, slot.z);
  prop.rotation.set(slot.rx, (index - 2) * 0.18, slot.rz);
  prop.scale.setScalar(1.18);

  prop.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return prop;
}

/**
 * Creates the genuine, multi-part rigged 3D Bikaner House shopping-bag character.
 * Faithfully matches the official mascot's silhouette, warm kraft paper body, twin loop
 * handles, glossy expressive eyes, dark arched eyebrows, happy smiling mouth with coral tongue,
 * puffy white gloves (right thumbs-up), dark legs, and signature red-and-white sneakers.
 */
export function createBikanerMascot3D(maxAnisotropy = 4): BikanerMascotRig {
  const root = new THREE.Group();
  root.name = 'BikanerHouseMascot3D';

  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'MascotBodyGroup';
  root.add(bodyGroup);

  const { map: kraftMap, bumpMap: kraftBump } = createKraftPaperTextures(maxAnisotropy);

  // Calibrated PBR materials with >= 0.25 roughness variation across adjacent parts
  const kraftOuterMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: kraftMap,
    bumpMap: kraftBump,
    bumpScale: 0.015,
    roughness: 0.86,
    metalness: 0.0,
  });

  const kraftInnerMat = new THREE.MeshStandardMaterial({
    color: 0xa47448,
    roughness: 0.94,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const kraftHandleMat = new THREE.MeshStandardMaterial({
    color: 0xeccca5,
    bumpMap: kraftBump,
    bumpScale: 0.012,
    roughness: 0.8,
    metalness: 0.0,
  });

  const armTanMat = new THREE.MeshStandardMaterial({
    color: 0xd4a472,
    roughness: 0.72,
    metalness: 0.0,
  });

  const gloveWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xefedf0,
    roughness: 0.44,
    metalness: 0.0,
  });

  const legDarkMat = new THREE.MeshStandardMaterial({
    color: 0x221914,
    roughness: 0.62,
    metalness: 0.05,
  });

  const sneakerRedMat = new THREE.MeshPhysicalMaterial({
    color: 0xc62028,
    roughness: 0.34,
    metalness: 0.04,
    clearcoat: 0.25,
    clearcoatRoughness: 0.4,
  });

  const sneakerWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf4f4f6,
    roughness: 0.3,
    metalness: 0.0,
  });

  const soleBottomMat = new THREE.MeshStandardMaterial({
    color: 0x555250,
    roughness: 0.85,
  });

  const darkOutlineMat = new THREE.MeshStandardMaterial({
    color: 0x22120c,
    roughness: 0.32,
    metalness: 0.05,
  });

  const scleraMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.16,
    metalness: 0.0,
  });

  const irisMat = new THREE.MeshPhysicalMaterial({
    color: 0x2b1409,
    roughness: 0.06,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });

  const pupilMat = new THREE.MeshStandardMaterial({
    color: 0x090504,
    roughness: 0.05,
  });

  const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const mouthCavityMat = new THREE.MeshStandardMaterial({
    color: 0x450f11,
    roughness: 0.65,
  });

  const tongueMat = new THREE.MeshPhysicalMaterial({
    color: 0xee4c43,
    roughness: 0.28,
    clearcoat: 0.35,
  });

  // ---------------------------------------------------------------------------
  // 1. PRIMARY SILHOUETTE: Sculpted Tapered Kraft Shopping Bag + Open Rim Cavity
  // ---------------------------------------------------------------------------
  const bagHeight = 1.38;
  const bagGeo = createTaperedBagGeometry(1.32, 1.12, bagHeight, 0.72, 0.6);
  const bagMesh = new THREE.Mesh(bagGeo, kraftOuterMat);
  bagMesh.position.y = 0.08;
  bagMesh.castShadow = true;
  bagMesh.receiveShadow = true;
  bodyGroup.add(bagMesh);

  // Recessed hollow dark-kraft bag opening so rotating 360° reveals genuine depth
  const openingRecess = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.22, 0.56), kraftInnerMat);
  openingRecess.position.set(0, 0.69, 0);
  bodyGroup.add(openingRecess);

  // Folded top kraft rim border around all 4 edges (prevents Z-fighting with +0.015 offset)
  const rimThickness = 0.065;
  const frontRim = new THREE.Mesh(new THREE.BoxGeometry(1.29, 0.06, rimThickness), kraftHandleMat);
  frontRim.position.set(0, 0.785, 0.32);
  bodyGroup.add(frontRim);
  const backRim = new THREE.Mesh(new THREE.BoxGeometry(1.29, 0.06, rimThickness), kraftHandleMat);
  backRim.position.set(0, 0.785, -0.32);
  bodyGroup.add(backRim);
  const leftRim = new THREE.Mesh(new THREE.BoxGeometry(rimThickness, 0.06, 0.66), kraftHandleMat);
  leftRim.position.set(-0.625, 0.785, 0);
  bodyGroup.add(leftRim);
  const rightRim = new THREE.Mesh(new THREE.BoxGeometry(rimThickness, 0.06, 0.66), kraftHandleMat);
  rightRim.position.set(0.625, 0.785, 0);
  bodyGroup.add(rightRim);

  // Subtle embossed Bikaner House crimson brand accent tag on the back of the bag
  // (rewarding detail when the character spins 360 degrees!)
  const backBadge = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.16, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xc62832, roughness: 0.45 })
  );
  backBadge.position.set(0, 0.14, -0.355);
  bodyGroup.add(backBadge);

  // ---------------------------------------------------------------------------
  // 2. SECONDARY READ: Twin Sculpted 3D Kraft Paper Arch Handles (Front & Back)
  // ---------------------------------------------------------------------------
  const makeHandleArch = (zOffset: number) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.27, 0.74, zOffset),
      new THREE.Vector3(-0.23, 1.1, zOffset * 0.92),
      new THREE.Vector3(0.0, 1.3, zOffset * 0.85),
      new THREE.Vector3(0.23, 1.1, zOffset * 0.92),
      new THREE.Vector3(0.27, 0.74, zOffset),
    ]);
    const handleGeo = new THREE.TubeGeometry(curve, 28, 0.052, 10, false);
    const handle = new THREE.Mesh(handleGeo, kraftHandleMat);
    handle.scale.set(1.0, 1.0, 0.52); // flat woven paper strap profile
    handle.castShadow = true;
    return handle;
  };
  bodyGroup.add(makeHandleArch(0.24));
  bodyGroup.add(makeHandleArch(-0.24));

  // ---------------------------------------------------------------------------
  // 3. EXPRESSIVE 3D SCULPTED FACE (Movable Gaze, Eyelids, Brows & 4 Mouth Shapes)
  // ---------------------------------------------------------------------------
  const faceZ = 0.362;

  const buildEye = (xSign: -1 | 1) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(xSign * 0.255, 0.24, faceZ);

    // Dark outline rim
    const rim = new THREE.Mesh(new THREE.SphereGeometry(0.175, 22, 18), darkOutlineMat);
    rim.scale.set(0.92, 1.15, 0.24);
    eyeGroup.add(rim);

    // Bright white sclera oval
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.156, 22, 18), scleraMat);
    sclera.scale.set(0.9, 1.13, 0.26);
    sclera.position.z = 0.012;
    eyeGroup.add(sclera);

    // Movable iris + pupil + dual glossy specular catchlights (allows real eye gaze!)
    const gazeGroup = new THREE.Group();
    gazeGroup.position.set(-xSign * 0.014, -0.01, 0);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.115, 20, 16), irisMat);
    iris.scale.set(0.92, 1.08, 0.28);
    iris.position.set(0, 0, 0.032);
    gazeGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 14), pupilMat);
    pupil.scale.set(0.9, 1.05, 0.25);
    pupil.position.set(0, 0, 0.048);
    gazeGroup.add(pupil);

    const bigSparkle = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), catchlightMat);
    bigSparkle.position.set(-xSign * 0.028, 0.056, 0.062);
    gazeGroup.add(bigSparkle);

    const smallSparkle = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), catchlightMat);
    smallSparkle.position.set(xSign * 0.045, -0.044, 0.058);
    gazeGroup.add(smallSparkle);

    eyeGroup.add(gazeGroup);

    // Kraft upper eyelid cap (scales smoothly from open -> half-closed sleepy -> full blink!)
    const eyelid = new THREE.Mesh(new THREE.SphereGeometry(0.184, 18, 12), kraftOuterMat);
    eyelid.scale.set(0.97, 0.01, 0.36);
    eyelid.position.set(0, 0.16, 0.028);
    eyelid.visible = false;
    eyeGroup.add(eyelid);

    bodyGroup.add(eyeGroup);
    return { eyeGroup, gazeGroup, eyelid };
  };

  const leftEye = buildEye(-1);
  const rightEye = buildEye(1);
  const leftEyelid = leftEye.eyelid;
  const rightEyelid = rightEye.eyelid;

  // Sculpted 3D arched eyebrows
  const makeBrow = (xSign: -1 | 1) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.11, -0.025, 0),
      new THREE.Vector3(0, 0.042, 0.01),
      new THREE.Vector3(0.11, -0.01, 0),
    ]);
    const brow = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.024, 8, false), darkOutlineMat);
    brow.position.set(xSign * 0.255, 0.495, faceZ + 0.025);
    brow.rotation.z = -xSign * 0.08;
    bodyGroup.add(brow);
    return brow;
  };
  const leftBrow = makeBrow(-1);
  const rightBrow = makeBrow(1);

  // Expressive 3D Multi-Shape Mouth Group (Smile, Gentle Pout, Surprised/Yawn O, Focused Working)
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, -0.1, faceZ + 0.012);

  // 3A. Classic Wide Smiling Mouth + Sculpted Coral Tongue (matches reference)
  const smileMouth = new THREE.Group();
  const smileShape = new THREE.Shape();
  smileShape.moveTo(-0.22, 0.07);
  smileShape.quadraticCurveTo(0, 0.03, 0.22, 0.07);
  smileShape.quadraticCurveTo(0.24, -0.18, 0, -0.21);
  smileShape.quadraticCurveTo(-0.24, -0.18, -0.22, 0.07);

  const mouthGeo = new THREE.ExtrudeGeometry(smileShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  const mouthCavity = new THREE.Mesh(mouthGeo, mouthCavityMat);
  mouthCavity.position.z = -0.02;
  smileMouth.add(mouthCavity);

  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), tongueMat);
  tongue.scale.set(1.15, 0.65, 0.45);
  tongue.position.set(0, -0.115, 0.022);
  smileMouth.add(tongue);
  mouthGroup.add(smileMouth);

  // 3B. Cute Gentle Pout Mouth (for 'sad' empty-bag expression — arched downward 3D lip)
  const poutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.145, -0.065, 0.02),
    new THREE.Vector3(-0.06, -0.005, 0.03),
    new THREE.Vector3(0.06, -0.005, 0.03),
    new THREE.Vector3(0.145, -0.065, 0.02),
  ]);
  const poutMouth = new THREE.Mesh(new THREE.TubeGeometry(poutCurve, 16, 0.026, 8, false), darkOutlineMat);
  poutMouth.visible = false;
  mouthGroup.add(poutMouth);

  // 3C. Surprised / Sleepy Yawn Open O-Mouth
  const openOMouth = new THREE.Group();
  const oRim = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.024, 10, 20), darkOutlineMat);
  oRim.scale.set(0.88, 1.18, 0.6);
  oRim.position.set(0, -0.055, 0.018);
  openOMouth.add(oRim);
  const oCavity = new THREE.Mesh(new THREE.SphereGeometry(0.098, 16, 14), mouthCavityMat);
  oCavity.scale.set(0.86, 1.15, 0.32);
  oCavity.position.set(0, -0.055, 0.008);
  openOMouth.add(oCavity);
  const oTongue = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), tongueMat);
  oTongue.scale.set(1.0, 0.65, 0.45);
  oTongue.position.set(0, -0.115, 0.022);
  openOMouth.add(oTongue);
  openOMouth.visible = false;
  mouthGroup.add(openOMouth);

  // 3D. Focused Working / Thinking Subtle Determined Lip
  const focusedCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.135, -0.02, 0.02),
    new THREE.Vector3(0, -0.028, 0.028),
    new THREE.Vector3(0.135, -0.012, 0.02),
  ]);
  const focusedMouth = new THREE.Mesh(
    new THREE.TubeGeometry(focusedCurve, 14, 0.022, 8, false),
    darkOutlineMat
  );
  focusedMouth.visible = false;
  mouthGroup.add(focusedMouth);

  bodyGroup.add(mouthGroup);

  const faceRig: MascotFaceRig = {
    leftEyeGroup: leftEye.eyeGroup,
    rightEyeGroup: rightEye.eyeGroup,
    leftGazeGroup: leftEye.gazeGroup,
    rightGazeGroup: rightEye.gazeGroup,
    leftEyelid,
    rightEyelid,
    leftBrow,
    rightBrow,
    smileMouth,
    poutMouth,
    openOMouth,
    focusedMouth,
  };

  // ---------------------------------------------------------------------------
  // 4. ARTICULATED ARMS & WHITE GLOVES (Movable Shoulder Pivots)
  // ---------------------------------------------------------------------------
  // Viewer-left arm = character's right arm (raises big friendly thumbs-up!)
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.62, 0.08, 0.04);
  const leftUpperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.26, 6, 12), armTanMat);
  leftUpperArm.rotation.z = Math.PI / 2;
  leftUpperArm.position.set(-0.15, 0, 0);
  leftUpperArm.castShadow = true;
  leftArmPivot.add(leftUpperArm);
  const leftGlove = createGloveHand(gloveWhiteMat, 'left', true);
  leftGlove.position.set(-0.32, 0.04, 0.08);
  leftArmPivot.add(leftGlove);
  bodyGroup.add(leftArmPivot);

  // Viewer-right arm = character's left arm (waves, gestures, holds balance!)
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.62, 0.06, 0.04);
  const rightUpperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.26, 6, 12), armTanMat);
  rightUpperArm.rotation.z = Math.PI / 2;
  rightUpperArm.position.set(0.15, 0, 0);
  rightUpperArm.castShadow = true;
  rightArmPivot.add(rightUpperArm);
  const rightGlove = createGloveHand(gloveWhiteMat, 'right', false);
  rightGlove.position.set(0.32, 0.0, 0.06);
  rightArmPivot.add(rightGlove);
  bodyGroup.add(rightArmPivot);

  // ---------------------------------------------------------------------------
  // 5. ARTICULATED LEGS & SIGNATURE RED-AND-WHITE SNEAKERS
  // ---------------------------------------------------------------------------
  const buildLeg = (xOffset: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOffset, -0.58, 0.0);

    const legCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.066, 0.34, 14), legDarkMat);
    legCyl.position.y = -0.17;
    legCyl.castShadow = true;
    legPivot.add(legCyl);

    const sneaker = createRedSneaker(sneakerRedMat, sneakerWhiteMat, soleBottomMat);
    sneaker.position.set(0, -0.36, 0.03);
    legPivot.add(sneaker);

    bodyGroup.add(legPivot);
    return legPivot;
  };

  const leftLegPivot = buildLeg(-0.24);
  const rightLegPivot = buildLeg(0.24);

  // ---------------------------------------------------------------------------
  // 6. DYNAMIC REAL-CART 3D GROCERY ITEMS INSIDE THE OPEN BAG
  // ---------------------------------------------------------------------------
  const itemsGroup = new THREE.Group();
  itemsGroup.name = 'RealCartGroceryItems3D';
  bodyGroup.add(itemsGroup);

  // ---------------------------------------------------------------------------
  // 7. MULTI-PART 3D EMPLOYEE ACTIVITY PROPS (Desk + Laptop, Tea, Snack, Sleep Zs, etc.)
  // ---------------------------------------------------------------------------
  const createLaptopScreenTexture = (): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 160;
    const g = c.getContext('2d')!;
    g.fillStyle = '#FFFFFF';
    g.fillRect(0, 0, 256, 160);
    // Bikaner House red top bar
    g.fillStyle = '#C62832';
    g.fillRect(0, 0, 256, 26);
    g.fillStyle = '#FFFFFF';
    g.fillRect(10, 9, 64, 8);
    // Mini product thumbnail cards & stock progress bars
    const cardColors = ['#FACC15', '#D97706', '#2563EB', '#EF4444', '#F472B6', '#16A34A'];
    for (let i = 0; i < 6; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = 14 + col * 78;
      const y = 38 + row * 56;
      g.fillStyle = '#F3F4F6';
      g.fillRect(x, y, 68, 46);
      g.fillStyle = cardColors[i];
      g.fillRect(x + 8, y + 6, 24, 20);
      g.fillStyle = '#374151';
      g.fillRect(x + 36, y + 10, 24, 5);
      g.fillStyle = '#9CA3AF';
      g.fillRect(x + 36, y + 19, 18, 4);
      g.fillStyle = '#10B981';
      g.fillRect(x + 8, y + 34, 48, 5);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    return tex;
  };

  const screenTexture = createLaptopScreenTexture();

  // 7A. Mini Store Work Desk + Open Hinged Laptop + Mouse (mounted on root so desk sits steadily in front)
  const deskGroup = new THREE.Group();
  deskGroup.name = 'EmployeeWorkDesk3D';
  deskGroup.position.set(0, -0.50, 0.78);
  deskGroup.visible = false;

  const woodMat = new THREE.MeshStandardMaterial({ color: 0xb67b4b, roughness: 0.72, metalness: 0.04 });
  const deskFrameMat = new THREE.MeshStandardMaterial({ color: 0x2a2a30, roughness: 0.4, metalness: 0.5 });
  const laptopBodyMat = new THREE.MeshStandardMaterial({ color: 0xd4d7de, roughness: 0.25, metalness: 0.65 });
  const laptopKeyMat = new THREE.MeshStandardMaterial({ color: 0x22242a, roughness: 0.55 });
  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTexture,
    emissive: 0xffffff,
    emissiveMap: screenTexture,
    emissiveIntensity: 0.45,
    roughness: 0.18,
  });

  const tabletop = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.08, 0.72), woodMat);
  tabletop.position.y = 0.04;
  tabletop.receiveShadow = true;
  deskGroup.add(tabletop);

  const legOffsets: Array<[number, number]> = [
    [-0.66, -0.26],
    [0.66, -0.26],
    [-0.66, 0.26],
    [0.66, 0.26],
  ];
  for (const [lx, lz] of legOffsets) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.52, 10), deskFrameMat);
    leg.position.set(lx, -0.24, lz);
    deskGroup.add(leg);
  }

  // Laptop base + keyboard deck facing the mascot (screen angled back toward mascot's eyes!)
  const laptopBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.035, 0.44), laptopBodyMat);
  laptopBase.position.set(-0.08, 0.095, -0.02);
  deskGroup.add(laptopBase);

  const keyboardPad = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.012, 0.28), laptopKeyMat);
  keyboardPad.position.set(-0.08, 0.118, -0.05);
  deskGroup.add(keyboardPad);

  const laptopLidPivot = new THREE.Group();
  laptopLidPivot.position.set(-0.08, 0.11, 0.19);
  const lidShell = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 0.028), laptopBodyMat);
  lidShell.position.set(0, 0.21, 0);
  laptopLidPivot.add(lidShell);
  const lidBadge = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.07, 0.01),
    new THREE.MeshStandardMaterial({ color: 0xc62832, roughness: 0.35 })
  );
  lidBadge.position.set(0, 0.22, 0.016);
  laptopLidPivot.add(lidBadge);
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.61, 0.35), screenMat);
  screenMesh.position.set(0, 0.215, -0.016);
  screenMesh.rotation.y = Math.PI;
  laptopLidPivot.add(screenMesh);
  laptopLidPivot.rotation.x = 0.22;
  deskGroup.add(laptopLidPivot);

  // Miniature ergonomic mouse beside laptop
  const mouseMesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.048, 0.06, 6, 12),
    new THREE.MeshStandardMaterial({ color: 0xc62832, roughness: 0.28, metalness: 0.1 })
  );
  mouseMesh.rotation.x = Math.PI / 2;
  mouseMesh.scale.set(1.0, 1.0, 0.6);
  mouseMesh.position.set(0.42, 0.105, -0.02);
  deskGroup.add(mouseMesh);

  root.add(deskGroup);

  // 7B. Steaming Bikaner House Ceramic Tea Cup (attached to rightArmPivot hand)
  const teaCupGroup = new THREE.Group();
  teaCupGroup.name = 'EmployeeTeaCup3D';
  teaCupGroup.position.set(0.38, 0.12, 0.16);
  teaCupGroup.visible = false;

  const cupCeramicMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22 });
  const cupStripeMat = new THREE.MeshStandardMaterial({ color: 0xc62832, roughness: 0.28 });
  const teaLiquidMat = new THREE.MeshStandardMaterial({ color: 0x9a4b1f, roughness: 0.15 });
  const steamMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.65,
    roughness: 0.9,
    depthWrite: false,
  });

  const cupBody = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.095, 0.19, 16), cupCeramicMat);
  teaCupGroup.add(cupBody);
  const cupStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.117, 0.11, 0.055, 16), cupStripeMat);
  cupStripe.position.y = 0.01;
  teaCupGroup.add(cupStripe);
  const cupHandle = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 8, 14), cupCeramicMat);
  cupHandle.position.set(0.115, 0, 0);
  teaCupGroup.add(cupHandle);
  const teaTop = new THREE.Mesh(new THREE.CircleGeometry(0.098, 14), teaLiquidMat);
  teaTop.rotation.x = -Math.PI / 2;
  teaTop.position.y = 0.085;
  teaCupGroup.add(teaTop);

  const teaSteamPuffs: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), steamMat);
    puff.position.set((i - 1) * 0.03, 0.16 + i * 0.07, 0);
    teaCupGroup.add(puff);
    teaSteamPuffs.push(puff);
  }
  rightArmPivot.add(teaCupGroup);

  // 7C. Crunchy Biscuit / Snack Prop (attached to rightArmPivot hand)
  const snackGroup = new THREE.Group();
  snackGroup.name = 'EmployeeSnack3D';
  snackGroup.position.set(0.36, 0.14, 0.15);
  snackGroup.visible = false;

  const biscuitMat = new THREE.MeshStandardMaterial({ color: 0xd98e3b, roughness: 0.78 });
  const chocoChipMat = new THREE.MeshStandardMaterial({ color: 0x3b1f12, roughness: 0.45 });
  const biscuitBase = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.15, 0.045), biscuitMat);
  snackGroup.add(biscuitBase);
  for (let i = 0; i < 4; i++) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), chocoChipMat);
    dot.position.set((i % 2 === 0 ? -0.05 : 0.05), i < 2 ? 0.032 : -0.032, 0.025);
    snackGroup.add(dot);
  }
  rightArmPivot.add(snackGroup);

  // 7D. Store Clipboard / Booklet Prop (attached to leftArmPivot hand)
  const clipboardGroup = new THREE.Group();
  clipboardGroup.name = 'EmployeeClipboard3D';
  clipboardGroup.position.set(-0.36, 0.12, 0.18);
  clipboardGroup.visible = false;

  const boardMesh = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.028), woodMat);
  clipboardGroup.add(boardMesh);
  const paperMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.21, 0.27, 0.012),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 })
  );
  paperMesh.position.set(0, -0.015, 0.018);
  clipboardGroup.add(paperMesh);
  const clipMetal = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.045, 0.035),
    new THREE.MeshStandardMaterial({ color: 0xc62832, roughness: 0.3, metalness: 0.3 })
  );
  clipMetal.position.set(0, 0.15, 0.018);
  clipboardGroup.add(clipMetal);
  leftArmPivot.add(clipboardGroup);

  // 7E. Mini Red-Handled Desk Duster (attached to rightArmPivot hand)
  const dusterGroup = new THREE.Group();
  dusterGroup.name = 'EmployeeDuster3D';
  dusterGroup.position.set(0.38, 0.04, 0.18);
  dusterGroup.visible = false;

  const dusterHandle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.024, 0.24, 10),
    new THREE.MeshStandardMaterial({ color: 0xc62832, roughness: 0.35 })
  );
  dusterHandle.rotation.z = Math.PI / 2;
  dusterGroup.add(dusterHandle);
  const dusterPlume = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 12),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.9 })
  );
  dusterPlume.scale.set(1.25, 0.85, 0.85);
  dusterPlume.position.set(0.16, 0, 0);
  dusterGroup.add(dusterPlume);
  rightArmPivot.add(dusterGroup);

  // 7F. Packing Order Miniature Grocery Parcel (animated arcing into the bag!)
  const packParcelGroup = new THREE.Group();
  packParcelGroup.name = 'EmployeePackParcel3D';
  packParcelGroup.visible = false;
  const parcelBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.22, 0.22),
    new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.65 })
  );
  packParcelGroup.add(parcelBox);
  const parcelRibbon = new THREE.Mesh(
    new THREE.BoxGeometry(0.27, 0.06, 0.23),
    new THREE.MeshStandardMaterial({ color: 0xc62832, roughness: 0.38 })
  );
  packParcelGroup.add(parcelRibbon);
  bodyGroup.add(packParcelGroup);

  // 7G. Floating 3D Sleeping "Z" Symbols (above mascot head during sleep hours!)
  const sleepZGroup = new THREE.Group();
  sleepZGroup.name = 'EmployeeSleepZGroup3D';
  sleepZGroup.visible = false;
  const sleepZMat = new THREE.MeshStandardMaterial({
    color: 0xc62832,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.35,
    roughness: 0.3,
  });

  const make3DZLetter = (scale: number): THREE.Group => {
    const g = new THREE.Group();
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.036, 0.045), sleepZMat);
    topBar.position.y = 0.085;
    g.add(topBar);
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.036, 0.045), sleepZMat);
    botBar.position.y = -0.085;
    g.add(botBar);
    const diagBar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.036, 0.045), sleepZMat);
    diagBar.rotation.z = 0.82;
    g.add(diagBar);
    g.scale.setScalar(scale);
    return g;
  };

  const sleepZItems: THREE.Group[] = [make3DZLetter(0.72), make3DZLetter(0.92), make3DZLetter(1.12)];
  sleepZItems.forEach((zMesh, idx) => {
    zMesh.position.set(0.32 + idx * 0.22, 1.12 + idx * 0.26, 0.14);
    sleepZGroup.add(zMesh);
  });
  root.add(sleepZGroup);

  const activityProps: MascotActivityPropGroups = {
    deskGroup,
    laptopLidPivot,
    mouseMesh,
    teaCupGroup,
    teaSteamPuffs,
    snackGroup,
    clipboardGroup,
    dusterGroup,
    packParcelGroup,
    sleepZGroup,
    sleepZItems,
    screenTexture,
  };

  let currentItemsSignature = '';

  const disposeGroupChildren = (group: THREE.Group) => {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      child.traverse((node) => {
        const mesh = node as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material.dispose();
          }
        }
      });
    }
  };

  const updateBagItems = (visuals: readonly BagItemVisual[]) => {
    const sig = visuals.map((v) => `${v.productId}:${v.quantity}`).join('|');
    if (sig === currentItemsSignature) return;
    currentItemsSignature = sig;

    disposeGroupChildren(itemsGroup);

    visuals.slice(0, 6).forEach((visual, idx) => {
      const prop3D = createGroceryProp3D(visual, idx);
      itemsGroup.add(prop3D);
    });
  };

  const dispose = () => {
    disposeGroupChildren(itemsGroup);
    root.traverse((node) => {
      const mesh = node as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.geometry.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material.dispose();
        }
      }
    });
    kraftMap.dispose();
    kraftBump.dispose();
    screenTexture.dispose();
  };

  return {
    root,
    bodyGroup,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    leftEyelid,
    rightEyelid,
    leftBrow,
    rightBrow,
    mouthGroup,
    faceRig,
    itemsGroup,
    activityProps,
    updateBagItems,
    dispose,
  };
}

function mapMoodToExpression(
  mood: Mascot3DMood,
  activeClip: MascotActivityClip | null,
  speakingToCustomer: boolean
): MascotExpression {
  if (speakingToCustomer) return 'happy';
  switch (mood) {
    case 'excited':
    case 'celebrate':
      return 'excited';
    case 'happy':
    case 'wave':
    case 'greeting':
      return 'happy';
    case 'curious':
      return 'curious';
    case 'thinking':
      return 'thinking';
    case 'sad':
      return 'sad';
    case 'surprised':
      return 'surprised';
    case 'sleepy':
      return 'sleepy';
    case 'working':
      return 'working';
    case 'proud':
      return 'proud';
    default:
      break;
  }
  if (activeClip === 'sleep') return 'sleepy';
  if (
    activeClip === 'desk-laptop' ||
    activeClip === 'desk-audit' ||
    activeClip === 'desk-images' ||
    activeClip === 'desk-orders' ||
    activeClip === 'organize-shelves' ||
    activeClip === 'clean-desk'
  ) {
    return 'working';
  }
  if (activeClip === 'pack-order') return 'proud';
  return 'happy';
}

/**
 * Animates the rigged 3D mascot smoothly across all 9 facial expressions, natural eye blinking
 * & pupil gaze, interactive customer cart reactions, AND the full 24-hour Bikaner House
 * store-employee routine (desk/laptop work, eating, tea break, packing orders, shelf organising,
 * desk cleaning, and sleeping with Zzzs).
 */
export function updateBikanerMascotPose(rig: BikanerMascotRig, input: MascotAnimInput): void {
  const {
    mood,
    expression,
    activityClip = null,
    showWorkspaceProps = false,
    speakingToCustomer = false,
    elapsed,
    dt,
    targetYaw,
    targetPitch,
    targetRoll,
    spinOffsetRad,
    reducedMotion,
  } = input;
  const lambda = 7.5;
  const props = rig.activityProps;
  const face = rig.faceRig;

  // Determine whether an urgent customer cart/reaction or explicit emotion temporarily overrides the hourly routine
  const isUrgentEmotion =
    mood === 'happy' ||
    mood === 'excited' ||
    mood === 'celebrate' ||
    mood === 'thinking' ||
    mood === 'curious' ||
    mood === 'sad' ||
    mood === 'surprised' ||
    mood === 'proud' ||
    mood === 'sleepy';

  const activeClip: MascotActivityClip | null =
    !isUrgentEmotion && mood !== 'walk-air' ? activityClip : null;

  const activeExpr: MascotExpression =
    expression ?? mapMoodToExpression(mood, activeClip, speakingToCustomer);

  const isDeskClip =
    activeClip === 'desk-laptop' ||
    activeClip === 'desk-audit' ||
    activeClip === 'desk-images' ||
    activeClip === 'desk-orders';
  const showDesk = showWorkspaceProps && (isDeskClip || activeClip === 'clean-desk');
  const showTea = activeClip === 'drink-tea';
  const showSnack = activeClip === 'eat-snack';
  const showClipboard = activeClip === 'organize-shelves' || activeClip === 'relax-read';
  const showDuster = activeClip === 'clean-desk';
  const showPackParcel = showWorkspaceProps && activeClip === 'pack-order';
  const showSleepZ =
    (activeClip === 'sleep' || activeExpr === 'sleepy') && !speakingToCustomer;

  props.deskGroup.visible = showDesk;
  props.teaCupGroup.visible = showTea;
  props.snackGroup.visible = showSnack;
  props.clipboardGroup.visible = showClipboard;
  props.dusterGroup.visible = showDuster;
  props.packParcelGroup.visible = showPackParcel;
  props.sleepZGroup.visible = showSleepZ;

  // Compute organic non-mechanical eye blinking, sleepy eyelid droop, yawn, and dynamic gaze
  const blinkGaze = computeBlinkAndGaze(activeExpr, elapsed, speakingToCustomer);
  const fullSleepClosed = activeClip === 'sleep' && !speakingToCustomer;
  const targetClosure = reducedMotion
    ? fullSleepClosed
      ? 1.0
      : activeExpr === 'sleepy'
        ? 0.52
        : 0
    : fullSleepClosed
      ? 1.0
      : blinkGaze.eyelidClosure;

  const eyelidVisible = targetClosure > 0.04;
  face.leftEyelid.visible = eyelidVisible;
  face.rightEyelid.visible = eyelidVisible;
  const lidScaleY = Math.max(0.01, targetClosure * 1.15);
  const lidPosY = 0.165 - targetClosure * 0.16;
  face.leftEyelid.scale.y = lidScaleY;
  face.rightEyelid.scale.y = lidScaleY;
  face.leftEyelid.position.y = lidPosY;
  face.rightEyelid.position.y = lidPosY;

  // Natural pupil gaze movement (looks left/right, upward when thinking, downward when sad/working)
  const targetGazeX = reducedMotion ? 0 : blinkGaze.gazeX * 0.048;
  const targetGazeY = reducedMotion ? 0 : blinkGaze.gazeY * 0.042;
  face.leftGazeGroup.position.x = THREE.MathUtils.damp(
    face.leftGazeGroup.position.x,
    targetGazeX,
    10,
    dt
  );
  face.rightGazeGroup.position.x = THREE.MathUtils.damp(
    face.rightGazeGroup.position.x,
    targetGazeX,
    10,
    dt
  );
  face.leftGazeGroup.position.y = THREE.MathUtils.damp(
    face.leftGazeGroup.position.y,
    targetGazeY,
    10,
    dt
  );
  face.rightGazeGroup.position.y = THREE.MathUtils.damp(
    face.rightGazeGroup.position.y,
    targetGazeY,
    10,
    dt
  );

  // Select authentic 3D mouth geometry based on active expression (NOT always smiling!)
  const isYawning = activeExpr === 'sleepy' && blinkGaze.yawnWeight > 0.22;
  const activeMouthShape: 'smile' | 'pout' | 'openO' | 'focused' =
    speakingToCustomer
      ? 'smile'
      : activeExpr === 'sad'
        ? 'pout'
        : activeExpr === 'surprised' || isYawning
          ? 'openO'
          : activeExpr === 'working' || activeExpr === 'thinking' || activeExpr === 'sleepy'
            ? 'focused'
            : 'smile';

  face.smileMouth.visible = activeMouthShape === 'smile';
  face.poutMouth.visible = activeMouthShape === 'pout';
  face.openOMouth.visible = activeMouthShape === 'openO';
  face.focusedMouth.visible = activeMouthShape === 'focused';

  // Eye size nuance per expression (wide for surprised/excited, slightly focused for working)
  const targetEyeScale =
    activeExpr === 'surprised'
      ? 1.13
      : activeExpr === 'excited'
        ? 1.07
        : activeExpr === 'working'
          ? 0.94
          : 1.0;
  face.leftEyeGroup.scale.setScalar(
    THREE.MathUtils.damp(face.leftEyeGroup.scale.x, targetEyeScale, 9, dt)
  );
  face.rightEyeGroup.scale.setScalar(
    THREE.MathUtils.damp(face.rightEyeGroup.scale.x, targetEyeScale, 9, dt)
  );

  if (reducedMotion) {
    rig.bodyGroup.position.y = THREE.MathUtils.damp(rig.bodyGroup.position.y, 0, lambda, dt);
    rig.root.rotation.y = THREE.MathUtils.damp(rig.root.rotation.y, 0.14, lambda, dt);
    rig.root.rotation.x = THREE.MathUtils.damp(rig.root.rotation.x, 0, lambda, dt);
    rig.root.rotation.z = THREE.MathUtils.damp(rig.root.rotation.z, 0, lambda, dt);
    rig.leftArmPivot.rotation.set(0, 0, 0.25);
    rig.rightArmPivot.rotation.set(0, 0, -0.2);
    rig.leftLegPivot.rotation.set(0, 0, 0);
    rig.rightLegPivot.rotation.set(0, 0, 0);
    return;
  }

  let bodyY = Math.sin(elapsed * 2.4) * 0.08;
  let bodyScaleY = 1.0;
  let leftArmZ = 0.22 + Math.sin(elapsed * 2.4) * 0.08;
  let leftArmX = 0.0;
  let rightArmZ = -0.2 + Math.cos(elapsed * 2.4) * 0.1;
  let rightArmX = 0.0;
  let leftLegX = Math.sin(elapsed * 3.8) * 0.24;
  let rightLegX = -Math.sin(elapsed * 3.8) * 0.24;
  let leftBrowOffsetY = 0;
  let rightBrowOffsetY = 0;
  let leftBrowTilt = 0.08;
  let rightBrowTilt = -0.08;
  let mouthScaleY = 1.0;
  let mouthScaleX = 1.0;
  let extraYaw = 0;
  let extraPitch = 0;
  let extraRoll = 0;

  if (speakingToCustomer || mood === 'wave' || mood === 'greeting') {
    // Turns warmly toward the shopper with lively talking mouth + friendly wave
    bodyY = Math.sin(elapsed * 3.4) * 0.09;
    rightArmZ = 0.92 + Math.sin(elapsed * 11.5) * 0.32;
    rightArmX = -0.18;
    leftArmZ = 0.28 + Math.sin(elapsed * 4.2) * 0.08;
    leftLegX = Math.sin(elapsed * 3.2) * 0.14;
    rightLegX = -Math.sin(elapsed * 3.2) * 0.14;
    leftBrowOffsetY = 0.04;
    rightBrowOffsetY = 0.04;
    mouthScaleY = speakingToCustomer ? 0.88 + Math.abs(Math.sin(elapsed * 10.5)) * 0.36 : 1.12;
  } else if (mood === 'walk-air') {
    bodyY = Math.sin(elapsed * 4.2) * 0.08;
    leftLegX = Math.sin(elapsed * 7.2) * 0.52;
    rightLegX = -Math.sin(elapsed * 7.2) * 0.52;
    leftArmX = -Math.sin(elapsed * 7.2) * 0.34;
    rightArmX = Math.sin(elapsed * 7.2) * 0.34;
    leftArmZ = 0.15;
    rightArmZ = -0.15;
  } else if (activeExpr === 'excited' || mood === 'celebrate') {
    const bounce = Math.abs(Math.sin(elapsed * 10.5));
    bodyY = bounce * 0.3;
    bodyScaleY = 1.0 + bounce * 0.07;
    extraRoll = Math.sin(elapsed * 10.5) * 0.14;
    if (mood === 'celebrate') {
      extraYaw = elapsed * 4.8;
    }
    leftArmZ = -0.82 - Math.sin(elapsed * 13.0) * 0.26;
    rightArmZ = 0.82 + Math.cos(elapsed * 13.0) * 0.26;
    leftLegX = Math.sin(elapsed * 13.0) * 0.48;
    rightLegX = -Math.sin(elapsed * 13.0) * 0.48;
    leftBrowOffsetY = 0.075;
    rightBrowOffsetY = 0.075;
    mouthScaleY = 1.26;
    mouthScaleX = 1.12;
  } else if (activeExpr === 'surprised') {
    // Wide eyes, open O-mouth, raised eyebrows & quick recoil pop
    const jolt = Math.abs(Math.sin(elapsed * 4.2)) * 0.12;
    bodyY = 0.08 + jolt;
    bodyScaleY = 1.04;
    extraPitch = -0.06;
    leftArmZ = -0.68;
    leftArmX = -0.35;
    rightArmZ = 0.68;
    rightArmX = -0.35;
    leftLegX = -0.18;
    rightLegX = 0.18;
    leftBrowOffsetY = 0.095;
    rightBrowOffsetY = 0.095;
    leftBrowTilt = 0.18;
    rightBrowTilt = -0.18;
    mouthScaleY = 1.08 + Math.sin(elapsed * 6.0) * 0.08;
    mouthScaleX = 1.04;
  } else if (activeExpr === 'sad') {
    // Cute gentle empty-bag pout: lowered drooping brows, slight forward lean, drooping arms
    bodyY = -0.06 + Math.sin(elapsed * 1.6) * 0.03;
    extraPitch = 0.11;
    extraRoll = Math.sin(elapsed * 1.2) * 0.05;
    leftArmZ = 0.56;
    leftArmX = 0.12;
    rightArmZ = -0.56;
    rightArmX = 0.12;
    leftLegX = Math.sin(elapsed * 1.6) * 0.06;
    rightLegX = -Math.sin(elapsed * 1.6) * 0.06;
    leftBrowOffsetY = -0.035;
    rightBrowOffsetY = -0.035;
    leftBrowTilt = 0.28; // inner brows angled gently upward for sympathetic puppy-dog look
    rightBrowTilt = -0.28;
    mouthScaleX = 1.0;
    mouthScaleY = 1.0;
  } else if (activeExpr === 'thinking') {
    // Glove raised thoughtfully near face/chin, head tilted, eyes looking upward-right
    bodyY = Math.sin(elapsed * 1.9) * 0.05;
    extraRoll = 0.12;
    extraYaw = 0.12;
    rightArmZ = 0.68;
    rightArmX = -0.68;
    leftArmZ = 0.42;
    leftArmX = 0.06;
    leftLegX = Math.sin(elapsed * 1.9) * 0.1;
    rightLegX = -Math.sin(elapsed * 1.9) * 0.1;
    leftBrowOffsetY = -0.015;
    rightBrowOffsetY = 0.065; // inquisitive raised right brow
    leftBrowTilt = -0.14;
    rightBrowTilt = -0.08;
    mouthScaleY = 0.92;
    mouthScaleX = 0.88;
  } else if (activeExpr === 'proud') {
    // Confident smile, gloves resting proudly on waist, slight chest puff & rhythmic bob
    const strut = Math.sin(elapsed * 3.0);
    bodyY = 0.05 + Math.abs(strut) * 0.07;
    bodyScaleY = 1.03;
    extraPitch = -0.08;
    extraYaw = Math.sin(elapsed * 1.5) * 0.14;
    leftArmZ = 0.64;
    leftArmX = -0.18;
    rightArmZ = -0.64;
    rightArmX = -0.18;
    leftLegX = strut * 0.14;
    rightLegX = -strut * 0.14;
    leftBrowOffsetY = 0.045;
    rightBrowOffsetY = 0.045;
    leftBrowTilt = -0.05;
    rightBrowTilt = 0.05;
    mouthScaleX = 1.1;
    mouthScaleY = 1.06;
  } else if (activeExpr === 'curious') {
    // Head tilted inquisitively, one brow slightly higher, eyes looking left & right
    bodyY = Math.sin(elapsed * 2.8) * 0.07;
    extraRoll = -0.13;
    extraYaw = Math.sin(elapsed * 1.2) * 0.22;
    leftArmZ = -0.22;
    rightArmZ = 0.34;
    rightArmX = -0.2;
    leftLegX = Math.sin(elapsed * 3.8) * 0.2;
    rightLegX = -Math.sin(elapsed * 3.8) * 0.2;
    leftBrowOffsetY = 0.065;
    rightBrowOffsetY = 0.01;
    leftBrowTilt = 0.16;
    rightBrowTilt = -0.06;
    mouthScaleY = 0.78;
    mouthScaleX = 0.86;
  } else if (activeExpr === 'sleepy' || activeClip === 'sleep') {
    // Drowsy swaying / peaceful resting pose with half-closed eyes, yawn cycle & rising Zs
    const breath = Math.sin(elapsed * 1.75);
    bodyY = (activeClip === 'sleep' ? -0.16 : -0.05) + breath * 0.025;
    bodyScaleY = 1.0 + breath * 0.04;
    extraPitch = activeClip === 'sleep' ? -0.14 : 0.06;
    extraRoll = 0.12 + Math.sin(elapsed * 0.9) * 0.04;
    leftArmZ = 0.44;
    rightArmZ = isYawning ? 0.58 : -0.44;
    rightArmX = isYawning ? -0.58 : 0.0;
    leftLegX = activeClip === 'sleep' ? -0.52 : -0.1;
    rightLegX = activeClip === 'sleep' ? -0.38 : 0.1;
    leftBrowOffsetY = -0.032;
    rightBrowOffsetY = -0.032;
    leftBrowTilt = 0.16;
    rightBrowTilt = -0.16;
    mouthScaleX = isYawning ? 0.95 + blinkGaze.yawnWeight * 0.25 : 0.72;
    mouthScaleY = isYawning ? 0.85 + blinkGaze.yawnWeight * 0.45 : 0.72;
    props.sleepZItems.forEach((zObj, idx) => {
      const phase = (elapsed * 0.45 + idx * 0.33) % 1;
      zObj.position.y = 1.0 + phase * 0.72;
      zObj.position.x = 0.26 + phase * 0.35 + Math.sin(elapsed * 2.0 + idx) * 0.06;
      const s = Math.sin(phase * Math.PI) * (0.7 + idx * 0.18);
      zObj.scale.setScalar(Math.max(0.01, s));
    });
  } else if (isDeskClip) {
    // Sitting at the mini Bikaner House store desk typing on the laptop & moving mouse
    bodyY = -0.06 + Math.sin(elapsed * 2.2) * 0.025;
    extraPitch = 0.12;
    extraYaw = Math.sin(elapsed * 1.4) * 0.14;
    leftLegX = -0.92;
    rightLegX = -0.92;
    leftArmZ = -0.18;
    leftArmX = -0.82 + Math.sin(elapsed * 14.0) * 0.14;
    if (activeClip === 'desk-images') {
      // Moving mouse to inspect & tidy product thumbnails on screen
      rightArmZ = -0.08 + Math.sin(elapsed * 4.2) * 0.18;
      rightArmX = -0.78 + Math.cos(elapsed * 4.2) * 0.08;
      props.mouseMesh.position.x = 0.42 + Math.sin(elapsed * 4.2) * 0.09;
      props.mouseMesh.position.z = -0.02 + Math.cos(elapsed * 4.2) * 0.06;
    } else {
      rightArmZ = 0.18;
      rightArmX = -0.82 + Math.cos(elapsed * 14.0) * 0.14;
      props.mouseMesh.position.set(0.42, 0.105, -0.02);
    }
    props.laptopLidPivot.rotation.x = 0.24 + Math.sin(elapsed * 1.2) * 0.02;
    leftBrowOffsetY = -0.015;
    rightBrowOffsetY = -0.015;
    leftBrowTilt = -0.14; // focused determination
    rightBrowTilt = 0.14;
    mouthScaleY = 0.92;
    mouthScaleX = 0.95;
  } else if (activeClip === 'drink-tea') {
    const sipPhase = (Math.sin(elapsed * 1.8) + 1) * 0.5;
    bodyY = Math.sin(elapsed * 2.0) * 0.04;
    extraRoll = -0.05 * sipPhase;
    rightArmZ = 0.18 + sipPhase * 0.58;
    rightArmX = -0.35 - sipPhase * 0.55;
    leftArmZ = 0.25;
    leftLegX = Math.sin(elapsed * 2.0) * 0.12;
    rightLegX = -Math.sin(elapsed * 2.0) * 0.12;
    leftBrowOffsetY = 0.03 * sipPhase;
    rightBrowOffsetY = 0.03 * sipPhase;
    mouthScaleY = 0.72 + sipPhase * 0.25;
    props.teaSteamPuffs.forEach((puff, idx) => {
      const cycle = (elapsed * 0.9 + idx * 0.33) % 1;
      puff.position.y = 0.12 + cycle * 0.26;
      puff.position.x = Math.sin(elapsed * 2.6 + idx * 2) * 0.035;
      const s = 0.45 + Math.sin(cycle * Math.PI) * 0.85;
      puff.scale.setScalar(s);
    });
  } else if (activeClip === 'eat-snack') {
    const biteCycle = (elapsed * 0.55) % 1;
    const lifting = biteCycle < 0.42 ? Math.sin((biteCycle / 0.42) * Math.PI) : 0;
    const chewing = biteCycle >= 0.35 ? Math.abs(Math.sin(elapsed * 13.5)) : 0;
    bodyY = Math.sin(elapsed * 2.6) * 0.05 + chewing * 0.025;
    rightArmZ = 0.16 + lifting * 0.62;
    rightArmX = -0.32 - lifting * 0.68;
    leftArmZ = 0.26 + Math.sin(elapsed * 3.0) * 0.06;
    leftLegX = Math.sin(elapsed * 2.8) * 0.16;
    rightLegX = -Math.sin(elapsed * 2.8) * 0.16;
    leftBrowOffsetY = 0.045;
    rightBrowOffsetY = 0.045;
    mouthScaleY = 0.62 + chewing * 0.52;
    mouthScaleX = 0.9 + chewing * 0.18;
  } else if (activeClip === 'pack-order') {
    const cycle = (elapsed * 0.48) % 1;
    const liftArc = Math.sin(cycle * Math.PI);
    bodyY = cycle > 0.78 ? Math.abs(Math.sin((cycle - 0.78) * Math.PI * 4.5)) * 0.15 : 0.03;
    leftArmZ = -0.25 - liftArc * 0.55;
    rightArmZ = 0.25 + liftArc * 0.55;
    leftArmX = -0.55 + liftArc * 0.25;
    rightArmX = -0.55 + liftArc * 0.25;
    props.packParcelGroup.position.set(
      Math.sin(cycle * Math.PI * 2) * 0.06,
      0.15 + liftArc * 0.98 - (cycle > 0.65 ? (cycle - 0.65) * 1.15 : 0),
      0.48 * (1 - cycle * 0.9)
    );
    props.packParcelGroup.rotation.y = elapsed * 2.2;
    const parcelVisibleScale = cycle > 0.85 ? Math.max(0.01, (1 - cycle) / 0.15) : 1.0;
    props.packParcelGroup.scale.setScalar(parcelVisibleScale);
    leftBrowOffsetY = 0.04;
    rightBrowOffsetY = 0.04;
    mouthScaleY = 1.12;
  } else if (activeClip === 'wake-stretch' || activeClip === 'prepare-work') {
    const stretch = (Math.sin(elapsed * 2.2) + 1) * 0.5;
    bodyY = stretch * 0.14;
    bodyScaleY = 1.0 + stretch * 0.075;
    leftArmZ = -0.45 - stretch * 0.78;
    rightArmZ = 0.45 + stretch * 0.78;
    leftLegX = Math.sin(elapsed * 3.0) * 0.18;
    rightLegX = -Math.sin(elapsed * 3.0) * 0.18;
    leftBrowOffsetY = 0.05 * stretch;
    rightBrowOffsetY = 0.05 * stretch;
    mouthScaleY = 1.05 + stretch * 0.25;
  } else if (activeClip === 'organize-shelves' || activeClip === 'relax-read') {
    bodyY = Math.sin(elapsed * 2.3) * 0.05;
    extraYaw = -0.14 + Math.sin(elapsed * 1.5) * 0.18;
    leftArmZ = -0.24;
    leftArmX = -0.62;
    rightArmZ = activeClip === 'organize-shelves' ? 0.35 + Math.sin(elapsed * 4.5) * 0.24 : -0.16;
    rightArmX = activeClip === 'organize-shelves' ? -0.42 : -0.18;
    leftLegX = Math.sin(elapsed * 2.4) * 0.14;
    rightLegX = -Math.sin(elapsed * 2.4) * 0.14;
    leftBrowOffsetY = -0.01;
    rightBrowOffsetY = -0.01;
    leftBrowTilt = -0.1;
    rightBrowTilt = 0.1;
    mouthScaleY = 0.96;
  } else if (activeClip === 'clean-desk') {
    bodyY = Math.abs(Math.sin(elapsed * 5.2)) * 0.06;
    props.laptopLidPivot.rotation.x = -1.42;
    rightArmZ = 0.12 + Math.sin(elapsed * 7.5) * 0.38;
    rightArmX = -0.78;
    leftArmZ = 0.22;
    leftLegX = -0.3;
    rightLegX = -0.3;
    extraRoll = Math.sin(elapsed * 7.5) * 0.08;
    mouthScaleY = 1.05;
  } else if (activeExpr === 'working') {
    // Focused working pose even without desk prop
    bodyY = Math.sin(elapsed * 2.4) * 0.04;
    extraPitch = 0.08;
    leftArmZ = -0.15;
    leftArmX = -0.58 + Math.sin(elapsed * 10.0) * 0.1;
    rightArmZ = 0.15;
    rightArmX = -0.58 + Math.cos(elapsed * 10.0) * 0.1;
    leftBrowOffsetY = -0.018;
    rightBrowOffsetY = -0.018;
    leftBrowTilt = -0.16;
    rightBrowTilt = 0.16;
    mouthScaleX = 0.96;
    mouthScaleY = 0.94;
  } else if (mood === 'happy' || activeExpr === 'happy') {
    const hop = mood === 'happy' ? Math.abs(Math.sin(elapsed * 8.5)) : Math.sin(elapsed * 2.6) * 0.35 + 0.35;
    bodyY = mood === 'happy' ? hop * 0.26 : Math.sin(elapsed * 2.4) * 0.08;
    bodyScaleY = mood === 'happy' ? 1 + hop * 0.055 : 1.0;
    leftArmZ = mood === 'happy' ? -0.52 - hop * 0.32 : 0.22 + Math.sin(elapsed * 2.4) * 0.08;
    rightArmZ = mood === 'happy' ? 0.72 + hop * 0.38 : -0.2 + Math.cos(elapsed * 2.4) * 0.1;
    leftLegX = mood === 'happy' ? -hop * 0.42 : Math.sin(elapsed * 3.4) * 0.2;
    rightLegX = mood === 'happy' ? hop * 0.42 : -Math.sin(elapsed * 3.4) * 0.2;
    leftBrowOffsetY = 0.05;
    rightBrowOffsetY = 0.05;
    mouthScaleY = mood === 'happy' ? 1.22 : 1.06;
    mouthScaleX = mood === 'happy' ? 1.1 : 1.02;
  }

  // Smooth exponential damping so transitions between expressions & activities never snap robotically
  rig.bodyGroup.position.y = THREE.MathUtils.damp(rig.bodyGroup.position.y, bodyY, lambda, dt);
  rig.bodyGroup.scale.y = THREE.MathUtils.damp(rig.bodyGroup.scale.y, bodyScaleY, lambda, dt);
  rig.bodyGroup.scale.x = THREE.MathUtils.damp(
    rig.bodyGroup.scale.x,
    1 / Math.sqrt(bodyScaleY),
    lambda,
    dt
  );

  // When speaking to customer, gently face the camera cleanly
  const effectiveYaw = speakingToCustomer ? 0.08 : targetYaw + spinOffsetRad + extraYaw;

  rig.root.rotation.y = THREE.MathUtils.damp(rig.root.rotation.y, effectiveYaw, 5.5, dt);
  rig.root.rotation.x = THREE.MathUtils.damp(
    rig.root.rotation.x,
    targetPitch + extraPitch,
    6.0,
    dt
  );
  rig.root.rotation.z = THREE.MathUtils.damp(
    rig.root.rotation.z,
    targetRoll + extraRoll,
    6.0,
    dt
  );

  rig.leftArmPivot.rotation.z = THREE.MathUtils.damp(rig.leftArmPivot.rotation.z, leftArmZ, lambda, dt);
  rig.leftArmPivot.rotation.x = THREE.MathUtils.damp(rig.leftArmPivot.rotation.x, leftArmX, lambda, dt);
  rig.rightArmPivot.rotation.z = THREE.MathUtils.damp(rig.rightArmPivot.rotation.z, rightArmZ, lambda, dt);
  rig.rightArmPivot.rotation.x = THREE.MathUtils.damp(rig.rightArmPivot.rotation.x, rightArmX, lambda, dt);

  rig.leftLegPivot.rotation.x = THREE.MathUtils.damp(rig.leftLegPivot.rotation.x, leftLegX, lambda, dt);
  rig.rightLegPivot.rotation.x = THREE.MathUtils.damp(rig.rightLegPivot.rotation.x, rightLegX, lambda, dt);

  rig.leftBrow.position.y = THREE.MathUtils.damp(
    rig.leftBrow.position.y,
    0.495 + leftBrowOffsetY,
    lambda,
    dt
  );
  rig.rightBrow.position.y = THREE.MathUtils.damp(
    rig.rightBrow.position.y,
    0.495 + rightBrowOffsetY,
    lambda,
    dt
  );
  rig.leftBrow.rotation.z = THREE.MathUtils.damp(rig.leftBrow.rotation.z, leftBrowTilt, lambda, dt);
  rig.rightBrow.rotation.z = THREE.MathUtils.damp(rig.rightBrow.rotation.z, rightBrowTilt, lambda, dt);

  rig.mouthGroup.scale.y = THREE.MathUtils.damp(rig.mouthGroup.scale.y, mouthScaleY, lambda, dt);
  rig.mouthGroup.scale.x = THREE.MathUtils.damp(rig.mouthGroup.scale.x, mouthScaleX, lambda, dt);
}

/**
 * Exports the current rigged 3D Bikaner House shopping-bag mascot as a genuine binary .glb file
 * for Blender/Maya inspection or external 3D asset pipelines.
 */
export async function exportBikanerMascotGLB(rig: BikanerMascotRig): Promise<Blob> {
  const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
  const exporter = new GLTFExporter();
  const p = rig.activityProps;
  const f = rig.faceRig;
  const savedVisibility = [
    p.deskGroup.visible,
    p.teaCupGroup.visible,
    p.snackGroup.visible,
    p.clipboardGroup.visible,
    p.dusterGroup.visible,
    p.packParcelGroup.visible,
    p.sleepZGroup.visible,
    f.smileMouth.visible,
    f.poutMouth.visible,
    f.openOMouth.visible,
    f.focusedMouth.visible,
  ];
  p.deskGroup.visible = false;
  p.teaCupGroup.visible = false;
  p.snackGroup.visible = false;
  p.clipboardGroup.visible = false;
  p.dusterGroup.visible = false;
  p.packParcelGroup.visible = false;
  p.sleepZGroup.visible = false;
  f.smileMouth.visible = true;
  f.poutMouth.visible = false;
  f.openOMouth.visible = false;
  f.focusedMouth.visible = false;

  try {
    return await new Promise<Blob>((resolve, reject) => {
      exporter.parse(
        rig.root,
        (result) => {
          if (result instanceof ArrayBuffer) {
            resolve(new Blob([result], { type: 'model/gltf-binary' }));
          } else {
            resolve(new Blob([JSON.stringify(result)], { type: 'model/gltf+json' }));
          }
        },
        (err) => reject(err),
        { binary: true }
      );
    });
  } finally {
    [
      p.deskGroup.visible,
      p.teaCupGroup.visible,
      p.snackGroup.visible,
      p.clipboardGroup.visible,
      p.dusterGroup.visible,
      p.packParcelGroup.visible,
      p.sleepZGroup.visible,
      f.smileMouth.visible,
      f.poutMouth.visible,
      f.openOMouth.visible,
      f.focusedMouth.visible,
    ] = savedVisibility;
  }
}
