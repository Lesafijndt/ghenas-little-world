import{describe,it,expect}from'vitest';
import{initialOwnerAttention,advanceOwnerAttention}from'./ownerAttention';
import{birdVoiceCues}from'./birdVoices';
import{ownerContactDuration,ownerSongCueAt,totoshaSongDuration,totoshaSongs}from'./totoshaSongs';
const owner={x:3272,y:805},free={x:1800,y:800};
describe('full eight-second owner songs',()=>{
 for(const [random,voice]of[[0,'cookie'],[.9,'second-song']]as const)it(`fits ${voice} completely before departure with a single cue`,()=>{
  const s=initialOwnerAttention();s.cooldown=0;
  while(s.visit?.phase!=='contact')advanceOwnerAttention(s,.1,owner,free,false);
  let cueAt=-1,cues=0,elapsed=0;
  while(s.visit?.phase==='contact'){advanceOwnerAttention(s,.1,owner,free,false);elapsed+=.1;for(const cue of birdVoiceCues(s.visit,s.visit?.elapsed||0,'owner',s.visit?.phase==='contact',()=>random)){expect(cue.voice).toBe(voice);cueAt=elapsed;cues++}}
  expect(cues).toBe(1);expect(cueAt).toBeGreaterThanOrEqual(ownerSongCueAt);expect(elapsed-cueAt).toBeGreaterThan(totoshaSongDuration);expect(ownerContactDuration).toBeGreaterThan(ownerSongCueAt+totoshaSongDuration+.2);
 });
 it('keeps player cancellation immediate and drops all pending/repeated song cues',()=>{
  const s=initialOwnerAttention();s.cooldown=0;while(s.visit?.phase!=='contact')advanceOwnerAttention(s,.1,owner,free,false);
  const v=s.visit!;expect(birdVoiceCues(v,.5,'owner',true,()=>0)).toHaveLength(1);advanceOwnerAttention(s,.01,owner,free,true);expect(s.visit?.phase).toBe('depart');expect(birdVoiceCues(v,.6,'owner',false)).toEqual([]);expect(birdVoiceCues(v,9,'owner',true)).toEqual([]);
 });
 it('uses distinct versioned real-excerpt paths',()=>{expect(totoshaSongs.cookie).toBe('/audio/totosha-cookie-v2.mp3');expect(totoshaSongs['second-song']).toBe('/audio/totosha-second-song-v2.mp3')});
});
