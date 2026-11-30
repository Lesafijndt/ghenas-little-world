import { ownerSongCueAt } from "./totoshaSongs";
export type BirdVoiceCue={at:number;voice:'ghena'|'totosha'|'cookie'|'second-song'};
export const exchangeCues:readonly BirdVoiceCue[]=[{at:1.3,voice:'ghena'},{at:2.65,voice:'totosha'},{at:4.1,voice:'ghena'}];
/** Use simulation time: pause freezes cues and cancelling a visit drops all pending replies. */
const cursors=new WeakMap<object,number>();
const ownerSongs=new WeakMap<object,BirdVoiceCue['voice']>();
export function birdVoiceCues(visit:object|null|undefined,elapsed:number,kind:'exchange'|'owner',contact:boolean,random:()=>number=Math.random){
 if(!visit||!contact)return [];
 let song=ownerSongs.get(visit);
 if(kind==='owner'&&!song){song=random()<.5?'cookie':'second-song';ownerSongs.set(visit,song);}
 const cues:readonly BirdVoiceCue[]=kind==='exchange'?exchangeCues:[{at:ownerSongCueAt,voice:song!}];
 let index=cursors.get(visit)||0;const due:BirdVoiceCue[]=[];
 while(index<cues.length&&elapsed>=cues[index].at)due.push(cues[index++]);
 cursors.set(visit,index);return due;
}
