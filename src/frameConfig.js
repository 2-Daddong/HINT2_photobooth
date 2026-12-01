export const layoutId=l=>l[2]==='landscape'?'1x1hor':l[2]==='portrait'?'1x1ver':`${l[0]}x${l[1]}`;
export const enabled=l=>!['2x2','2x3'].includes(layoutId(l));
export const designs=['basic','basic_hint','character','mobility'].flatMap(d=>['navy','white'].map(c=>[`${c}_${d}`,`${d==='basic_hint'?'HINT Basic':d[0].toUpperCase()+d.slice(1)} · ${c==='navy'?'Navy':'White'}`]));
export const framePath=(l,t)=>`/frames/${layoutId(l)}/${t}_${layoutId(l)}.png`;
// Normalized coordinates [x,y,width,height,radius]; provisional, verify each PNG.
const geometry={
 '1x1hor':{slots:[[.074,.218,.852,.68,.028]],qr:[.07,.045,.11,.14],date:[.76,.925,.17,.06]},
 '1x1ver':{slots:[[.075,.18,.85,.72,.025]],qr:[.07,.035,.14,.10],date:[.62,.925,.31,.05]},
 '2x1':{slots:[[.029,.221,.458,.65,.022],[.514,.221,.458,.65,.022]],qr:[.034,.05,.068,.125],date:[.84,.92,.13,.055]},
 '1x4':{slots:Array.from({length:4},(_,i)=>[.112,.12+i*.207,.774,.187,.028]),qr:[.12,.045,.15,.06],date:[.34,.955,.32,.035]}
};
// Per-file overrides: e.g. 'white_mobility_1x4': {slots: [...], qr: [...], date: [...], dateColor:'#082b48', datePatch:'/patches/...png'}
export const overrides={
 'white_mobility_1x4':{slots:Array.from({length:4},(_,i)=>[.107,.105+i*.175,.786,.164,.039]),qr:[.10,.035,.14,.052],date:[.41,.966,.19,.018]},
};
function oldConfig(l,t){const id=layoutId(l),white=t.startsWith('white'),base=geometry[id];if(!base)throw Error('준비 중인 프레임입니다');const nums=id==='1x4'?[2,4,3,1]:id==='2x1'?[1,2]:[white?4:2];const cfg={...base,background:white?'#f0f0f0':'#082b48',dateColor:white?'#082b48':'#ffffff',...overrides[`${t}_${id}`]};cfg.characters=t.endsWith('_character')?(cfg.characters??nums.map((n,i)=>{const s=cfg.slots[i],w=id==='2x1'?.13:id==='1x4'?.25:.20;return {src:`/characters/rabbit_0${n}.png`,x:s[0]+(i%2?s[2]-w*.7:-w*.15),bottom:s[1]+s[3]+.02,w}})):[];return cfg;}
// Code-rendered layouts use exact pixel geometry; mobility keeps its own template.
const sizes={'1x1hor':[1012,718],'1x1ver':[718,1012],'2x1':[1340,756],'1x4':[489,1297]};
export function directGeometry(l){const id=layoutId(l),[W,H]=sizes[id];const boxes=id==='1x1hor'?[[74,156,864,490,30]]:id==='1x1ver'?[[55,145,608,795,28]]:id==='2x1'?[[39,167,613,492,30],[689,167,613,492,30]]:Array.from({length:4},(_,i)=>[55,156+i*269,378,243,15]);return {W,H,slots:boxes.map(([x,y,w,h,r])=>[x/W,y/H,w/W,h/H,r/W])};}
export function config(l,t){const c=oldConfig(l,t);if(t.endsWith('_mobility'))return c;const d=directGeometry(l);const id=layoutId(l);return {...c,...d,qr:id==='1x4'?[.12,.045,.15,.06]:[.045,.045,.12,.12],date:id==='1x4'?[.30,.95,.40,.04]:[.70,.925,.25,.055],characters:t.endsWith('_character')?c.characters.map((ch,i)=>{const s=d.slots[i];return {...ch,x:s[0]+(i%2?s[2]-ch.w*.7:-ch.w*.15),bottom:s[1]+s[3]+.02}}):[]};}

export const isMobileDevice=()=>navigator.userAgentData?.mobile===true||/Android|iPhone|iPad|iPod|Windows Phone|Mobile/i.test(navigator.userAgent)||(/Macintosh/i.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
export const layoutPhotoRatio=l=>layoutId(l)==='1x1ver'?3/4:4/3;
