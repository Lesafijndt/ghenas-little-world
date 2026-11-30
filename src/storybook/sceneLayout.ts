export type IllustrationMode = "auto" | "expanded" | "compact";
export const illustrationCompact = (elapsed:number,mode:IllustrationMode="auto") => mode === "compact" || mode === "auto" && elapsed >= 3;
export type IllustrationRect = { x:number; y:number; width:number; height:number };
// Preserve the entire authored scene: never crop a face, hand or long tail to a square.
export function containIllustration(sourceWidth:number, sourceHeight:number, box:IllustrationRect):IllustrationRect {
  const scale=Math.min(box.width/Math.max(1,sourceWidth),box.height/Math.max(1,sourceHeight));
  const width=sourceWidth*scale,height=sourceHeight*scale;
  return {x:box.x+(box.width-width)/2,y:box.y+(box.height-height)/2,width,height};
}
export function encounterSceneLayout(width:number,height:number,compact=false) {
  const mobile=width<600;
  const cardWidth=compact?(mobile?150:194):mobile?Math.min(width-24,380):Math.min(610,width*.44);
  const cardHeight=compact?(mobile?118:146):mobile?Math.min(240,height*.29):Math.min(450,height*.60);
  const x=mobile?12:24,y=compact?Math.max(110,height-(mobile?390:340)):mobile?Math.max(120,Math.min(height-cardHeight-220,height*.46)):(height-cardHeight)/2;
  return {mobile,compact,x,y,width:cardWidth,height:cardHeight,
    image:{x:x+(compact?8:12),y:y+(compact?8:12),width:cardWidth-(compact?16:24),height:cardHeight-(compact?36:86)},
    caption:{x:x+(compact?10:20),y:y+cardHeight-(compact?12:54),width:cardWidth-(compact?20:40)}};
}
