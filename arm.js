// A procedural point cloud, drawn locally. Model units correspond to the 560 × 460 view.
(() => {
  const canvas = document.querySelector('#arm');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const dark = () => document.documentElement.dataset.theme === 'dark';
  const cloud = [];
  let seed = 41;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const jitter = s => s * (random() - .5);
  const add = (a,b,k=1) => a.map((v,i) => v + k*b[i]);
  const norm = a => a.map(x => x / Math.hypot(...a));
  const cross = ([x,y,z],[i,j,k]) => [y*k-z*j,z*i-x*k,x*j-y*i];
  // Revolve a profile around an arbitrary axis. Denser rings mark the machined seams.
  function lathe(origin, axis, profile, tone=0, step=2.15) {
    const n = norm(axis);
    const u = norm(cross(n, Math.abs(n[2]) > .95 ? [0,1,0] : [0,0,1]));
    const v = cross(u,n);
    for (let i=1;i<profile.length;i++) {
      const [a,r] = profile[i-1], [b,s] = profile[i];
      const length = Math.hypot(b-a,s-r);
      const rows = Math.ceil(length/step);
      for (let j=0;j<rows;j++) {
        const f=j/rows, radius=r+(s-r)*f;
        const center = add(origin,n,a+(b-a)*f);
        const count = Math.ceil(2*Math.PI*radius/step);
        for (let t=0;t<count;t++) {
          const theta = 2*Math.PI*(t+(j%2)*.5)/count;
          const radial = add(u.map(x=>x*Math.cos(theta)),v,Math.sin(theta));
          const normal = add(radial.map(x=>x*(b-a)/length),n,(r-s)/length);
          const shade = .52 + .31*normal[0] + .39*normal[1] - .14*normal[2] + tone;
          const pos = add(center,radial,radius);
          cloud.push([...pos.map(x => x+jitter(.83)),shade+jitter(.28),j===0]);
          if (random()<.067) cloud.push([...add(pos,normal,random()*14),.15,false,true]);
        }
      }
    }
  }
  const up = [0,-1,0], front = [0,0,1];
  const base = [368,400,0], shoulder = [368,310,0], elbow = [428,108,0];
  const wrist = [190,78,0], palm = [125,133,0];
  function hub(p,r,z) {
    lathe(p,front,[[-z,0],[-z,r*.84],[-z+6,r],[z-6,r],[z,r*.86],[z,0]]);
    lathe(p,front,[[z,r*.81],[z+2,r*.81],[z+2,r*.69],[z+5,r*.69],[z+5,0]],.12,1.8);
    lathe(p,front,[[z+5,r*.48],[z+7,r*.48],[z+8,r*.4],[z+8,0]],-.25,1.7);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      lathe(add(p,[Math.cos(a)*r*.6,Math.sin(a)*r*.6,z+5]),front,[[0,2.4],[2,2.4],[2,0]],.36,1.3);
    }
  }
  lathe(base,up,[[0,73],[7,73],[9,70],[14,70],[16,57],[34,54],[37,52],[39,52],[39,0]],.07);
  lathe(base,up,[[40,48],[47,48],[48,52],[58,52],[75,46],[90,37],[90,0]]);
  hub(shoulder,45,43);
  lathe(shoulder,add(elbow,shoulder,-1),[[0,36],[42,36],[53,33],[155,27],[171,31],[211,31]]);
  hub(elbow,39,39);
  lathe(elbow,add(wrist,elbow,-1),[[0,31],[39,31],[48,28],[142,23],[146,23],[150,20],[209,20],[217,23],[240,23]]);
  hub(wrist,27,27);
  lathe(wrist,add(palm,wrist,-1),[[0,22],[27,22],[30,20],[53,19],[58,16],[85,16]]);
  hub(palm,19,19);
  lathe(palm,[0,1,0],[[0,15],[19,15],[20,19],[27,19],[29,14],[33,14],[34,26],[46,26],[46,0]],.08,1.7);
  for(const sign of [-1,1]) {
    const joint=[125+sign*32,197,0];
    lathe([125+sign*16,174,0],[sign*16,23,0],[[0,7],[28,7]],.14,1.45);
    lathe(joint,[-sign*5,31,0],[[0,7],[24,5],[33,4],[33,0]],.14,1.4);
    hub(joint,7,7);
  }

  const project = ([x,y,z]) => [275+(x-275)*.96+z*.28,229+(y-229)*.98+z*.2-(x-275)*.056,z*.96-(x-275)*.28-(y-229)*.2];
  function surfaces() {
    // Keep only the front surface in each cell.
    const points=cloud.map(([x,y,z,...style])=>[...project([x,y,z]),...style]);
    const depth=new Float32Array(560*460).fill(-Infinity);
    for(const [x,y,z,,,dust] of points) {
      if(dust) continue;
      const at=Math.round(y)*560+Math.round(x);
      for(let d=-2;d<=2;d++) for(let i=-2;i<=2;i++){
        const key=at+d*560+i;
        depth[key]=Math.max(depth[key],z);
      }
    }
    cloud.length=0;
    return points.filter(([x,y,z])=>depth[Math.round(y)*560+Math.round(x)]-z<=7);
  }
  const visible = surfaces();

  function draw() {
    const ratio = Math.min(2.5,window.devicePixelRatio || 1)*canvas.clientWidth/560;
    if (!ratio) return;
    canvas.width = Math.round(560*ratio);
    canvas.height = Math.round(460*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    const night=dark();
    const ink=night?'139,183,255':'27,80,209';
    const dot = (x,y,r) => {
      ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
    };
    function line(a,b,opacity,width=1) {
      ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b);
      ctx.strokeStyle='rgba('+ink+','+opacity+')';ctx.lineWidth=width;ctx.stroke();
    }
    for (const [x,y] of [[53,110],[253,197],[503,271],[537,57],[36,353]]) {
      line([x-4,y],[x+4,y],.48);line([x,y-4],[x,y+4],.48);
    }
    for(let i=-13;i<14;i++){
      const p=project([368+i*27,402,0]);
      const q=project([368,402,i*38]);
      line([p[0]-140,p[1]-100],[p[0]+140,p[1]+100],.13,.7);
      line([q[0]-500,q[1]+29],[q[0]+500,q[1]-29],.13,.7);
    }
    // Scatter around the edge of the scan and ground the pedestal.
    const state=seed;
    for(let i=0;i<5000;i++){
      const a=random()*Math.PI*2, r=random()**1.6*218;
      const [x,y]=project([368+Math.cos(a)*r,401,Math.sin(a)*r]);
      ctx.fillStyle='rgba('+ink+','+(.55-r*.002)+')';dot(x,y,random()+.25);
    }
    for(let i=0;i<1050;i++){
      ctx.fillStyle='rgba('+ink+','+random()*.42+')';
      dot(random()*560,random()*460,random()*.8+.25);
    }
    seed=state;
    for(const [x,y,z,tone,rim,dust] of visible) {
      const t=Math.max(0,Math.min(1,tone));
      ctx.fillStyle=night?(t>.77?'#6298f4':'#a2c9ff'): t>.73?'#092f97':'#1555e4';
      ctx.globalAlpha=dust ? .32:Math.min(1,.48+.49*t+(rim ? .18:0));
      dot(x,y,dust ? .66:.65+t*.68+(rim ? .19:0));
    }
    ctx.globalAlpha=1;
    const c=project([125,267,0]);
    const cube=([x,y,z])=>[c[0]+x*17+z*11,c[1]+y*20+z*6-x*4];
    ctx.setLineDash([3,5]);
    line([c[0],c[1]+25],[c[0],410],.4);
    ctx.setLineDash([]);
    for(let i=0;i<8;i++){
      const p=[i&1?1:-1,i&2?1:-1,i&4?1:-1];
      p.forEach((v,k)=>{
        if(v===1)return;
        const q=p.slice();q[k]=1;
        line(cube(p),cube(q),.86,1.25);
      });
      ctx.fillStyle='rgb('+ink+')';dot(...cube(p),2.1);
    }
    for (let i=-9;i<=9;i++) for(let j=-9;j<=9;j++){
      ctx.fillStyle='rgba('+ink+',.62)';
      for(const p of [[i/9,j/9,1],[1,i/9,j/9],[i/9,-1,j/9]]) dot(...cube(p),.65);
    }
  }
  if ('ResizeObserver' in window) new ResizeObserver(draw).observe(canvas);
  else draw();
  new MutationObserver(draw).observe(document.documentElement,{attributeFilter:['data-theme']});
})();
