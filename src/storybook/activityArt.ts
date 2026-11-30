import type { activityMotion } from "./activities";
type ChoreMotion = ReturnType<typeof activityMotion>;
export function drawActivityProps(c:CanvasRenderingContext2D,kind:string,x:number,y:number,t:number,m:ChoreMotion,layer:"back"|"front") {
 if (!kind || m.strength<=0) return;
 c.save();c.translate(x,y);c.globalAlpha=m.strength;
 c.lineCap="round";c.lineJoin="round";
 if(kind==='pizza'){
  if(layer==='back'){
   c.fillStyle='#755239';c.beginPath();c.roundRect(10,-7,68,15,5);c.fill();
   c.fillStyle='#aa8153';c.beginPath();c.roundRect(5,-19,82,23,7);c.fill();
   c.fillStyle='#d8b77d';c.beginPath();c.roundRect(9,-19,74,19,5);c.fill();
   c.strokeStyle='#ad8c56';c.lineWidth=.7;for(let i=0;i<5;i++){c.beginPath();c.moveTo(16+i*12,-16);c.bezierCurveTo(13+i*12,-12,20+i*12,-7,16+i*12,-3);c.stroke()}
   c.fillStyle='#f1d495';c.beginPath();c.ellipse(47,-10,24+m.knead*.7,9-m.knead*.3,0,0,Math.PI*2);c.fill();
   c.fillStyle='#cb714c';c.beginPath();c.ellipse(47,-10,19,6,0,0,Math.PI*2);c.fill();
   c.fillStyle='#f3d697';for(let i=0;i<9;i++){c.beginPath();c.ellipse(34+(i%4)*8,-13+Math.floor(i/4)*3,2.4,1, .3,0,7);c.fill()}
   for(let i=0;i<5;i++){c.fillStyle=i%2?'#658449':'#bc4834';c.beginPath();c.ellipse(32+i*7,-10+Math.sin(i*4)*3,2.5,1.6,i,0,7);c.fill()}
  }else{
   c.fillStyle='#dfa45e';for(let i=0;i<2;i++){c.beginPath();c.ellipse(24+i*13,-10+Math.sin(t*6+i*Math.PI)*2.3,5,3,.3,0,7);c.fill()}
   const q=(t*.55)%1;c.fillStyle='#6d8b46';c.beginPath();c.ellipse(25+q*25,-12-Math.sin(q*Math.PI)*18,2.3,1.2,q*4,0,7);c.fill();
  }
 }else if(kind==='bath'){
  if(layer==='back'){
   c.fillStyle='#b3c2b6';c.beginPath();c.ellipse(0,-9,76,25,0,0,7);c.fill();
   c.fillStyle='#9ec5c5';c.beginPath();c.ellipse(0,-12,68,20,0,0,7);c.fill();
   c.strokeStyle='#e9f2dc';c.lineWidth=1.2;for(let i=0;i<3;i++){c.beginPath();c.ellipse(-32+i*31,-12+Math.sin(t+i)*2,12,3,0,0,7);c.stroke()}
  }else{
   const g=c.createLinearGradient(0,-5,0,25);g.addColorStop(0,'#c7d0bc');g.addColorStop(1,'#8fa395');c.fillStyle=g;c.beginPath();c.moveTo(-75,-8);c.bezierCurveTo(-65,35,65,35,75,-8);c.bezierCurveTo(48,13,-48,13,-75,-8);c.fill();c.strokeStyle='#e6dfbb';c.lineWidth=3;c.beginPath();c.ellipse(0,-8,75,22,0,0,Math.PI);c.stroke();
   c.fillStyle='#d6eeea';for(let i=0;i<12;i++){const q=(t*(.9+m.splash*.5)+i*.071)%1,side=i%2?1:-1;c.globalAlpha=m.strength*(1-q)*.8;c.beginPath();c.ellipse(side*(20+q*64),-15-Math.sin(q*Math.PI)*(18+Math.abs(m.shake)*35),1.7,3,side*.5,0,7);c.fill()}
  }
 }else if(layer==='back'){
  c.fillStyle='#8b694b';c.beginPath();c.ellipse(55,-2,43,11,0,0,7);c.fill();
  c.strokeStyle='#bba273';c.lineWidth=1;for(let i=0;i<5;i++){c.beginPath();c.moveTo(25+i*13,-6);c.lineTo(29+i*13,5);c.stroke()}
  for(let i=0;i<6;i++){const xx=27+i*11;c.strokeStyle='#67834e';c.lineWidth=1.6;c.beginPath();c.moveTo(xx,-3);c.lineTo(xx+Math.sin(t+i)*1.3,-17-(i%2)*6);c.stroke();c.fillStyle=i%2?'#8b9c57':'#5e7c4a';c.beginPath();c.ellipse(xx-3,-13,4,2,-.6,0,7);c.ellipse(xx+4,-18,5,2,.6,0,7);c.fill()}
 }else if(kind==='water'){
  c.fillStyle='#bd9063';c.beginPath();c.roundRect(17,-28,22,23,6);c.fill();c.strokeStyle='#92714c';c.lineWidth=3;c.beginPath();c.ellipse(18,-18,10,9,0,0,7);c.stroke();c.beginPath();c.moveTo(36,-18);c.lineTo(49,-31);c.lineTo(55,-29);c.stroke();c.fillStyle='#c9e0dc';for(let i=0;i<7;i++){const q=(t*1.5+i*.14)%1;c.beginPath();c.ellipse(54+q*18,-28+q*27,1,2,.3,0,7);c.fill()}
 }else if(kind==='seed'){
  c.fillStyle='#c4a477';c.beginPath();c.roundRect(13,-18,16,15,3);c.fill();c.fillStyle='#dfbf75';for(let i=0;i<6;i++){const q=(t*.65+i*.15)%1;c.beginPath();c.ellipse(27+q*48,-15-Math.sin(q*Math.PI)*16+q*17,1.3,.8,i,0,7);c.fill()}
 }else if(kind==='herbs'){
  c.strokeStyle='#8c9c63';c.lineWidth=2;c.beginPath();c.moveTo(21,-3);c.lineTo(34,-18-Math.sin(t*2)*3);c.stroke();c.fillStyle='#779758';c.beginPath();c.ellipse(31,-16,6,3,-.4,0,7);c.fill();
 }else{
  c.strokeStyle='#a7a28c';c.lineWidth=3;c.beginPath();c.moveTo(22,-18);c.lineTo(44,0);c.stroke();c.fillStyle='#c0b9a0';c.beginPath();c.ellipse(45,1,6,3,.6,0,7);c.fill();
 }
 c.restore();
}
