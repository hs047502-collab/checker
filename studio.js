/* VectorPro Studio: optional, conservative post-processing and technical checks.
   No network calls; source pixels and model inference remain in the existing app. */
(function (root) {
  'use strict';
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  function refinePixels(data, w, h, opts) {
    opts = opts || {};
    const halo = clamp(Number(opts.halo) || 0, 0, 1), smooth = clamp(Number(opts.smooth) || 0, 0, 1);
    const shift = clamp(Number(opts.shift) || 0, -1, 1), blackHalo = clamp(Number(opts.blackHalo) || 0, 0, 1);
    if (!halo && !blackHalo && !smooth && !shift) return { changed: 0 };
    const src = new Uint8ClampedArray(data), n = w * h;
    let changed = 0;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const p = y * w + x, i = p * 4, a = src[i + 3];
      const neighbors = [p - 1, p + 1, p - w, p + w];
      let amin = a, amax = a, sum = a, opaque = 0, fr = 0, fg = 0, fb = 0;
      for (const q of neighbors) {
        const j = q * 4, aa = src[j + 3]; amin = Math.min(amin, aa); amax = Math.max(amax, aa); sum += aa;
        if (aa >= 240) { opaque++; fr += src[j]; fg += src[j+1]; fb += src[j+2]; }
      }
      let newA = a;
      // Only soften existing partial alpha; do not flood empty areas or erase fully opaque cores.
      if (smooth && a > 0 && a < 255) newA = a * (1 - 0.35 * smooth) + sum / 5 * (0.35 * smooth);
      // Contract partial edge pixels only. Expand within existing partial pixels only;
      // no new pixel is invented where original RGB has already been lost.
      if (shift < 0 && a > 0 && a < 255) newA += (amin - newA) * -shift * 0.5;
      if (shift > 0 && a > 0 && a < 255) newA += (amax - newA) * shift * 0.5;
      data[i+3] = Math.round(clamp(newA, 0, 255));
      // White spill reduction: require partial alpha, two solid neighbors and a visibly
      // darker neighbor. Never classify or remove pixels by color; alpha is untouched.
      if (opaque) {fr /= opaque; fg /= opaque; fb /= opaque;}
      if (halo && a >= 16 && a <= 235 && opaque >= 2) {
        const r = src[i], g = src[i+1], b = src[i+2];
        const lum = (r + g + b) / 3, fl = (fr + fg + fb) / 3;
        const chroma = Math.max(r,g,b) - Math.min(r,g,b);
        if (lum > 165 && lum - fl > 30 && chroma < 65) {
          const k = halo * 0.45 * clamp((lum - fl - 30) / 80, 0, 1);
          data[i] = Math.round(r * (1-k) + fr*k);
          data[i+1] = Math.round(g * (1-k) + fg*k);
          data[i+2] = Math.round(b * (1-k) + fb*k);
        }
      }
      // Optional black/dark fringe adjustment; no alpha deletion and no interior change.
      // It is color-based and can modify genuine shadow/hair: opt-in and review required.
      if (blackHalo && a >= 16 && a <= 235 && opaque >= 2) {
        const r=src[i],g=src[i+1],b=src[i+2], lum=(r+g+b)/3, fl=(fr+fg+fb)/3;
        const chroma=Math.max(r,g,b)-Math.min(r,g,b);
        if (lum < 90 && fl-lum>30 && chroma<65) {
          const k=blackHalo*0.45*clamp((fl-lum-30)/80,0,1);
          data[i]=Math.round(r*(1-k)+fr*k);data[i+1]=Math.round(g*(1-k)+fg*k);data[i+2]=Math.round(b*(1-k)+fb*k);
        }
      }
      if (data[i] !== src[i] || data[i+1] !== src[i+1] || data[i+2] !== src[i+2] || data[i+3] !== a) changed++;
    }
    return { changed };
  }
  const crcTable = new Uint32Array(256);
  for (let i=0;i<256;i++) { let c=i; for(let k=0;k<8;k++) c=(c>>>1)^(0xedb88320 & -(c&1)); crcTable[i]=c>>>0; }
  function crc32(bytes, start, end) {
    let c = 0xffffffff;
    for (let i = start; i < end; i++) c = (c >>> 8) ^ crcTable[(c ^ bytes[i]) & 255];
    return (c ^ 0xffffffff) >>> 0;
  }
  function pngInfo(buf) {
    const b = new Uint8Array(buf), dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const sig = [137,80,78,71,13,10,26,10];
    if (b.length < 33 || !sig.every((v,i) => b[i] === v)) throw Error('Invalid PNG signature');
    let p = 8, ihdr = null, srgb = false, icc = false, otherColor = false, trns = false, idat = false, end = false, chunks = 0;
    while (p + 12 <= b.length) {
      const len = dv.getUint32(p), to = p + 8 + len;
      if (to + 4 > b.length || to < p) throw Error('Truncated PNG chunk');
      const type = String.fromCharCode(...b.subarray(p+4,p+8));
      if (crc32(b,p+4,to) !== dv.getUint32(to)) throw Error('PNG CRC mismatch: ' + type);
      if (!chunks && (type !== 'IHDR' || len !== 13)) throw Error('Missing PNG IHDR');
      if (type === 'IHDR') ihdr = {width:dv.getUint32(p+8), height:dv.getUint32(p+12), depth:b[p+16], colorType:b[p+17]};
      if (type === 'sRGB') srgb = true;
      if (type === 'iCCP') icc = true;
      if (type === 'gAMA' || type === 'cHRM' || type === 'cICP') otherColor = true;
      if (type === 'tRNS') trns = true;
      if (type === 'IDAT') idat = true;
      p = to + 4; chunks++;
      if (type === 'IEND') { end = true; break; }
    }
    if (!ihdr || !ihdr.width || !ihdr.height || !idat || !end || p !== b.length) throw Error('Incomplete PNG structure');
    return {...ihdr, srgb, icc, otherColor, alpha: ihdr.colorType === 6 || ihdr.colorType === 4 || trns};
  }
  async function tagSrgb(canvas, blob) {
    if (!blob || blob.type !== 'image/png') return blob;
    const ctx=canvas.getContext('2d');
    const attrs=ctx && ctx.getContextAttributes && ctx.getContextAttributes();
    if (!attrs || attrs.colorSpace !== 'srgb') return blob;
    const buf=await blob.arrayBuffer(), info=pngInfo(buf);
    if(info.srgb || info.icc || info.otherColor) return blob;
    const chunk=new Uint8Array(13), view=new DataView(chunk.buffer);
    view.setUint32(0,1);chunk.set([115,82,71,66],4);chunk[8]=0;view.setUint32(9,crc32(chunk,4,9));
    const bytes=new Uint8Array(buf);
    return new Blob([bytes.subarray(0,33),chunk,bytes.subarray(33)],{type:'image/png'});
  }
  // Heuristic only: find an alternating neutral checker pattern in an opaque patch.
  // It must never be used to automatically erase pixels.
  function detectChecker(data, w, h) {
    if(w < 32 || h < 32) return null;
    const size=32, step=32;
    function correlation(a, dx, dy) {
      let n=0,s1=0,s2=0,s11=0,s22=0,s12=0;
      for(let y=0;y<size-dy;y++) for(let x=0;x<size-dx;x++) {
        const u=a[y*size+x], v=a[(y+dy)*size+x+dx];
        n++;s1+=u;s2+=v;s11+=u*u;s22+=v*v;s12+=u*v;
      }
      const den=Math.sqrt(Math.max(0,(n*s11-s1*s1)*(n*s22-s2*s2)));
      return den ? (n*s12-s1*s2)/den : 0;
    }
    for(let oy=0;oy+size<=h;oy+=step) for(let ox=0;ox+size<=w;ox+=step) {
      const a=new Float32Array(size*size);let opaque=0, gray=0, sum=0,sum2=0;
      for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
        const i=((oy+y)*w+ox+x)*4,r=data[i],g=data[i+1],b=data[i+2],v=(r+g+b)/3;
        if(data[i+3]>=250) opaque++;
        if(Math.max(r,g,b)-Math.min(r,g,b)<25) gray++;
        a[y*size+x]=v;sum+=v;sum2+=v*v;
      }
      const n=size*size, variance=sum2/n-(sum/n)**2;
      if(opaque/n<0.95 || gray/n<0.8 || variance<64) continue;
      let hx=[],hy=[];
      for(let d=2;d<=12;d++){const cx=correlation(a,d,0),cy=correlation(a,0,d);if(cx<-.40)hx.push([d,cx]);if(cy<-.40)hy.push([d,cy]);}
      for(const [dx,x] of hx) for(const [dy,y] of hy){
        const z=correlation(a,dx,dy), score=(-x-y+2*z)/4;
        if(score>0.76) return {score, x:ox, y:oy, dx, dy};
      }
    }
    return null;
  }
  function checkerCanvas(canvas) {
    const c=document.createElement('canvas'); c.width=256;c.height=256;
    const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(canvas,0,0,256,256);
    const hit=detectChecker(g.getImageData(0,0,256,256).data,256,256); c.width=0;c.height=0; return hit;
  }
  // Optional user-guided color selection. This is not semantic checker detection.
  function colorMatch(data, i, palette, tolerance) {
    if (!palette || !palette.length) return false;
    const r=data[i],g=data[i+1],b=data[i+2],a=palette[0];
    let dr=r-a[0],dg=g-a[1],db=b-a[2], best=dr*dr+dg*dg+db*db;
    if(palette.length>1 && palette[1]) {
      const c=palette[1],vr=c[0]-a[0],vg=c[1]-a[1],vb=c[2]-a[2],den=vr*vr+vg*vg+vb*vb;
      const t=den ? clamp((dr*vr+dg*vg+db*vb)/den,0,1) : 0;
      dr=r-(a[0]+t*vr);dg=g-(a[1]+t*vg);db=b-(a[2]+t*vb);best=Math.min(best,dr*dr+dg*dg+db*db);
    }
    return best <= tolerance*tolerance;
  }
  function polygonMask(mask, rgba, w, h, points, mode, sourceAlpha, palette, tolerance, commit) {
    if(!mask || mask.length!==w*h || !rgba || rgba.length!==w*h*4 || !Array.isArray(points) || points.length<3) throw Error('Invalid polygon or mask');
    if(!['erase','restore','color'].includes(mode)) throw Error('Invalid selection mode');
    if(mode==='color' && (!palette || !palette.length)) throw Error('Choose a color sample first');
    if(mode==='restore' && (!sourceAlpha || sourceAlpha.length!==w*h)) throw Error('Missing source alpha');
    let minY=h,maxY=0,selected=0,changed=0;
    for(const p of points){if(!Number.isFinite(p.x)||!Number.isFinite(p.y))throw Error('Invalid selection coordinate');minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y);}
    for(let y=Math.max(0,Math.floor(minY));y<=Math.min(h-1,Math.ceil(maxY));y++){
      const sy=y+0.5,xs=[];
      for(let i=0,j=points.length-1;i<points.length;j=i++){
        const a=points[j],b=points[i];if((a.y>sy)!==(b.y>sy))xs.push(a.x+(sy-a.y)*(b.x-a.x)/(b.y-a.y));
      }
      xs.sort((a,b)=>a-b);
      for(let k=0;k+1<xs.length;k+=2) for(let x=Math.max(0,Math.ceil(xs[k]-0.5));x<=Math.min(w-1,Math.floor(xs[k+1]-0.5));x++){
        const n=y*w+x;
        if(mode==='color' && !colorMatch(rgba,n*4,palette,tolerance))continue;
        selected++;const target=mode==='restore'?sourceAlpha[n]:0;
        if(mask[n]!==target){changed++;if(commit)mask[n]=target;}
      }
    }
    return {selected,changed};
  }
  // Optional, user-guided additive recovery. Predictions can retain background;
  // they never lower the existing mask or exceed the source alpha.
  function recoverForeground(mask, sourceAlpha, w, h, points, pred, roi, commit) {
    if(!mask || !sourceAlpha || mask.length!==w*h || sourceAlpha.length!==w*h || !Array.isArray(points) || points.length<3)throw Error('Invalid recovery mask or selection');
    if(!pred || !pred.data || pred.data.length!==pred.w*pred.h || pred.w<1 || pred.h<1 || !roi || roi.w<=0 || roi.h<=0)throw Error('Invalid model prediction');
    let minY=h,maxY=0,changed=0,selected=0;
    for(const p of points){if(!Number.isFinite(p.x)||!Number.isFinite(p.y))throw Error('Invalid selection');minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y);}
    function score(x,y){
      let fx=clamp((x+.5-roi.x)/roi.w*pred.w-.5,0,pred.w-1),fy=clamp((y+.5-roi.y)/roi.h*pred.h-.5,0,pred.h-1);
      const x0=Math.floor(fx),y0=Math.floor(fy),x1=Math.min(pred.w-1,x0+1),y1=Math.min(pred.h-1,y0+1);fx-=x0;fy-=y0;
      const p=(pred.data[y0*pred.w+x0]*(1-fx)+pred.data[y0*pred.w+x1]*fx)*(1-fy)+(pred.data[y1*pred.w+x0]*(1-fx)+pred.data[y1*pred.w+x1]*fx)*fy;
      if(!Number.isFinite(p))throw Error('Non-finite model probability');
      const t=clamp((p-.15)/.7,0,1);return t*t*(3-2*t);
    }
    for(let y=Math.max(0,Math.floor(minY));y<=Math.min(h-1,Math.ceil(maxY));y++){
      const sy=y+.5,xs=[];
      for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[j],b=points[i];if((a.y>sy)!==(b.y>sy))xs.push(a.x+(sy-a.y)*(b.x-a.x)/(b.y-a.y));}
      xs.sort((a,b)=>a-b);
      for(let k=0;k+1<xs.length;k+=2)for(let x=Math.max(0,Math.ceil(xs[k]-.5));x<=Math.min(w-1,Math.floor(xs[k+1]-.5));x++){
        const n=y*w+x,v=Math.round(sourceAlpha[n]*score(x,y));selected++;
        if(v>mask[n]){changed++;if(commit)mask[n]=v;}
      }
    }
    return {selected,changed};
  }
  // Find one 4-connected, seed-colour component inside a user polygon.
  // This is not semantic segmentation: a similarly coloured touching object can
  // be included. The caller must ask for confirmation before changing the mask.
  function connectedBackground(mask,rgba,w,h,points,seed,tolerance) {
    if(!mask || mask.length!==w*h || !rgba || rgba.length!==w*h*4 || !Array.isArray(points)||points.length<3)throw Error('Invalid mask or polygon');
    let minX=w,minY=h,maxX=0,maxY=0;
    for(const p of points){if(!Number.isFinite(p.x)||!Number.isFinite(p.y))throw Error('Invalid selection point');minX=Math.min(minX,p.x);minY=Math.min(minY,p.y);maxX=Math.max(maxX,p.x);maxY=Math.max(maxY,p.y);}
    const x0=Math.max(0,Math.floor(minX)),y0=Math.max(0,Math.floor(minY)),x1=Math.min(w,Math.ceil(maxX)),y1=Math.min(h,Math.ceil(maxY));
    const bw=x1-x0,bh=y1-y0;if(bw<=0||bh<=0||bw*bh>4000000)throw Error('Select an area no larger than 4 MP.');
    const allowed=new Uint8Array(bw*bh);
    for(let y=y0;y<y1;y++){const sy=y+.5,xs=[];for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[j],b=points[i];if((a.y>sy)!==(b.y>sy))xs.push(a.x+(sy-a.y)*(b.x-a.x)/(b.y-a.y));}xs.sort((a,b)=>a-b);
      for(let k=0;k+1<xs.length;k+=2)for(let x=Math.max(x0,Math.ceil(xs[k]-.5));x<=Math.min(x1-1,Math.floor(xs[k+1]-.5));x++)allowed[(y-y0)*bw+x-x0]=1;
    }
    const sx=Math.floor(seed&&seed.x),sy=Math.floor(seed&&seed.y);if(!Number.isFinite(sx)||!Number.isFinite(sy)||sx<x0||sx>=x1||sy<y0||sy>=y1 || !allowed[(sy-y0)*bw+sx-x0])throw Error('Pick a background seed inside the polygon.');
    const si=sy*w+sx;if(!mask[si])throw Error('Pick a visible background pixel, not a transparent pixel.');
    const j=si*4,R=rgba[j],G=rgba[j+1],B=rgba[j+2],tol=clamp(Number(tolerance)||0,0,100),t2=tol*tol;
    const queue=new Uint32Array(bw*bh);let head=0,tail=0;const first=(sy-y0)*bw+sx-x0;queue[tail++]=first;allowed[first]=2;
    function add(n){
      if(allowed[n]!==1)return;const x=x0+n%bw,y=y0+Math.floor(n/bw),q=y*w+x,k=q*4;
      const dr=rgba[k]-R,dg=rgba[k+1]-G,db=rgba[k+2]-B;
      if(!mask[q] || dr*dr+dg*dg+db*db>t2){allowed[n]=0;return;}
      allowed[n]=2;queue[tail++]=n;
    }
    while(head<tail){const n=queue[head++],x=n%bw,y=Math.floor(n/bw);if(x>0)add(n-1);if(x+1<bw)add(n+1);if(y>0)add(n-bw);if(y+1<bh)add(n+bw);}
    return {indices:queue.subarray(0,tail),x0,y0,bw,bh,count:tail,seedRgb:[R,G,B]};
  }
  // Full-resolution alpha count in small tiles to bound temporary memory.
  async function alphaStats(canvas) {
    const w=canvas.width,h=canvas.height,g=canvas.getContext('2d',{willReadFrequently:true});
    let zero=0,partial=0,opaque=0,x0=w,y0=h,x1=-1,y1=-1,tiles=0;const tile=512;
    for(let by=0;by<h;by+=tile)for(let bx=0;bx<w;bx+=tile){
      const tw=Math.min(tile,w-bx),th=Math.min(tile,h-by),d=g.getImageData(bx,by,tw,th).data;
      for(let y=0;y<th;y++)for(let x=0;x<tw;x++){
        let a=d[(y*tw+x)*4+3];if(!a){zero++;continue;}if(a===255)opaque++;else partial++;
        const px=bx+x,py=by+y;if(px<x0)x0=px;if(px>x1)x1=px;if(py<y0)y0=py;if(py>y1)y1=py;
      }
      if(++tiles%16===0) await new Promise(resolve=>setTimeout(resolve,0));
    }
    return {zero,partial,opaque,empty:x1<0?1:1-((x1-x0+1)*(y1-y0+1))/(w*h)};
  }
  function visualStats(data, w, h) {
    let transparent = 0, partial = 0, whiteEdge = 0, blackEdge = 0, edge = 0, fg = 0;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y*w+x)*4, a = data[i+3];
      if (a === 0) transparent++; else { fg++; if (x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y; }
      if (a > 0 && a < 255) { partial++; if (a > 16 && a < 235) { edge++; const l=(data[i]+data[i+1]+data[i+2])/3; if(l>220)whiteEdge++; if(l<35)blackEdge++; } }
    }
    return {transparent,partial,edge,whiteEdge,blackEdge,fg,empty:fg ? 1 - ((x1-x0+1)*(y1-y0+1))/(w*h) : 1};
  }
  async function inspect(blob, canvas, originalW, originalH) {
    const rows = [];
    const add = (level, text) => rows.push({level,text});
    const w=canvas.width,h=canvas.height, mp=w*h/1e6;
    add(mp>=4 && mp<=100 ? 'PASS':'FAIL', `Resolution: ${w}×${h} (${mp.toFixed(2)} MP); Adobe range 4–100 MP`);
    add(blob.size <= 45e6 ? 'PASS':'FAIL', `File size: ${(blob.size/1e6).toFixed(2)} MB; Adobe maximum 45 MB`);
    add(w===originalW && h===originalH ? 'PASS':'WARNING', w===originalW && h===originalH ? 'Original dimensions preserved' : `Dimensions changed from ${originalW}×${originalH}`);
    if (blob.type !== 'image/png') add('FAIL','Output is not PNG; choose PNG for Adobe Stock.');
    else try {
      const info=pngInfo(await blob.arrayBuffer());
      add('PASS', `PNG chunk structure and CRC checked; color type ${info.colorType}, bit depth ${info.depth}`);
      add(info.width===w && info.height===h ? 'PASS':'FAIL', `PNG header dimensions: ${info.width}×${info.height}`);
      add(info.alpha ? 'PASS':'FAIL',info.alpha ? 'PNG contains an alpha channel or transparency data' : 'No PNG alpha channel or transparency data');
      if(w*h<=16000000 && typeof createImageBitmap==='function') {
        try { const im=await createImageBitmap(blob);const same=im.width===w&&im.height===h;im.close();add(same?'PASS':'FAIL',same?'Browser decoded the exported PNG at expected dimensions.':'Decoded PNG dimensions do not match.'); }
        catch(e){add('FAIL','Browser could not decode exported PNG: '+e.message);}
      } else add('WARNING','Full PNG decode check skipped (large image or unsupported browser); validate externally.');
      if(info.srgb) add('PASS','PNG has an sRGB chunk (embedded ICC compatibility not evaluated).');
      else if(info.icc) add('WARNING','ICC profile present; cannot verify that it is sRGB.');
      else add('WARNING','No explicit sRGB chunk or ICC profile found; verify color profile externally.');
    } catch(e) { add('FAIL','PNG structure: '+e.message); }
    if (blob.type !== 'image/png') { add('WARNING','Visual checks are not run on this non-PNG export; review manually.'); return rows; }
    // A downsampled diagnostic is only advisory, never a verdict on visual quality.
    const scale=Math.min(1,1024/Math.max(w,h)), c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(w*scale)); c.height=Math.max(1,Math.round(h*scale));
    const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(canvas,0,0,c.width,c.height);
    const s=visualStats(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height), n=c.width*c.height;
    const checker=checkerCanvas(canvas);
    if(checker) add('WARNING','Possible opaque checkerboard pixels remain inside the output. They may be real design content; inspect manually on contrasting backgrounds.');
    const full=await alphaStats(canvas), total=w*h;
    if(full.zero===total) add('FAIL','The entire image is transparent; no visible output remains.');
    else if(full.zero===0 && full.partial===0) add('FAIL','The output is fully opaque; an alpha channel alone does not make a transparent background.');
    else if(full.zero===0) add('WARNING','Semi-transparent pixels exist, but no fully transparent pixel was found; inspect the background.');
    else add('PASS',`Full-resolution canvas alpha: ${(100*full.zero/total).toFixed(2)}% transparent, ${(100*full.partial/total).toFixed(2)}% partial; inspect for remaining background.`);
    add('WARNING',`Visual review (downsampled, interpolation may add partial pixels): ${s.edge} partial-alpha samples, ${s.whiteEdge} light and ${s.blackEdge} dark. Light/dark objects can be genuine; inspect on contrasting backgrounds.`);
    add('WARNING',`Space outside nonzero-alpha bounds: ${(100*full.empty).toFixed(1)}%; crop only with approval.`);
    add('WARNING','Review blur, noise, jagged edges, artifacts, missing details, watermarks and logos manually; these are not verified.');
    c.width=0;c.height=0;
    return rows;
  }
  function applyCanvas(canvas, opts) {
    if (!(opts.halo || opts.blackHalo || opts.smooth || opts.shift)) return {changed:0};
    const g=canvas.getContext('2d',{willReadFrequently:true}), im=g.getImageData(0,0,canvas.width,canvas.height);
    const result=refinePixels(im.data,canvas.width,canvas.height,opts);g.putImageData(im,0,0);return result;
  }
  root.VectorProStudio = {refinePixels,pngInfo,visualStats,inspect,applyCanvas,tagSrgb,detectChecker,checkerCanvas,colorMatch,polygonMask,recoverForeground,connectedBackground,alphaStats};
  if (typeof module !== 'undefined' && module.exports) module.exports = root.VectorProStudio;
})(typeof window !== 'undefined' ? window : globalThis);
