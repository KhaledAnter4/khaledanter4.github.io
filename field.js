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
  var i,x,y;
  var base=document.createElement('canvas'); base.width=W; base.height=H;
  var b=base.getContext('2d');
  var pts=[];

  /* the ground is black and stays black. Nothing is painted behind the type:
     no wash, no ambient, no discs. Only the specks, and a few crystals. */
  var N = Math.round(520 * (cfg.n || 1));
  b.fillStyle = '#FFFFFF';
  for (i = 0; i < N; i++) {
    x = rnd() * W; y = rnd() * H;
    var r = 0.4 + rnd() * 0.85;
    b.globalAlpha = 0.06 + Math.pow(rnd(), 2.2) * 0.5;
    b.beginPath(); b.arc(x, y, r, 0, 6.28318); b.fill();
  }
  /* a second pass of very fine dust, so the scatter has depth */
  for (i = 0; i < N * 0.8; i++) {
    x = rnd() * W; y = rnd() * H;
    b.globalAlpha = 0.05 + rnd() * 0.16;
    b.fillRect(x, y, 0.7, 0.7);
  }

  /* crystals: small faceted points that catch the light. They sit away from
     the copy so nothing competes with the type. */
  function crystal(cx, cy, s, a) {
    b.save(); b.translate(cx, cy); b.globalAlpha = a;
    b.beginPath(); b.moveTo(0, -s); b.lineTo(s * 0.6, 0); b.lineTo(0, s); b.lineTo(-s * 0.6, 0); b.closePath();
    b.fillStyle = 'rgba(255,255,255,0.9)'; b.fill();
    b.beginPath(); b.moveTo(0, -s); b.lineTo(s * 0.6, 0); b.lineTo(0, s); b.closePath();
    b.fillStyle = 'rgba(176,190,210,0.55)'; b.fill();
    b.beginPath(); b.moveTo(0, -s * 0.55); b.lineTo(s * 0.28, 0); b.lineTo(0, s * 0.2); b.lineTo(-s * 0.28, 0); b.closePath();
    b.fillStyle = 'rgba(255,255,255,0.98)'; b.fill();
    if (s > 3.4) {
      b.globalAlpha = a * 0.5; b.strokeStyle = 'rgba(255,255,255,0.85)'; b.lineWidth = 0.55;
      b.beginPath(); b.moveTo(-s * 2.1, 0); b.lineTo(s * 2.1, 0); b.moveTo(0, -s * 2.1); b.lineTo(0, s * 2.1); b.stroke();
    }
    b.restore();
  }
  for (i = 0; i < 15; i++) {
    var gx = rnd() * W, gy = rnd() * H;
    if (gx > W * 0.16 && gx < W * 0.62 && gy > H * 0.28 && gy < H * 0.72) { gx = (gx + W * 0.55) % W; }
    crystal(gx, gy, 1.9 + rnd() * 3.4, 0.5 + rnd() * 0.45);
  }
  b.globalAlpha = 1;

  /* a dozen a shade brighter: these are the ones that light when you click */
  for (i = 0; i < 12; i++) {
    var px = 30 + rnd() * (W - 60), py = 30 + rnd() * (H - 60), pr = 1.05 + rnd() * 0.7;
    b.globalAlpha = 0.9;
    b.beginPath(); b.arc(px, py, pr, 0, 6.28318); b.fill();
    pts.push({ x: px, y: py, r: pr });
  }
  b.globalAlpha = 1;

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
