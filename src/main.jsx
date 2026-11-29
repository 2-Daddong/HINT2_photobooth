import {prepareAR,createAR} from './arFilters.js';
import React,{useState,useRef,useEffect} from 'react';import{createRoot}from'react-dom/client';import{FilesetResolver,FaceLandmarker,InteractiveSegmenter}from'@mediapipe/tasks-vision';import QRCode from'qrcode';import './style.css';
const wasm='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm';let face,segment;const loadImage=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src});const read=f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(f)});const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const isMobileDevice=()=>navigator.userAgentData?.mobile===true||/Android|iPhone|iPad|iPod|Windows Phone|Mobile/i.test(navigator.userAgent)||(/Macintosh/i.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
const slotSize=layout=>layout[2]==='portrait'?[360,480]:[480,360];
const frameSize=layout=>{const [sw,sh]=slotSize(layout);return [layout[0]*sw+(layout[0]+1)*28,layout[1]*sh+(layout[1]+1)*28+164]};
function FramePreview({layout,theme}){const [cols,rows]=layout,[sw,sh]=slotSize(layout),modern=cols===2&&rows===1&&theme!=='#454c55',light=theme==='white'||theme==='character_white',character=theme.startsWith('character_'),bg=modern||character?(light?'#f0f0f0':'#082b48'):theme,ink=light?'#092c49':'white',[w,h]=frameSize(layout);return <svg className="frame-preview" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="프레임 디자인 미리보기"><rect width={w} height={h} fill={bg}/>{modern?<><image href={`/common/hmg_logo_${light?'navy':'white'}.png`} x="28" y="18" width="125" height="55"/><image href={`/common/hint_logo_${light?'navy':'white'}.png`} x={w-183} y="8" width="155" height="82"/></>:<text x={w/2} y="44" textAnchor="middle" fill={ink} fontSize="30" fontWeight="bold">HINT PHOTO BOOTH</text>}{Array.from({length:cols*rows},(_,i)=><rect key={i} x={28+i%cols*(sw+28)} y={128+Math.floor(i/cols)*(sh+28)} width={sw} height={sh} rx={modern?22:0} fill={modern?'white':'#d5dce3'}/>)}{modern&&character&&<><image href="/characters/rabbit_01.png" x="12" y={h-220} width="150" height="210"/><image href="/characters/rabbit_02.png" x={w-153} y="343" width="125" height="145"/></>}<text x={modern?w-28:w/2} y={h-24} textAnchor={modern?'end':'middle'} fill={ink} fontSize="24" fontWeight="bold">{modern?new Date().toLocaleDateString('sv-SE').replaceAll('-','.'): 'Where Possibility Begins'}</text></svg>}
function App(){const [mobileDevice]=useState(isMobileDevice);const[page,P]=useState(0),[mode,M]=useState('camera'),[leaving,L]=useState(false),[layout,A]=useState([2,2]),[theme,T]=useState('white'),[photos,H]=useState([]),[chosen,C]=useState([]),[filter,F]=useState('none'),[count,N]=useState(0),[busy,B]=useState(false),[error,E]=useState(''),[stickers,S]=useState([]),[selected,J]=useState(-1),[custom,U]=useState(''),[result,R]=useState(''),[qr,Q]=useState(''),[link,K]=useState('');const [point,setPoint]=useState(null),[cutout,setCutout]=useState(''),[outline,setOutline]=useState(true);const [facing,setFacing]=useState('user'),[cameraReady,setCameraReady]=useState(false);const video=useRef(),preview=useRef(),output=useRef(),stream=useRef(),filterRef=useRef(filter),cancel=useRef(false),drag=useRef(null);filterRef.current=filter;const total=layout[0]*layout[1],shotTotal=total*2;
const [gallery,setGallery]=useState([]);
const [galleryError,setGalleryError]=useState(false);
useEffect(()=>{if(page!==0)return;let alive=true,loading=false;const controller=new AbortController();async function refresh(){if(loading)return;loading=true;try{const r=await fetch('/api/gallery',{cache:'no-store',signal:controller.signal});if(!r.ok)throw Error('gallery');const data=await r.json();if(!Array.isArray(data.photos))throw Error('gallery');if(alive){setGallery(old=>JSON.stringify(old)===JSON.stringify(data.photos)?old:data.photos);setGalleryError(false)}}catch(e){if(alive)setGalleryError(true)}finally{loading=false}}refresh();const timer=setInterval(refresh,30000);return()=>{alive=false;controller.abort();clearInterval(timer)}},[page]);
const shotRun=useRef(0);
const [filterLoading,setFilterLoading]=useState(false);
const filterTask=useRef(null);
const filterVersion=useRef(0);
useEffect(()=>()=>{filterVersion.current++;filterTask.current=null;setFilterLoading(false)},[page]);


useEffect(()=>{if(page!==2&&page!==5)return;let alive=true,raf,localStream;setCameraReady(false);async function start(){try{const s=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:1280},height:{ideal:960},facingMode:facing==='environment'?{exact:'environment'}:{ideal:'user'}},audio:false});if(!alive){s.getTracks().forEach(t=>t.stop());return}localStream=s;stream.current=s;video.current.srcObject=s;await video.current.play();if(!alive)return;const mirror=(s.getVideoTracks()[0]?.getSettings().facingMode||facing)==='user';let firstFrame=true;const drawAR=createAR();function draw(){if(!alive)return;const v=video.current,c=preview.current;if(v&&c&&v.videoWidth){c.width=v.videoWidth;c.height=v.videoHeight;const g=c.getContext('2d');g.save();if(mirror){g.translate(c.width,0);g.scale(-1,1)}g.drawImage(v,0,0);if(firstFrame){firstFrame=false;setCameraReady(true)}g.restore();if(page===2)drawAR(g,v,filterRef.current,mirror)}raf=requestAnimationFrame(draw)}draw()}catch(e){if(alive){setCameraReady(false);E('카메라 접근 실패: '+e.message);if(facing==='environment'){setFacing('user')}}}}start();return()=>{alive=false;cancelAnimationFrame(raf);localStream?.getTracks().forEach(t=>t.stop());if(stream.current===localStream)stream.current=null;cancel.current=true}},[page,facing]);
function chooseFilter(f){
 if(filterTask.current||f===filterRef.current)return;
 E('');const version=++filterVersion.current;
 if(f==='none'){filterRef.current=f;F(f);return;}
 setFilterLoading(true);
 const task=(async()=>{try{await prepareAR(f);if(version===filterVersion.current){filterRef.current=f;F(f)}}catch(e){if(version===filterVersion.current)E('AR 필터 로딩 실패: '+e.message)}finally{if(version===filterVersion.current){filterTask.current=null;setFilterLoading(false)}}})();
 filterTask.current=task;
}
async function shoot(){B(true);cancel.current=false;const run=++shotRun.current;let arr=[];H([]);const stopped=()=>cancel.current||run!==shotRun.current;try{for(let i=0;i<shotTotal;i++){const deadline=performance.now()+10000;while(performance.now()<deadline){if(stopped())return;N(Math.ceil((deadline-performance.now())/1000));await sleep(Math.min(100,Math.max(0,deadline-performance.now())))}if(stopped())return;while(filterTask.current){N(0);await filterTask.current;if(stopped())return;}await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));if(stopped())return;if(!preview.current?.width)throw Error('카메라 준비 중');arr.push(preview.current.toDataURL('image/jpeg',.92));H([...arr]);N(0)}C([]);P(3)}catch(e){E(e.message)}finally{if(run===shotRun.current){N(0);B(false)}}}
async function upload(e){try{const a=await Promise.all(Array.from(e.target.files).map(read));H(a);C([]);S([]);J(-1);P(3)}catch(e){E(e.message)}}
const renderVersion=useRef(0);
async function render(qrImage=''){
 const target=output.current;if(!target)return;
 const version=++renderVersion.current,c=document.createElement('canvas');
 const [cols,rows]=layout,[w,h]=slotSize(layout),pad=28,head=100,foot=64;
 c.width=cols*w+(cols+1)*pad;c.height=rows*h+(rows+1)*pad+head+foot;
 const g=c.getContext('2d'),light=theme==='white'||theme==='character_white',character=theme.startsWith('character_'),modern=cols===2&&rows===1&&theme!=='#454c55';
 g.fillStyle=modern?(light?'#f0f0f0':'#082b48'):theme.startsWith('character_')?(light?'#f0f0f0':'#082b48'):layout[2]&&light?'#f0f0f0':theme;g.fillRect(0,0,c.width,c.height);
 const ink=light?'#092c49':'white';
 async function asset(src,x,y,bw,bh){const im=await loadImage(src);const scale=Math.min(bw/im.width,bh/im.height);g.drawImage(im,x+(bw-im.width*scale)/2,y+(bh-im.height*scale)/2,im.width*scale,im.height*scale)}
 if(modern){const suffix=light?'navy':'white';await asset(`/common/hmg_logo_${suffix}.png`,pad,18,125,55);await asset(`/common/hint_logo_${suffix}.png`,c.width-pad-155,8,155,82);}
 else{g.fillStyle=ink;g.font='bold 30px sans-serif';g.textAlign='center';g.fillText('HINT PHOTO BOOTH',c.width/2,44)}
 for(let i=0;i<total;i++){const x=pad+(i%cols)*(w+pad),y=head+pad+Math.floor(i/cols)*(h+pad);g.save();g.beginPath();g.roundRect(x,y,w,h,modern?22:0);g.clip();g.fillStyle=modern?'#fff':'#d5dce3';g.fillRect(x,y,w,h);if(photos[chosen[i]]){const im=await loadImage(photos[chosen[i]]);const scale=Math.min(w/im.width,h/im.height);g.drawImage(im,x+(w-im.width*scale)/2,y+(h-im.height*scale)/2,im.width*scale,im.height*scale)}g.restore()}
 if(modern&&character){await asset('/characters/rabbit_01.png',12,c.height-220,150,210);await asset('/characters/rabbit_02.png',c.width-pad-125,head+pad+h-145,125,145)}
 g.fillStyle=ink;g.font='bold 24px HDharmony, sans-serif';g.textAlign=modern?'right':'center';g.fillText(modern?new Date().toLocaleDateString('sv-SE').replaceAll('-','.'): 'Where Possibility Begins',modern?c.width-pad:c.width/2,c.height-24);
 for(const st of stickers){g.save();g.translate(st.x*c.width,st.y*c.height);g.rotate(st.r*Math.PI/180);if(st.src){const im=await loadImage(st.src);const sw=st.s*c.width;g.drawImage(im,-sw/2,-sw*im.height/im.width/2,sw,sw*im.height/im.width)}else{g.font=`${st.s*c.width}px sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(st.text,0,0)}g.restore()}
 if(qrImage)await asset(qrImage,modern?166:pad,12,78,78);
 if(version!==renderVersion.current)return;target.width=c.width;target.height=c.height;target.getContext('2d').drawImage(c,0,0);
}
useEffect(()=>{if(page===4)render().catch(e=>E(e.message))},[page,stickers,chosen,theme,layout]);
function add(st){S(a=>[...a,{...st,x:.5,y:.5,s:.18,r:0}]);J(stickers.length)}function edit(p){S(a=>a.map((s,i)=>i===selected?{...s,...p}:s))}
function resetCut(src=''){U(src);setPoint(null);setCutout('');E('')}

async function cut(e) {
    if (busy) return;

    const rect = e.currentTarget.getBoundingClientRect();

    const x = Math.max(0, Math.min(1,
        (e.clientX - rect.left) / rect.width
    ));

    const y = Math.max(0, Math.min(1,
        (e.clientY - rect.top) / rect.height
    ));

    setPoint({ x, y });
    setCutout('');
    E('');
    B(true);

    let r;

    try {
        console.log('[Sticker Debug v3] 실행 시작');

        const im = await loadImage(custom);

        // 1. 모델 초기화
        if (!segment) {
            segment = await InteractiveSegmenter.createFromOptions(
                await FilesetResolver.forVisionTasks(wasm),
                {
                    baseOptions: {
                        modelAssetPath:
                            'https://storage.googleapis.com/mediapipe-models/interactive_segmenter/magic_touch/float32/latest/magic_touch.tflite'
                    },
                    outputCategoryMask: true,
                    outputConfidenceMasks: false
                }
            );
        }

        console.log('[1] 모델 로딩 완료');

        // 2. Segmentation 추론
        r = segment.segment(im, {
            keypoint: { x, y }
        });

        const mask = r.categoryMask;

        if (!mask) {
            throw new Error('Category Mask가 없습니다.');
        }

        const width = mask.width;
        const height = mask.height;
        const data = new Uint8Array(mask.getAsUint8Array());

        console.log('[2] 마스크 반환 완료', {
            width,
            height,
            length: data.length,
            values: [...new Set(data)]
        });

        // 3. 클릭한 위치의 마스크 값 확인
        const px = Math.min(width - 1, Math.floor(x * width));
        const py = Math.min(height - 1, Math.floor(y * height));

        const targetValue = data[py * width + px];

        console.log('[3] 선택한 픽셀 값:', targetValue);

        // 4. Canvas 생성
        const canvas = document.createElement('canvas');

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');

        ctx.drawImage(im, 0, 0, width, height);

        const imageData = ctx.getImageData(
            0, 0, width, height
        );

        let keptPixels = 0;

        // 5. 클릭한 위치와 같은 마스크 값을 유지
        for (let i = 0; i < data.length; i++) {
            const keep = data[i] === targetValue;

            imageData.data[i * 4 + 3] = keep ? 255 : 0;

            if (keep) keptPixels++;
        }

        console.log('[4] 유지된 픽셀 수:', keptPixels);

        if (keptPixels === 0) {
            throw new Error('유효한 객체 픽셀이 없습니다.');
        }

        ctx.putImageData(imageData, 0, 0);

        // 6. PNG 생성 (Crop 생략)
        const png = canvas.toDataURL('image/png');

        console.log('[5] PNG 생성 완료', {
            length: png.length,
            prefix: png.substring(0, 30)
        });

        // 7. 생성된 PNG 유효성 확인
        const checkImage = await loadImage(png);

        console.log('[6] PNG 검증 완료', {
            width: checkImage.width,
            height: checkImage.height
        });

        // 8. 결과 화면 업데이트
        setCutout(png);

        console.log('[7] setCutout 실행 완료');

    } catch (err) {
        console.error('[AI Sticker Error]', err);

        E('누끼 생성 실패: ' + err.message);

    } finally {
        r?.close?.();
        B(false);
    }
}

async function confirmSticker(){if(!cutout||busy)return;B(true);try{let src=cutout;if(outline){const im=await loadImage(src),c=document.createElement('canvas'),pad=Math.max(3,Math.round(Math.max(im.width,im.height)*.025));c.width=im.width+pad*2;c.height=im.height+pad*2;const g=c.getContext('2d');for(let i=0;i<64;i++){const a=i*Math.PI/32;g.drawImage(im,pad+Math.cos(a)*pad,pad+Math.sin(a)*pad)}g.globalCompositeOperation='source-in';g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.globalCompositeOperation='source-over';g.drawImage(im,pad,pad);src=c.toDataURL('image/png')}add({src});resetCut();P(4)}catch(e){E(e.message)}finally{B(false)}}
async function share(source){if(!source)return;B(true);E('');try{
 const id=crypto.randomUUID(),url=new URL(`/api/share?id=${id}`,window.location.origin).href;
 const qrImage=await QRCode.toDataURL(url,{margin:4,width:400,errorCorrectionLevel:'M'});
 const im=await loadImage(source),code=await loadImage(qrImage),c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);
 const modern=layout.join()==='2,1'&&theme!=='#454c55';g.imageSmoothingEnabled=false;g.drawImage(code,modern?166:28,12,78,78);
 let image=c.toDataURL('image/jpeg',.94);for(let quality=.85;image.length>Math.floor(2*1024*1024*4/3)&&quality>=.35;quality-=.1)image=c.toDataURL('image/jpeg',quality);
 const res=await fetch('/api/share',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({image,id})});const d=await res.json();if(!res.ok)throw Error(d.error);R(image);K(url);Q(qrImage);
 }catch(e){E('QR 공유: '+e.message)}finally{B(false)}}
function go(p){E('');P(p)}function begin(m){M(m);L(true);setTimeout(()=>{L(false);go(1)},1000)}
return <main className={`page-${page}`}><header><img className="hmg" src="/common/hmg_logo_white.png"/><img className="hint" src="/common/hint_logo_white.png"/></header>{page!==0&&<nav><button disabled={page===6&&busy} onClick={()=>{cancel.current=true;shotRun.current++;N(0);B(false);go(page===7?1:page===2?7:page===3&&mode==='upload'?7:page===5?4:page===6?4:Math.max(0,page-1))}}>← 이전</button><span>HINT PHOTO BOOTH · {['','프레임 선택','사진 촬영','사진 선택','사진 꾸미기','AI 스티커','완료','프레임 디자인'][page]}</span><button disabled={page===6&&busy} onClick={()=>{cancel.current=true;shotRun.current++;N(0);B(false);go(0)}}>홈</button></nav>}{error&&<aside>{error}<button onClick={()=>E('')}>닫기</button></aside>}
{page===0&&<section className="landing">{gallery.length>0&&<div className="memory-wall" aria-hidden="true"><div className="memory-track" style={{animationDuration:`${Math.max(45,gallery.length*5)}s`}}>{[0,1].map(copy=><div className="memory-strip" key={copy}>{Array.from({length:Math.max(6,gallery.length)},(_,i)=><figure key={i} style={{'--tilt':`${i%2?5:-5}deg`}}><img src={gallery[i%gallery.length]} alt="" loading="lazy" decoding="async"/></figure>)}</div>)}</div></div>}<h2>HINT 2기<br/>서울 제조지능화 2반</h2><h1>Photo Booth</h1><div className={'car '+(leaving?'leave':'')}><img src="/car.png"/><button className="window rear" onClick={()=>begin('camera')}><i><span>사진 촬영</span></i></button><button className="window front" onClick={()=>begin('upload')}><i><span>사진 불러오기</span></i></button></div>{galleryError&&<small role="status">배경 사진을 불러오지 못했습니다. 자동으로 다시 시도합니다.</small>}</section>}
{page===1&&<section><h1>사진 배열 선택</h1><div className="options">{[[1,1,'landscape'],[1,1,'portrait'],[2,1],[2,2],[1,4],[2,3]].map(l=><button key={l.join()} className={layout.join()===l.join()?'active':''} onClick={()=>{A(l);if(theme.startsWith('character_'))T('white')}}><div className="mini" style={{gridTemplateColumns:`repeat(${l[0]},1fr)`,...(l[2]?{width:l[2]==='portrait'?'45px':'80px',height:l[2]==='portrait'?'60px':'60px'}:{})}}>{Array.from({length:l[0]*l[1]},(_,i)=><i key={i}/>)}</div>{l[2]?`1 × 1 (${l[2]==='portrait'?'세로':'가로'})`:l.join(' × ')}</button>)}</div><button onClick={()=>go(7)}>디자인 선택 →</button></section>}
{page===7&&<section><h1>프레임 디자인 선택</h1><div className="design-options">{(layout.join()==='2,1'?[['white','심플 화이트'],['#092c49','심플 네이비'],['character_white','캐릭터 화이트'],['character_navy','캐릭터 네이비'],['#454c55','자동차 테마']]:[['white','심플 화이트'],['#092c49','심플 네이비'],['#71537c','캐릭터'],['#454c55','자동차 테마']]).map(([v,t])=><button className={theme===v?'active':''} onClick={()=>T(v)} key={v}><FramePreview layout={layout} theme={v}/><span>{t}</span></button>)}</div>{mode==='camera'?<button onClick={()=>{H([]);C([]);S([]);J(-1);go(2)}}>촬영 화면으로</button>:<label className="button">사진 불러오기<input type="file" accept="image/*" multiple onChange={upload}/></label>}</section>}
{(page===2||page===5)&&<section><h1>{page===2?'사진 촬영':'AI 스티커 제작'}</h1><video ref={video} playsInline muted hidden/><div className="camera"><canvas ref={preview}/>{mobileDevice&&<button type="button" className="camera-switch" aria-label="전면 후면 카메라 전환" disabled={busy||!cameraReady} onClick={()=>{E('');setCameraReady(false);setFacing(f=>f==='user'?'environment':'user')}}><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v12H4z"/><path d="M9 13a3 3 0 0 1 5-2l1 1m0-3v3h-3m3 3a3 3 0 0 1-5 2l-1-1m0 3v-3h3"/></svg><span>카메라 전환</span></button>}{count>0&&<strong>{count}</strong>}</div>{page===2?<><div className="options">{['none','helmet','handle','birthday','snow'].map((f,i)=><button disabled={filterLoading||!cameraReady} className={filter===f?'active':''} onClick={()=>chooseFilter(f)} key={f}>{['원본','헬맷','자동차 핸들','생일 모자 + 케이크','눈'][i]}</button>)}</div>{filterLoading&&<p role="status">AR 필터 로딩 중…</p>}<button disabled={busy||filterLoading||!cameraReady} onClick={shoot}>{shotTotal}장 연속 촬영 (10초 간격)</button><p>{photos.length}/{shotTotal}</p></>:<><button disabled={busy||!cameraReady} onClick={()=>{if(!video.current?.videoWidth){E('카메라 준비 중');return}resetCut(preview.current.toDataURL())}}>스티커 사진 촬영</button><label className="button">사진 불러오기<input type="file" accept="image/*" disabled={busy} onChange={async e=>{if(e.target.files[0])try{resetCut(await read(e.target.files[0]))}catch(err){E(err.message)}}}/></label>{custom&&<div className="cut-editor"><p>남길 대상의 중앙을 클릭하거나 터치하세요.</p><div className="cut-grid"><div><h3>원본 사진</h3><div className="cut-source"><img src={custom} onClick={cut} alt="남길 대상 선택"/>{point&&<span className="cut-point" style={{left:`${point.x*100}%`,top:`${point.y*100}%`}}/>}</div></div><div><h3>누끼 결과</h3><div className="cut-result">{cutout?<img src={cutout} className={outline?'cut-outline':''} alt="누끼 결과"/>:<span>{busy?'AI 분석 중…':'대상을 선택해주세요'}</span>}</div></div></div><div className="options"><label><input type="checkbox" checked={outline} onChange={e=>setOutline(e.target.checked)}/> 흰색 테두리</label><button disabled={busy} onClick={()=>{setPoint(null);setCutout('');E('')}}>다시 선택</button><button disabled={busy||!cutout} onClick={confirmSticker}>스티커 생성 완료</button></div></div>}</>}</section>}
{page===3&&<section className="selection-page"><h1>사진 선택 · {chosen.filter(i=>i!=null).length}/{total}</h1><p>사진을 누르면 빈칸에 들어갑니다. 프레임 속 사진을 누르면 빠집니다.</p><div className="selection-workspace"><div className="selection-pool"><h2>사진 목록</h2><div className="selection-thumbs">{photos.map((p,i)=><button key={i} type="button" disabled={chosen.includes(i)||chosen.filter(x=>x!=null).length===total} onClick={()=>C(a=>{if(a.includes(i))return a;const next=Array.from({length:total},(_,j)=>a[j]??null);const slot=next.indexOf(null);if(slot>=0)next[slot]=i;return next})} aria-label={`사진 ${i+1} 선택`}><img src={p} alt={`사진 ${i+1}`}/>{chosen.includes(i)&&<b>{chosen.indexOf(i)+1}번 선택</b>}</button>)}</div></div><div className="selection-preview"><h2>프레임 미리보기</h2><div className="selection-frame" style={{aspectRatio:`${frameSize(layout).join('/')}`}}><FramePreview layout={layout} theme={theme}/>{Array.from({length:total},(_,j)=>{const [w,h]=frameSize(layout),[sw,sh]=slotSize(layout),i=chosen[j];return <button type="button" key={j} className="selection-slot" style={{left:`${(28+j%layout[0]*(sw+28))/w*100}%`,top:`${(128+Math.floor(j/layout[0])*(sh+28))/h*100}%`,width:`${sw/w*100}%`,height:`${sh/h*100}%`,borderRadius:layout.join()==='2,1'&&theme!=='#454c55'?'5%':'0'}} disabled={i==null} aria-label={i==null?`${j+1}번 빈칸`:`${j+1}번 사진 제거`} onClick={()=>C(a=>Array.from({length:total},(_,k)=>k===j?null:a[k]??null))}>{i!=null?<><img src={photos[i]} alt={`${j+1}번 선택 사진`}/><b className="slot-remove">×</b></>:<span>{j+1}</span>}</button>})}</div></div></div>{photos.length<total&&<p>프레임을 채우려면 사진 {total-photos.length}장이 더 필요합니다. 이전 화면에서 다시 불러오세요.</p>}<button disabled={chosen.filter(i=>i!=null).length!==total} onClick={()=>go(4)}>사진 꾸미기 →</button></section>}
{page===4&&<section><h1>사진 꾸미기</h1><div className="editor"><canvas ref={output} onPointerDown={e=>{const b=e.currentTarget.getBoundingClientRect(),x=(e.clientX-b.left)/b.width,y=(e.clientY-b.top)/b.height;const i=stickers.findLastIndex(s=>Math.abs(s.x-x)<s.s/2&&Math.abs(s.y-y)<s.s*b.width/b.height/2);J(i);if(i>=0){drag.current=i;e.currentTarget.setPointerCapture(e.pointerId)}}} onPointerMove={e=>{if(drag.current===null)return;const b=e.currentTarget.getBoundingClientRect();S(a=>a.map((s,i)=>i===drag.current?{...s,x:Math.max(0,Math.min(1,(e.clientX-b.left)/b.width)),y:Math.max(0,Math.min(1,(e.clientY-b.top)/b.height))}:s))}} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null}/><div className="editor-tools"><div className="options sticker-row">{['💗','⭐','🚗','🤖','🎀','🌼'].map(t=><button key={t} onClick={()=>add({text:t})}>{t}</button>)}</div><button onClick={()=>{resetCut();go(5)}}>스티커 사진 제작</button>{selected>=0&&stickers[selected]&&<div><p>크기 <input type="range" min=".04" max=".6" step=".01" value={stickers[selected].s} onChange={e=>edit({s:+e.target.value})}/></p><p>회전 <input type="range" min="-180" max="180" value={stickers[selected].r} onChange={e=>edit({r:+e.target.value})}/></p><button onClick={()=>add({...stickers[selected]})}>복제</button><button onClick={()=>{S(a=>a.filter((_,i)=>i!==selected));J(-1)}}>삭제</button></div>}<button onClick={async()=>{await render();const image=output.current.toDataURL('image/jpeg',.94);R(image);Q('');K('');go(6);await share(image)}} disabled={busy}>완료</button><small className="share-notice">완료 시 사진이 자동 업로드되며 메인 화면에 공개됩니다. 모든 촬영 참여자의 동의를 확인해 주세요.</small></div></div></section>}
{page===6&&<section><h1>추억 저장소</h1><div className="memory-result"><img className="result" src={result} alt="완성 사진"/><div className="memory-result-tools">{busy?<p role="status">QR코드 생성 및 사진 업로드 중…</p>:qr?<><img className="memory-qr" src={qr} alt="사진 공유 QR코드"/><p>QR코드를 스캔하여 사진을 저장하세요.</p><p><a href={link}>공유 링크 열기</a></p><small>메인 화면 및 공유 링크에서 누구나 사진을 볼 수 있습니다.</small></>:<><p>QR코드를 생성하지 못했습니다.</p><button onClick={()=>share(result)}>다시 시도</button></>}{!busy&&<a className="button" href={result} download="HINT-photo.jpg">사진 다운로드</a>}</div></div></section>}{busy&&<p role="status">처리 중…</p>}<footer><span>Where</span><span>Possibility</span><span>Begins</span></footer></main>}
createRoot(document.getElementById('root')).render(<App/>);
