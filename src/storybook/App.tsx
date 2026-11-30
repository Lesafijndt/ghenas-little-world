import { doorAction } from "./yardDoor";
import { initialCatPetting, advanceCatPetting, catPetPositions, pettingGeometry } from "./catPetting";
import { catLifePoses } from "./catLife";
import { inspectCatLife } from "./render";
import { ghenaVoices, type GhenaVoiceId } from './ghenaVoices';
import { inspectHumanBody } from "./humanBodyRig";
import { birdVoiceCues } from "./birdVoices";
import { IllustrationControls } from "./IllustrationControls";
import { humanHeadDebug } from "./humanHeadRig";
import { initialHumanMotion, advanceHumanMotion } from "./humanMotion";
import { householdArt } from "./householdArt";
import { initialHousehold, advanceHousehold } from "./household";
import { initialOwnerAttention, advanceOwnerAttention } from "./ownerAttention";
import { affectionAnchors } from "./dimensions";
import { encounterSceneLayout, illustrationCompact, type IllustrationMode } from "./sceneLayout";
import { hasReservedModifier } from "./input";
import { activePortrait, portraitFamily } from "./portraits";
import {
  createEncounter,
  advanceEncounter,
  encounterProgress,
  encounterActions,
  irinaActions,
  memoryId,
  type Encounter,
} from "./encounters";
import { motionPose } from "./motion";
import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  initialStory,
  stepStory,
  validateStory,
  nearest,
  places,
  cast,
  props,
  SAVE_KEY,
  actorSprite,
  actorTime,
  quietNpcClocks,
  actorPose,
  type StoryState,
} from "./simulation";
import {
  loadArt,
  images,
  renderGarden,
  portraitUrl,
  artFailures,
  assetPaths,
  type View,
} from "./render";
import { ReferenceManager } from "./ReferencePanel";
import { useGame } from "../store";
import {
  playGhenaVoice, stopGhenaVoice,
  startAudio,
  chirp,
  birdVoice,
  stopBirdSong,
  audioLevel,
  setAudioPaused,
  audioStatus,
} from "../audio";
import "./storybook.css";
import { frameWorld } from "./camera";
type Panel =
  | "menu"
  | "pause"
  | "journal"
  | "settings"
  | "controls"
  | "references"
  | "map"
  | "rituals"
  | "irina"
  | "friend"
  | null;
const title = "Маленький мир Гены",
  subtitle = "Маленький мир для птицы с большим характером.";
const controls = [
  ["W A S D / ↑ ↓ ← →", "Гулять по саду"],
  ["Shift", "Бежать"],
  ["Space", "Взлететь / подниматься"],
  ["Q", "Снижаться и мягко садиться"],
  ["E", "Есть, пить, общаться"],
  ["C / Shift C", "Чирикнуть / громкий зов"],
  ["F", "Фоторежим"],
  ["V", "Голос Гены"],
  ["Escape", "Пауза / закрыть окно"],
  ["Колесо / + −", "Приблизить / отдалить"],
  ["Перетаскивание в фото", "Выбрать ракурс"],
];
function download(data: string, name: string, type = "application/json") {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}
function App() {
  const canvas = useRef<HTMLCanvasElement>(null),
    s = useRef(initialStory()),
    keys = useRef(new Set<string>()),
    runtime = useRef({
      started: false,
      panel: "menu" as Panel,
      photo: false,
      weather: "clear",
      zoom: 0.72,
      zoomVisual: 0.72,
      cameraX: 780,
      cameraY: 1130,
      dragX: 0,
      dragY: 0,
      reactions: {} as Record<string, number>,
      visit: null as Encounter | null,
      ownerAttention: initialOwnerAttention(),
      household: initialHousehold(),
      catPetting: initialCatPetting(),
      householdOpacity: 1,
      humanMotion: initialHumanMotion(),
      illustrationMode: "auto" as IllustrationMode,
    });
  const [panel, setPanel] = useState<Panel>("menu"),
    [started, setStarted] = useState(false),
    [photo, setPhoto] = useState(false),
    [toast, setToast] = useState(""),
    [snapshot, setSnapshot] = useState({ ...s.current }),
    [art, setArt] = useState(0),
    [weather, setWeather] = useState("clear"),
    [friend, setFriend] = useState(""),
    [hasSave, setHasSave] = useState(false);
  const [voiceOpen,setVoiceOpen]=useState(false);
  const [selectedVoice,setSelectedVoice]=useState<GhenaVoiceId|null>(null);
  const voiceOpenRef=useRef(false);
  function voiceChooser(open:boolean){if(voiceOpenRef.current===open)return;voiceOpenRef.current=open;setVoiceOpen(open);keys.current.clear();}
  function selectVoice(id:GhenaVoiceId){
    if(!ghenaVoices.some(v=>v.id===id&&v.available))return;
    if(prefs.muted||prefs.volumes[2]<=0){notify("Включите голоса животных в настройках звука.");return;}
    if(!audioStatus().ghenaReady.includes(id)){notify("Запись ещё загружается. Попробуйте через мгновение.");return;}
    if(!playGhenaVoice(id))return;
    setSelectedVoice(id);
    const v=ghenaVoices.find(v=>v.id===id)!;
    s.current.action=v.action;s.current.actionUntil=s.current.elapsed+1.5;
  }
  const [legacySave, setLegacySave] = useState(false);
  const [illustrationMode,setIllustrationModeState] = useState<IllustrationMode>("auto");
  function setIllustrationMode(mode:IllustrationMode){runtime.current.illustrationMode=mode;setIllustrationModeState(mode);}
  const prefs = useGame(),
    file = useRef<HTMLInputElement>(null),
    toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const notify = (text: string) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 4800);
  };
  function show(p: Panel) {
    voiceChooser(false);stopGhenaVoice();
    keys.current.clear();
    if (!runtime.current.started && p === null) p = "menu";
    runtime.current.panel = p;
    setPanel(p);
    setAudioPaused(!!p || runtime.current.photo || !runtime.current.started);
  }
  function photoMode(value: boolean) {
    voiceChooser(false);stopGhenaVoice();
    keys.current.clear();
    runtime.current.photo = value;
    setPhoto(value);
    runtime.current.dragX = runtime.current.dragY = 0;
    setAudioPaused(value || !!runtime.current.panel);
  }
  function save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(s.current));
      setHasSave(true);
      return true;
    } catch {
      notify("Не удалось сохранить сад. Проверьте свободное место в браузере.");
      return false;
    }
  }
  function load() {
    stopGhenaVoice();voiceChooser(false);
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) {
        notify("Сохранённой прогулки пока нет.");
        return false;
      }
      s.current = validateStory(JSON.parse(raw));
      runtime.current.cameraX = s.current.x;
      runtime.current.cameraY = s.current.y;
      runtime.current.visit = null;
      runtime.current.ownerAttention = initialOwnerAttention();
      runtime.current.household = initialHousehold();
      runtime.current.householdOpacity = 1;
      runtime.current.humanMotion = initialHumanMotion();
      runtime.current.catPetting = initialCatPetting();
      setSnapshot({ ...s.current });
      return true;
    } catch {
      notify(
        "Не удалось прочитать сохранение. Можно начать новую прогулку — прежний файл останется в браузере.",
      );
      return false;
    }
  }
  function begin(cont = false) {
    if (cont && !load()) return;
    startAudio();
    runtime.current.started = true;
    setStarted(true);
    show(null);
    notify("С возвращением!");
    canvas.current?.focus();
  }
  function reactTo(id: string) {
    runtime.current.reactions[id] = s.current.elapsed + 5;
  }
  function call(scream = false) {
    chirp(scream);
    for (const a of cast)
      if (Math.hypot(a.x - s.current.x, a.y - s.current.y) < 350) reactTo(a.id);
  }
  function interact() {
    const r = runtime.current;
    if (!r.started || r.panel || r.photo) return;
    if (r.visit) {
      r.visit = null;
      s.current.action = "idle";
      notify("Можно снова гулять.");
      return;
    }
    const a = nearest(s.current, r.weather, r.ownerAttention.visit ? ["totosha"] : [], {...r.household.visit?.positions,...catPetPositions(r.catPetting.visit)});
    if (!a) {
      notify("Подойдите поближе к зёрнышкам, воде или знакомому другу.");
      return;
    }
    if (s.current.height > 25 && a.kind !== "perch") {
      notify("Сначала мягко приземлитесь: Q.");
      return;
    }
    if(a.kind === "door") {
      s.current.yardDoorOpen=!s.current.yardDoorOpen;
      notify(s.current.yardDoorOpen?"Калитка открыта.":"Калитка закрыта.");save();return;
    }
    reactTo(a.id);
    s.current.facing = a.x >= s.current.x ? 1 : -1;
    if (a.kind === "human") {
      show("irina");
      return;
    }
    if (
      ["cat", "dog", "hedgehog", "hen", "rooster", "background"].includes(
        a.kind || "",
      )
    ) {
      setFriend(a.id);
      show("friend");
      return;
    }
    s.current.action =
      a.kind === "eat" ? "eat" : a.kind === "drink" ? "drink" : "happy";
    s.current.actionUntil = s.current.elapsed + 3;
    if (a.kind === "perch") {
      s.current.height = 100;
      s.current.action = "perch";
      s.current.actionUntil = s.current.elapsed + 15;
    }
    if (!s.current.met.includes(a.id)) s.current.met.push(a.id);
    notify(a.text);
    chirp();
  }
  function visit(kind: string, targetId = "irina") {
    const target = cast.find((a) => a.id === targetId);
    if (!target) return;
    const pose = actorPose(
      target,
      actorTime(s.current, targetId),
      runtime.current.weather,
      s.current.time,
    );
    const encounter = createEncounter(s.current, { ...target, ...pose, ...runtime.current.household.visit?.positions[targetId] }, kind);
    if (!encounter) {
      notify("Подойдите поближе и мягко приземлитесь.");
      return;
    }
    s.current.vx = s.current.vy = s.current.lift = 0;
    runtime.current.visit = encounter;
    setIllustrationMode("auto");
    reactTo(targetId);
    show(null);
    s.current.action = encounter.pose === "rest" ? "sleep" : kind;
    s.current.actionUntil = s.current.elapsed + encounter.duration;
    if (["call", "whisper", "greet"].includes(kind) && targetId !== 'totosha') call();
    notify("Движение, E или Escape — закончить в любой момент.");
  }
  useEffect(() => {
    if (!panel) return;
    const previous = document.activeElement as HTMLElement | null;
    const dialog = document.querySelector('[role="dialog"]');
    const focusable = () =>
      Array.from(
        dialog?.querySelectorAll<HTMLElement>(
          "button:not([disabled]),input:not([hidden]):not([disabled]),select,a[href]",
        ) || [],
      ).filter((el) => el.offsetParent !== null);
    focusable()[0]?.focus();
    const trap = (e: KeyboardEvent) => {
      if (hasReservedModifier(e) || e.key !== "Tab") return;
      const items = focusable(),
        first = items[0],
        last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    window.addEventListener("keydown", trap);
    return () => {
      window.removeEventListener("keydown", trap);
      if (previous?.isConnected) previous.focus();
    };
  }, [panel]);
  useEffect(() => {
    loadArt(() => setArt((n) => n + 1));
    try {
      setHasSave(!!localStorage.getItem(SAVE_KEY));
      setLegacySave(!!localStorage.getItem("little-wings-save-v1"));
      const settings = JSON.parse(
        localStorage.getItem("little-wings-storybook-settings") || "null",
      );
      if (
        settings &&
        ["clear", "rain", "mist", "wind"].includes(settings.weather)
      ) {
        runtime.current.weather = settings.weather;
        setWeather(settings.weather);
        if (/^#[0-9a-f]{6}$/i.test(settings.flowers || "")) {
          const game = useGame.getState();
          game.set({ style: { ...game.style, flowers: settings.flowers } });
        }
      }
    } catch {}
    return () => clearTimeout(toastTimer.current);
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(
        "little-wings-storybook-settings",
        JSON.stringify({ weather, flowers: prefs.style.flowers }),
      );
    } catch {}
  }, [weather, prefs.style.flowers]);
  useEffect(() => {
    audioLevel(prefs.muted, prefs.volumes);
  }, [prefs.muted, prefs.volumes]);
  useEffect(() => {
    let raf = 0,
      last = performance.now(),
      ui = 0,
      autosave = 0;
    const c = canvas.current!,
      ctx = c.getContext("2d");
    if (!ctx) {
      notify(
        "Не удалось открыть холст. Обновите страницу или попробуйте другой браузер.",
      );
      return;
    }
    const frame = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const r = runtime.current,
        state = s.current,
        settings = useGame.getState();
      const active = r.started && !r.panel && !r.photo && !document.hidden;
      if (active) {
        r.householdOpacity += ((r.visit?.targetId === "irina" ? 0 : 1)-r.householdOpacity)*(1-Math.exp(-dt*9));
        const heldTarget = r.visit?.targetId;
        if (r.visit) {
          if (
            [...keys.current].some((k) =>
              [
                "w",
                "a",
                "s",
                "d",
                "arrowup",
                "arrowdown",
                "arrowleft",
                "arrowright",
                " ",
                "q",
              ].includes(k),
            )
          ) {
            r.visit = null;
            state.actionUntil = 0;
          } else {
            state.elapsed += dt;
            const targetId = r.visit.targetId;
            state.npcDelays[targetId] = (state.npcDelays[targetId] || 0) + dt;
            const result = advanceEncounter(r.visit, dt, false);
            if (result === "complete") {
              const memory = memoryId(r.visit);
              if (!state.memories.includes(memory)) state.memories.push(memory);
              if (!state.met.includes(targetId)) state.met.push(targetId);
              if (targetId === "irina") state.completed = true;
              r.visit = null;
              state.actionUntil = 0;
              notify("Тёплая встреча. Можно гулять дальше.");
              save();
            }
          }
        } else {
          let remaining = dt;
          while (remaining > 0) {
            const part = Math.min(1 / 60, remaining),
              found = stepStory(state, keys.current, part);
            if (found.length) {
              const p = places.find((p) => p.id === found[0])!;
              notify(`Открытие · ${p.name}`);
            }
            remaining -= part;
          }
        }
        const actualActors = cast.map(a=>({...a,...actorPose(a,actorTime(state,a.id),r.weather,state.time)}));
        advanceHousehold(r.household, dt, actualActors, r.visit?.targetId || null, !!r.ownerAttention.visit || !!r.catPetting.visit);
        const householdIds = Object.keys(r.household.visit?.positions || {});
        for(const id of householdIds) if(id !== heldTarget) state.npcDelays[id] = (state.npcDelays[id] || 0) + dt;
        const irina = cast.find(a => a.id === "irina")!, totosha = cast.find(a => a.id === "totosha")!;
        const ownerPose = r.household.visit?.positions.irina || actorPose(irina, actorTime(state, irina.id), r.weather, state.time);
        const freePose = actorPose(totosha, actorTime(state, totosha.id), r.weather, state.time);
        advanceOwnerAttention(r.ownerAttention, dt,
          {x:ownerPose.x+affectionAnchors.hand.x,y:ownerPose.y+affectionAnchors.hand.y},
          {x:freePose.x,y:freePose.y-freePose.airHeight}, r.visit?.targetId === "irina" || !!r.household.visit || !!r.catPetting.visit);
        if(r.visit?.targetId==='totosha'&&r.visit.kind==='call'){
          for(const cue of birdVoiceCues(r.visit,r.visit.elapsed,'exchange',true)){
            birdVoice(cue.voice);r.reactions[cue.voice==='totosha'?'totosha':'ghena']=state.elapsed+.9;
          }
        }
        const ownerVisit=r.ownerAttention.visit;
        if(ownerVisit?.phase!=='contact')stopBirdSong();
        for(const cue of birdVoiceCues(ownerVisit,ownerVisit?.elapsed||0,'owner',ownerVisit?.phase==='contact'))birdVoice(cue.voice);
        if(r.ownerAttention.visit && heldTarget !== "irina" && !householdIds.includes("irina")) state.npcDelays.irina = (state.npcDelays.irina || 0) + dt;
        advanceCatPetting(r.catPetting,dt,actualActors,{busy:!!r.household.visit||!!r.ownerAttention.visit,
          playerTarget:r.visit?.targetId||null,weather:r.weather,hour:state.time,reduced:settings.reduced,artReady:images.has("irina-pet-cat")&&images.has("human-heads")});
        const petIds=Object.keys(catPetPositions(r.catPetting.visit));
        for(const id of petIds)if(id!==heldTarget&&!householdIds.includes(id))state.npcDelays[id]=(state.npcDelays[id]||0)+dt;
        const frozenPetDelays=Object.fromEntries(petIds.map(id=>[id,state.npcDelays[id]]));
        const frozenHouseholdDelays = Object.fromEntries(householdIds.map(id=>[id,state.npcDelays[id]]));
        const frozenOwnerDelay = r.ownerAttention.visit ? state.npcDelays.irina : undefined;
        quietNpcClocks(state, dt, r.weather, heldTarget);
        if(frozenOwnerDelay !== undefined) state.npcDelays.irina = frozenOwnerDelay;
        Object.assign(state.npcDelays,frozenHouseholdDelays,frozenPetDelays);
        const humanPosition = r.catPetting.visit?.owner || r.household.visit?.positions.irina || ownerPose;
        const activity = r.household.visit?.phase === "contact" ? r.household.visit.kind : null;
        const spec = activity ? householdArt[activity] : null;
        const head = {x:humanPosition.x+(spec?.labelX || 0),y:humanPosition.y-(r.catPetting.visit ? pettingGeometry.height*.75 : spec?.labelHeight || 385)+25};
        let playerPoint = {x:state.x,y:state.y-state.height};
        let action = null as {id:string;x:number;y:number;kind?:string}|null;
        if(r.visit?.targetId === "irina") {
          const p=encounterProgress(r.visit),strength=p.approach*p.settle;
          const anchor=r.visit.kind === "kiss" ? affectionAnchors.kiss : affectionAnchors.hand;
          playerPoint={x:state.x+(r.visit.target.x+anchor.x-state.x)*strength,y:state.y-state.height+(r.visit.target.y+anchor.y-(state.y-state.height))*strength};
          action={...playerPoint,id:"ghena",kind:r.visit.kind};
        } else if(r.ownerAttention.visit && r.ownerAttention.visit.phase!=="depart") {
          action={...r.ownerAttention.visit.position,id:"totosha",kind:r.ownerAttention.visit.action};
        }
        if(!action&&r.catPetting.visit){const p=r.catPetting.visit.position;action={id:r.catPetting.visit.catId,x:p.x,y:p.y-pettingGeometry.catHeadHeight,kind:"pet"};}
        const guestPoint=r.ownerAttention.visit?.position || {x:freePose.x,y:freePose.y-freePose.airHeight};
        const choreTarget=activity === "wash" ? {x:r.household.visit!.positions.riki.x,y:r.household.visit!.positions.riki.y-65}
          : activity === "read" ? {x:humanPosition.x-12,y:humanPosition.y-170}
          : activity === "phone" ? {x:humanPosition.x+13,y:humanPosition.y-290} : undefined;
        advanceHumanMotion(r.humanMotion,dt,{position:humanPosition,head,action,
          birds:[{...playerPoint,id:"ghena"},{...guestPoint,id:"totosha"}],chore:activity,choreTarget,
          seated:!action&&(activity === "read"||activity === "rock"),
          seatTime:r.household.visit?Math.max(0,r.household.visit.elapsed-6):undefined,
          moving:r.household.visit?r.household.visit.phase!=="contact":actorPose(irina,actorTime(state,"irina"),r.weather,state.time).walkBlend>.1},{reduced:settings.reduced});

        autosave += dt;
        if (autosave > 25) {
          autosave = 0;
          save();
        }
      }
      const width = c.clientWidth,
        height = c.clientHeight,
        dpr = Math.min(devicePixelRatio, settings.quality === "low" ? 1 : 2);
      if (
        c.width !== Math.floor(width * dpr) ||
        c.height !== Math.floor(height * dpr)
      ) {
        c.width = Math.floor(width * dpr);
        c.height = Math.floor(height * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const targetX = r.visit
          ? r.visit.targetId === "irina"
            ? r.visit.target.x - 30
            : (r.visit.target.x + state.x) / 2
          : r.started
            ? state.x
            : 1800,
        targetY = r.visit
          ? r.visit.targetId === "irina"
            ? r.visit.target.y - 155
            : r.visit.target.y - 80
          : r.started
            ? state.y - state.height * 0.45
            : 900;
      const cameraActive = !r.photo && (!r.started || !r.panel);
      if (cameraActive) {
        r.cameraX += (targetX - r.cameraX) * (1 - Math.exp(-dt * 5));
        r.cameraY += (targetY - r.cameraY) * (1 - Math.exp(-dt * 5));
      }
      if (cameraActive)
        r.zoomVisual +=
          ((r.visit ? Math.max(1.2, r.zoom) : r.zoom) - r.zoomVisual) *
          (1 - Math.exp(-dt * 4));
      const desiredZoom = !r.started
        ? Math.max(width / 3600, height / 1800) * 1.04
        : r.zoomVisual * (width < 600 ? 0.75 : 1);
      const bounded = frameWorld(
        width,
        height,
        desiredZoom,
        r.cameraX + r.dragX,
        r.cameraY + r.dragY,
      );
      const { zoom } = bounded,
        cx = bounded.x,
        cy = bounded.y;
      const view: View = {
        width,
        height,
        zoom,
        cameraX: cx,
        cameraY: cy,
        time: state.time,
        weather: r.weather,
        reduced: settings.reduced,
        photo: r.photo || !r.started,
        accent: settings.style.flowers,
        visit: r.visit,
        ownerVisit: r.ownerAttention.visit,
        household: r.household.visit,
        catPetting: r.catPetting.visit,
        householdOpacity: r.householdOpacity,
        humanMotion: r.humanMotion,
        illustrationMode: r.illustrationMode,
        reactions: r.reactions,
      };
      renderGarden(ctx, state, view);
      if (now - ui > 140) {
        ui = now;
        setSnapshot({ ...state, found: [...state.found], met: [...state.met] });
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    const keydown = (e: KeyboardEvent) => {
      if (hasReservedModifier(e)) { keys.current.clear(); return; }
      if (
        e.key !== "Escape" &&
        e.target instanceof HTMLElement &&
        e.target.closest("input,select,textarea,[contenteditable=true]")
      )
        return;
      const key = e.key.toLowerCase();
      if (
        !runtime.current.panel &&
        [
          " ",
          "arrowup",
          "arrowdown",
          "arrowleft",
          "arrowright",
          "tab",
        ].includes(key) &&
        key !== "tab"
      )
        e.preventDefault();
      if(key==='v'&&!e.repeat&&!runtime.current.panel&&!runtime.current.photo){voiceChooser(!voiceOpenRef.current);return;}
      if (key === "escape") {
        if(voiceOpenRef.current){voiceChooser(false);return;}
        if (runtime.current.photo) photoMode(false);
        else if (runtime.current.visit) {
          runtime.current.visit = null;
          s.current.actionUntil = 0;
          notify("Можно снова гулять.");
        } else
          show(
            runtime.current.panel === "menu"
              ? "menu"
              : runtime.current.panel
                ? null
                : "pause",
          );
        return;
      }
      if (runtime.current.panel) return;
      if (key === "f" && !e.repeat) {
        photoMode(!runtime.current.photo);
        return;
      }
      if (runtime.current.photo) return;
      if (key === "e" && !e.repeat) {
        interact();
        return;
      }
      if (key === "c" && !e.repeat) {
        call(e.shiftKey);
        s.current.action = "chirp";
        s.current.actionUntil = s.current.elapsed + 1;
        return;
      }
      if (key === "+" || key === "=")
        runtime.current.zoom = Math.min(1.5, runtime.current.zoom + 0.1);
      if (key === "-")
        runtime.current.zoom = Math.max(0.45, runtime.current.zoom - 0.1);
      if(["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"," ","q"].includes(key))voiceChooser(false);
      keys.current.add(key);
    };
    const keyup = (e: KeyboardEvent) =>
      keys.current.delete(e.key.toLowerCase());
    const blur = () => {
      keys.current.clear();
      setAudioPaused(true);
    };
    const focus = () =>
      setAudioPaused(
        !!runtime.current.panel ||
          runtime.current.photo ||
          !runtime.current.started,
      );
    const visibility = () => (document.hidden ? blur() : focus());
    window.addEventListener("keydown", keydown);
    window.addEventListener("keyup", keyup);
    window.addEventListener("blur", blur);
    window.addEventListener("focus", focus);
    document.addEventListener("visibilitychange", visibility);
    if (import.meta.env.DEV || import.meta.env.VITE_TEST_API === "true")
      (window as any).__LITTLE_WINGS__ = {
        snapshot: () =>
          structuredClone({
            sim: s.current,
            started: runtime.current.started,
            panel: runtime.current.panel,
            photo: runtime.current.photo,
            weather: runtime.current.weather,
            visit: runtime.current.visit,
            ownerAttention: runtime.current.ownerAttention,
            household: runtime.current.household,
            catPetting: runtime.current.catPetting,
            humanMotion: runtime.current.humanMotion,
            illustrationMode: runtime.current.illustrationMode,
            illustrationCompact: illustrationCompact(runtime.current.visit?.elapsed||0,runtime.current.illustrationMode),
            humanHeads: [...humanHeadDebug.values()],
            audio: audioStatus(),
            visitPortrait: activePortrait(runtime.current.visit, images).url,
            actors: cast.map((a) => ({
              ...a,
              ...actorPose(
                a,
                actorTime(s.current, a.id),
                runtime.current.weather,
                s.current.time,
              ),
              ...runtime.current.household.visit?.positions[a.id],
              ...catPetPositions(runtime.current.catPetting.visit)[a.id],
            })),
            householdPositions: runtime.current.household.visit?.positions || {},
            visitFaceRect: encounterSceneLayout(c.clientWidth, c.clientHeight).image,
            reactions: structuredClone(runtime.current.reactions),
            motion: cast.map((a) => ({
              id: a.id,
              pose: motionPose(
                actorSprite(a, s.current.elapsed),
                s.current.elapsed,
                20,
                (runtime.current.reactions[a.id] || 0) > s.current.elapsed
                  ? 1
                  : 0,
                useGame.getState().reduced,
              ),
            })),
            sprites: cast.map((a) => ({
              id: a.id,
              sprite: actorSprite(
                a,
                s.current.elapsed,
                runtime.current.weather,
                s.current.time,
              ),
            })),
            art: [...images.keys()],
          }),
        inspectCatLife: () => structuredClone(inspectCatLife(s.current)),
        inspectHumanBody: (id:string) => inspectHumanBody(id),
        teleport: (x: number, y: number) => {
          if (
            Number.isFinite(x) &&
            Number.isFinite(y) &&
            x > 85 &&
            x < 3515 &&
            y > 670 &&
            y < 1660
          ) {
            Object.assign(s.current, { x, y, height: 0, vx: 0, vy: 0 });
            runtime.current.cameraX = x;
            runtime.current.cameraY = y;
            return true;
          }
          return false;
        },
        trigger: (name: string) => {
          if (name === "interact") interact();
          if(name === "cat-life:roll" || name === "cat-life:play") {
            for(let time=0;time<2000;time+=.25){
              const poses=catLifePoses(cast.map(a=>({...a,...actorPose(a,time),planted:actorPose(a,time).planted&&actorPose(a,time+2.5).planted})),time,{weather:"clear",hour:12,reduced:false});
              const selected=Object.entries(poses).find(([id,p])=>{
                if(name.endsWith("play"))return !!p.partner&&p.paw>.65;
                if(id!=="suzi"||p.roll<1.9)return false;
                // Choose the start of a readable bout, not its final high-angle frame.
                return [.5,1,1.5,2].every(ahead=>{
                  const future=catLifePoses(cast.map(a=>({...a,...actorPose(a,time+ahead),planted:actorPose(a,time+ahead).planted&&actorPose(a,time+ahead+2.5).planted})),time+ahead,{weather:"clear",hour:12,reduced:false});
                  return (future.suzi?.roll||0)>1.5;
                });
              });
              if(selected){s.current.elapsed=time;s.current.time=12;s.current.npcDelays={};runtime.current.weather="clear";break;}
            }
          }
          if(name.startsWith("household:")) {
            const kind=name.slice(10);
            if(["read","wash","rock","phone"].includes(kind)){runtime.current.household.requested=kind as any;runtime.current.household.cooldown=0;}
          }
          if (name === "cat-petting" && images.has("irina-pet-cat")) {
            for(let time=0;time<2000;time+=.5){
              const preview=initialCatPetting();preview.cooldown=0;
              advanceCatPetting(preview,.001,cast.map(a=>({...a,...actorPose(a,time)})),{busy:false,playerTarget:null,weather:"clear",hour:12,reduced:false,artReady:true});
              if(preview.visit){
                s.current.elapsed=time;s.current.time=12;s.current.npcDelays={};
                runtime.current.weather="clear";runtime.current.visit=null;
                runtime.current.household.visit=null;runtime.current.household.cooldown=65;
                runtime.current.ownerAttention.visit=null;runtime.current.ownerAttention.cooldown=80;
                runtime.current.catPetting=preview;break;
              }
            }
          }
          if (name === "totosha-owner") runtime.current.ownerAttention.cooldown = 0;
          if (name.startsWith("activity:")) {
            const kind = name.slice(9);
            for (const a of cast) {
              let selected = false;
              for (let t = 0; t < 420; t += .25) {
                const pose = actorPose(a,t);
                if(pose.activity === kind && pose.activityProgress > .35 && pose.activityProgress < .65) {
                  s.current.npcDelays[a.id] = s.current.elapsed - t;
                  selected = true; break;
                }
              }
              if(selected) break;
            }
          }
        },
      };
    return () => {
      stopGhenaVoice();
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("keyup", keyup);
      window.removeEventListener("blur", blur);
      window.removeEventListener("focus", focus);
      document.removeEventListener("visibilitychange", visibility);
      delete (window as any).__LITTLE_WINGS__;
    };
  }, []);
  const artReady = Object.keys(assetPaths).every((id) => images.has(id));
  const near = nearest(snapshot, weather, runtime.current.ownerAttention.visit ? ["totosha"] : [], {...runtime.current.household.visit?.positions,...catPetPositions(runtime.current.catPetting.visit)}),
    location = places
      .filter((p) => Math.hypot(p.x - snapshot.x, p.y - snapshot.y) < 240)
      .sort(
        (a, b) =>
          Math.hypot(a.x - snapshot.x, a.y - snapshot.y) -
          Math.hypot(b.x - snapshot.x, b.y - snapshot.y),
      )[0];
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const touchKey = (key: string, label: string) => (
    <button
      aria-label={label}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        if(["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"," ","q"].includes(key))voiceChooser(false);
      keys.current.add(key);
      }}
      onPointerUp={() => keys.current.delete(key)}
      onPointerCancel={() => keys.current.delete(key)}
    >
      {label}
    </button>
  );
  const clock = `${Math.floor(snapshot.time).toString().padStart(2, "0")}:${Math.floor(
    (snapshot.time % 1) * 60,
  )
    .toString()
    .padStart(2, "0")}`;
  return (
    <main className="storybook">
      <canvas
        ref={canvas}
        tabIndex={-1}
        aria-label="Живой рисованный сад — Гена исследует тропинки"
        onWheel={(e) => {
          runtime.current.zoom = Math.max(
            0.45,
            Math.min(1.5, runtime.current.zoom - e.deltaY * 0.001),
          );
        }}
        onPointerDown={(e) => {
          if (runtime.current.photo) {
            pointer.current = { x: e.clientX, y: e.clientY };
            e.currentTarget.setPointerCapture(e.pointerId);
          }
        }}
        onPointerMove={(e) => {
          if (pointer.current && runtime.current.photo) {
            runtime.current.dragX -=
              (e.clientX - pointer.current.x) / runtime.current.zoom;
            runtime.current.dragY -=
              (e.clientY - pointer.current.y) / runtime.current.zoom;
            pointer.current = { x: e.clientX, y: e.clientY };
          }
        }}
        onPointerUp={() => (pointer.current = null)}
        onPointerCancel={() => (pointer.current = null)}
      />
      {artFailures.size > 0 && (
        <div className="art-error" role="alert">
          Некоторые иллюстрации не загрузились. Проверьте соединение.
          <button onClick={() => loadArt(() => setArt((n) => n + 1))}>
            Попробовать снова
          </button>
        </div>
      )}
      {started && !photo && (
        <>
          <header className="book-hud">
            <button
              className="brand"
              onClick={() => show("pause")}
              aria-label="Пауза"
            >
              <img src="/ghena-box-illustration.webp" alt="Гена" />
              <span>
                {title}
                <small>свой маленький сад</small>
              </span>
            </button>
            <div className="weather">
              <span>{snapshot.time > 19 || snapshot.time < 5 ? "☾" : "☀"}</span>{" "}
              {clock}
              <i />
              {
                {
                  clear: "Ясно",
                  rain: "Тихий дождь",
                  mist: "Туман",
                  wind: "Ветерок",
                }[weather]
              }
            </div>
            <nav>
              <button
                onClick={() => show("journal")}
                aria-label="Дневник открытий"
              >
                ✧ <span>Дневник</span> {snapshot.found.length}/12
              </button>
              <button onClick={() => show("map")} aria-label="Карта сада">
                ⌘
              </button>
              <button
                onClick={() => photoMode(true)}
                aria-label="Включить фоторежим"
              >
                ▣
              </button>
              <button onClick={() => show("pause")} aria-label="Открыть паузу">
                Ⅱ
              </button>
            </nav>
          </header>
          <div className="sr-only" aria-live="polite">
            Сейчас рядом:{" "}
            {cast
              .map(a=>({...a,...runtime.current.household.visit?.positions[a.id]}))
              .filter(
                (a) => Math.hypot(a.x - snapshot.x, a.y - snapshot.y) < 440,
              )
              .map((a) => a.name)
              .join(", ")}
          </div>
          {runtime.current.visit?.targetId !== "irina" && <aside className="location">
            <small>
              {snapshot.height > 2 ? "НАД САДОМ" : "ВЫ СЕЙЧАС ЗДЕСЬ"}
            </small>
            <h2>
              {runtime.current.visit
                ? runtime.current.visit.label
                : location?.name || "Между знакомыми тропинками"}
            </h2>
            <p>
              {runtime.current.visit
                ? runtime.current.visit.caption
                : snapshot.height > 2
                  ? "Расправить крылья. Вдохнуть простор."
                  : "Никуда не нужно спешить."}
            </p>
          </aside>}
          {runtime.current.visit && (
            <div className="moment-label">
              <small>ТЁПЛАЯ МИНУТКА</small>
              <h2>{runtime.current.visit.label}</h2>
            </div>
          )}
          <IllustrationControls visit={panel?null:runtime.current.visit} mode={illustrationMode} onChange={setIllustrationMode}/>
          <div className="journey">
            <span style={{ width: `${(snapshot.found.length / 12) * 100}%` }} />
            <small>
              {snapshot.completed
                ? "Тёплая встреча состоялась"
                : snapshot.found.length < 4
                  ? "Познакомьтесь с садом"
                  : snapshot.found.length < 8
                    ? "За ромашками — ещё одна тропинка"
                    : "Ищите Ирину в конце тропинки →"}
            </small>
          </div>
          {voiceOpen&&<div className="voice-dismiss" onPointerDown={()=>voiceChooser(false)}>
            <section className="ghena-voices" role="dialog" aria-modal="false" aria-label="Голос Гены"
              onPointerDown={e=>e.stopPropagation()}
              onKeyDown={e=>{if(e.key===' '||e.key==='Enter')e.stopPropagation();}}>
              <header><h2>Голос Гены</h2><button aria-label="Закрыть выбор голоса" onClick={()=>voiceChooser(false)}>×</button></header>
              {ghenaVoices.map(v=><button key={v.id} disabled={!v.available} aria-label={v.label} aria-pressed={selectedVoice===v.id} onClick={()=>selectVoice(v.id)}>
                <strong>{v.label}</strong><small>{v.description}</small>
              </button>)}
              <p>Подписи — возможные контексты, а не точный перевод.</p>
              <details><summary>О записях</summary>
                <p>Настоящие записи корелл, без синтеза и изменения высоты звука. Зов записан у птицы, которую автор называет самкой. Это не записи самой Гены.</p>
                <p>Зов: <a href="https://www.youtube.com/watch?v=V9NO5d5hqC0" target="_blank" rel="noreferrer">Female Cockatiel’s Calling Sound</a> — Animal-Sound-Library.</p>
                <p>Шипение: <a href="https://doi.org/10.6084/m9.figshare.30465952" target="_blank" rel="noreferrer">Cockatiel, видео S12</a> — Bert Thys и Marcel Eens; исходное видео CaptainLog («Serra»). Обрезка и очистка фона; <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>.</p>
                <p><a href="https://www.youtube.com/t/creative_commons" target="_blank" rel="noreferrer">CC BY, Creative Commons Attribution</a>. Короткие фрагменты: подрезаны края и отрегулирована громкость; высота и скорость записи не изменены.</p>
              </details>
            </section>
          </div>}
          <footer className="book-controls">
            <button onClick={() => show("controls")}>
              W A S D <span>гулять</span> · Space <span>лететь</span> · Все
              клавиши ↗
            </button>
            <button className="voice-toggle" aria-label="Голос Гены" aria-expanded={voiceOpen} onClick={()=>voiceChooser(!voiceOpenRef.current)}>♫ <span>Голос Гены</span></button>
            <button className="interact" onClick={interact}>
              E{" "}
              <span>
                {runtime.current.visit
                  ? "Закончить тёплую минутку"
                  : near
                    ? near.kind === "door"
                      ? doorAction(snapshot.yardDoorOpen)
                      : near.kind === "human"
                      ? "Побыть с Ириной"
                      : near.kind === "eat"
                        ? "Попробовать зёрнышки"
                        : near.kind === "drink"
                          ? "Попить воды"
                          : near.kind === "perch"
                            ? "Отдохнуть на веточке"
                            : `Поздороваться · ${near.name}`
                    : "Прислушаться к саду"}
              </span>
            </button>
            <button
              aria-label="Открыть действия Гены"
              onClick={() => show("rituals")}
            >
              ♡
            </button>
          </footer>
          <div className="touch-controls">
            <div className="dpad">
              {touchKey("w", "↑")}
              {touchKey("a", "←")}
              {touchKey("s", "↓")}
              {touchKey("d", "→")}
            </div>
            <div className="touch-actions">
              {touchKey(" ", "Взлететь")}
              {touchKey("q", "Сесть")}
              <button onClick={interact}>Общаться</button>
              <button onClick={() => call()}>Чирикнуть</button>
            </div>
          </div>
        </>
      )}
      {photo && (
        <div className="photo-ui">
          <div>
            <small>МАЛЕНЬКОЕ МГНОВЕНИЕ</small>
            <h2>Твоими глазами</h2>
            <p>Перетаскивание — ракурс · колесо / + − — масштаб</p>
          </div>
          <button
            onClick={() => {
              const c = canvas.current;
              if (c) {
                const a = document.createElement("a");
                a.download = "little-wings-garden.png";
                a.href = c.toDataURL("image/png");
                a.click();
              }
            }}
          >
            ↓ Сохранить снимок
          </button>
          <button onClick={() => photoMode(false)}>Выйти из фоторежима</button>
        </div>
      )}
      {toast && !photo && !runtime.current.visit && (
        <div className="book-toast" role="status">
          ✧ {toast}
        </div>
      )}
      {panel && (
        <div className={`book-overlay ${panel === "menu" ? "opening" : ""}`}>
          <section
            className={`paper ${panel === "menu" ? "menu-paper" : ""}`}
            role="dialog"
            aria-modal="true"
            aria-label={
              panel === "menu"
                ? title
                : (
                    {
                      pause: "Тихая пауза",
                      journal: "Маленький дневник",
                      settings: "Настройки сада",
                      controls: "Как гулять",
                      references: "Личные образцы",
                      map: "Карта сада",
                      rituals: "Маленькие привычки",
                      irina: "Минутка с Ириной",
                      friend: cast.find((a) => a.id === friend)?.name,
                    } as any
                  )[panel]
            }
          >
            {panel !== "menu" && (
              <button
                className="close"
                aria-label="Закрыть окно"
                onClick={() => show(null)}
              >
                ×
              </button>
            )}
            {panel === "menu" ? (
              <>
                <img
                  className="menu-mark"
                  src="/ghena-box-illustration.webp"
                  alt="Гена выглядывает из коробки"
                />
                <small className="eyebrow">ТИХАЯ ИСТОРИЯ О СВОЁМ МЕСТЕ</small>
                <h1>{title}</h1>
                <p className="subtitle">{subtitle}</p>
                <div className="menu-buttons">
                  {hasSave && (
                    <button
                      className="primary"
                      disabled={!artReady}
                      onClick={() => begin(true)}
                    >
                      Продолжить прогулку →
                    </button>
                  )}
                  <button
                    className={hasSave ? "" : "primary"}
                    disabled={!artReady}
                    onClick={() => begin(false)}
                  >
                    {hasSave ? "Начать новую прогулку" : "Начать прогулку →"}
                  </button>
                  <div className="row">
                    <button onClick={() => show("controls")}>Как играть</button>
                    <button onClick={() => show("settings")}>Настройки</button>
                  </div>
                </div>
                {!artReady && (
                  <p role="status" className="note">
                    Раскрываем страницы сада…{" "}
                    {
                      Object.keys(assetPaths).filter((id) => images.has(id))
                        .length
                    }
                    /{Object.keys(assetPaths).length}
                  </p>
                )}
                <p className="menu-foot">
                  Погулять. Расправить крылья.
                  <br />
                  Найти знакомые лица среди ромашек.
                </p>
              </>
            ) : (
              <>
                <small className="eyebrow">СВОЙ МАЛЕНЬКИЙ САД</small>
                <h2>
                  {
                    (
                      {
                        pause: "Тихая пауза",
                        journal: "Маленький дневник",
                        settings: "Настройки сада",
                        controls: "Как гулять",
                        references: "Личные образцы",
                        map: "Куда ведёт тропинка",
                        rituals: "Маленькие привычки",
                        irina: "Ирина рядом",
                        friend: cast.find((a) => a.id === friend)?.name,
                      } as any
                    )[panel]
                  }
                </h2>
                {panel === "pause" && (
                  <>
                    <p>Сад подождёт. Можно выдохнуть.</p>
                    <div className="menu-buttons">
                      <button className="primary" onClick={() => show(null)}>
                        Продолжить прогулку
                      </button>
                      <div className="row">
                        <button
                          onClick={() => {
                            if (save()) notify("Прогулка сохранена.");
                          }}
                        >
                          Сохранить
                        </button>
                        <button
                          onClick={() => {
                            if (load()) {
                              show(null);
                              notify("С возвращением!");
                            }
                          }}
                        >
                          Загрузить
                        </button>
                      </div>
                      {(
                        [
                          "journal",
                          "map",
                          "rituals",
                          "settings",
                          "references",
                          "controls",
                        ] as Panel[]
                      ).map((p, i) => (
                        <button key={p} onClick={() => show(p)}>
                          {
                            [
                              "Дневник открытий",
                              "Карта сада",
                              "Действия Гены",
                              "Настройки сада",
                              "Личные фото и записи",
                              "Управление",
                            ][i]
                          }
                        </button>
                      ))}
                      <button
                        onClick={() =>
                          download(
                            JSON.stringify(s.current, null, 2),
                            "little-wings-storybook-save.json",
                          )
                        }
                      >
                        Скачать сохранение
                      </button>
                      <button onClick={() => file.current?.click()}>
                        Импорт сохранения
                      </button>
                      {legacySave && (
                        <>
                          <p className="note">
                            Сохранение прежнего 3D-сада осталось в отдельной
                            ячейке и не перезаписывается новой прогулкой.
                          </p>
                          <button
                            onClick={() =>
                              download(
                                localStorage.getItem("little-wings-save-v1") ||
                                  "{}",
                                "little-wings-legacy-backup.json",
                              )
                            }
                          >
                            Скачать прежнее сохранение
                          </button>
                        </>
                      )}
                    </div>
                  </>
                )}
                {panel === "controls" && (
                  <>
                    <p>
                      Исследуйте сад в своём ритме. В конце тропинки можно
                      встретить Ирину.
                    </p>
                    <dl className="key-list">
                      {controls.map(([key, text]) => (
                        <div key={key}>
                          <dt>{key}</dt>
                          <dd>{text}</dd>
                        </div>
                      ))}
                    </dl>
                    <button
                      className="primary"
                      onClick={() => show(started ? null : "menu")}
                    >
                      Всё понятно
                    </button>
                  </>
                )}
                {panel === "journal" && (
                  <>
                    <p>
                      Небольшие открытия — без спешки и обязательных заданий.
                    </p>
                    <div className="journal-grid">
                      {places.map((p) => (
                        <article
                          key={p.id}
                          className={
                            snapshot.found.includes(p.id) ? "found" : ""
                          }
                        >
                          <small>
                            {snapshot.found.includes(p.id)
                              ? "✧ ОТКРЫТО"
                              : "ЕЩЁ ВПЕРЕДИ"}
                          </small>
                          <h3>
                            {snapshot.found.includes(p.id)
                              ? p.name
                              : "Тихий уголок"}
                          </h3>
                          <p>
                            {snapshot.found.includes(p.id)
                              ? p.text
                              : "Пройдите чуть дальше по тропинке."}
                          </p>
                        </article>
                      ))}
                    </div>
                    <h3>Знакомые лица</h3>
                    <div className="cast-journal">
                      {cast.map((a) => (
                        <article key={a.id}>
                          <strong>{a.name}</strong>
                          <p>
                            {snapshot.met.includes(a.id)
                              ? a.text
                              : a.kind === "background"
                                ? "Тихий наблюдатель на веточке."
                                : "Ещё одна встреча впереди."}
                          </p>
                        </article>
                      ))}
                    </div>
                    <p>
                      {snapshot.memories.length} памятных минуток ·{" "}
                      {snapshot.met.length} тёплых встреч ·{" "}
                      {snapshot.found.length} из 12 уголков
                    </p>
                  </>
                )}
                {panel === "map" && (
                  <>
                    <p>
                      От крыльца — через кошачью компанию, ромашки и пруд. Ирина
                      ждёт в дальней части сада.
                    </p>
                    <div className="garden-map">
                      <img
                        src="/storybook/garden.webp"
                        alt="Рисованная карта сада"
                      />
                      {places.map((p) => (
                        <span
                          key={p.id}
                          title={p.name}
                          style={{
                            left: `${(p.x / 3600) * 100}%`,
                            top: `${(p.y / 1800) * 100}%`,
                          }}
                        >
                          {snapshot.found.includes(p.id) ? "✧" : "·"}
                        </span>
                      ))}
                      <b
                        style={{
                          left: `${(snapshot.x / 3600) * 100}%`,
                          top: `${(snapshot.y / 1800) * 100}%`,
                        }}
                      >
                        ●
                      </b>
                    </div>
                    <p>● Гена · ✧ знакомое место</p>
                  </>
                )}
                {panel === "settings" && (
                  <>
                    <label>
                      Время суток <strong>{clock}</strong>
                      <input
                        aria-label="Время суток"
                        type="range"
                        min="0"
                        max="23.9"
                        step=".1"
                        value={snapshot.time}
                        onChange={(e) => {
                          s.current.time = Number(e.target.value);
                          setSnapshot({ ...s.current });
                        }}
                      />
                    </label>
                    <label>
                      Погода
                      <select
                        value={weather}
                        onChange={(e) => {
                          setWeather(e.target.value);
                          runtime.current.weather = e.target.value;
                          try {
                            localStorage.setItem(
                              "little-wings-storybook-settings",
                              JSON.stringify({ weather: e.target.value }),
                            );
                          } catch {}
                        }}
                      >
                        <option value="clear">Ясно</option>
                        <option value="wind">Ветерок</option>
                        <option value="rain">Тихий дождь</option>
                        <option value="mist">Туман</option>
                      </select>
                    </label>
                    <label>
                      Качество
                      <select
                        value={prefs.quality}
                        onChange={(e) => prefs.set({ quality: e.target.value })}
                      >
                        <option value="low">Бережное</option>
                        <option value="high">Высокое</option>
                      </select>
                    </label>
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={prefs.reduced}
                        onChange={(e) =>
                          prefs.set({ reduced: e.target.checked })
                        }
                      />
                      Меньше движения
                    </label>
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={prefs.muted}
                        onChange={(e) => prefs.set({ muted: e.target.checked })}
                      />
                      Без звука
                    </label>
                    {[
                      "Музыка",
                      "Шелест сада",
                      "Голоса животных",
                      "Маленькие звуки",
                    ].map((name, i) => (
                      <label key={name}>
                        {name}
                        <input
                          aria-label={name}
                          type="range"
                          min="0"
                          max="1"
                          step=".01"
                          value={prefs.volumes[i]}
                          onChange={(e) => {
                            const volumes = [...prefs.volumes];
                            volumes[i] = Number(e.target.value);
                            prefs.set({ volumes });
                          }}
                        />
                      </label>
                    ))}
                    <p className="note">
                      Настоящие голоса корелл: Joseph SARDIN / BigSoundBank,
                      CC0. Это записи вида, а не голос самого Гены. Фото и
                      личные записи никуда не отправляются.
                    </p>
                    <button onClick={() => show(started ? null : "menu")}>
                      Готово
                    </button>
                  </>
                )}
                {panel === "references" && (
                  <>
                    <p className="note">
                      В рисованной версии выбранная палитра сохраняется как
                      личное вдохновение. Авторские иллюстрации не
                      перекрашиваются автоматически.
                    </p>
                    <ReferenceManager notify={notify} />
                  </>
                )}
                {panel === "rituals" && (
                  <div className="menu-buttons">
                    {[
                      ["preen", "Почистить пёрышки"],
                      ["sleep", "Прикрыть глаза"],
                      ["stretch", "Потянуть крылья"],
                      ["curious", "Осмотреться"],
                      ["chirp", "Тихонько чирикнуть"],
                    ].map(([id, label]) => (
                      <button
                        key={id}
                        onClick={() => {
                          s.current.action = id;
                          s.current.actionUntil = s.current.elapsed + 5;
                          if (id === "chirp") chirp();
                          show(null);
                          notify(label);
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}
                {panel === "friend" && (
                  <>
                    <img
                      className="friend-portrait"
                      src={portraitUrl(friend)}
                      alt={cast.find((a) => a.id === friend)?.name}
                    />
                    <p>{cast.find((a) => a.id === friend)?.text}</p>
                    <div className="menu-buttons">
                      {encounterActions(
                        cast.find((a) => a.id === friend)?.kind || "cat",
                      ).map((choice) => (
                        <button
                          key={choice.id}
                          onClick={() => visit(choice.id, friend)}
                        >
                          {choice.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {panel === "irina" && (
                  <>
                    <img
                      className="irina-face"
                      src={portraitFamily.base}
                      alt="Ирина — портрет"
                    />
                    <p>
                      Ирина протягивает ладонь. Можно побыть рядом — столько,
                      сколько хочется.
                    </p>
                    <div className="menu-buttons">
                      {irinaActions.map((choice) => (
                        <button
                          key={choice.id}
                          onClick={() => visit(choice.id)}
                        >
                          {choice.label}
                        </button>
                      ))}
                    </div>
                    <p className="note">
                      Только рядом. Движение, E или Escape — закончить.
                    </p>
                  </>
                )}
              </>
            )}
          </section>
        </div>
      )}
      <input
        ref={file}
        hidden
        type="file"
        accept=".json"
        aria-label="Импорт сохранения"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          try {
            if (f.size > 100000) throw Error();
            s.current = validateStory(JSON.parse(await f.text()));
            runtime.current.ownerAttention = initialOwnerAttention();
      runtime.current.household = initialHousehold();
      runtime.current.householdOpacity = 1;
      runtime.current.humanMotion = initialHumanMotion();
      runtime.current.catPetting = initialCatPetting();
            setSnapshot({ ...s.current });
            save();
            notify("Прогулка загружена.");
          } catch {
            notify(
              "Не удалось прочитать файл. Выберите сохранение рисованного сада в формате JSON.",
            );
          }
          e.target.value = "";
        }}
      />
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);



