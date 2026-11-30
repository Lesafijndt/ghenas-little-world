import { totoshaSongs } from "./storybook/totoshaSongs";
import { ghenaVoices, canPlayGhena, type GhenaVoiceId } from './storybook/ghenaVoices';
import { t, ru, nameRu, weatherRu, safeError } from "./ru";
// Local recordings and the user-selected short song excerpt; see public/audio/sources.json.
const callUrls = [
  "/audio/cockatiel-contact.mp3",
  "/audio/cockatiel-answer.mp3",
];
let ctx: AudioContext | undefined,
  ambientGain: GainNode | undefined,
  musicGain: GainNode | undefined,
  timer: ReturnType<typeof setInterval> | undefined;
let volumes = [0.45, 0.25, 0.5, 0.6],
  muted = false,
  paused = true,
  callBuffers: AudioBuffer[] = [],
  loading: Promise<void> | undefined,
  lastCall = -10,
  played = 0;
let cookieBuffer: AudioBuffer | undefined;
let secondSongBuffer: AudioBuffer | undefined;
let songSource: AudioBufferSourceNode | undefined;
let ghenaSource: AudioBufferSourceNode | undefined;
const ghenaBuffers=new Map<GhenaVoiceId,AudioBuffer>();
let lastGhena=-10;
export function stopGhenaVoice(){try{ghenaSource?.stop()}catch{}ghenaSource=undefined;}
export function playGhenaVoice(id:GhenaVoiceId,volume=volumes[2]){
 if(!ghenaVoices.some(v=>v.id===id&&v.available))return false;
 if(!ctx||ctx.state!=='running'||volume<=0||!canPlayGhena(ctx.currentTime,lastGhena,paused,muted,volumes[2]))return false;
 const buffer=ghenaBuffers.get(id);if(!buffer)return false;
 stopGhenaVoice();lastGhena=ctx.currentTime;ghenaSource=playBuffer(buffer,Math.min(volume,volumes[2]),1);played++;return true;
}
const voices = new Map<AudioBufferSourceNode, GainNode>();
export const audioStatus = () => ({
  ready: callBuffers.length === 2,
  loaded: callBuffers.length,
  played,
  active: voices.size,
  muted,
  paused,
  source: "Joseph SARDIN / BigSoundBank CC0 cockatiel recordings",
  ghenaReady: [...ghenaBuffers.keys()],
  cookieReady: !!cookieBuffer,
  secondSongReady: !!secondSongBuffer,
  songDurations:{cookie:cookieBuffer?.duration||0,secondSong:secondSongBuffer?.duration||0},
});
async function loadCalls() {
  if (!ctx) return;
  await Promise.all(ghenaVoices.filter(v=>v.available).map(async v=>{try{const r=await fetch(v.url);if(r.ok)ghenaBuffers.set(v.id,await ctx!.decodeAudioData(await r.arrayBuffer()));}catch{}}));
  try {
    callBuffers = await Promise.all(
      callUrls.map(async (url) => {
        const r = await fetch(url);
        if (!r.ok) throw Error(t("Call unavailable"));
        return ctx!.decodeAudioData(await r.arrayBuffer());
      }),
    );
  } catch {
    callBuffers = [];
  }
  try {
    const song=await fetch(totoshaSongs.cookie);
    if(song.ok)cookieBuffer=await ctx!.decodeAudioData(await song.arrayBuffer());
  } catch { cookieBuffer=undefined; }
  try {
    const song=await fetch(totoshaSongs['second-song']);
    if(song.ok)secondSongBuffer=await ctx!.decodeAudioData(await song.arrayBuffer());
  } catch { secondSongBuffer=undefined; }
}
export function startAudio() {
  ctx ??= new AudioContext();
  void ctx.resume();
  loading ??= loadCalls();
  if (!ambientGain) {
    ambientGain = ctx.createGain();
    ambientGain.connect(ctx.destination);
    musicGain = ctx.createGain();
    musicGain.connect(ctx.destination);
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate),
      data = buffer.getChannelData(0);
    let previous = 0;
    for (let i = 0; i < data.length; i++) {
      previous = (previous + (Math.random() * 2 - 1) * 0.02) / 1.02;
      data[i] = previous * 3;
    }
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter();
    source.buffer = buffer;
    source.loop = true;
    filter.type = "lowpass";
    filter.frequency.value = 650;
    source.connect(filter).connect(ambientGain);
    source.start();
    let note = 0;
    timer = setInterval(() => {
      if (!ctx || ctx.state !== "running" || !musicGain || paused) return;
      const notes = [261.63, 329.63, 392, 493.88, 440, 329.63, 293.66, 392];
      tone(notes[note++ % notes.length], 1.8, 0.035, musicGain);
    }, 2500);
  }
  audioLevel(muted, volumes);
}
function tone(
  frequency: number,
  duration: number,
  level: number,
  destination: AudioNode,
) {
  if (!ctx) return;
  const o = ctx.createOscillator(),
    g = ctx.createGain(),
    t = ctx.currentTime;
  o.type = "sine";
  o.frequency.value = frequency;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(level, t + 0.08);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  o.connect(g).connect(destination);
  o.start();
  o.stop(t + duration);
  o.onended = () => {
    o.disconnect();
    g.disconnect();
  };
}
function stopVoices() {
  for (const [source, gain] of voices) {
    try {
      source.stop();
    } catch {}
    source.disconnect();
    gain.disconnect();
  }
  voices.clear();
  ghenaSource=undefined;
  songSource=undefined;
}
export function audioLevel(mute: boolean, levels: number[]) {
  muted = mute;
  volumes = levels;
  if (mute) stopVoices();
  for (const gain of voices.values())
    if (ctx) gain.gain.setTargetAtTime(levels[2] * 0.38, ctx.currentTime, 0.03);
  if (ctx) {
    ambientGain?.gain.setTargetAtTime(
      mute ? 0 : levels[1] * 0.12,
      ctx.currentTime,
      0.2,
    );
    musicGain?.gain.setTargetAtTime(mute ? 0 : levels[0], ctx.currentTime, 0.2);
  }
}
export function setAudioPaused(value: boolean) {
  paused = value;
  if (value) {
    stopVoices();
    void ctx?.suspend();
  } else if (ctx) void ctx.resume();
}
function playBuffer(buffer: AudioBuffer, volume: number, rate = 1) {
  if (!ctx) return;
  const source = ctx.createBufferSource(),
    g = ctx.createGain();
  source.buffer = buffer;
  source.playbackRate.value = rate;
  g.gain.value = volume * 0.38;
  source.connect(g).connect(ctx.destination);
  voices.set(source, g);
  source.onended = () => {
    if(songSource===source)songSource=undefined;
    if(ghenaSource===source)ghenaSource=undefined;
    voices.delete(source);
    source.disconnect();
    g.disconnect();
  };
  source.start();
  return source;
}
export function chirp(scream = false, volume = volumes[2]) {
  playGhenaVoice(scream?'alarm':'contact',volume);
}

export function birdVoice(voice:'ghena'|'totosha'|'cookie'|'second-song'){
 if(voice==='ghena')return playGhenaVoice('contact');
 if(!ctx||ctx.state!=='running'||paused||muted||volumes[2]<=0)return false;
 const isSong=voice==='cookie'||voice==='second-song';
 const buffer=voice==='cookie'?cookieBuffer:voice==='second-song'?secondSongBuffer:callBuffers[1];
 if(!buffer)return false;
 if(isSong)stopBirdSong();
 const source=playBuffer(buffer,volumes[2],1);
 if(isSong)songSource=source;
 played++;return true;
}
export function stopBirdSong(){if(songSource){try{songSource.stop()}catch{}songSource=undefined;}}
export function effect() {
  if (ctx && ctx.state === "running" && !muted && !paused)
    tone(680, 0.16, volumes[3] * 0.025, ctx.destination);
}
export function suspendAudio() {
  stopVoices();
  void ctx?.suspend();
}
export function resumeAudio() {
  if (!paused) void ctx?.resume();
}
let recording: AudioBuffer | undefined;
export async function playLocalAudio(file: File) {
  startAudio();
  const b = await ctx!.decodeAudioData(await file.arrayBuffer());
  if (b.duration > 30) throw Error(t("Choose a recording under30seconds."));
  recording = b;
  playRecording();
  return b.duration;
}
export function playRecording() {
  if (!ctx || !recording || muted) return false;
  void ctx.resume();
  playBuffer(recording, volumes[2]);
  return true;
}
export function forgetRecording() {
  recording = undefined;
  stopVoices();
}
window.addEventListener("pagehide", () => {
  stopVoices();
  if (timer) clearInterval(timer);
  void ctx?.close();
});
