/* one field build, shared by every page.
   near-black, three depths of light: a soft wash behind, blurred discs in the
   middle, sharp points in front. deterministic for a given seed.
   The build is cached once and blitted, so a click can light a point without
   rebuilding the field. */
(function(g){
var W=1440,H=900;
function mul(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function gauss(rnd){var u=0,v=0;while(u===0)u=rnd();while(v===0)v=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(6.28318*v)}

/* star sprite: tight core, short halo. core = where the halo starts */
function star(r,gc){
  var s=Math.max(12,Math.ceil(r*5)),c=document.createElement('canvas');
  c.width=c.height=s;var k=c.getContext('2d');
  var gr=k.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);
  gr.addColorStop(0,'rgba('+gc+',1)');
  gr.addColorStop(0.42,'rgba('+gc+',0.94)');
  gr.addColorStop(0.60,'rgba('+gc+',0.10)');
  gr.addColorStop(0.84,'rgba('+gc+',0.025)');
  gr.addColorStop(1,'rgba('+gc+',0)');
  k.fillStyle=gr;k.fillRect(0,0,s,s);return c;
}

var V={
  hero:{clusters:6,csp:180,uniform:0.5,n:1.05,voids:[[330,430,190],[1120,700,210],[760,120,130]],discs:3,quiet:0.5,band:0.6},
  '1' :{clusters:3,csp:280,uniform:0.86,n:0.6,voids:[[740,450,230]],discs:3,band:0.42},
  '2' :{clusters:5,csp:200,uniform:0.0,n:1.1,ramp:true,voids:[[230,450,290],[640,180,150]],discs:3,band:0.62},
  '3' :{clusters:9,csp:115,uniform:0.10,n:1.05,voids:[[720,450,170]],discs:2,band:0.48},
  '4' :{clusters:2,csp:320,uniform:0.9,n:0.75,voids:[[700,320,230]],discs:3,band:0.52}
};

g.W=W; g.H=H;
var PTS=[];         /* the bright points, in field coordinates */
g._base=null;
g._canvas=null;
g._ctx=null;
g._flares=[];

g.drawField=function(ctx,variant,seed){
  var cfg=V[variant]||V.hero, rnd=mul(seed||20261220);
  var i,j,x,y;
  var base=document.createElement('canvas'); base.width=W; base.height=H;
  var b=base.getContext('2d');
  var pts=[];

  /* --- depth 1: a soft wash across the plate, so the black is never flat --- */
  var wash=b.createLinearGradient(0,H*0.1,W*0.9,H);
  wash.addColorStop(0,'rgba(126,156,216,'+(0.030*cfg.band).toFixed(4)+')');
  wash.addColorStop(0.45,'rgba(196,210,238,'+(0.018*cfg.band).toFixed(4)+')');
  wash.addColorStop(1,'rgba(255,255,255,0)');
  b.fillStyle=wash;b.fillRect(0,0,W,H);

  /* a wider ambient at the top, the light the page is read under */
  var amb=b.createRadialGradient(W*0.5,-H*0.25,0,W*0.5,-H*0.25,H*1.05);
  amb.addColorStop(0,'rgba(150,178,235,'+(0.085*cfg.band).toFixed(4)+')');
  amb.addColorStop(0.55,'rgba(110,140,205,'+(0.030*cfg.band).toFixed(4)+')');
  amb.addColorStop(1,'rgba(0,0,0,0)');
  b.fillStyle=amb;b.fillRect(0,0,W,H);

  /* --- depth 2: blurred discs, drawn first: they sit behind everything sharp --- */
  var cs=[];
  for(i=0;i<cfg.clusters;i++) cs.push({x:80+rnd()*(W-160),y:60+rnd()*(H-120),s:70+rnd()*130});
  var discs=[];
  for(i=0;i<cfg.discs;i++){
    var c=cs[i%cs.length];
    discs.push({x:c.x+gauss(rnd)*c.s*0.9,y:c.y+gauss(rnd)*c.s*0.9,
      r:70+rnd()*105, a:0.020+rnd()*0.024, soft:0.34+rnd()*0.26, cool:i%2===1});
  }
  for(i=0;i<discs.length;i++){
    var d=discs[i], gr=b.createRadialGradient(d.x,d.y,0,d.x,d.y,d.r);
    var rgb=d.cool?'196,212,255':'250,250,253';
    gr.addColorStop(0,'rgba('+rgb+','+d.a.toFixed(3)+')');
    gr.addColorStop(d.soft*0.55,'rgba('+rgb+','+(d.a*0.90).toFixed(3)+')');
    gr.addColorStop(d.soft,'rgba('+rgb+','+(d.a*0.42).toFixed(3)+')');
    gr.addColorStop((d.soft+1)/2,'rgba('+rgb+','+(d.a*0.13).toFixed(3)+')');
    gr.addColorStop(1,'rgba('+rgb+',0)');
    b.fillStyle=gr;b.beginPath();b.arc(d.x,d.y,d.r,0,6.28318);b.fill();
  }

  /* --- depth 3: the points: a few genuinely bright, many mid, plenty tiny --- */
  function place(){
    var p=rnd(), px,py;
    if(cfg.ramp){ var u=rnd(); px=W*(1-Math.pow(1-u,2.2)); }
    else if(p<cfg.uniform){ px=rnd()*W; }
    else { var c2=cs[Math.floor(rnd()*cs.length)]; px=c2.x+gauss(rnd)*c2.s; }
    py=rnd()*H;
    if(cfg.ramp&&rnd()<0.55) py=Math.min(H,Math.max(0,py+gauss(rnd)*120));
    for(var k=0;k<cfg.voids.length;k++){ var v=cfg.voids[k],dx=px-v[0],dy=py-v[1];
      if(dx*dx+dy*dy<v[2]*v[2]) return null; }
    if(cfg.quiet&&px>60&&px<880&&py>270&&py<480&&rnd()<cfg.quiet) return null;
    px=Math.max(3,Math.min(W-3,px)); py=Math.max(3,Math.min(H-3,py));
    return [px,py];
  }
  function tier(n,rf,ra,rr,collect){
    for(var q=0;q<n*cfg.n;q++){
      var pt=place(); if(!pt) continue;
      var r=rf[0]+rnd()*(rf[1]-rf[0]);
      var a=ra[0]+rnd()*(ra[1]-ra[0]);
      var gv=rr[0]+Math.floor(rnd()*(rr[1]-rr[0]));
      var col=gv+','+gv+','+Math.min(255,gv+3);
      var sp=star(r,col), sz=r*5;
      b.globalAlpha=Math.min(1,a);
      b.drawImage(sp,pt[0]-sz/2,pt[1]-sz/2,sz,sz);
      if(collect) pts.push({x:pt[0],y:pt[1],r:r});
    }
  }
  tier(22 ,[1.15,2.05],[0.80,1.00],[248,256],true);   // genuinely bright: these are the ones that light
  tier(145,[0.68,1.15],[0.32,0.58],[238,252]);
  tier(385,[0.34,0.68],[0.10,0.24],[228,246]);
  tier(830,[0.17,0.34],[0.04,0.10],[214,238]);

  /* glow under the brightest, so they read as light rather than dots */
  b.globalAlpha=1;
  for(i=0;i<Math.round(22*cfg.n);i++){
    var pt=place(); if(!pt) continue;
    var rr=5+rnd()*11, gr2=b.createRadialGradient(pt[0],pt[1],0,pt[0],pt[1],rr);
    gr2.addColorStop(0,'rgba(255,255,255,0.072)');
    gr2.addColorStop(1,'rgba(255,255,255,0)');
    b.fillStyle=gr2;b.beginPath();b.arc(pt[0],pt[1],rr,0,6.28318);b.fill();
  }

  /* a short cross on the handful of brightest, the way a bright point blooms */
  for(i=0;i<6;i++){
    var bp=place(); if(!bp) continue;
    var len=5+rnd()*6, a2=0.12+rnd()*0.12;
    b.strokeStyle='rgba(255,255,255,'+a2.toFixed(3)+')';b.lineWidth=0.7;
    b.beginPath();
    b.moveTo(bp[0]-len,bp[1]);b.lineTo(bp[0]+len,bp[1]);
    b.moveTo(bp[0],bp[1]-len);b.lineTo(bp[0],bp[1]+len);
    b.stroke();
  }
  b.globalAlpha=1;

  g._base=base; PTS.length=0; for(var q=0;q<pts.length;q++) PTS.push(pts[q]);
  g._ctx=ctx; g._canvas=ctx.canvas;
  ctx.drawImage(base,0,0);
};

/* the nearest bright point to a click, in field coordinates, or null */
function hitTest(fx,fy,slack){
  var best=null,bd=(slack||46)*(slack||46);
  for(var i=0;i<PTS.length;i++){
    var p=PTS[i],dx=p.x-fx,dy=p.y-fy,d=dx*dx+dy*dy;
    if(d<bd){bd=d;best=p;}
  }
  return best;
}

/* light a point: an expanding ring, a hot core, a few sparks */
function flareAt(fx,fy,strong){
  g._flares.push({x:fx,y:fy,t0:performance.now(),strong:strong!==false,
    sparks:(function(){var a=[],i;for(i=0;i<5;i++){var an=Math.random()*6.28318,sp=26+Math.random()*46;
      a.push({a:an,d:sp,l:260+Math.random()*260});}return a;})()});
  if(g._flares.length===1) loop();
}

function loop(){
  var ctx=g._ctx;
  if(!ctx||!g._base){g._flares=[];return;}
  var now=performance.now(), alive=false, i, f;
  ctx.clearRect(0,0,W,H);
  ctx.drawImage(g._base,0,0);
  for(i=0;i<g._flares.length;i++){
    f=g._flares[i];
    var age=now-f.t0, life=f.strong?1000:700;
    if(age>life) continue;
    alive=true;
    var u=age/life, e=1-Math.pow(1-u,3), fade=1-u;
    /* the ring */
    var rad=(f.strong?6:4)+e*(f.strong?54:30);
    ctx.strokeStyle='rgba(79,227,164,'+(0.55*fade*fade).toFixed(3)+')';
    ctx.lineWidth=1.1;
    ctx.beginPath();ctx.arc(f.x,f.y,rad,0,6.28318);ctx.stroke();
    /* the core */
    var core=ctx.createRadialGradient(f.x,f.y,0,f.x,f.y,(f.strong?22:12)*(0.6+0.9*fade));
    core.addColorStop(0,'rgba(255,255,255,'+(0.55*fade).toFixed(3)+')');
    core.addColorStop(0.35,'rgba(150,255,210,'+(0.28*fade).toFixed(3)+')');
    core.addColorStop(1,'rgba(79,227,164,0)');
    ctx.fillStyle=core;ctx.beginPath();ctx.arc(f.x,f.y,(f.strong?22:12)*(0.6+0.9*fade),0,6.28318);ctx.fill();
    /* sparks */
    for(var s=0;s<f.sparks.length;s++){
      var sp=f.sparks[s], dd=sp.d*e;
      var sx=f.x+Math.cos(sp.a)*dd, sy=f.y+Math.sin(sp.a)*dd;
      var sa=Math.max(0,1-age/sp.l);
      if(sa<=0) continue;
      ctx.fillStyle='rgba(200,255,230,'+(0.8*sa*sa).toFixed(3)+')';
      ctx.beginPath();ctx.arc(sx,sy,1.1,0,6.28318);ctx.fill();
    }
  }
  if(alive) requestAnimationFrame(loop);
  else { g._flares=[]; ctx.clearRect(0,0,W,H); ctx.drawImage(g._base,0,0); }
}

/* what the page talks to */
g.field={W:W,H:H,points:PTS,hitTest:hitTest,flareAt:flareAt};
})(window);
