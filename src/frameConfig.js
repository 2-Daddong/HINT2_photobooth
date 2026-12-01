export const layoutId=l=>l[2]==='landscape'?'1x1hor':l[2]==='portrait'?'1x1ver':`${l[0]}x${l[1]}`;
export const enabled=l=>!['2x2','2x3'].includes(layoutId(l));
export const designs=['basic','basic_hint','character','mobility'].flatMap(d=>['navy','white'].map(c=>[`${c}_${d}`,`${d==='basic_hint'?'HINT Basic':d[0].toUpperCase()+d.slice(1)} · ${c==='navy'?'Navy':'White'}`]));
import {measurements} from './frameMeasurements.js';
export function config(l,t){const key=`${t}_${layoutId(l)}`;const c=measurements[key];if(!c)throw Error('준비 중인 프레임입니다');return c;}
export const framePath=(l,t)=>config(l,t).path;
export const isMobileDevice=()=>navigator.userAgentData?.mobile===true||/Android|iPhone|iPad|iPod|Windows Phone|Mobile/i.test(navigator.userAgent)||(/Macintosh/i.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
export const layoutPhotoRatio=l=>layoutId(l)==='1x1ver'?3/4:4/3;
