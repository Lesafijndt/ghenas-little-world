import { yardWallPatch, yardWallCrop, yardWallDoor, wallDoorVerticalScale, featherWallPatch, advanceDoorPose } from "./yardDoor";
import { catPetPositions, pettingBlend, pettingGeometry, type CatPetVisit } from "./catPetting";
import { revisedCats, rollNames, storeCatSprite, rollingPoseBlend, mainCatBounds } from "./catArt";
import { catLifePoses, blendCatLife, quietCatLife, type CatLifePose } from "./catLife";
import { leisureClearing } from "./gardenLayout";
import { drawHumanHeadRig } from "./humanHeadRig";
import type { HumanMotionState } from "./humanMotion";
import type { HouseholdVisit } from "./household";
import { drawHouseholdProps, householdBlend, householdArt, drawCocoonStand, householdGesture } from "./householdArt";
import type { OwnerVisit } from "./ownerAttention";
import { activityMotion } from "./activities";
import { drawActivityProps } from "./activityArt";
import { irinaVisitPose } from "./gaze";
import { portraitStage, encounterScenes, portraitFamily } from "./portraits";
import { containIllustration, encounterSceneLayout, illustrationCompact, type IllustrationMode } from "./sceneLayout";
import { walkingEnabled } from "./routines";
import { encounterProgress, type Encounter } from "./encounters";
import { drawRig, motionPose } from "./rig";
import { windPose, butterflyPose, wrapCaption } from "./motion";
import { storySizes, affectionAnchors } from "./dimensions";
import {
  cast,
  places,
  props,
  type StoryState,
  WORLD,
  actorPose,
  actorSprite,
  actorTime,
} from "./simulation";
const doorFrames=new WeakMap<StoryState,{time:number;open:number}>();
const catLifeFrames = new WeakMap<StoryState,{time:number;poses:Record<string,CatLifePose>}>();
export const inspectCatLife = (s:StoryState) => catLifeFrames.get(s)?.poses || {};
export type View = {
  width: number;
  height: number;
  zoom: number;
  cameraX: number;
  cameraY: number;
  time: number;
  weather: string;
  reduced: boolean;
  photo: boolean;
  accent: string;
  visit: Encounter | null;
  ownerVisit?: OwnerVisit | null;
  household?: HouseholdVisit | null;
  catPetting?: CatPetVisit | null;
  householdOpacity?: number;
  humanMotion?: HumanMotionState;
  illustrationMode?: IllustrationMode;
  reactions: Record<string, number>;
};
export const assetPaths: Record<string, string> = {
  "yard-wall-closed": "/storybook/yard-wall-closed-v2.webp",
  "yard-wall-open": "/storybook/yard-wall-open-v2.webp",
  garden: "/storybook/garden.webp",
  "human-heads": "/storybook/veil-square-turns.webp",
  "human-head-blinks": "/storybook/veil-square-blinks.webp",
  gazebo: "/storybook/gazebo.webp",
  ghena: "/storybook/ghena.webp",
  flight: "/storybook/ghena-flight.webp",
  "totosha-flight": "/storybook/totosha-flight.webp",
  "life-base": "/storybook/veiled-chores.webp",
  "life-leisure": "/storybook/veiled-cocoon-phone.webp",
  rest: "/storybook/ghena-rest.webp",
  cats: "/storybook/cats.webp",
  "cat-revisions": "/storybook/cat-revisions-v2.webp",
  "cat-rolls": "/storybook/cat-rolls-v2.webp",
  "irina-pet-cat": "/storybook/veiled-pet-cat.webp",
  friends: "/storybook/riki-hens.webp",
  irina: "/storybook/veiled-world-v3.webp",
  "irina-kiss": "/storybook/veiled-world-kiss-v3.webp",
  newcomers: "/storybook/newcomers.webp",
  house: "/storybook/rooster-house.webp",
  portrait: portraitFamily.base,
  ...Object.fromEntries(Object.entries(encounterScenes).map(([kind, path]) => ["scene-" + kind, path])),
  walking: "/storybook/cats-walking.webp",
  "irina-walk": "/storybook/veiled-world-walk-v3.webp",
};
export const artFailures = new Set<string>();
export const images = new Map<string, HTMLImageElement | HTMLCanvasElement>();
const spriteOwners=new Map<string,number>();
export function loadArt(onload: () => void) {
  for (const [id, url] of Object.entries(assetPaths)) {
    const im = new Image();
    im.onload = () => {
      artFailures.delete(id);
      images.set(id, im);
      if (id === "irina-walk") walkingEnabled.add("irina");
      if (id === "garden") {
        const fg = document.createElement("canvas");
        fg.width = 600;
        fg.height = 310;
        const f = fg.getContext("2d")!;
        f.drawImage(
          im,
          0,
          0,
          im.width * 0.28,
          im.height * 0.29,
          0,
          0,
          600,
          310,
        );
        f.globalCompositeOperation = "destination-in";
        const fade = f.createLinearGradient(0, 0, 520, 280);
        fade.addColorStop(0, "rgba(0,0,0,.95)");
        fade.addColorStop(0.58, "rgba(0,0,0,.7)");
        fade.addColorStop(1, "rgba(0,0,0,0)");
        f.fillStyle = fade;
        f.fillRect(0, 0, 600, 310);
        const vertical = f.createLinearGradient(0, 0, 0, 310);
        vertical.addColorStop(0, "rgba(0,0,0,1)");
        vertical.addColorStop(0.25, "rgba(0,0,0,1)");
        vertical.addColorStop(0.75, "rgba(0,0,0,0)");
        vertical.addColorStop(1, "rgba(0,0,0,0)");
        f.fillStyle = vertical;
        f.fillRect(0, 0, 600, 310);
        const horizontal = f.createLinearGradient(0, 0, 600, 0);
        horizontal.addColorStop(0, "rgba(0,0,0,1)");
        horizontal.addColorStop(0.55, "rgba(0,0,0,1)");
        horizontal.addColorStop(1, "rgba(0,0,0,0)");
        f.fillStyle = horizontal;
        f.fillRect(0, 0, 600, 310);
        f.clearRect(599, 0, 1, 310);
        f.clearRect(0, 309, 600, 1);
        images.set("canopy", fg);
      }
      const names =
        id === "cat-revisions" ? revisedCats : id === "cat-rolls" ? rollNames : id === "life-base" ? ["", "", "irina-life-wash", "irina-life-read"]
          : id === "life-leisure" ? ["irina-life-rock", "irina-life-phone"]
          : id === "cats"
          ? ["huigi", "silvestru", "ksiusha", "niunea", "kesha", "grey"]
          : id === "friends"
            ? ["riki-rest", "riki", "hen1", "hen2"]
            : id === "newcomers"
              ? [
                  "cucosane",
                  "totosha",
                  "suzi",
                  "felix",
                  "hedgehog",
                  "huigi-funny",
                ]
              : id === "walking"
                ? [
                    "huigi-walk",
                    "silvestru-walk",
                    "ksiusha-walk",
                    "niunea-walk",
                    "kesha-walk",
                    "suzi-walk",
                    "felix-walk",
                    "grey-walk",
                  ]
                : [];
      if (names.length) {
        const cols = ["cats", "newcomers", "walking", "cat-rolls"].includes(id) ? 3 : 2;
        const rows = id === "cat-rolls" ? 8 : id === "walking" ? 3 : id === "life-leisure" ? 1 : 2;
        names.forEach((name, i) => {
          if(!name || (id!=="cat-revisions" && (spriteOwners.get(name)||0)>0)) return;
          const c = document.createElement("canvas");
          c.width = im.width / cols;
          c.height = im.height / rows;
          c.getContext("2d")!.drawImage(
            im,
            (i % cols) * c.width,
            Math.floor(i / cols) * c.height,
            c.width,
            c.height,
            0,
            0,
            c.width,
            c.height,
          );
          if(id.startsWith("life-")){images.set(name,c);return;}
          if (id === "cat-revisions") {
            // Discard stray edge pixels belonging to adjacent atlas cells.
            const edge = Math.ceil(c.width * .015);
            c.getContext("2d")!.clearRect(0, 0, edge, c.height);
            c.getContext("2d")!.clearRect(c.width-edge, 0, edge, c.height);
            if (name === "suzi") c.getContext("2d")!.clearRect(0, c.height*.97, c.width, c.height*.03);
          }
          const data = c
            .getContext("2d")!
            .getImageData(0, 0, c.width, c.height).data;
          let minX = c.width,
            minY = c.height,
            maxX = 0,
            maxY = 0;
          for (let y = 0; y < c.height; y++)
            for (let x = 0; x < c.width; x++)
              if (data[(y * c.width + x) * 4 + 3] > 220) {
                minX = Math.min(minX, x);
                minY = Math.min(minY, y);
                maxX = Math.max(maxX, x);
                maxY = Math.max(maxY, y);
              }
          if (id === "cat-revisions" || id === "cat-rolls") {
            const main = mainCatBounds(data,c.width,c.height);
            if(main)({minX,minY,maxX,maxY}=main);
          }
          const cropped = document.createElement("canvas");
          minX = Math.max(0, minX - 6);
          minY = Math.max(0, minY - 6);
          maxX = Math.min(c.width - 1, maxX + 6);
          maxY = Math.min(c.height - 1, maxY + 6);
          cropped.width = maxX - minX + 1;
          cropped.height = maxY - minY + 1;
          cropped
            .getContext("2d")!
            .drawImage(
              c,
              minX,
              minY,
              cropped.width,
              cropped.height,
              0,
              0,
              cropped.width,
              cropped.height,
            );
          storeCatSprite(images,spriteOwners,name,cropped,id === "cat-revisions" ? 2 : 0);
          if (name.endsWith("-walk")) walkingEnabled.add(name.replace("-walk", ""));
        });
      }
      onload();
    };
    im.onerror = () => {
      artFailures.add(id);
      onload();
    };
    im.src = url;
  }
}
const portraits = new Map<string, string>();
const facing = new Map<string, number>();
export function portraitUrl(id: string) {
  if (portraits.has(id)) return portraits.get(id)!;
  const image = images.get(id);
  const url =
    image instanceof HTMLCanvasElement
      ? image.toDataURL("image/webp", 0.9)
      : image?.src || "";
  if (url) portraits.set(id, url);
  return url;
}
function sprite(
  ctx: CanvasRenderingContext2D,
  id: string,
  x: number,
  y: number,
  height: number,
  flip = 1,
  angle = 0,
  squash = 1,
  motion = 0,
  speed = 0,
  reaction = 0,
  reduced = false,
  headBias = 0,
  gestureBias = 0,
  humanLife?: HumanMotionState,
  catLife?: CatLifePose,
) {
  if(id === "irina-pet-cat" && (!humanLife || !images.has("human-heads")))return;
  const pose = motionPose(id, motion, speed, reaction, reduced);
  if (!reduced) { pose.head += headBias; pose.gesture += gestureBias;
    if(id === "irina-pet-cat")pose.gesture=Math.sin(motion*2.2)*.035;
  }
  if(catLife&&!reduced){pose.head+=catLife.bow;pose.tail+=catLife.paw*.14;pose.feet+=catLife.paw*.8;}
  const im = images.get(id);
  if (!im) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle+(catLife?.bow||0));
  ctx.scale(flip, squash);
  const w = (height * im.width) / im.height;
  const lifeSpec = Object.values(householdArt).find(spec=>spec.id===id);
  const anchor = id === "irina-pet-cat" ? pettingGeometry.anchor : lifeSpec ? lifeSpec.anchor :
    id === "ghena" || id === "rest"
      ? [0.65, 0.94]
      : (id === "flight" || id === "totosha-flight")
        ? [0.64, 0.88]
        : id === "irina-walk"
          ? [0.45, 0.97]
          : id === "irina" || id === "irina-kiss"
            ? [0.43, 0.975]
            : [0.5, 0.96];
  if ((id === "flight" || id === "totosha-flight")) {
    const flap = motion === 0 ? 1 : 0.88 + Math.sin(motion * 29) * 0.12;
    const seam = -height * anchor[1] + height * 0.5;
    ctx.drawImage(
      im,
      0,
      0,
      im.width,
      im.height * 0.5,
      -w * anchor[0],
      seam - height * 0.5 * flap,
      w,
      height * 0.5 * flap,
    );
    ctx.drawImage(
      im,
      0,
      im.height * 0.5,
      im.width,
      im.height * 0.5,
      -w * anchor[0],
      seam,
      w,
      height * 0.5,
    );
  } else if (
    !drawHumanHeadRig(ctx,id,im,images.get("human-heads"),images.get("human-head-blinks"),-w*anchor[0],-height*anchor[1],w,height,pose,humanLife,flip<0) &&
    !drawRig(ctx, id, im, -w * anchor[0], -height * anchor[1], w, height, pose)
  )
    ctx.drawImage(im, -w * anchor[0], -height * anchor[1], w, height);
  if (id === "ghena" && pose.blink) {
    const ex = w * (0.768 - anchor[0]),
      ey = height * (0.266 - anchor[1]);
    ctx.fillStyle = "#efd78f";
    ctx.beginPath();
    ctx.ellipse(ex, ey, height * 0.019, height * 0.016, 0, 0, 7);
    ctx.fill();
    ctx.strokeStyle = "#9b8058";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(ex, ey - height * 0.004, height * 0.012, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }
  ctx.restore();
}
function shadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  alpha = 0.16,
) {
  ctx.save();
  ctx.fillStyle = `rgba(47,61,35,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, w, w * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
export function renderGarden(
  ctx: CanvasRenderingContext2D,
  s: StoryState,
  v: View,
) {
  const { width: w, height: h, zoom: z } = v,
    t = v.reduced ? 0 : s.elapsed;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#d6dfc4";
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2 - v.cameraX * z, h * 0.55 - v.cameraY * z);
  ctx.scale(z, z);
  const garden = images.get("garden");
  if (garden) ctx.drawImage(garden, 0, 0, WORLD.width, WORLD.height);
  else {
    const g = ctx.createLinearGradient(0, 0, 0, 1800);
    g.addColorStop(0, "#c7dae2");
    g.addColorStop(0.42, "#b4c58c");
    g.addColorStop(1, "#839a64");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 3600, 1800);
    ctx.fillStyle = "#e9d4a6";
    ctx.beginPath();
    ctx.moveTo(200, 1300);
    ctx.bezierCurveTo(900, 900, 2200, 1600, 3400, 1100);
    ctx.lineTo(3420, 1200);
    ctx.bezierCurveTo(2200, 1750, 800, 1040, 200, 1440);
    ctx.fill();
  }
  const oldDoor=doorFrames.get(s),doorOpen=advanceDoorPose(oldDoor?.open||0,s.yardDoorOpen,oldDoor?s.elapsed-oldDoor.time:0,v.reduced);
  doorFrames.set(s,{time:s.elapsed,open:doorOpen});
  const wallClosed=images.get("yard-wall-closed"),wallOpen=images.get("yard-wall-open");
  if(wallClosed&&wallOpen){
    const patch=yardWallPatch,archY=yardWallDoor.archTop/yardWallCrop.height*patch.height;
    ctx.save();ctx.translate(patch.x,patch.y+archY);ctx.scale(1,wallDoorVerticalScale);
    ctx.drawImage(featherWallPatch(wallClosed),0,-archY,patch.width,patch.height);
    if(doorOpen>0){ctx.save();ctx.globalAlpha=doorOpen;
      ctx.drawImage(featherWallPatch(wallOpen),0,-archY,patch.width,patch.height);ctx.restore();}
    ctx.restore();
  }
  // Quiet moving dapple, warm sunbeams and pollen belong to the world, not the UI.
  ctx.save();
  ctx.globalCompositeOperation = "soft-light";
  for (let i = 0; i < 20; i++) {
    ctx.fillStyle = "rgba(255,237,164,.13)";
    ctx.beginPath();
    ctx.ellipse(
      120 + i * 183 + Math.sin(t * 0.23 + i) * 20,
      770 + (i % 4) * 190,
      110,
      18,
      0.3,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.restore();
  // The food and bowl are painted into the scene; only a near sparkle is added.
  for (const p of props)
    if (Math.hypot(p.x - s.x, p.y - s.y) < 150 && !v.photo) {
      ctx.strokeStyle = "rgba(255,248,204,.8)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 24, 5 + Math.sin(t * 2) * 1.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  // Small new path flowers take the locally sampled inspiration color.
  for (let i = 0; i < 14; i++) {
    const x = 1420 + (i % 7) * 32,
      y = 1450 + Math.floor(i / 7) * 35 + Math.sin(i * 4) * 12;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(t * 0.7 + i) * 0.05);
    ctx.strokeStyle = "#6f8a50";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(2, -20);
    ctx.stroke();
    ctx.fillStyle = v.accent;
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(
        2 + Math.cos(a) * 3.5,
        -20 + Math.sin(a) * 3.5,
        3.2,
        1.7,
        a,
        0,
        7,
      );
      ctx.fill();
    }
    ctx.fillStyle = "#eac46c";
    ctx.beginPath();
    ctx.arc(2, -20, 1.8, 0, 7);
    ctx.fill();
    ctx.restore();
  }

  shadow(ctx, 850, 1000, 85, 0.13);
  sprite(ctx, "house", 850, 1000, 190);
  if (!v.photo && Math.hypot(850 - s.x, 1000 - s.y) < 300) {
    ctx.font = '15px "Segoe UI",sans-serif';
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff8df";
    ctx.strokeStyle = "#6e7855";
    ctx.lineWidth = 3;
    ctx.strokeText("Домик Cucosane", 850, 1020);
    ctx.fillText("Домик Cucosane", 850, 1020);
  }
  // Reflections and ripples stay clipped to the painted water surface.
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(2310, 986, 250, 92, 0, 0, Math.PI * 2);
  ctx.clip();
  for (let i = 0; i < 9; i++) {
    const phase = (t * 0.24 + i * 0.13) % 1,
      rx = 8 + phase * 58;
    ctx.strokeStyle = `rgba(255,246,200,${(1 - phase) * 0.25})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(
      2160 + i * 43,
      970 + Math.sin(i * 5) * 45,
      rx,
      rx * 0.19,
      0,
      0,
      Math.PI * 2,
    );
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,250,219,${0.1 + Math.max(0, Math.sin(t * 2 + i)) * 0.17})`;
    ctx.beginPath();
    ctx.moveTo(2160 + i * 40, 980 + Math.sin(i * 3) * 30);
    ctx.lineTo(2178 + i * 40 + Math.sin(t + i) * 7, 980 + Math.sin(i * 3) * 30);
    ctx.stroke();
  }
  ctx.restore();
  const actors = cast.map((a, i) => ({
    ...a,
    x:
      a.x +
      (actorPose(
        a,
        Math.max(0, t - (s.npcDelays[a.id] || 0)),
        v.weather,
        v.time,
      ).x -
        a.x),
    y:
      a.y +
      (actorPose(
        a,
        Math.max(0, t - (s.npcDelays[a.id] || 0)),
        v.weather,
        v.time,
      ).y -
        a.y),
    sprite:
      v.visit?.targetId === a.id
        ? a.id === "riki"
          ? "riki-rest"
          : a.id === "irina" ? irinaVisitPose(v.visit, v.reduced).sprite : a.id
        : actorSprite(
            a,
            Math.max(0, t - (s.npcDelays[a.id] || 0)),
            v.weather,
            v.time,
          ),
    height:
      a.kind === "human"
        ? storySizes.human
        : a.kind === "dog"
          ? storySizes.dog
          : a.kind === "rooster"
            ? storySizes.rooster
            : a.kind === "hen"
              ? storySizes.hen
              : a.kind === "background"
                ? storySizes.background
                : a.kind === "hedgehog"
                  ? storySizes.hedgehog
                  : a.id === "kesha" || (a.id === "grey" && !spriteOwners.get("grey"))
                    ? storySizes.loaf +
                      (storySizes.cat - storySizes.loaf) *
                        actorPose(
                          a,
                          Math.max(0, t - (s.npcDelays[a.id] || 0)),
                          v.weather,
                          v.time,
                        ).walkBlend
                    : storySizes.cat,
    planted:
      v.visit?.targetId === a.id ||
      actorPose(a, Math.max(0, t - (s.npcDelays[a.id] || 0)), v.weather, v.time)
        .planted,
    direction: actorPose(
      a,
      Math.max(0, t - (s.npcDelays[a.id] || 0)),
      v.weather,
      v.time,
    ).direction,
    walkBlend:
      v.visit?.targetId === a.id
        ? 0
        : actorPose(
            a,
            Math.max(0, t - (s.npcDelays[a.id] || 0)),
            v.weather,
            v.time,
          ).walkBlend,
    airHeight: actorPose(a, actorTime(s,a.id), v.weather, v.time).airHeight,
    activity: actorPose(a, actorTime(s,a.id), v.weather, v.time).activity,
    activityProgress: actorPose(a, actorTime(s,a.id), v.weather, v.time).activityProgress,
    socialTarget: actorPose(
      a,
      Math.max(0, t - (s.npcDelays[a.id] || 0)),
      v.weather,
      v.time,
    ).socialTarget,
    player: false,
  }));
  if(v.household) for(const a of actors){const p=v.household.positions[a.id];if(p){
    a.x=p.x;a.y=p.y;a.activity="";a.activityProgress=0;
    const moving=v.household.phase!=="contact";
    a.sprite=a.id==="irina"? (v.visit?.targetId==="irina" ? irinaVisitPose(v.visit,v.reduced).sprite : "irina-walk") : a.kind==="cat" ? a.id+"-walk" : "riki";
    a.walkBlend=0;a.planted=!moving;a.direction=v.household.targets[a.id].x>=v.household.origins[a.id].x?1:-1;
    if(v.household.phase==="return")a.direction*=-1;
    if(a.kind==="cat")a.height=storySizes.cat;

  }}
  if(v.catPetting){
    for(const a of actors){const p=catPetPositions(v.catPetting)[a.id];if(!p)continue;
      a.x=p.x;a.y=p.y;a.activity="";a.activityProgress=0;a.walkBlend=0;
      if(v.visit?.targetId===a.id){a.x=v.visit.target.x;a.y=v.visit.target.y;}
      if(a.kind==='cat'){a.sprite=v.catPetting.phase==='contact'?a.id:a.id+'-walk';a.planted=v.catPetting.phase==='contact';a.direction=v.catPetting.phase==='return'?(v.catPetting.origin.x>=v.catPetting.target.x?1:-1):(v.catPetting.target.x>=v.catPetting.origin.x?1:-1);a.height=storySizes.cat;}
      else {a.sprite="irina";a.planted=true;}
    }
  }
  if(v.ownerVisit) {
    const guest = actors.find(a => a.id === "totosha"), human = actors.find(a => a.id === "irina");
    if(guest && human) {
      guest.x = v.ownerVisit.position.x;
      guest.airHeight = human.y - v.ownerVisit.position.y;
      guest.y = human.y + .5;
      guest.sprite = v.ownerVisit.phase === "contact" ? "totosha" : "totosha-flight";
      guest.height = v.ownerVisit.phase === "contact" ? storySizes.birdGround : storySizes.birdFlight;
      guest.planted = v.ownerVisit.phase === "contact"; guest.direction = v.ownerVisit.phase === "depart" ? -1 : 1;
      human.sprite = v.visit?.targetId === "irina" ? irinaVisitPose(v.visit,v.reduced).sprite : "irina";
      human.walkBlend = 0;human.planted = true;
    }
  }
  let birdX = s.x,
    birdY = s.y - s.height;
  if (v.visit) {
    const a = Math.min(1, v.visit.elapsed / 1.25);
    const k = a * a * (3 - 2 * a);
    const progress = encounterProgress(v.visit),
      strength = progress.approach * progress.settle;
    if (v.visit.targetId === "irina") {
      const ir = v.visit.target,
        anchor =
          v.visit.kind === "kiss"
            ? affectionAnchors.kiss
            : affectionAnchors.hand;
      const sway =
        v.visit.kind === "feed"
          ? Math.sin(t * 6) * 1.5
          : v.visit.kind === "greet"
            ? Math.sin(t * 5) * 2
            : 0;
      birdX += (ir.x + anchor.x - birdX) * strength;
      birdY += (ir.y + anchor.y + sway - birdY) * strength;
    } else {
      const side = s.x < v.visit.target.x ? -1 : 1;
      const targetKind = cast.find((a) => a.id === v.visit!.targetId)?.kind;
      const distance = targetKind === "hedgehog" ? 80 : 55,
        factor = targetKind === "background" ? 0.12 : 1;
      birdX += (v.visit.target.x + side * distance - birdX) * strength * factor;
      birdY += (v.visit.target.y + 12 - birdY) * strength * factor;
    }
  }
  const actionBob =
    s.action === "eat" || s.action === "drink" ? Math.sin(t * 8) * 3 : 0;
  actors.push({
    id: "ghena",
    name: "Гена",
    x: birdX,
    y: v.visit ? v.visit.target.y + 1 : s.y,
    text: "",
    kind: "bird",
    sprite: v.visit
      ? v.visit.targetId === "irina" &&
        encounterProgress(v.visit).phase !== "contact"
        ? "flight"
        : v.visit.pose
      : (s.height > 2 || s.action === "stretch") && images.has("flight")
        ? "flight"
        : ["sleep", "preen", "scratch", "hand"].includes(s.action) &&
            images.has("rest")
          ? "rest"
          : "ghena",
    height:
      v.visit && v.visit.targetId === "irina"
        ? storySizes.birdHand +
          (storySizes.birdGround - storySizes.birdHand) *
            (1 - Math.min(1, v.visit.elapsed / 1.25))
        : storySizes.birdGround +
          (storySizes.birdFlight - storySizes.birdGround) *
            Math.min(1, s.height / 35),
    planted: false,
    direction: s.facing,
    walkBlend: 0,
    socialTarget: "",
    player: true,
    airHeight:0, activity:"",activityProgress:0,
  });
  if (!v.photo && !v.visit) {
    const halo = ctx.createRadialGradient(s.x, s.y, 3, s.x, s.y, 31);
    halo.addColorStop(0, "rgba(255,244,182,.33)");
    halo.addColorStop(1, "rgba(255,244,182,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, 31, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  
  const catLife = catLifePoses(actors.map(a=>({...a,planted:a.planted && (a.kind!=="cat" ||
    actorPose(cast.find(original=>original.id===a.id)!,actorTime(s,a.id)+2.5,v.weather,v.time).planted)})),s.elapsed,{weather:v.weather,hour:v.time,reduced:v.reduced,
    excluded:[...(v.visit?[v.visit.targetId]:[]),...Object.keys(v.household?.positions||{}),...Object.keys(catPetPositions(v.catPetting))]});
  const previousLife=catLifeFrames.get(s);
  const lifeDt=previousLife ? s.elapsed-previousLife.time : 0;
  for(const a of actors) if(a.kind==='cat') {
    const target=catLife[a.id]||quietCatLife();
    if(!images.has(a.id+"-roll-side")) {target.roll=0;target.dust=0;}
    catLife[a.id]=v.reduced||v.visit?.targetId===a.id||v.household?.positions[a.id]||catPetPositions(v.catPetting)[a.id]
      ? quietCatLife() : blendCatLife(previousLife?.poses[a.id]||quietCatLife(),target,lifeDt);
  }
  catLifeFrames.set(s,{time:s.elapsed,poses:catLife});
  const depth = (a:typeof actors[number]) => v.household?.kind === "wash" && a.id === "riki" ? v.household.positions.irina.y + 2 : a.y;
  actors.sort((a, b) => depth(a) - depth(b));
  let gazeboDrawn = false;
  const drawGazebo = () => { sprite(ctx,"gazebo",leisureClearing.gazebo.x,leisureClearing.gazebo.y,leisureClearing.gazebo.height); gazeboDrawn = true; };
  for (const a of actors) {
    if (!gazeboDrawn && depth(a) >= leisureClearing.gazebo.y - 130) drawGazebo();
    const life = catLife[a.id] || quietCatLife();
    const bird = a.player,
      groundY = a.y,
      py = bird ? birdY : a.y - a.airHeight,
      near = Math.hypot(a.x - s.x, a.y - s.y) < 440;
    shadow(
      ctx,
      bird ? s.x : a.x,
      groundY,
      bird ? 21 : a.kind === "human" ? 42 : 31,
      bird ? 0.14 * (1 - s.height / 500) : 0.16,
    );
    const chore = activityMotion(a.activity, a.activityProgress, actorTime(s,a.id), v.reduced);
    if (!bird) drawActivityProps(ctx,a.activity,a.x,a.y,actorTime(s,a.id),chore,"back");
    if (!bird) {
      if (a.planted) facing.set(a.id, a.id === "riki" && v.household?.kind === "wash" ? -1 : a.id === "totosha" && v.ownerVisit?.phase === "contact" ? -1 : 1);
      else if (a.direction) facing.set(a.id, a.direction);
      if(life.facing) facing.set(a.id,life.facing);
      if(v.catPetting?.catId===a.id && v.catPetting.phase==="contact")facing.set(a.id,-1);
    }
    const bob =
      bird && s.height < 2 && Math.hypot(s.vx, s.vy) > 15
        ? Math.sin(t * 14) * 0.2
        : 0;
    const angle = bird
      ? s.action === "eat" || s.action === "drink"
        ? 0.1 + Math.sin(t * 7) * 0.035
        : s.height > 2
          ? Math.max(-0.07, Math.min(0.07, s.vy * 0.0002))
          : 0
      : chore.shake * .018;
    const petBlend=a.id==="irina" && !v.visit ? pettingBlend(v.catPetting) : 0;
    const lifeBlend = a.id === "irina" && v.household ? householdBlend(v.household)*(v.householdOpacity??1) : 0;
    ctx.save();
    const rollPose=rollingPoseBlend(life.roll);
    ctx.globalAlpha *= (1-lifeBlend)*(1-petBlend)*(1-rollPose.weight);
    if (
      !bird &&
      a.kind === "cat" &&
      a.walkBlend > 0 &&
      a.walkBlend < 1 &&
      images.has(a.id + "-walk")
    ) {
      ctx.save();
      ctx.globalAlpha = 1 - a.walkBlend;
      sprite(ctx, a.id, a.x, py, a.height, 1, 0, 1, t, 0, 0, v.reduced);
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = a.walkBlend;
      sprite(
        ctx,
        a.sprite,
        a.x,
        py + bob + actionBob * (bird ? 1 : 0),
        a.height,
        bird ? (v.visit ? -1 : s.facing) : facing.get(a.id) || 1,
        angle,
        1,
        bird &&
          v.visit?.kind === "stretch" &&
          encounterProgress(v.visit).phase === "contact"
          ? 0
          : bird && s.height > 2 && s.lift < 10
            ? 0
            : !bird && v.household?.positions[a.id] ? v.household.elapsed : t,
        bird
          ? Math.hypot(s.vx, s.vy)
          : v.household?.positions[a.id] ? (v.household.phase === "contact" ? 0 : 20) : actorPose(
                cast.find(original=>original.id===a.id)!,
                Math.max(0, t - (s.npcDelays[a.id] || 0)),
                v.weather,
                v.time,
              ).resting
            ? 0
            : 20,
        (v.reactions[a.id] || 0) > s.elapsed ||
          actors.some(
            (b) =>
              b.socialTarget === a.id && Math.hypot(b.x - a.x, b.y - a.y) < 155,
          )
          ? 1
          : 0,
        v.reduced,
        a.id === "irina" && v.visit?.targetId === "irina"
          ? irinaVisitPose(v.visit, v.reduced).headTilt
          : bird && v.visit
          ? v.visit.kind === "scratch"
            ? 0.1 + Math.sin(t * 3) * 0.025
            : v.visit.kind === "feed" || v.visit.kind === "seeds"
              ? Math.max(0, Math.sin(t * 5)) * 0.13
              : v.visit.kind === "whisper" || v.visit.kind === "call"
                ? Math.sin(t * 8) * 0.045
                : v.visit.kind === "greet"
                  ? Math.sin(t * 4) * 0.04
                  : 0
          : a.id === "totosha" && v.ownerVisit?.phase === "contact"
            ? v.ownerVisit.action === "feed" ? Math.max(0,Math.sin(t*5))*.1 : v.ownerVisit.action === "scratch" ? .07 : 0
            : v.catPetting?.catId===a.id && v.catPetting.phase==="contact" ? -.06+Math.sin(t*2)*.018 : chore.knead * .04,
        a.id === "irina" ? householdGesture(v.household, v.reduced) : 0,
        a.id === "irina" ? v.humanMotion : undefined,
        life,
      );
      ctx.restore();
    } else {
      sprite(
        ctx,
        a.sprite,
        a.x,
        py + bob + actionBob * (bird ? 1 : 0),
        a.height,
        bird ? (v.visit ? -1 : s.facing) : facing.get(a.id) || 1,
        angle,
        1,
        bird &&
          v.visit?.kind === "stretch" &&
          encounterProgress(v.visit).phase === "contact"
          ? 0
          : bird && s.height > 2 && s.lift < 10
            ? 0
            : !bird && v.household?.positions[a.id] ? v.household.elapsed : t,
        bird
          ? Math.hypot(s.vx, s.vy)
          : v.household?.positions[a.id] ? (v.household.phase === "contact" ? 0 : 20) : actorPose(
                cast.find(original=>original.id===a.id)!,
                Math.max(0, t - (s.npcDelays[a.id] || 0)),
                v.weather,
                v.time,
              ).resting
            ? 0
            : 20,
        (v.reactions[a.id] || 0) > s.elapsed ||
          actors.some(
            (b) =>
              b.socialTarget === a.id && Math.hypot(b.x - a.x, b.y - a.y) < 155,
          )
          ? 1
          : 0,
        v.reduced,
        a.id === "irina" && v.visit?.targetId === "irina"
          ? irinaVisitPose(v.visit, v.reduced).headTilt
          : bird && v.visit
          ? v.visit.kind === "scratch"
            ? 0.1 + Math.sin(t * 3) * 0.025
            : v.visit.kind === "feed" || v.visit.kind === "seeds"
              ? Math.max(0, Math.sin(t * 5)) * 0.13
              : v.visit.kind === "whisper" || v.visit.kind === "call"
                ? Math.sin(t * 8) * 0.045
                : v.visit.kind === "greet"
                  ? Math.sin(t * 4) * 0.04
                  : 0
          : a.id === "totosha" && v.ownerVisit?.phase === "contact"
            ? v.ownerVisit.action === "feed" ? Math.max(0,Math.sin(t*5))*.1 : v.ownerVisit.action === "scratch" ? .07 : 0
            : v.catPetting?.catId===a.id && v.catPetting.phase==="contact" ? -.06+Math.sin(t*2)*.018 : chore.knead * .04,
        a.id === "irina" ? householdGesture(v.household, v.reduced) : 0,
        a.id === "irina" ? v.humanMotion : undefined,
        life,
      );
    }
    ctx.restore();
    if(petBlend>0 && v.catPetting && images.has("human-heads") && v.humanMotion){
      ctx.save();ctx.globalAlpha=petBlend;
      sprite(ctx,"irina-pet-cat",a.x,a.y,pettingGeometry.height,1,0,1,t,0,0,v.reduced,0,0,v.humanMotion);
      ctx.restore();
    }
    if(rollPose.weight>0 && images.has(a.id+"-roll-side")){
      for(const [frame,weight]of [[rollPose.first,1-rollPose.blend],[rollPose.second,rollPose.blend]] as const){
        ctx.save();ctx.globalAlpha=rollPose.weight*weight;
        sprite(ctx,`${a.id}-roll-${frame}`,a.x,py,storySizes.cat*.73,facing.get(a.id)||1,Math.sin(t*3)*.025,1,0,0,0,true);
        ctx.restore();
      }
    }
    if(lifeBlend > 0 && v.household) {
      const spec=householdArt[v.household.kind];
      ctx.save();ctx.globalAlpha=lifeBlend;
      if(v.household.kind==="rock") {
        drawCocoonStand(ctx,a.x,a.y);
        const px=a.x+185*spec.height/1024,py=a.y-995*spec.height/1024;
        ctx.translate(px,py);ctx.rotate(v.reduced?0:Math.sin(v.household.elapsed*1.3)*.018);ctx.translate(-px,-py);
      }
      sprite(ctx,spec.id,a.x,a.y,spec.height,1,0,1,v.household.elapsed,0,0,v.reduced,0,householdGesture(v.household,v.reduced),v.humanMotion);
      ctx.restore();
    }
    if (!bird) drawActivityProps(ctx,a.activity,a.x,a.y,actorTime(s,a.id),chore,"front");
    if(a.id === "totosha" && v.ownerVisit?.phase === "contact") {
      ctx.fillStyle = "#d6b66f"; ctx.strokeStyle="rgba(221,204,144,.7)";ctx.lineWidth=1;
      if(v.ownerVisit.action === "feed") for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(a.x-5+i*4,py-4+Math.sin(t*3+i),1.4,.8,i,0,7);ctx.fill();}
      if(v.ownerVisit.action === "scratch") for(let i=0;i<2;i++){ctx.beginPath();ctx.arc(a.x+12+i*5,py-41+Math.sin(t*2+i),3,.1,2);ctx.stroke();}
    }
    if(a.id === "irina" && v.household && v.visit?.targetId !== "irina") {
      drawHouseholdProps(ctx,v.household,v.household.elapsed,"front");

    }
    if (!v.photo && !v.visit && (bird || near)) {
      ctx.font = '500 17px "Segoe UI",sans-serif';
      const labelHeight = petBlend > .5 ? pettingGeometry.height : lifeBlend > .5 && v.household ? householdArt[v.household.kind].labelHeight : a.height;
      const labelX = a.x + (lifeBlend > .5 && v.household ? householdArt[v.household.kind].labelX : 0);
      const label = a.name,
        tw = ctx.measureText(label).width;
      ctx.fillStyle = "rgba(255,249,229,.88)";
      ctx.beginPath();
      ctx.roundRect(labelX - tw / 2 - 10, py - labelHeight - 30, tw + 20, 25, 12);
      ctx.fill();
      ctx.fillStyle = "#46543b";
      ctx.textAlign = "center";
      ctx.fillText(label, labelX, py - labelHeight - 12);
    }
  }
  if (!gazeboDrawn) drawGazebo();
  if(v.household?.kind === "wash") {
    const im=images.get("irina-life-wash"),p=v.household.positions.irina,blend=householdBlend(v.household)*(v.householdOpacity??1);
    if(im&&blend>0){const scale=householdArt.wash.height/im.height;ctx.save();ctx.globalAlpha=blend;ctx.drawImage(im,200,580,365,47,p.x+(200-210)*scale,p.y+(580-570)*scale,365*scale,47*scale);ctx.restore();}
  }
  const greeted = new Set<string>();
  if (!v.photo)
    for (const a of actors) {
      if (a.socialTarget) {
        const b = actors.find((b) => b.id === a.socialTarget);
        if (b && Math.hypot(a.x - b.x, a.y - b.y) < 155) {
          const pair = [a.id, b.id].sort().join(":");
          if (greeted.has(pair)) continue;
          greeted.add(pair);
          ctx.font = '12px "Segoe UI",sans-serif';
          ctx.textAlign = "center";
          ctx.fillStyle = "rgba(255,248,222,.9)";
          ctx.beginPath();
          ctx.roundRect(
            (a.x + b.x) / 2 - 45,
            Math.max(a.y, b.y) + 16,
            90,
            24,
            12,
          );
          ctx.fill();
          ctx.fillStyle = "#75805e";
          ctx.fillText(
            "Тихий привет",
            (a.x + b.x) / 2,
            Math.max(a.y, b.y) + 32,
          );
        }
      }
    }
  // Butterflies are small illustrated punctuation; no collectible pressure.
  for (let i = 0; i < 12; i++) {
    const p = butterflyPose(i, t, v.reduced);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.fillStyle = i % 2 ? "#e7b568" : "#d9d1e9";
    ctx.beginPath();
    ctx.ellipse(-4 * p.wing, 0, 6 * p.wing, 4, -0.4, 0, 7);
    ctx.ellipse(4 * p.wing, 0, 6 * p.wing, 4, 0.4, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#7b7254";
    ctx.fillRect(-0.6, -3, 1.2, 6);
    ctx.restore();
  }
  for (let i = 0; i < 60; i++) {
    const x = (i * 127 + t * (v.weather === "wind" ? 24 : 8)) % 3600,
      y = 680 + ((i * 73) % 940) + Math.sin(t + i) * 9;
    ctx.fillStyle =
      v.time < 6 || v.time > 19
        ? "rgba(255,234,147,.65)"
        : "rgba(255,249,212,.5)";
    ctx.beginPath();
    ctx.arc(x, y, i % 3 === 0 ? 2 : 1, 0, 7);
    ctx.fill();
  }
  const foreground = images.get("foreground");
  if (foreground) {
    ctx.save();
    ctx.translate(Math.sin(t * 0.35) * 5, 7);
    ctx.drawImage(foreground, 0, 1050, 3600, 750);
    ctx.restore();
  }
  if (!v.photo) {
    for (const p of places)
      if (!s.found.includes(p.id) && Math.hypot(p.x - s.x, p.y - s.y) < 230) {
        ctx.strokeStyle = "rgba(245,225,160,.8)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y - 45, 5 + Math.sin(t * 2) * 2, 0, 7);
        ctx.stroke();
      }
  }
  ctx.restore();
  const wind = windPose(t, v.weather, v.reduced);
  const canopy = images.get("canopy");
  if (canopy) {
    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.translate(
      -45 + wind.sway * 5 + wind.gust * 4 - v.cameraX * 0.008,
      -28 + wind.sway * 3,
    );
    ctx.drawImage(
      canopy,
      0,
      0,
      Math.min(500, w * 0.43),
      Math.min(260, w * 0.22),
    );
    ctx.restore();
  }
  // Directional evening glow and blue night veil retain paint detail.
  const night = v.time < 5 || v.time > 20,
    evening = v.time >= 16 && v.time <= 20;
  if (night) {
    ctx.fillStyle = "rgba(23,37,69,.58)";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 45; i++) {
      ctx.fillStyle = `rgba(255,245,204,${0.35 + (Math.sin(t + i) + 1) * 0.2})`;
      ctx.beginPath();
      ctx.arc((i * 137) % w, (i * 43) % (h * 0.33), 1.2, 0, 7);
      ctx.fill();
    }
  }
  if (evening) {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "rgba(255,170,95,.30)");
    g.addColorStop(1, "rgba(115,106,141,.12)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  if (v.weather === "rain") {
    ctx.fillStyle = "rgba(64,89,107,.18)";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(231,241,236,.48)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 100; i++) {
      const x = (i * 73 + t * 85) % w,
        y = (i * 79 + t * 420) % h;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y + 18);
      ctx.stroke();
    }
  }
  if (v.weather === "mist") {
    const mist = ctx.createLinearGradient(0, h * 0.3, 0, h);
    mist.addColorStop(0, "rgba(239,240,222,0)");
    mist.addColorStop(1, "rgba(239,240,222,.47)");
    ctx.fillStyle = mist;
    ctx.fillRect(0, 0, w, h);
  }
  const vignette = ctx.createRadialGradient(
    w * 0.5,
    h * 0.45,
    h * 0.15,
    w * 0.5,
    h * 0.5,
    w * 0.7,
  );
  vignette.addColorStop(0, "rgba(44,55,37,0)");
  vignette.addColorStop(1, "rgba(44,55,37,.16)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);
  const scene = v.visit?.targetId === "irina" ? images.get(portraitStage(v.visit).expression) : null;
  if (v.visit && scene && v.visit.elapsed > .7) {
    const fade = portraitStage(v.visit).blend;
    const compact=illustrationCompact(v.visit.elapsed,v.illustrationMode||"auto");
    const card = encounterSceneLayout(w, h,compact);
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.fillStyle = "#fff8e8";
    ctx.shadowColor = "rgba(40,52,33,.28)";
    ctx.shadowBlur = 26;
    ctx.beginPath();
    ctx.roundRect(card.x, card.y, card.width, card.height, 18);
    ctx.fill();
    ctx.shadowBlur = 0;
    const fitted = containIllustration(scene.width, scene.height, card.image);
    ctx.drawImage(scene, fitted.x, fitted.y, fitted.width, fitted.height);
    ctx.fillStyle = "#586149";
    ctx.textAlign = "left";
    ctx.font = `${compact?11:card.mobile ? 15 : 19}px Georgia,serif`;
    ctx.fillText(v.visit.label, card.caption.x, card.caption.y, card.caption.width);
    ctx.font = `${card.mobile ? 10 : 11}px "Segoe UI",sans-serif`;
    ctx.fillStyle = "#85866a";
    if(!compact)wrapCaption(v.visit.caption, card.caption.width, line => ctx.measureText(line).width, 2)
      .forEach((line, i) => ctx.fillText(line, card.caption.x, card.caption.y + 19 + i * 13));
    ctx.restore();
  }
}



