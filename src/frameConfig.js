export const layoutId=l=>l[2]==='landscape'?'1x1hor':l[2]==='portrait'?'1x1ver':`${l[0]}x${l[1]}`;
export const enabled=l=>!['2x2','2x3'].includes(layoutId(l));
export const designs=['basic','basic_hint','character','mobility'].flatMap(d=>['navy','white'].map(c=>[`${c}_${d}`,`${d==='basic_hint'?'HINT Basic':d[0].toUpperCase()+d.slice(1)} · ${c==='navy'?'Navy':'White'}`]));
import {measurements} from './frameMeasurements.js';
export function config(l,t){const key=`${t}_${layoutId(l)}`;const c=measurements[key];if(!c)throw Error('준비 중인 프레임입니다');return printGeometry(c,layoutId(l));}
export const framePath=(l,t)=>config(l,t).path;
export const isMobileDevice=()=>navigator.userAgentData?.mobile===true||/Android|iPhone|iPad|iPod|Windows Phone|Mobile/i.test(navigator.userAgent)||(/Macintosh/i.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
export const layoutPhotoRatio=l=>layoutId(l)==='1x1ver'?3/4:4/3;

// Print dimensions at 300 pixels per inch. Preserve the original composition uniformly.
export function printGeometry(c,id){
    const [W,H]=id==='1x4'?[600,1800]:id==='1x1ver'?[1200,1800]:[1800,1200];
    const s=Math.min(W/c.W,H/c.H), dx=(W-c.W*s)/2,dy=(H-c.H*s)/2;
    const rect=([x,y,w,h,...rest])=>[(dx+x*c.W*s)/W,(dy+y*c.H*s)/H,w*c.W*s/W,h*c.H*s/H,...rest.map(r=>r*c.W*s/W)];
    const logos=c.logos.map(l=>{if(Array.isArray(l))return rect(l);const [x,y,w,h]=rect([l.x,l.y,l.w,l.h]);return {...l,x,y,w,h};});
    const characters=c.characters.map(ch=>({...ch,x:(dx+ch.x*c.W*s)/W,bottom:(dy+ch.bottom*c.H*s)/H,w:ch.w*c.W*s/W,h:ch.h*c.H*s/H}));
    return {...c,W,H,slots:c.slots.map(rect),logos,characters,qr:rect(c.qr),date:rect(c.date),title:rect(c.title),printSource:c,printScale:s,printX:dx,printY:dy};
}
