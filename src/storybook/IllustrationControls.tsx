import type { Encounter } from "./encounters";
import { encounterSceneLayout, illustrationCompact, type IllustrationMode } from "./sceneLayout";
export function IllustrationControls({visit,mode,onChange}:{visit:Encounter|null;mode:IllustrationMode;onChange:(mode:IllustrationMode)=>void}){
 if(!visit||visit.targetId!=="irina")return null;
 const compact=illustrationCompact(visit.elapsed,mode),card=encounterSceneLayout(innerWidth,innerHeight,compact);
 return <div className={`illustration-controls ${compact?"compact":"expanded"}`} style={{left:card.x+(compact?0:8),top:compact?card.y+card.height+4:card.y+8,width:card.width-(compact?0:16)}}
   onKeyDown={e=>{if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&(e.key===" "||e.key==="Enter"))e.stopPropagation()}}>
   {compact ? <button onClick={()=>onChange("expanded")}>Показать рисунок</button> : <>
     {mode==="auto"&&<button onClick={()=>onChange("expanded")} aria-label="Оставить рисунок открытым">Оставить открытым</button>}
     <button onClick={()=>onChange("compact")} aria-label="Свернуть рисунок">Свернуть</button>
   </>}
 </div>
}
