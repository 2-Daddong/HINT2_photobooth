import React,{useEffect,useRef} from 'react';
import './memoryWall.css';

export default function MemoryWall({gallery}){
    const wall=useRef(null),path=useRef(null),items=useRef([]);
    const count=Math.max(6,gallery.length);
    useEffect(()=>{
        const el=wall.current,rope=path.current;
        if(!el||!rope||!gallery.length)return;
        let length=0,raf=0,last=0,travel=0;
        const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
        function resize(){
            const w=el.clientWidth,h=el.clientHeight;
            if(!w||!h)return;
            // Turn entirely outside the clipped viewport, leaving two visible ropes.
            const pad=Math.max(360,w*.35),left=-pad,right=w+pad;
            rope.setAttribute('d',`M ${right} ${h*.22} L ${left} ${h*.39} Q ${left-pad*.35} ${h*.48} ${left} ${h*.57} L ${right} ${h*.72}`);
            length=rope.getTotalLength();
        }
        function tick(now){
            if(length){
                if(last&&!reduced.matches)travel+=(now-last)*.025;
                const nodes=items.current.slice(0,count);
                const gap=Math.max(125,el.clientWidth*.17);
                const cycle=Math.max(length+gap,nodes.length*gap);
                nodes.forEach((node,i)=>{
                    if(!node)return;
                    const d=(travel+i*cycle/nodes.length)%cycle;
                    if(d>length){node.style.visibility='hidden';return;}
                    const p=rope.getPointAtLength(d);
                    node.style.visibility='visible';
                    node.style.transform=`translate(${p.x}px,${p.y}px) translateX(-50%) rotate(${i%2?5:-5}deg)`;
                });
            }
            last=now;raf=requestAnimationFrame(tick);
        }
        const observer=new ResizeObserver(resize);observer.observe(el);resize();raf=requestAnimationFrame(tick);
        return()=>{observer.disconnect();cancelAnimationFrame(raf)};
    },[gallery]);
    return <div className="memory-wall zigzag-memory" ref={wall} aria-hidden="true">
        <svg className="zigzag-rope" width="100%" height="100%"><path ref={path} fill="none" stroke="#e8d6b5" strokeWidth="2"/></svg>
        {Array.from({length:count},(_,i)=>gallery[i%gallery.length]).map((src,i)=><figure className="zigzag-photo" key={`${src}-${i}`} ref={node=>{items.current[i]=node}}><img src={src} alt="" decoding="async"/></figure>)}
    </div>;
}
