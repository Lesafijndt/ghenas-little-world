import{describe,it,expect,vi}from'vitest';
import{birdVoiceCues}from'./birdVoices';
describe('real cockatiel dialogue',()=>{
 it('alternates distinct recordings only once on simulation-time crossings',()=>{
  const visit={};expect(birdVoiceCues(visit,1,'exchange',true)).toEqual([]);
  expect(birdVoiceCues(visit,1.4,'exchange',true).map(c=>c.voice)).toEqual(['ghena']);
  expect(birdVoiceCues(visit,1.4,'exchange',true)).toEqual([]);
  expect(birdVoiceCues(visit,2.7,'exchange',true).map(c=>c.voice)).toEqual(['totosha']);
  expect(birdVoiceCues(null,5,'exchange',true)).toEqual([]);
  expect(birdVoiceCues(visit,4.2,'exchange',true).map(c=>c.voice)).toEqual(['ghena']);
 });
 it('sings once only after arriving on Irina, never on approach or departure',()=>{
  const visit={};expect(birdVoiceCues(visit,5,'owner',false)).toEqual([]);
  expect(birdVoiceCues(visit,.2,'owner',true,()=>0)).toEqual([]);
  expect(birdVoiceCues(visit,.5,'owner',true,()=>0).map(c=>c.voice)).toEqual(['cookie']);
  expect(birdVoiceCues(visit,4,'owner',true)).toEqual([]);
 });
});

describe('balanced owner songs',()=>{
 for(const [value,voice] of [[0,'cookie'],[.4999,'cookie'],[.5,'second-song'],[.9999,'second-song']] as const)it(`selects ${voice} for random ${value} once per visit`,()=>{
  const visit={},random=vi.fn(()=>value);
  expect(birdVoiceCues(visit,5,'owner',false,random)).toEqual([]);
  expect(random).not.toHaveBeenCalled();
  expect(birdVoiceCues(visit,.2,'owner',true,random)).toEqual([]);
  expect(birdVoiceCues(visit,.5,'owner',true,random).map(c=>c.voice)).toEqual([voice]);
  expect(birdVoiceCues(visit,4,'owner',true,random)).toEqual([]);
  expect(birdVoiceCues(visit,5,'owner',false,random)).toEqual([]);
  expect(birdVoiceCues(null,5,'owner',true,random)).toEqual([]);
  expect(random).toHaveBeenCalledTimes(1);
 });
 it('chooses independently for a new visit and never samples during dialogue',()=>{
  const random=vi.fn().mockReturnValueOnce(.1).mockReturnValueOnce(.9);
  expect(birdVoiceCues({},.5,'owner',true,random)[0].voice).toBe('cookie');
  expect(birdVoiceCues({},.5,'owner',true,random)[0].voice).toBe('second-song');
  birdVoiceCues({},5,'exchange',true,random);expect(random).toHaveBeenCalledTimes(2);
 });
});

