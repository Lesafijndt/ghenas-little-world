import type { HouseholdVisit } from './household';
export const householdArt = {
 read:{id:'irina-life-read',height:301,labelHeight:300,labelX:-8,anchor:[345/627,620/627]},
 wash:{id:'irina-life-wash',height:301,labelHeight:260,labelX:40,anchor:[210/627,570/627]},
 rock:{id:'irina-life-rock',height:420,labelHeight:350,labelX:72,anchor:[310/768,1010/1024]},
 phone:{id:'irina-life-phone',height:434,labelHeight:420,labelX:4,anchor:[370/768,1005/1024]},
};
const ease=(x:number)=>{const q=Math.max(0,Math.min(1,x));return q*q*(3-2*q)};
export function householdBlend(v:HouseholdVisit|null|undefined){return v?ease((v.elapsed-5.5)/.7)*ease((18.5-v.elapsed)/.7):0}
export function householdWeight(v:HouseholdVisit){return v.phase==='approach'?Math.min(1,v.elapsed/6):v.phase==='return'?Math.max(0,(24-v.elapsed)/6):1}
export function householdGesture(v:HouseholdVisit|null|undefined,reduced=false){
 if(!v||v.phase!=="contact"||reduced)return 0;
 if(v.kind==='wash')return Math.sin(v.elapsed*5)*.035;
 const period=v.kind==='phone'?4:10,phase=v.elapsed%period;
 return phase>period-1.4?Math.sin((phase-period+1.4)/1.4*Math.PI*2)*.025:0;
}

export function drawHouseholdProps(c:CanvasRenderingContext2D,v:HouseholdVisit,t:number,layer:'back'|'front'){
 if(layer!=='front')return;const p=v.positions.irina,b=householdBlend(v);if(b<=0)return;c.save();c.globalAlpha=b;
 if(v.kind==='wash'){
  c.fillStyle='rgba(213,235,230,.8)';for(let i=0;i<7;i++){const q=(t*.6+i*.13)%1;c.beginPath();c.ellipse(p.x+75+Math.sin(i*3)*45,p.y-12-Math.sin(q*Math.PI)*15,1.5,2,0,0,7);c.fill()}
 }else if(v.kind==='phone'){
  c.fillStyle='rgba(246,232,190,.14)';c.beginPath();c.ellipse(p.x+13,p.y-290,8,12,0,0,7);c.fill();
 }else if(v.kind==='read'){
  c.strokeStyle='rgba(241,225,179,.5)';c.lineWidth=.8;c.beginPath();c.moveTo(p.x-24,p.y-169);c.quadraticCurveTo(p.x-12+Math.sin(t)*2,p.y-174,p.x,p.y-168);c.stroke();
 }
 c.restore();
}

export function drawCocoonStand(c:CanvasRenderingContext2D,x:number,y:number){
 c.save();c.translate(x,y);c.scale(householdArt.rock.height/330,householdArt.rock.height/330);c.fillStyle="rgba(55,61,44,.14)";c.beginPath();c.ellipse(125,7,117,15,0,0,7);c.fill();
 c.strokeStyle="#49524a";c.lineWidth=6;c.lineCap="round";c.beginPath();c.ellipse(140,3,98,12,0,0,Math.PI*2);c.stroke();
 c.beginPath();c.moveTo(180,0);c.bezierCurveTo(220,-140,230,-325,143,-353);c.bezierCurveTo(100,-370,60,-355,60,-321);c.stroke();
 c.strokeStyle="#899082";c.lineWidth=1.2;c.beginPath();c.moveTo(181,-4);c.bezierCurveTo(217,-140,224,-322,142,-350);c.stroke();
 c.strokeStyle="#3e473f";c.lineWidth=2;c.beginPath();c.ellipse(60,-321,4,6,0,0,7);c.stroke();c.restore();
}

