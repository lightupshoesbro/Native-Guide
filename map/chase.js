/* Follow a moving bug in the live camera (Dec 31 2026). Plain functions on small grey pictures, no page or camera in here, so tests can run the same code.
   FMChase.make(w,h) -> tracker; tracker.add(grey) once per frame (about 10 a second) returns {sharp, box}, where box = {x,y,s,c} in 0..1 of the picture
   (center, side as a share of the shorter edge, confidence) or null when nothing is moving on its own.
   How: 1. work out how the whole picture shifted since the last frames (your hand moving) and undo it; 2. what still doesn't line up is something moving by itself;
   3. follow that spot from frame to frame. */
(function(G){"use strict";
function shift(a,b,w,h,r,cx,cy,rr){/* best (dx,dy) so that a[x,y] ~ b[x+dx,y+dy]; big differences are capped so the bug itself doesn't pull it */
  let best=1e18,bx=0,by=0;const m=r+Math.max(Math.abs(cx),Math.abs(cy))+1;
  for(let dy=cy-rr;dy<=cy+rr;dy++)for(let dx=cx-rr;dx<=cx+rr;dx++){if(Math.abs(dx)>r||Math.abs(dy)>r)continue;let s=0,n=0;const x0=Math.max(0,-dx),x1=Math.min(w,w-dx),y0=Math.max(0,-dy),y1=Math.min(h,h-dy);
    for(let y=y0;y<y1;y+=2)for(let x=x0+(y>>1&1);x<x1;x+=2){let d=a[y*w+x]-b[(y+dy)*w+x+dx];if(d<0)d=-d;s+=d>26?26:d;n++}
    s=s/n+.02*(Math.abs(dx)+Math.abs(dy));if(s<best){best=s;bx=dx;by=dy}}
  return [bx,by,best]}
function half(a,w,h){const W=w>>1,H=h>>1,o=new Float32Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=2*y*w+2*x;o[y*W+x]=(a[i]+a[i+1]+a[i+w]+a[i+w+1])/4}return o}
function gshift(A,B,w,h){const [cx,cy]=shift(A.half,B.half,w>>1,h>>1,10,0,0,10);const r=shift(A.g,B.g,w,h,22,cx*2,cy*2,1);return r}
/* what doesn't line up after undoing the shift; each point may match anything one step away, so edges don't light up */
function resid(A,B,dx,dy,w,h){const o=new Float32Array(w*h),a=A.g,b=B.g;for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const X=x+dx,Y=y+dy;if(X<1||Y<1||X>=w-1||Y>=h-1)continue;const v=a[y*w+x];let lo=1e9,hi=-1e9;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const q=b[(Y+j)*w+X+i];if(q<lo)lo=q;if(q>hi)hi=q}
    o[y*w+x]=v<lo?lo-v:v>hi?v-hi:0}return o}
function blur(a,w,h,r){const t=new Float32Array(w*h),o=new Float32Array(w*h);for(let y=0;y<h;y++){let s=0;for(let x=-r;x<w;x++){if(x+r<w)s+=a[y*w+x+r];if(x-r-1>=0)s-=a[y*w+x-r-1];if(x>=0)t[y*w+x]=s/(2*r+1)}}
  for(let x=0;x<w;x++){let s=0;for(let y=-r;y<h;y++){if(y+r<h)s+=t[(y+r)*w+x];if(y-r-1>=0)s-=t[(y-r-1)*w+x];if(y>=0)o[y*w+x]=s/(2*r+1)}}return o}
/* fine detail inside a square: motion blur wipes it out first */
function sharp(g,w,h,b){const m=Math.min(w,h),s=(b?b.s*.8:.7)*m,cx=b?b.x*w:w/2,cy=b?b.y*h:h/2;const x0=Math.max(1,Math.round(cx-s/2)),x1=Math.min(w-1,Math.round(cx+s/2)),y0=Math.max(1,Math.round(cy-s/2)),y1=Math.min(h-1,Math.round(cy+s/2));let e=0,n=0;
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=y*w+x;const l=4*g[i]-g[i-1]-g[i+1]-g[i-w]-g[i+w];e+=l*l;n++}return n?Math.sqrt(e/n):0}
function make(w,h){const past=[];let box=null,still=0;const m=Math.min(w,h);
  return {get box(){return box},reset(){past.length=0;box=null;still=0},
  add(grey){const g=grey instanceof Float32Array?grey:Float32Array.from(grey);const F={g,half:half(g,w,h)};let hit=null;
    if(past.length){const P=past[past.length-1];const s1=gshift(F,P,w,h);F.d=s1;
      if(box){box.x-=s1[0]/w;box.y-=s1[1]/h}
      if(past.length>1){const Q=past[past.length-2];const s2=gshift(F,Q,w,h);
        /* lit against both earlier frames = where it is now; lit against one only = where it was */
        const a=resid(F,P,s1[0],s1[1],w,h),b=resid(F,Q,s2[0],s2[1],w,h);for(let i=0;i<a.length;i++)a[i]=Math.min(a[i],b[i],60);
        const B=blur(a,w,h,2);let tot=0;for(let i=0;i<B.length;i++)tot+=B[i];const mean=tot/B.length;let pk=0,pi=0;
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;let v=B[i];if(!v)continue;/* near where it was last, or near the middle when there is no history */const X=box?box.x*w:w/2,Y=box?box.y*h:h/2;const d2=((x-X)*(x-X)+(y-Y)*(y-Y))/(m*m);v*=Math.exp(-d2/(box?.12:.35));if(v>pk){pk=v;pi=i}}
        const top=B[pi];if(top>3&&top>7*mean){/* grow from the peak: everything above a third of it that touches */
          const th=Math.max(1.2,top*.3),seen=new Uint8Array(w*h),q=[pi];seen[pi]=1;let sx=0,sy=0,sw=0,x0=w,x1=0,y0=h,y1=0;
          while(q.length){const i=q.pop(),x=i%w,y=(i/w)|0;const v=B[i];sx+=x*v;sy+=y*v;sw+=v;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[2,0],[-2,0],[0,2],[0,-2]]){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=w||Y>=h)continue;const k=Y*w+X;if(!seen[k]&&B[k]>th){seen[k]=1;q.push(k)}}}
          const ext=Math.max(x1-x0,y1-y0)/m;if(ext<.75)hit={x:sx/sw/w,y:sy/sw/h,e:ext,q:Math.min(1,top/(9*mean))}}}}
    past.push(F);if(past.length>2)past.shift();
    if(hit){still=0;const s=Math.min(1,Math.max(.36,hit.e*1.9));if(!box)box={x:hit.x,y:hit.y,s,c:.2};else{const jump=Math.hypot((hit.x-box.x)*w,(hit.y-box.y)*h)/m;if(jump>.45&&box.c>.5)box.c-=.25;else{const k=.65;box.x+=k*(hit.x-box.x);box.y+=k*(hit.y-box.y);box.s+=.3*(s-box.s);box.c=Math.min(1,box.c+.15)}}}
    else if(box){box.c-=++still>4?.12:.04}
    if(box&&(box.c<=.05||box.x<-.05||box.y<-.05||box.x>1.05||box.y>1.05))box=null;
    const ok=box&&box.c>=.65?{x:box.x,y:box.y,s:box.s,c:box.c}:null;return {sharp:sharp(g,w,h,ok),box:ok}}}}
/* the square to look at, in pixels of a WxH picture */
function crop(b,W,H){const m=Math.min(W,H),s=b?Math.min(m,b.s*m):m;let x=(b?b.x*W:W/2)-s/2,y=(b?b.y*H:H/2)-s/2;x=Math.max(0,Math.min(W-s,x));y=Math.max(0,Math.min(H-s,y));return [x,y,s]}
G.FMChase={make,crop,sharp}})(typeof window!=="undefined"?window:globalThis);
