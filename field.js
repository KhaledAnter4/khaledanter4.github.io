/* one field build, shared by the hero and the plates.
   neutral white->grey on near-black. discs sit behind the sharp points. */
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
  gr.addColorStop(0.45,'rgba('+gc+',0.92)');
  gr.addColorStop(0.62,'rgba('+gc+',0.08)');
  gr.addColorStop(0.85,'rgba('+gc+',0.02)');
  gr.addColorStop(1,'rgba('+gc+',0)');
  k.fillStyle=gr;k.fillRect(0,0,s,s);return c;
}

var V={
  hero:{clusters:6,csp:180,uniform:0.5,n:1.0,voids:[[330,430,190],[1120,700,210],[760,120,130]],discs:2,quiet:0.5},
  '1' :{clusters:3,csp:280,uniform:0.86,n:0.55,voids:[[740,450,230]],discs:2},
  '2' :{clusters:5,csp:200,uniform:0.0,n:1.05,ramp:true,voids:[[230,450,290],[640,180,150]],discs:2},
  '3' :{clusters:9,csp:115,uniform:0.10,n:1.0,voids:[[720,450,170]],discs:2},
  '4' :{clusters:2,csp:320,uniform:0.9,n:0.7,voids:[[700,320,230]],discs:2}
};

g.drawField=function(ctx,variant,seed){
  var cfg=V[variant]||V.hero, rnd=mul(seed||20261220);
  var i,j,x,y;
  ctx.clearRect(0,0,W,H);

  /* --- blurred discs, drawn first: they sit behind everything sharp --- */
  var cs=[];
  for(i=0;i<cfg.clusters;i++) cs.push({x:80+rnd()*(W-160),y:60+rnd()*(H-120),s:70+rnd()*130});
  var discs=[];
  for(i=0;i<cfg.discs;i++){
    var c=cs[i%cs.length];
    discs.push({x:c.x+gauss(rnd)*c.s*0.9,y:c.y+gauss(rnd)*c.s*0.9,
      r:60+rnd()*95, a:0.014+rnd()*0.018, soft:0.34+rnd()*0.26});
  }
  for(i=0;i<0;i++){
    var c3=cs[i%cs.length];
    discs.push({x:c3.x+gauss(rnd)*60,y:c3.y+gauss(rnd)*60,r:150+rnd()*110,
      a:0.014+rnd()*0.010, soft:0.26+rnd()*0.14});
  }
  for(i=0;i<discs.length;i++){
    var d=discs[i], gr=ctx.createRadialGradient(d.x,d.y,0,d.x,d.y,d.r);
    gr.addColorStop(0,'rgba(250,250,253,'+d.a.toFixed(3)+')');
    gr.addColorStop(d.soft*0.55,'rgba(249,249,252,'+(d.a*0.90).toFixed(3)+')');
    gr.addColorStop(d.soft,'rgba(247,247,250,'+(d.a*0.42).toFixed(3)+')');
    gr.addColorStop((d.soft+1)/2,'rgba(245,245,249,'+(d.a*0.13).toFixed(3)+')');
    gr.addColorStop(1,'rgba(244,244,248,0)');
    ctx.fillStyle=gr;ctx.beginPath();ctx.arc(d.x,d.y,d.r,0,6.28318);ctx.fill();
  }

  /* --- the points: a few genuinely bright, many mid, plenty tiny --- */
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
  function tier(n,rf,ra,rr){
    for(var q=0;q<n*cfg.n;q++){
      var pt=place(); if(!pt) continue;
      var r=rf[0]+rnd()*(rf[1]-rf[0]);
      var a=ra[0]+rnd()*(ra[1]-ra[0]);
      var gv=rr[0]+Math.floor(rnd()*(rr[1]-rr[0]));
      var col=gv+','+gv+','+Math.min(255,gv+3);
      var sp=star(r,col), sz=r*5;
      ctx.globalAlpha=Math.min(1,a);
      ctx.drawImage(sp,pt[0]-sz/2,pt[1]-sz/2,sz,sz);
    }
  }
  tier(22 ,[1.15,2.05],[0.80,1.00],[248,256]);   // genuinely bright
  tier(145,[0.68,1.15],[0.32,0.58],[238,252]);   // mid
  tier(385,[0.34,0.68],[0.10,0.24],[228,246]);   // small
  tier(830,[0.17,0.34],[0.04,0.10],[214,238]);   // tiny faint

  /* glow under the brightest, so they read as light rather than dots */
  ctx.globalAlpha=1;
  for(i=0;i<Math.round(22*cfg.n);i++){
    var pt=place(); if(!pt) continue;
    var rr=4+rnd()*9, gr2=ctx.createRadialGradient(pt[0],pt[1],0,pt[0],pt[1],rr);
    gr2.addColorStop(0,'rgba(255,255,255,0.055)');
    gr2.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=gr2;ctx.beginPath();ctx.arc(pt[0],pt[1],rr,0,6.28318);ctx.fill();
  }
  ctx.globalAlpha=1;
};
})(window);
