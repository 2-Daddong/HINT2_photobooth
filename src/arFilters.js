import {FilesetResolver,FaceLandmarker,GestureRecognizer} from '@mediapipe/tasks-vision';
const wasm='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm';
const base='https://storage.googleapis.com/mediapipe-models/';
const assets={}, names={helmet:['helmet'],handle:['handle'],birthday:['headcon','cake'],snow:['snowing']};
let face,hand,files;
export async function prepareAR(mode){
 if(mode==='none')return;
 await Promise.all(names[mode].map(n=>assets[n]||new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{assets[n]=im;resolve()};im.onerror=()=>reject(Error(`/icon/${n}.png 파일을 확인하세요`));im.src=`/icon/${n}.png`})));
 if(mode==='snow')return;
 files ||= await FilesetResolver.forVisionTasks(wasm);
 if((mode==='helmet'||mode==='birthday'||mode==='handle')&&!face)face=await FaceLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:base+'face_landmarker/face_landmarker/float16/latest/face_landmarker.task'},runningMode:'VIDEO',numFaces:6});
 if((mode==='handle'||mode==='birthday')&&!hand)hand=await GestureRecognizer.createFromOptions(files,{baseOptions:{modelAssetPath:base+'gesture_recognizer/gesture_recognizer/float16/latest/gesture_recognizer.task'},runningMode:'VIDEO',numHands:8});
}
const avg=(p,ids)=>({x:ids.reduce((s,i)=>s+p[i].x,0)/ids.length,y:ids.reduce((s,i)=>s+p[i].y,0)/ids.length});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

// Steering grip thresholds calibrated from the Python collector.
const STEERING_CONFIG={pipAngleThreshold:130,minCurledFingers:3,gripRatioThreshold:.7,palmCosineThreshold:-.6};
const sub3=(a,b)=>[a.x-b.x,a.y-b.y,a.z-b.z];
const dot3=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const norm3=a=>Math.hypot(...a);
function gripFeatures(h){
 const q=h.world;
 if(!q||q.length!==21||!q.every(p=>[p.x,p.y,p.z].every(Number.isFinite))||!['Left','Right'].includes(h.side))return null;
 const scale=norm3(sub3(q[0],q[9]));
 if(scale<1e-9)return null;
 const ids=[0,5,9,13,17];
 const center=Object.fromEntries(['x','y','z'].map(k=>[k,ids.reduce((s,i)=>s+q[i][k],0)/ids.length]));
 let curled=0,ratio=0;
 for(const j of [5,9,13,17]){
  const a=sub3(q[j],q[j+1]),b=sub3(q[j+2],q[j+1]);
  const den=norm3(a)*norm3(b);
  if(norm3(a)<1e-9||norm3(b)<1e-9)return null;
  const pip=Math.acos(clamp(dot3(a,b)/den,-1,1))*180/Math.PI;
  if(pip<STEERING_CONFIG.pipAngleThreshold)curled++;
  ratio+=norm3(sub3(q[j+3],center))/scale/4;
 }
 const a=sub3(q[5],q[0]),b=sub3(q[17],q[0]);
 const n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const len=norm3(n);
 if(len<1e-9)return null;
 const normal=n.map(v=>v/len*(h.side==='Left'?-1:1));
 return {normal,curled,ratio,pass:curled>=STEERING_CONFIG.minCurledFingers&&ratio<=STEERING_CONFIG.gripRatioThreshold};
}

export function createAR(){let last=-Infinity,modeLast='',faces=[],hands=[],active=null,pending=null,since=0,seen=0,flakes=[],prev=0,lastVideo=-1;
 function paint(g,n,x,y,w,rot=0,anchor=.5){const im=assets[n];if(!im||w<=0)return;const h=w*im.height/im.width;g.save();g.translate(x,y);g.rotate(rot);g.drawImage(im,-w/2,-h*anchor,w,h);g.restore()}
 return function draw(g,v,mode,mirror){const W=g.canvas.width,H=g.canvas.height,t=performance.now();const px=p=>({x:(mirror?1-p.x:p.x)*W,y:p.y*H});
 if(mode!==modeLast){modeLast=mode;faces=[];hands=[];active=pending=null;last=-Infinity;lastVideo=-1;flakes=[];prev=t}
 if(mode==='none')return;
 if(mode==='snow'){
  const dt=clamp((t-prev)/1000,0,.1);prev=t;
  const unit=Math.min(W,H);
  if(!flakes.length)flakes=Array.from({length:55},(_,i)=>{
   const kind=i<36?'soft':i<47?'crystal':'bokeh';
   return {kind,x:Math.random(),y:Math.random(),s:kind==='crystal'?.018+Math.random()*.025:kind==='bokeh'?.012+Math.random()*.018:.003+Math.random()*.009,v:kind==='bokeh'?.12+Math.random()*.12:.045+Math.random()*.10,a:Math.random()*Math.PI*2,spin:(Math.random()-.5)*.8,alpha:kind==='bokeh'?.18+Math.random()*.24:.35+Math.random()*.5};
  });
  for(const f of flakes){
   f.y+=f.v*dt;f.x+=Math.sin(t/900+f.a)*dt*.025;f.a+=f.spin*dt;
   if(f.y>1.06){f.y=-.06;f.x=Math.random()}
   if(f.x<-.06)f.x=1.06;else if(f.x>1.06)f.x=-.06;
   const x=f.x*W,y=f.y*H,r=f.s*unit;
   g.save();g.globalAlpha=f.alpha;
   if(f.kind==='crystal'&&assets.snowing){paint(g,'snowing',x,y,r,f.a)}
   else{
    const radius=f.kind==='bokeh'?r:r*.65;
    const grad=g.createRadialGradient(x,y,0,x,y,radius);
    grad.addColorStop(0,'rgba(255,255,255,1)');
    grad.addColorStop(f.kind==='bokeh'?.25:.65,'rgba(255,255,255,.8)');
    grad.addColorStop(1,'rgba(255,255,255,0)');
    g.fillStyle=grad;g.beginPath();g.arc(x,y,radius,0,Math.PI*2);g.fill();
   }
   g.restore();
  }
  return;
 }
 if(t-last>=75&&v.currentTime!==lastVideo){last=t;lastVideo=v.currentTime;try{faces=face?.detectForVideo(v,t).faceLandmarks||[];if(mode!=='helmet'){const r=hand?.recognizeForVideo(v,t);hands=(r?.landmarks||[]).map((p,i)=>({p:p.map(px),world:r.worldLandmarks?.[i],side:(r.handedness??r.handednesses)?.[i]?.[0]?.categoryName,label:r.gestures?.[i]?.[0]?.categoryName,score:r.gestures?.[i]?.[0]?.score||0}))}}catch(e){faces=[];hands=[];console.warn('AR inference',e)}}
 const people=faces.map(p=>{const a=px(p[33]),b=px(p[263]),top=px(p[10]),chin=px(p[152]);const [l,r]=a.x<b.x?[a,b]:[b,a];return {x:(l.x+r.x)/2,y:(l.y+r.y)/2,w:dist(l,r),top,chin,rot:angle(l,r)}});
 for(const p of people)
  {if(mode==='helmet')
   paint(g,'helmet',p.x,p.y,p.w*2.35,p.rot,.65);
   if(mode==='birthday')paint(g,'headcon',p.top.x,p.top.y-p.w*.25,p.w*1.45,p.rot,.9)}
 if(mode==='helmet')return;
 // Assign each hand to the nearest face, using face size to normalize cost.
 const groups=people.map(()=>[]);for(const h of hands){h.c=avg(h.p,[0,5,9,13,17]);let best=-1,cost=Infinity;people.forEach((p,i)=>{const d=Math.hypot(h.c.x-p.x,(h.c.y-p.y-p.w*1.5)*.65)/Math.max(p.w,1);if(d<cost){best=i;cost=d}});if(best>=0)groups[best].push(h)}
 const candidates=[];
 for(let i=0;i<groups.length;i++){const p=people[i],hs=groups[i];if(mode==='handle'){
  const grips=hs.map(h=>({h,f:gripFeatures(h)})).filter(x=>x.f?.pass);
  for(let j=0;j<grips.length;j++)for(let k=j+1;k<grips.length;k++){
   const A=grips[j],B=grips[k];
   if(A.h.side===B.h.side)continue;
   const cosine=clamp(dot3(A.f.normal,B.f.normal),-1,1);
   if(cosine>STEERING_CONFIG.palmCosineThreshold)continue;
   const [a,b]=[A.h,B.h].sort((a,b)=>a.c.x-b.c.x);
   candidates.push({x:(a.c.x+b.c.x)/2,y:(a.c.y+b.c.y)/2,w:dist(a.c,b.c)*1.15,rot:angle(a.c,b.c),score:-cosine,owner:p.x});
  }
 }else{
 for(const h of hs){if(!h.world||h.label==='Closed_Fist')continue;const q=h.world,u=q[5],o=q[0],z=q[17];const a=[u.x-o.x,u.y-o.y,u.z-o.z],b=[z.x-o.x,z.y-o.y,z.z-o.z];const n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=Math.hypot(...n)||1;const horizontal=Math.abs(n[1])/len;const flat=[8,12,16,20].filter((tip,j)=>{const m=q[5+j*4],k=q[6+j*4],e=q[tip];const A=[m.x-k.x,m.y-k.y,m.z-k.z],B=[e.x-k.x,e.y-k.y,e.z-k.z];return A.reduce((s,v,i)=>s+v*B[i],0)/(Math.hypot(...A)*Math.hypot(...B)||1)<-.45}).length;if(horizontal>.45&&flat>=3&&h.c.y>p.y){candidates.push({x:h.c.x,y:h.c.y,w:Math.max(dist(h.p[5],h.p[17])*2.2,p.w*.9),rot:0,score:horizontal+flat/4,owner:p.x})}}
 }}
 const target=candidates.sort((a,b)=>active?Math.abs(a.owner-active.owner)-Math.abs(b.owner-active.owner):b.score-a.score)[0];
 if(target){if(!pending||Math.abs(target.owner-pending.owner)>W*.15){pending=target;since=t}else pending=target;if(active||t-since>=300){active=active?Object.fromEntries(Object.keys(target).map(k=>[k,active[k]*.65+target[k]*.35])):target;seen=t}}else{pending=null;if(t-seen>500)active=null}
 if(active){
  if(mode==='handle')
   paint(g,'handle',active.x,active.y+active.w*0.3,active.w,active.rot,.92);
  else 
   paint(g,'cake',active.x,active.y,active.w*1.2,0,.95)}
 }
}
