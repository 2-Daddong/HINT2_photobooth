export const layoutId=l=>l[2]==='landscape'?'1x1hor':l[2]==='portrait'?'1x1ver':`${l[0]}x${l[1]}`;
export const enabled=l=>!['2x2','2x3'].includes(layoutId(l));
export const designs=['basic','basic_hint','character','mobility'].flatMap(d=>['navy','white'].map(c=>[`${c}_${d}`,`${d==='basic_hint'?'HINT Basic':d[0].toUpperCase()+d.slice(1)} · ${c==='navy'?'Navy':'White'}`]));
import {measurements} from './frameMeasurements.js';
export function config(l,t){const key=`${t}_${layoutId(l)}`;const c=measurements[key];if(!c)throw Error('준비 중인 프레임입니다');return printGeometry(c,layoutId(l),t);}
export const framePath=(l,t)=>layoutId(l)==='2x1'&&t==='white_mobility'?'/frames/2x1/white_mobility_2x1.png':config(l,t).path;
export const isMobileDevice=()=>navigator.userAgentData?.mobile===true||/Android|iPhone|iPad|iPod|Windows Phone|Mobile/i.test(navigator.userAgent)||(/Macintosh/i.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
export const layoutPhotoRatio=l=>layoutId(l)==='1x1ver'?3/4:4/3;

// Print dimensions at 300 pixels per inch. Preserve the original composition uniformly.
export function printGeometry(c,id,theme=""){
    const [W,H]=id==='1x4'?[600,1800]:id==='1x1ver'?[1200,1800]:[1800,1200];
    const s=Math.min(W/c.W,H/c.H), dx=(W-c.W*s)/2,dy=(H-c.H*s)/2;
    const rect=([x,y,w,h,...rest])=>[(dx+x*c.W*s)/W,(dy+y*c.H*s)/H,w*c.W*s/W,h*c.H*s/H,...rest.map(r=>r*c.W*s/W)];
    const logos=c.logos.map(l=>{if(Array.isArray(l))return rect(l);const [x,y,w,h]=rect([l.x,l.y,l.w,l.h]);return {...l,x,y,w,h};});
    const characters=c.characters.map(ch=>({...ch,x:(dx+ch.x*c.W*s)/W,bottom:(dy+ch.bottom*c.H*s)/H,w:ch.w*c.W*s/W,h:ch.h*c.H*s/H}));
    if(id!=="1x4" && !theme.endsWith("_mobility")) return compactGeometry(c,id,W,H,theme);
    return {...c,W,H,slots:c.slots.map(rect),logos,characters,qr:rect(c.qr),date:rect(c.date),title:rect(c.title),printSource:c,printScale:s,printX:dx,printY:dy};
}

// Pixel-space layout for direct-rendered 4x6 frames. All photos keep their aspect ratio.
function compactGeometry(c,id,W,H,theme){
    const pair=id==='2x1', portrait=id==='1x1ver', ratio=portrait?3/4:4/3;
    const margin=24, gap=22, header=portrait?160:pair?220:115, footer=portrait?65:pair?110:50;
    const pw=Math.min((W-2*margin-(pair?gap:0))/(pair?2:1),(H-header-footer)*ratio),ph=pw/ratio;
    const left=(W-pw*(pair?2:1)-(pair?gap:0))/2,top=header+(H-header-footer-ph)/2;
    const rect=(x,y,w,h)=>[x/W,y/H,w/W,h/H];
    const slots=c.slots.map((r,i)=>[...rect(left+i*(pw+gap),top,pw,ph),Math.min(24,r[4]*W)/W]);
    const logoH=portrait?115:pair?145:90, logoW=portrait?300:pair?440:350;
    const logoY=Math.max(12,(top-logoH)/2);
    const logos=c.logos.map((l,i)=>{const box=rect(i===0?margin:W-margin-logoW,logoY,logoW,logoH);return {src:`/common/${i===0?'hmg':'hint'}_logo_${theme.startsWith('navy')?'white':'navy'}.png`,x:box[0],y:box[1],w:box[2],h:box[3]};});
    const qrSize=portrait?92:pair?125:78;
    const qr=rect(logos.length?margin+logoW+18:margin,Math.max(10,(top-qrSize)/2),qrSize,qrSize);
    const title=rect(W*.30,Math.max(8,(top-logoH)/2),W*.40,logoH);
    const date=rect(W*.68,H-48,W*.30,38);
    const characters=c.characters.map(ch=>{const i=pair&&ch.x>.5?1:0,old=c.slots[i],now=slots[i],scale=pw/(old[2]*c.W);const cw=ch.w*c.W*scale,chh=ch.h*c.H*scale;return {...ch,x:Math.max(0,Math.min(1-cw/W,now[0]+(ch.x-old[0])*c.W*scale/W)),bottom:Math.min(1,now[1]+now[3]+(ch.bottom-old[1]-old[3])*c.H*scale/H),w:cw/W,h:chh/H};});
    return {...c,W,H,slots,logos,characters,qr,date,title};
}
