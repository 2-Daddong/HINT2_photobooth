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
 'white_mobility_1x4':{slots:Array.from({length:4},(_,i)=>[.105,.104+i*.175,.79,.166,.04]),qr:[.10,.035,.14,.052],date:[.41,.966,.19,.018]},
};
export function config(l,t){const id=layoutId(l),white=t.startsWith('white'),base=geometry[id];if(!base)throw Error('준비 중인 프레임입니다');const nums=id==='1x4'?[2,4,3,1]:id==='2x1'?[1,2]:[white?4:2];const cfg={...base,background:white?'#f0f0f0':'#082b48',dateColor:white?'#082b48':'#ffffff',...overrides[`${t}_${id}`]};cfg.characters=t.endsWith('_character')?(cfg.characters??nums.map((n,i)=>{const s=cfg.slots[i],w=id==='2x1'?.13:id==='1x4'?.25:.20;return {src:`/characters/rabbit_0${n}.png`,x:s[0]+(i%2?s[2]-w*.7:-w*.15),bottom:s[1]+s[3]+.02,w}})):[];return cfg;}
