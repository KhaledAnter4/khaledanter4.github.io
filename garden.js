/* site-wide garden layer: stars are the only light */
(function(){
'use strict';
var html=document.documentElement;
var V=parseInt(html.getAttribute('data-variant')||'1',10);
var P=new URLSearchParams(location.search);
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
var SEED=Math.max(0,parseInt(P.get('seed')||'0',10));
var FORCE_OPEN=P.get('plus')==='open';
var OPEN_NOTE=P.get('note');
var MAXP=V===3?44:(V===2?52:60);
/* how the light behaves, per variant */
/* sky: no glow, a plain darker field. points:false takes the last dots away too. */
var SKY={glow:false,points:true};

var LIGHT={1:{halo:8,glow:110,spill:.35,pool:.5,approach:86,arc:0},
           2:{halo:17,glow:240,spill:1.0,pool:1.0,approach:120,arc:1},
           3:{halo:12,glow:165,spill:.7,pool:.75,approach:70,arc:0}}[V]||{halo:10,glow:120,spill:.5,pool:.6,approach:90,arc:0};
var mouse={x:-9999,y:-9999,on:false};
var touchPointer=false;
function track(e){ if(e&&e.pointerType==='touch'){ touchPointer=true; if(tip) tip.hidden=true; return; } touchPointer=false;
  mouse.x=e.clientX; mouse.y=e.clientY; mouse.on=true; hover=starAt(mouse.x,mouse.y); tipAt(); }
document.addEventListener('pointermove',track,{passive:true});
document.addEventListener('mousemove',track,{passive:true});
document.addEventListener('pointerleave',function(){ mouse.on=false; if(tip) tip.hidden=true; });

function rng(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
var R=rng(SEED*7919+37);
function h(s){var x=2166136261;for(var i=0;i<s.length;i++){x^=s.charCodeAt(i);x=Math.imul(x,16777619);}return ((x>>>0)%100000)/100000;}

/* the wall's own store. nothing is invented here: the garden plants the notes
   that already exist on the site and writes new ones back through the same store. */
var notes=[];
/* the colours a note's star can take: all of them belong to the site */
var TINTS=[[176,214,190],[232,204,150],[236,168,168],[186,208,236]];
function loadNotes(){
  if(!(window.NotesStore&&window.NotesStore.read)){ sayLive(); return; }
  window.NotesStore.read().then(function(list){
    notes=list.slice().reverse();          /* the store is newest first; plants read oldest first */
    build(); draw(performance.now()); sayLive();
  }).catch(function(){ sayLive(); });
}

/* ---------- DOM ---------- */
var layer=document.createElement('div'); layer.className='gl';
var cv=document.createElement('canvas'); cv.className='gl-cv'; cv.setAttribute('aria-hidden','true');
/* the drawn garden sits UNDER the page type, so a beam or a stem can never cross a headline */
document.body.appendChild(cv);
var wash=document.createElement('div'); wash.className='gl-wash'; wash.setAttribute('aria-hidden','true');
document.body.appendChild(wash);

var empty=document.createElement('p'); empty.className='gl-empty';
empty.textContent='Nobody has planted yet. The first name becomes the first tree.';
layer.appendChild(empty);

var plus=document.createElement('button'); plus.type='button'; plus.className='gl-plus';
/* the icon is decorative and its label is hidden in this variant, so the button needs a name of its own */
plus.setAttribute('aria-label','Leave a name');
plus.setAttribute('aria-expanded','false'); plus.setAttribute('aria-controls','gl-form');
plus.innerHTML='<span class="gl-plus-g" aria-hidden="true">+</span><span class="gl-plus-l">Leave a name</span>';
layer.appendChild(plus);

var form=document.createElement('form'); form.className='gl-form'; form.id='gl-form'; form.noValidate=true;
form.innerHTML='<div class="gl-fhead"><span>Plant your name</span><button type="button" class="gl-x" aria-label="Close">Close</button></div>'+
 '<label class="gl-f"><span>Your name</span><input name="name" type="text" maxlength="24" autocomplete="name" required placeholder="Your name" dir="auto"></label>'+
 '<label class="gl-f"><span>A note <em>optional</em></span><input name="note" type="text" maxlength="140" placeholder="Say something" dir="auto"></label>'+
 '<p class="gl-priv">Your name and note appear on this page for everyone who visits.</p>'+
 '<div class="gl-frow"><button type="submit" class="gl-send">Plant it</button><span class="gl-say" role="status" aria-live="polite"></span></div>';
layer.appendChild(form);

var tip=document.createElement('div'); tip.className='gl-tip'; tip.hidden=true; tip.setAttribute('aria-hidden','true');
document.body.appendChild(tip);
var tipPi=-1;
var HOVER_OK=true;   /* the pointer decides, not a media query */
function tipAt(){
  if(!tip) return;
  if(formOpen||!pop||pop.hidden===false||!mouse.on||touchPointer){ tip.hidden=true; tipPi=-1; return; }
  var pi=plantAt(mouse.x,mouse.y);
  if(pi<0){ tip.hidden=true; tipPi=-1; return; }
  var p=plants[pi];
  if(pi!==tipPi){ tipPi=pi; tip.textContent=(p.e.n&&p.e.n.trim())?p.e.n:'Visitor'; }
  tip.hidden=false;
  var w=tip.offsetWidth||90,h=tip.offsetHeight||24;
  var x=Math.min(Math.max(8,W-w-8),Math.max(8,p.x-w/2));
  var y=Math.max(8,p.y-p.hgt-h-8);
  tip.style.left=Math.round(x)+'px'; tip.style.top=Math.round(y)+'px';
}
var pop=document.createElement('div'); pop.className='gl-pop'; pop.hidden=true;
pop.innerHTML='<button type="button" class="gl-x" aria-label="Close">Close</button><b class="gl-pn" dir="auto"></b><p class="gl-pm" dir="auto"></p>';
layer.appendChild(pop);
document.body.appendChild(layer);
/* the note card lives on the page, not inside the fading garden layer, so the
   text you opened stays readable when you scroll on to another page */
document.body.appendChild(pop);
/* ---------- what the empty space carries, one per variant ---------- */
var side=document.createElement('aside'); side.className='gl-side';
side.innerHTML='<span class="gl-k">Open to</span>'+
 '<p class="gl-v">Software testing, automation and security roles.</p>'+
 '<p class="gl-m">Cairo, Egypt \u00b7 remote</p>'+
 '<a href="mailto:khaledanter1080@gmail.com">Say hello</a>';
layer.appendChild(side);

var live=document.createElement('p'); live.className='gl-live';
layer.appendChild(live);


function sayLive(){
  if(!notes.length){
    /* an empty garden says nothing at all */
    live.hidden=true; live.textContent='';
    empty.hidden=true; empty.textContent='';
    return;
  }
  live.hidden=false;
  if(overflowN>0){
    empty.hidden=false;
    empty.textContent=MAXP+' plants are on the ground, and '+(overflowN-MAXS>0?overflowN-MAXS:0)+' more notes are in the wall';
  } else { empty.hidden=true; }
  var last=notes[notes.length-1], m=Math.max(1,Math.round((Date.now()-last.t)/60000));
  live.textContent='';
  var lk=document.createElement('span'); lk.className='gl-k'; lk.textContent='Last planted';
  var lb=document.createElement('b'); lb.setAttribute('dir','auto'); lb.textContent=last.n||'Visitor';
  live.appendChild(lk); live.appendChild(lb);
  live.appendChild(document.createTextNode(' '+(m<60?m+'m ago':Math.round(m/60)+'h ago')));
}
sayLive();


/* ---------- geometry ---------- */
var GROW={id:null,t0:0,GROW:900,LIFT:1200};
var overflowN=0,W=0,H=0,DPR=1,g=null,stars=[],plants=[],animals=[],spots=[],dust=[],ground=[],hover=-1,sel=-1,t0=performance.now(),revealed=false,formOpen=false;
var cvs=cv.getContext('2d');

function measure(){
  DPR=Math.min(3,window.devicePixelRatio||1);
  W=window.innerWidth; H=window.innerHeight;
  cv.width=Math.round(W*DPR); cv.height=Math.round(H*DPR);
  cv.style.width=W+'px'; cv.style.height=H+'px';
  cvs.setTransform(DPR,0,0,DPR,0,0); cvs.imageSmoothingEnabled=false;
  build();
}

function bands(){
  var cs=getComputedStyle(document.documentElement);
  var B=parseFloat(cs.getPropertyValue('--band'))||150;
  var navH=parseFloat(cs.getPropertyValue('--nav-h'))||88;
  var skyTop=Math.max(navH+26,Math.round(H*0.12));   /* an invisible ceiling: no star above the bar */
  var skyBottom=Math.min(H*0.36, skyTop+Math.max(96,H*0.22));
  var maxH=Math.max(72,Math.round(B*1.6));
  /* nothing may touch the hairline above the band: leave a clear gap */
  var clear=Math.max(14,Math.round(B*0.14));
  var capH=Math.max(48,Math.min(maxH,Math.round(B-clear)));
  return {band:B,groundY:H-6,skyTop:skyTop,skyBottom:skyBottom,maxH:Math.min(capH,Math.round(H*0.16)),capH:capH};
}

function textRects(){
  var sel='h1,h2,h3,p,a,button,label,input,.kick,.meta,.sechead,.foot .in,.lab,.gl-side,.gl-live,.gl-index,.gl-plus,.gl-form';
  var out=[],els=document.querySelectorAll(sel);
  for(var i=0;i<els.length;i++){
    var e=els[i];
    if(e.closest('.gl')&&!e.closest('.gl-side,.gl-live,.gl-index,.gl-plus,.gl-form')) continue;
    if(e.closest('[aria-hidden="true"]')) continue;
    if(e.closest('.sheet')) continue;
    if(getComputedStyle(e).visibility==='hidden'||getComputedStyle(e).opacity==='0') continue;
    if(!e.textContent.replace(/\s+/g,'').length&&!/^(INPUT|BUTTON|A|LABEL)$/.test(e.tagName)) continue;
    var r=e.getBoundingClientRect();
    if(r.width<2||r.height<2) continue;
    out.push({x0:r.left-8,y0:r.top-6,x1:r.right+8,y1:r.bottom+6});
  }
  return out;
}
function blocked(rects,x,y,pad){
  pad=pad||0;
  for(var i=0;i<rects.length;i++){
    var r=rects[i];
    if(x>r.x0-pad&&x<r.x1+pad&&y>r.y0-pad&&y<r.y1+pad) return true;
  }
  return false;
}
function controlRects(){
  var out=[],sel=['.gl-plus','.gl-form','header','.nav','.bar','.corner','.gl-dock'];
  for(var i=0;i<sel.length;i++){
    var els=document.querySelectorAll(sel[i]);
    for(var j=0;j<els.length;j++){
      var r=els[j].getBoundingClientRect();
      if(r.width&&r.height) out.push({x0:r.left,y0:r.top,x1:r.right,y1:r.bottom});
    }
  }
  return out;
}
function starPoly(c,x,y,R,r,rot,pts){
  pts=pts||5;
  c.beginPath();
  for(var k=0;k<pts*2;k++){
    var a=rot+k*Math.PI/pts, rr=(k%2)?r:R;
    var px=x+Math.cos(a-Math.PI/2)*rr, py=y+Math.sin(a-Math.PI/2)*rr;
    if(k) c.lineTo(px,py); else c.moveTo(px,py);
  }
  c.closePath();
}
function star5(c,x,y,R,r,rot){
  c.beginPath();
  for(var k=0;k<10;k++){
    var a=rot+k*Math.PI/5, rr=(k%2)?r:R;
    var px=x+Math.cos(a-Math.PI/2)*rr, py=y+Math.sin(a-Math.PI/2)*rr;
    if(k) c.lineTo(px,py); else c.moveTo(px,py);
  }
  c.closePath();
}
/* one reserved slot per plant along the ground line. The slot width is the row
   divided by the number of plants; each plant is kept inside its own slot with a
   margin wider than its own footprint, so nothing can overlap whatever the count.
   The jitter is a hash of the note id, so a plant lands in the same spot on every
   reload and the row does not reshuffle. */
function placeRow(list,pad,span){
  var n=list.length; if(!n) return;
  var slot=span/n, i, p;
  for(i=0;i<n;i++){
    p=list[i];
    var maxHw=Math.max(3.2,slot/2-4);
    p.hw=Math.max(5,p.hgt*(p.kind===0?0.34:0.30));
    if(p.hw>maxHw){ var f=maxHw/p.hw; p.hgt=Math.max(9,p.hgt*f); p.hw=maxHw; }
    var free=Math.max(0,slot-2*p.hw-8);
    var j=(h('jx'+p.e.id)-0.5)*free;
    p.x=pad+slot*(i+0.5)+j;
    p.x=Math.max(pad+p.hw,Math.min(W-pad-p.hw,p.x));
  }
}

function build(){
  var B=bands(),R2=textRects(),n=notes.length,ctrlRects=controlRects();
  var pad=W<600?22:56, span=W-pad*2;
  plants=[];stars=[];animals=[];
  /* the garden's heading and copy hold the left of the sky: no star may sit there */
  var leftGuard=(function(){
    var t=document.querySelector('#garden-panel .twoL');
    if(!t) return 0;
    var r=t.getBoundingClientRect();
    if(!r.width) return 0;
    return Math.min(r.right+16,W*0.62);
  })();
  /* a plant never gets less than 15px of the row: on a narrow screen with a full
     store the row shows fewer plants rather than piling them on top of each other */
  var shown=Math.min(n,MAXP,Math.max(4,Math.floor(span/15))), MAXS=36, extra=0;
  overflowN=Math.max(0,n-shown);
  for(var i=0;i<shown;i++){
    var e=notes[n-shown+i], id=e.n+i, a=h(id+'p'), b=h(id+'k'), c=h(id+'s'), d=h(id+'d');
    var slot=shown<=1?0.5:i/(shown-1);
    /* every slot is a tree or a flower, never anything else, and its size is random inside a floor and a ceiling */
    var p={e:e,x:0,y:B.groundY,s:1,kind:(a<0.5?0:1),hgt:0,ph:c*6.28,z:1,tone:(Math.floor(h('t'+c)*2))%2};
    if(V===3){
      /* flat 2D: one row, one baseline, one scale. no depth rows, no back row. */
      p.z=1; p.s=1;
      p.x=pad+span*(0.05+0.90*h('px'+e.id))+(b-0.5)*(span/Math.max(10,shown*1.6));
      var mn3=Math.max(26,H*0.07), mx3=Math.min(B.maxH*0.82,Math.min(H*0.22,96+118*c));
      p.hgt=mn3+(mx3-mn3)*c;
      p.hgt*=p.kind===1?0.55:1.32;   /* the rose half its old size, the tree half again as big */
      p.shape=Math.floor(h('sh'+e.id)*3);   /* every plant picks one of three silhouettes */
      p.tint=Math.floor(h('gr'+c)*3);
    }else{
      p.x=pad+span*(0.05+0.90*h('px'+e.id))+(b-0.5)*(span/Math.max(8,shown*1.7));
      var mn2=(V===2?44:32), mx2=Math.min(B.maxH*0.78,(V===2?96:74));
      p.hgt=mn2+(mx2-mn2)*c;
      p.hgt*=p.kind===1?0.55:1.32;   /* the rose half its old size, the tree half again as big */
      p.shape=Math.floor(h('sh'+e.id)*3);   /* every plant picks one of three silhouettes */
    }
    /* never let a plant cross a line of type */
    var cap=B.maxH;
    for(var q=0;q<(V===3?0:R2.length);q++){
      var rr=R2[q];
      if(p.x>rr.x0-6&&p.x<rr.x1+6&&rr.y1<=B.groundY&&rr.y1>B.groundY-cap) cap=Math.min(cap,B.groundY-rr.y1-8);
    }
    p.hgt=Math.max(16,Math.min(p.hgt,cap));
    /* a plant never grows into a fixed control: slide it along the ground instead */
    var CR=ctrlRects, cw=26;
    for(var q2=0;q2<CR.length;q2++){
      var cr=CR[q2];
      if(p.x>cr.x0-cw&&p.x<cr.x1+cw&&cr.y1>p.y-p.hgt-10&&cr.y0<p.y+8){
        var right=cr.x1+cw+6, left=cr.x0-cw-6;
        p.x = (right<W-pad*0.5) ? right : (left>pad*0.5 ? left : p.x);
      }
    }
    plants.push(p);
    var bandH=Math.max(40,B.skyBottom-B.skyTop);
    /* the star belongs over its own plant: straight above it, or above and to its right
       when the plant stands on the left. no dice roll, so it never moves once placed. */
    /* a star is dropped at a random spot inside the open sky: above the ground
       line, clear of the heading, the paragraph and the button. Each star rolls
       its own position from its note id, so it is random but never reshuffles. */
    var skyL=Math.max(pad,leftGuard+14), skyR=W-pad, skyT=B.skyTop+14, skyB=Math.max(skyT+40,B.skyBottom-16);
    var over=skyL+(skyR-skyL)*0.5, sy0=(skyT+skyB)*0.5;
    for(var tr=0;tr<30;tr++){
      var hx=h('sx'+e.id+'_'+tr), hy=h('sy'+e.id+'_'+tr);
      over=skyL+(skyR-skyL)*hx; sy0=skyT+(skyB-skyT)*hy;
      if(blocked(R2,over,sy0,12)) continue;
      var clash=false;
      for(var q5=0;q5<stars.length;q5++){ if(Math.hypot(stars[q5].x-over,stars[q5].y-sy0)<24){ clash=true; break; } }
      if(!clash) break;
    }
    stars.push({x:over,y:sy0,dx:over-p.x,r:1.5+2.6*d,ph:d*6.28,e:e,pi:i,pts:4+Math.floor(h('sp'+e.id)*3),tint:TINTS[Math.floor(h('tn'+i)*TINTS.length)]});
  }
  /* every plant keeps its own reserved slot on the ground line: one slot each,
     a random spot inside it, so two plants can never sit on top of each other */
  placeRow(plants,pad,span);
  for(var sk=0;sk<stars.length;sk++){
    var stx=stars[sk];
    if(typeof stx.dx!=='number') continue;
    var px3=plants[stx.pi]?plants[stx.pi].x:stx.x;
    stx.x=Math.max(pad,Math.min(W-pad,px3+stx.dx));
    for(var tn=0;tn<8&&blocked(R2,stx.x,stx.y,10);tn++){ stx.y=Math.max(B.skyTop+10,stx.y-14); }
  }
  for(var k=shown;k<n&&extra<MAXS;k++){
    extra++;
    var e2=notes[n-1-k+shown]||notes[k], dd=h('x'+k), done=false;
    var skyL2=Math.max(pad,leftGuard+14), skyR2=W-pad, skyT2=B.skyTop+14, skyB2=Math.max(skyT2+40,B.skyBottom-16);
    for(var t2=0;t2<18&&!done;t2++){
      var sx1=skyL2+(skyR2-skyL2)*h('ex'+k+'_'+t2), sy1=skyT2+(skyB2-skyT2)*h('ey'+k+'_'+t2);
      if(!blocked(R2,sx1,sy1,12)){ var ownp=Math.min(k,plants.length-1); stars.push({x:sx1,y:sy1,r:1.5+2.3*dd,ph:dd*6.28,e:e2,pi:ownp,pts:4+Math.floor(h('sp'+e2.id+k)*3),tint:TINTS[Math.floor(h('tx'+k)*TINTS.length)]}); done=true; }
    }
  }
  var na=V===3?0:(V===2?3:2);
  for(var m=0;m<na;m++){
    var dz=h('a'+m), ds=h('b'+m);
    var ax=pad+span*(0.1+0.8*dz);
    /* an animal never walks through a fixed control */
    for(var q3=0;q3<ctrlRects.length;q3++){
      var cr3=ctrlRects[q3];
      if(ax>cr3.x0-34&&ax<cr3.x1+34){
        var r3=cr3.x1+40, l3=cr3.x0-40;
        ax = (r3<W-pad*0.4) ? r3 : (l3>pad*0.4 ? l3 : ax);
      }
    }
    animals.push({x:ax,dir:ds>0.5?1:-1,sp:(V===3?7:5)+dz*7,ph:dz*6.28,
      z:1,kind:Math.floor(h('k'+m)*3)});
  }
  /* dust: the field is lit unevenly, mixed sizes, a few coloured, some out of focus,
     spread in loose clusters rather than a grid */
  dust=[];
  if(V===3){
    var ND=Math.round(Math.min(24,(W*H)/56000)), NCL=4, cc=[];
    for(var ci=0;ci<NCL;ci++) cc.push([W*h('dc'+ci), H*h('dy'+ci)]);
    var PAL=['233,233,233','205,205,205','255,255,255','176,176,176','226,226,226','150,150,150','196,196,196','136,136,136','170,170,170'];
    for(var di=0;di<ND;di++){
      var h1=h('dx'+di), h2=h('dy2'+di), h3=h('dr'+di), h4=h('da'+di), h5=h('dk'+di);
      var dxp,dyp;
      if(h5<0.55){ var c0=cc[Math.floor(h('cc'+di)*NCL)]; dxp=c0[0]+(h1-0.5)*W*0.44; dyp=c0[1]+(h2-0.5)*H*0.44; }
      else { dxp=W*h1; dyp=H*h2; }
      dxp=(dxp+W)%W; dyp=(dyp+H)%H;
      /* a mote never lands on a line of type */
      var tries=0;
      while(blocked(R2,dxp,dyp,16)&&tries<4){ dxp=(dxp+W*0.37)%W; dyp=(dyp+H*0.29)%H; tries++; }
      if(blocked(R2,dxp,dyp,16)) continue;
      /* patchy focus: a slow field decides which patches are out of focus */
      var zone=Math.sin(dxp*0.0019+2.1)*Math.cos(dyp*0.0015+0.7)+0.35*Math.sin((dxp+dyp)*0.0007);
      var kind=zone>0.12?0:(h3<0.30?2:1);
      dust.push({
        x:dxp, y:dyp,
        r:kind===0?(0.40+0.55*h4):(kind===1?((h('dz'+di)<0.30?1.9:0.55)+1.0*h4):(5.5+9.0*h4)),
        a:kind===0?(0.20+0.34*h4):(kind===1?(0.08+0.12*h4):(0.026+0.038*h4)),
        c:PAL[Math.floor(h('dc3'+di)*PAL.length)],
        soft:kind>0, ph:h3*6.28,
        ch:kind===1&&h('dch'+di)<0.14
      });
    }
  }

  /* the floor: ground cover that is not a note. It keeps the band reading as a garden
     when the wall is nearly empty, so the page never looks broken. */
  ground=[];
  if(V===3){
    var NG=Math.max(8,Math.round(W/190));
    for(var gi=0;gi<NG;gi++){
      var gx=pad+span*((gi+0.35+h('gx'+gi)*0.3)/NG), gh=8+12*h('gh'+gi);
      if(blocked(ctrlRects,gx,B.groundY-6,26)) continue;
      ground.push({x:gx,h:gh,s:0.8+0.5*h('gs'+gi),tone:h('gt'+gi)});
    }
  }

  /* colour and light, scattered: a few soft pools of tinted light */
  spots=[];
  if(V===3){
    var HUES=['255,255,255','240,242,246','222,225,231','250,250,252','232,234,239','255,255,255'];
    for(var sm=0;sm<7;sm++){
      var hs=h('sp'+sm), hs2=h('sq'+sm), hs3=h('sr'+sm), hs4=h('st'+sm);
      var px2=W*(0.06+0.88*hs), py2=H*(0.10+0.72*hs2);
      if(blocked(R2,px2,py2,70)){ px2=W*(0.10+0.80*hs3); py2=H*(0.16+0.60*hs4); }
      spots.push({x:px2,y:py2,r:(110+150*hs3)*(W<600?0.55:1),c:HUES[sm%HUES.length],
        a:0.035+0.040*hs4,ph:hs*6.28});
    }
  }
  empty.hidden = n>0;
  layer.classList.toggle('is-empty', n===0);
}

/* ---------- drawing ---------- */

/* ---- rounded-block forms: the Minecraft silhouette, with the corners taken off ---- */
function rr(x,y,w,h,r){
  r=Math.min(r,w/2,h/2);
  cvs.beginPath();
  cvs.moveTo(x+r,y); cvs.lineTo(x+w-r,y); cvs.quadraticCurveTo(x+w,y,x+w,y+r);
  cvs.lineTo(x+w,y+h-r); cvs.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  cvs.lineTo(x+r,y+h); cvs.quadraticCurveTo(x,y+h,x,y+h-r);
  cvs.lineTo(x,y+r); cvs.quadraticCurveTo(x,y,x+r,y); cvs.closePath();
}
function box(x,y,w,h,r,fill,alpha){
  cvs.globalAlpha=alpha; rr(x,y,w,h,r); cvs.fillStyle=fill; cvs.fill(); cvs.globalAlpha=1;
}
var C={
  trunk:'#5E3E29', trunkLit:'#82583A',
  leaf:'#3E7A5C', leafLit:'#4E9A73', leafDeep:'#2F5E48', leafDeepest:'#274E3C',
  stem:'#2F5E48',
  red:'#8E1F2A', redDark:'#6B1520', redLit:'#B8404B',
  white:'#E6DED2', whiteDark:'#C3B9AB', whiteLit:'#FBF7F0',
  centre:'#3A1016', stamen:'#E3C169',
  core:'#E3C169',
  bear:'#6B4A32', bearLit:'#8A6344', muzzle:'#A98157'
};

/* ---------- one design system for the whole garden ----------
   two primitives, used by every form on the ground:
     taper()  a stem or a trunk: quadratic sides, filled, with a lit strip down one side
     tier()   a soft blade: quadratic sides and a sagging hem, with the same lit edge
   a tree is a taper carrying four tiers, a flower is a taper carrying two leaf
   tiers and a rosette of petal tiers, grass is three thin tiers. same curves,
   same lit edge, same palette ramp and the same alpha response to the cursor,
   so the trees and the flowers read as one family and not two drawings. */
function tierPath(hw,h){
  cvs.beginPath();
  cvs.moveTo(-hw,0);
  cvs.quadraticCurveTo(-hw*0.54,-h*0.50,-hw*0.22,-h*0.93);
  cvs.quadraticCurveTo(0,-h*1.07,hw*0.22,-h*0.93);
  cvs.quadraticCurveTo(hw*0.54,-h*0.50,hw,0);
  cvs.quadraticCurveTo(0,h*0.13,-hw,0);
  cvs.closePath();
}
function tier(cx,cy,hw,h,rot,tone,alpha,litA){
  cvs.save(); cvs.translate(cx,cy); if(rot) cvs.rotate(rot);
  tierPath(hw,h);
  cvs.globalAlpha=alpha; cvs.fillStyle=tone; cvs.fill();
  if(litA>0){
    cvs.globalAlpha=litA; cvs.strokeStyle=C.leafLit; cvs.lineWidth=Math.max(0.8,1.0);
    cvs.beginPath();
    cvs.moveTo(-hw*0.88,-0.8);
    cvs.quadraticCurveTo(-hw*0.46,-h*0.46,0,-h+1.0);
    cvs.stroke();
  }
  cvs.globalAlpha=1; cvs.restore();
}
function taper(x,y,h,wb,wt,sway,tone,litTone,alpha){
  cvs.beginPath();
  cvs.moveTo(x-wb/2,y);
  cvs.quadraticCurveTo(x-wt*0.8+sway*0.3,y-h*0.55,x-wt/2+sway,y-h);
  cvs.lineTo(x+wt/2+sway,y-h);
  cvs.quadraticCurveTo(x+wt*0.8+sway*0.3,y-h*0.55,x+wb/2,y);
  cvs.closePath();
  cvs.globalAlpha=alpha; cvs.fillStyle=tone; cvs.fill();
  cvs.globalAlpha=alpha*0.5; cvs.fillStyle=litTone;
  cvs.beginPath();
  cvs.moveTo(x+wb*0.10,y);
  cvs.quadraticCurveTo(x+wt*0.30+sway*0.3,y-h*0.55,x+wt*0.20+sway,y-h);
  cvs.lineTo(x+wt/2+sway,y-h);
  cvs.quadraticCurveTo(x+wt*0.75+sway*0.3,y-h*0.55,x+wb/2,y);
  cvs.closePath(); cvs.fill(); cvs.globalAlpha=1;
}


/* ---------- the planting, drawn as pixel art ---------- */

/* four sprites, authored on a small grid and drawn at an integer-friendly scale
   with smoothing off, so they stay crisp at any size instead of blurring. */
var PAL={
  /* the canvas carries brightness(1.45) saturate(2.6) from the page, so these are
     the pre-filter values that land on the sprite colours after it */
  K:'#0D110E',
  G:'#4B6553', g:'#374C3E', L:'#647F6B', l:'#738B7A',
  T:'#4E4137', t:'#332A23',
  R:'#3D2023', r:'#57373A', D:'#200F11',
  W:'#A6A5A3', w:'#92908C', d:'#787570',
  P:'#795E67', p:'#95868B',
  S:'#334339', s:'#222E27', Y:'#8E856E', y:'#736A54'
};
/* sprites are built on a pixel grid at load, then outlined: a one-pixel dark
   edge around the silhouette, the way the reference sprites are drawn. */
function mulberry(a){ return function(){ a|=0; a=a+0x6D2B79F5|0; var t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }

function gridBlank(W,H){ var g=[]; for(var y=0;y<H;y++){ var r=[]; for(var x=0;x<W;x++) r.push(''); g.push(r);} return g; }
function put(g,W,H,x,y,c){ x=Math.round(x); y=Math.round(y); if(x>=0&&x<W&&y>=0&&y<H) g[y][x]=c; }
function get(g,W,H,x,y){ return (x>=0&&x<W&&y>=0&&y<H)?g[y][x]:''; }

function outline(g,W,H){
  var out=gridBlank(W+2,H+2);
  for(var y=0;y<H+2;y++) for(var x=0;x<W+2;x++){
    var c=get(g,W,H,x-1,y-1);
    if(c){ out[y][x]=c; continue; }
    if(get(g,W,H,x-2,y-1)||get(g,W,H,x,y-1)||get(g,W,H,x-1,y-2)||get(g,W,H,x-1,y)) out[y][x]='K';
  }
  return out;
}

function makeTree(seed,tone){
  var W=26,H=30,g=gridBlank(W,H),r=mulberry(seed),cx=13;
  /* trunk */
  for(var y=17;y<29;y++){
    var tw=y>26?3:2;
    for(var x=cx-tw;x<=cx+tw;x++) put(g,W,H,x,y,(x===cx+tw)?'t':'T');
  }
  put(g,W,H,cx-3,25,'t'); put(g,W,H,cx+4,25,'t');
  /* canopy: rows of a bumpy ellipse, then leaf texture */
  for(var yy=1;yy<18;yy++){
    var f=yy/18, half=11.5*Math.sqrt(Math.max(0,1-Math.pow((f-0.55)/0.55,2)));
    half*=0.92+0.16*r();
    for(var x2=cx-half;x2<=cx+half;x2++){
      var q=r(), col='G';
      if(q<0.14) col='g'; else if(q>0.86) col='L';
      put(g,W,H,x2,yy,col);
    }
  }
  /* a lit cap and a shaded underside */
  for(var i=0;i<26;i++){
    var ax=cx-8+r()*16, ay=2+r()*7;
    put(g,W,H,ax,ay,'L');
  }
  for(var j=0;j<22;j++){ put(g,W,H,cx-9+r()*18,12+r()*5,'g'); }
  return outline(g,W,H);
}

function makeConifer(seed,tone){
  var W=24,H=32,g=gridBlank(W,H),r=mulberry(seed),cx=12;
  for(var y=26;y<31;y++) for(var x=cx-1;x<=cx+1;x++) put(g,W,H,x,y,(x===cx+1)?'t':'T');
  for(var yy=0;yy<27;yy++){
    var tier=Math.floor(yy/4), base=2+yy*0.52, half=Math.min(11,base*(0.62+0.38*((yy%4)/3)));
    half=Math.max(0.6,half*(0.9+0.2*r()));
    for(var x2=cx-half;x2<=cx+half;x2++){
      var q=r(), col=(yy%4===3)?'g':'G';
      if(q>0.88) col='L'; else if(q<0.12) col='g';
      put(g,W,H,x2,yy,col);
    }
  }
  return outline(g,W,H);
}

function makeRose(seed,tone){
  var W=15,H=24,g=gridBlank(W,H),r=mulberry(seed),cx=7;
  for(var y=11;y<23;y++) put(g,W,H,cx,y,'S');
  put(g,W,H,cx-1,16,'s'); put(g,W,H,cx+1,18,'s');
  /* two leaves */
  for(var i=0;i<4;i++){ put(g,W,H,cx-2-i,15+Math.round(i*0.4),'S'); put(g,W,H,cx-2-i,16+Math.round(i*0.4),'s'); }
  for(var i2=0;i2<4;i2++){ put(g,W,H,cx+2+i2,17+Math.round(i2*0.3),'S'); put(g,W,H,cx+2+i2,18+Math.round(i2*0.3),'s'); }
  /* bloom: rings of petals */
  var rings=[[5.2,'D'],[4.0,'R'],[2.6,'r']];
  for(var k=0;k<rings.length;k++){
    var rad=rings[k][0], col=rings[k][1];
    for(var a=0;a<Math.PI*2;a+=0.12){
      put(g,W,H,cx+Math.cos(a)*rad,5.4+Math.sin(a)*rad*0.92,col);
    }
  }
  put(g,W,H,cx,5,'D'); put(g,W,H,cx-1,5,'D'); put(g,W,H,cx+1,6,'D');
  put(g,W,H,cx,4,'r');
  return outline(g,W,H);
}

function makeTulip(seed,tone){
  var W=15,H=26,g=gridBlank(W,H),r=mulberry(seed),cx=7;
  for(var y=11;y<24;y++) put(g,W,H,cx,y,'S');
  /* the cup: wider at the top, tapering to the stem, with two points */
  for(var yy=1;yy<12;yy++){
    var half=4.6-yy*0.28;
    for(var x2=cx-half;x2<=cx+half;x2++){
      var col=(x2<cx-1)?'p':(x2>cx+1?'P':'P');
      if(yy>8) col=(x2>cx)?'p':'P';
      put(g,W,H,x2,yy,col);
    }
  }
  put(g,W,H,cx-4,0,'P'); put(g,W,H,cx-3,0,'p'); put(g,W,H,cx+3,0,'p'); put(g,W,H,cx+4,0,'P');
  put(g,W,H,cx-4,1,'p'); put(g,W,H,cx+4,1,'p');
  /* two long leaves sweeping out from the stem */
  for(var i=0;i<8;i++){ put(g,W,H,cx-1-i,15+i*0.6,'S'); put(g,W,H,cx-1-i,16+i*0.6,'s'); }
  for(var j=0;j<8;j++){ put(g,W,H,cx+1+j,14+j*0.6,'S'); put(g,W,H,cx+1+j,15+j*0.6,'s'); }
  return outline(g,W,H);
}

var SPR={ tree:makeTree(7,0), conifer:makeConifer(11,0), rose:makeRose(23,0), tulip:makeTulip(31,0) };
SPR.tree.w=SPR.tree[0].length; SPR.tree.h=SPR.tree.length;
SPR.conifer.w=SPR.conifer[0].length; SPR.conifer.h=SPR.conifer.length;
SPR.rose.w=SPR.rose[0].length; SPR.rose.h=SPR.rose.length;
SPR.tulip.w=SPR.tulip[0].length; SPR.tulip.h=SPR.tulip.length;
/* flower colours: 0 deep red, 1 white, 2 pink */
var TONE={ rose:{1:{R:'W',r:'w',D:'d'}}, tulip:{1:{P:'W',p:'w'},2:{P:'R',p:'r'}} };

var spriteCache={};
function plantSpriteFor(name,tone){
  var key=name+'|'+(tone||0);
  if(spriteCache[key]) return spriteCache[key];
  var rows=SPR[name], k=6, map=(TONE[name]&&TONE[name][tone])||null;
  var W2=rows.w, H2=rows.h;
  var c=document.createElement('canvas');
  c.width=W2*k; c.height=H2*k;
  var g2=c.getContext('2d'); g2.imageSmoothingEnabled=false;
  for(var y=0;y<H2;y++){
    for(var x=0;x<W2;x++){
      var ch=rows[y][x];
      if(!ch||ch===' ') continue;
      if(map&&map[ch]) ch=map[ch];
      g2.fillStyle=PAL[ch]||'#fff';
      g2.fillRect(x*k,y*k,k,k);
    }
  }
  spriteCache[key]=c; return c;
}
function spriteName(p){
  if(p.kind===0) return (p.shape%2)?'conifer':'tree';
  return (p.shape%2)?'tulip':'rose';
}
function plantSprite(p,t){
  var img=plantSpriteFor(spriteName(p), p.tone||0);
  var hh=p.hgt, ww=hh*(img.width/img.height);
  var sway=Math.sin(t*0.0007+p.ph)*1.1*(p.s||1);
  cvs.imageSmoothingEnabled=false;
  cvs.globalAlpha=0.97;
  cvs.drawImage(img, p.x-ww/2+sway, p.y-hh, ww, hh);
  cvs.globalAlpha=1;
  cvs.imageSmoothingEnabled=true;
  /* a soft shadow at the base, so the sprite sits on the ground line */
  var sh=cvs.createRadialGradient(p.x,p.y,0,p.x,p.y,Math.max(8,ww*0.55));
  sh.addColorStop(0,'rgba(0,0,0,.42)'); sh.addColorStop(1,'rgba(0,0,0,0)');
  cvs.fillStyle=sh; cvs.beginPath(); cvs.arc(p.x,p.y,Math.max(8,ww*0.55),0,6.28318); cvs.fill();
}

function plant(p,t){
  var x=p.x,y=p.y,hh=p.hgt*0.66,s=p.s;      /* the whole ground band sits smaller */
  var near=0;   /* a tree never lights up because a cursor is near it */
  var lit=0.16+2.1*near;
  var A=Math.min(1,0.40+0.60*lit);
  var A2=Math.min(1,A*1.18);
  var G=Math.min(1,0.10+1.35*near);
  if(near>0.02){
    var pool=cvs.createRadialGradient(x,y,0,x,y,(30+near*LIGHT.glow*0.85)*s);
    pool.addColorStop(0,'rgba(198,226,255,'+(0.10*near*LIGHT.pool)+')');
    pool.addColorStop(1,'rgba(150,190,240,0)');
    cvs.fillStyle=pool; cvs.beginPath(); cvs.arc(x,y,(30+near*LIGHT.glow*0.85)*s,0,6.28318); cvs.fill();
  }
  var sway=Math.sin(t*0.0007+p.ph)*1.9*s;

  if(p.kind===0){
    /* conifer: a full-height trunk with bare lower branches, carrying four tiers */
    var th=hh*1.04;
    taper(x,y,th,Math.max(3.2,5.0*s),Math.max(1.4,1.9*s),sway,C.trunk,C.trunkLit,A2);
    cvs.globalAlpha=A2*0.9; cvs.strokeStyle=C.trunk; cvs.lineCap='round';
    for(var bi=0;bi<2;bi++){
      var by2=y-th*(0.11+bi*0.14), bl=(11-bi*3)*s;
      cvs.lineWidth=Math.max(1,1.5*s);
      cvs.beginPath(); cvs.moveTo(x+sway*0.4,by2); cvs.quadraticCurveTo(x-bl*0.55,by2-bl*0.12,x-bl,by2-bl*0.34); cvs.stroke();
      cvs.beginPath(); cvs.moveTo(x+sway*0.4,by2); cvs.quadraticCurveTo(x+bl*0.55,by2-bl*0.10,x+bl*0.92,by2-bl*0.30); cvs.stroke();
    }
    cvs.globalAlpha=1;
    var GT=[['#2F5E48','#3E7A5C','#4E9A73'],['#274E3C','#3D7F5F','#4C9470'],['#2C5944','#448A67','#59A67E']][p.tint||0];
    var R=Math.max(10,hh*0.33)*s, tiers=5;
    for(var ti=0;ti<tiers;ti++){
      var f=ti/(tiers-1);
      var sy=y-th*(0.30+0.55*f);
      var wob=0.90+0.20*h('tw'+ti+Math.round(p.x));
      var hw=R*(1.0-0.60*f)*wob, tH=hh*0.34*(1.0-0.34*f)*(0.92+0.16*h('th'+ti+Math.round(p.x)));
      var tone=f<0.30?GT[0]:(f<0.66?GT[1]:GT[2]);
      tier(x+sway*(0.3+0.3*f),sy,hw,tH,0,tone,A2,A2*0.42);
    }
    if(G>0.12){
      cvs.globalAlpha=0.30*G; cvs.fillStyle='#A8DCC2';
      cvs.beginPath(); cvs.arc(x+sway*0.55,y-th*0.86,R*0.46,0,6.28318); cvs.fill(); cvs.globalAlpha=1;
    }
  } else if(p.kind===1){
    /* flower: the same taper as a stem, the same blades as leaves, the bloom is a
       rosette of the same blades in two rings around a rounded centre */
    var stemH=hh*0.86, sw2=Math.max(1.6,2.4*s);
    taper(x,y,stemH,sw2,sw2*0.52,sway,C.stem,C.leafLit,A2);
    tier(x+sway*0.45,y-stemH*0.50,stemH*0.105,stemH*0.30,-1.02,C.leaf,A*0.95,0);
    tier(x+sway*0.45,y-stemH*0.66,stemH*0.095,stemH*0.26,1.12,C.leafLit,A*0.9,0);
    cvs.globalAlpha=A*0.30; cvs.strokeStyle=C.leafLit; cvs.lineWidth=Math.max(0.6,0.7*s); cvs.lineCap='round';
    cvs.beginPath(); cvs.moveTo(x+sway*0.45,y-stemH*0.50);
    cvs.lineTo(x+sway*0.45-Math.cos(1.02)*stemH*0.26,y-stemH*0.50+Math.sin(1.02)*stemH*0.26); cvs.stroke();
    cvs.beginPath(); cvs.moveTo(x+sway*0.45,y-stemH*0.66);
    cvs.lineTo(x+sway*0.45+Math.cos(1.12)*stemH*0.22,y-stemH*0.66-Math.sin(1.12)*stemH*0.22); cvs.stroke();
    cvs.globalAlpha=1;
    var isW=p.tone===1;
    var bDark=isW?C.whiteDark:C.redDark, bMid=isW?C.white:C.red, bLit=isW?C.whiteLit:C.redLit;
    var bx=x+sway, by=y-stemH, pr=Math.max(2.9,hh*0.215), RP=1.5708;
    for(var q1=0;q1<6;q1++){
      var v1=0.90+0.20*h('p1'+q1+Math.round(p.x));
      tier(bx,by,pr*0.60*v1,pr*1.18*v1,q1/6*6.28318+0.62+RP,bDark,A*0.96,0);
    }
    for(var q2=0;q2<6;q2++){
      var v2=0.90+0.20*h('p2'+q2+Math.round(p.x));
      tier(bx,by,pr*0.46*v2,pr*0.96*v2,q2/6*6.28318+0.62+0.52+RP,bMid,A*0.98,0);
    }
    for(var q3=0;q3<6;q3++){
      var v3=0.85+0.25*h('p3'+q3+Math.round(p.x));
      tier(bx,by,pr*0.23*v3,pr*0.64*v3,q3/6*6.28318+0.62+0.52+RP,bLit,A*0.22,0);
    }
    box(bx-pr*0.52,by-pr*0.52,pr*1.04,pr*1.04,pr*0.52,C.centre,A);
    cvs.globalAlpha=A*0.95; cvs.fillStyle=C.stamen;
    for(var st2=0;st2<6;st2++){
      var sa=st2/6*6.28318+0.4;
      cvs.beginPath(); cvs.arc(bx+Math.cos(sa)*pr*0.28,by+Math.sin(sa)*pr*0.28,pr*0.10,0,6.28318); cvs.fill();
    }
    cvs.globalAlpha=1;
    if(G>0.12){
      cvs.globalAlpha=0.22*G; cvs.fillStyle=bLit;
      cvs.beginPath(); cvs.arc(bx,by,pr*1.25,0,6.28318); cvs.fill(); cvs.globalAlpha=1;
    }
  } else {
    for(var b=0;b<3;b++){
      var bx3=x+(b-1)*3.6*s, bh3=hh*(0.30+0.24*h('g'+b+p.x));
      tier(bx3,y,bh3*0.14,bh3,-0.26+(b-1)*0.24,C.leafDeep,A*0.85,0);
    }
  }
  var rg=cvs.createRadialGradient(x,y,0,x,y,24*s);
  rg.addColorStop(0,'rgba(190,214,232,'+(0.10*lit).toFixed(3)+')'); rg.addColorStop(1,'rgba(190,214,232,0)');
  cvs.fillStyle=rg; cvs.beginPath(); cvs.arc(x,y,24*s,0,6.28318); cvs.fill();
}


/* the planting, block built: square chunks on a grid, stepped silhouettes,
   no curves anywhere. same palette, same cursor response as the rest. */
function snapD(v){ return Math.round(v*DPR)/DPR; }
function blk(px,py,w,h,u,color,alpha){
  if(w<=0||h<=0) return;
  cvs.globalAlpha=alpha; cvs.fillStyle=color;
  cvs.fillRect(snapD(Math.round(px/u)*u), snapD(Math.round(py/u)*u), Math.max(u,Math.round(w/u)*u), Math.max(u,Math.round(h/u)*u));
  cvs.globalAlpha=1;
}

function blockPlant(p,t){
  var s=p.s, u=Math.max(3,Math.round(4*s));
  var x=Math.round(p.x/u)*u, y=Math.round(p.y/u)*u;
  var H=Math.max(u*4, Math.round(p.hgt/u)*u);
  var near=0;   /* a tree never lights up because a cursor is near it */
  var lit=0.16+2.1*near;
  var A=Math.min(1,0.42+0.58*lit);
  if(near>0.02){
    var pool=cvs.createRadialGradient(x,y,0,x,y,(30+near*LIGHT.glow*0.85)*s);
    pool.addColorStop(0,'rgba(198,226,255,'+(0.10*near*LIGHT.pool)+')');
    pool.addColorStop(1,'rgba(150,190,240,0)');
    cvs.fillStyle=pool; cvs.beginPath(); cvs.arc(x,y,(30+near*LIGHT.glow*0.85)*s,0,6.28318); cvs.fill();
  }
  var GT=[['#2F5E48','#3E7A5C','#4E9A73'],['#274E3C','#3D7F5F','#4C9470'],['#2C5944','#448A67','#59A67E']][p.tint||0];

  if(p.kind===0 && (p.shape||0)===1){
    /* a round tree: short trunk, a domed block canopy */
    var Hr=Math.max(u*4,Math.round((H*0.85)/u)*u);
    var trR=Math.round(Hr*0.34/u)*u;
    blk(x-u/2,y-trR,u,trR,u,C.trunk,A);
    blk(x-u/2,y-trR,u,trR*0.5,u,C.trunkLit,A*0.45);
    var profR=[0.58,0.86,1.0,1.0,0.84,0.52], cwR=Math.round(Hr*0.60/u)*u, stepR=Math.max(u,Math.round(Hr*0.105/u)*u);
    for(var q4=0;q4<profR.length;q4++){
      var w4=Math.max(u,Math.round(cwR*profR[q4]/u)*u);
      var y4=y-trR-q4*stepR;
      var t4=q4<2?GT[0]:(q4<4?GT[1]:GT[2]);
      blk(x-w4/2,y4-u,w4,u,u,t4,A);
      blk(x-w4/2,y4-2*u,w4,u,u,t4,A*0.9);
      if(q4>0&&q4<4){ blk(x-w4/2-u*2,y4-u,u,u,u,t4,A*0.8); blk(x+w4/2+u,y4-u,u,u,u,t4,A*0.8); }
    }
  } else if(p.kind===0 && (p.shape||0)===2){
    /* a spire: narrow, tall, stepped tiers */
    var Hs=Math.max(u*5,Math.round((H*1.0)/u)*u);
    var trS=Math.round(Hs*0.28/u)*u;
    blk(x-u/2,y-trS,u,trS,u,C.trunk,A);
    var bwS=Math.round(Hs*0.24/u)*u;
    for(var q5=0;q5<7;q5++){
      var w5=Math.max(u,Math.round(bwS*(1-q5*0.11)/u)*u);
      var y5=y-trS-q5*Math.max(u,Math.round(Hs*0.09/u)*u);
      blk(x-w5/2,y5-u,w5,u,u,q5<3?GT[0]:(q5<5?GT[1]:GT[2]),A);
    }
  } else if(p.kind===0){
    /* a conifer: a one-block trunk, then a stepped canopy, widest at the foot */
    var Hc=Math.max(u*4,Math.round((H*0.85)/u)*u);
    var th=Math.round(Hc*0.46/u)*u;
    blk(x-u/2,y-th,u,th,u,C.trunk,A);
    blk(x-u/2,y-th,u,th*0.5,u,C.trunkLit,A*0.45);
    var rows=4, baseW=Math.round(Hc*0.46/u)*u;
    for(var r=0;r<rows;r++){
      var w=Math.round(baseW*(1-r*0.20)/u)*u;
      var ry=y-th-r*Math.round(Hc*0.115/u)*u;
      var tone=r===0?GT[0]:(r<3?GT[1]:GT[2]);
      blk(x-w/2,ry-u,w,u,u,tone,A);
      blk(x-w/2-u,ry-u,u,u,u,tone,A*0.8);
      blk(x+w/2,ry-u,u,u,u,tone,A*0.8);
      if(r<rows-1) blk(x-w/2+u,ry-2*u,w-2*u,u,u,tone,A*0.92);
    }
    blk(x-u/2,y-th-rows*Math.round(Hc*0.115/u)*u-u,u,u,u,GT[2],A*0.9);
  } else if(p.kind===1 && (p.shape||0)===1){
    /* a daisy: a ring of petals round a lit centre, on a thin stem */
    var Hd=Math.max(u*4,Math.round((H*0.85)/u)*u), stD=Math.round(Hd*0.62/u)*u;
    blk(x-u/2,y-stD,u,stD,u,C.stem,A);
    var cxD=Math.round(x/u)*u, cyD=y-stD-u*2;
    for(var pd=0;pd<6;pd++){
      var ad=pd/6*6.28318-Math.PI/2;
      blk(cxD+Math.cos(ad)*u*1.7-u/2, cyD+Math.sin(ad)*u*1.7-u/2, u,u,u, pd%2?C.redLit:C.red, A*0.95);
    }
    blk(cxD-u/2,cyD-u/2,u,u,u,C.centre,A);
  } else if(p.kind===1 && (p.shape||0)===2){
    /* a tulip: a cup of narrowing rows on a stem, two leaves at the foot */
    var Ht2=Math.max(u*4,Math.round((H*0.85)/u)*u), stT=Math.round(Ht2*0.58/u)*u;
    blk(x-u/2,y-stT,u,stT,u,C.stem,A);
    blk(x-u*2,y-Math.round(stT*0.45/u)*u,u,u,u,C.leaf,A*0.9);
    blk(x+u,y-Math.round(stT*0.60/u)*u,u,u,u,C.leafLit,A*0.85);
    var topT=y-stT-u;
    blk(x-u*2,topT-u*3,u*5,u,u,C.red,A);
    blk(x-u*1.5,topT-u*4,u*4,u,u,C.red,A);
    blk(x-u,topT-u*5,u*3,u,u,C.redLit,A);
    blk(x-u,topT-u*6,u,u,u,C.redLit,A*0.9);
    blk(x+u,topT-u*6,u,u,u,C.red,A*0.9);
  } else if(p.kind===1){
    /* a rose: a bloom built from stacked block rows, the way the rose emoji
       reads. Dark at the rim and the base, lit across the top, one deep fold
       down the middle, and a thin stem about one and a half times the bloom. */
    /* a rose: a compact domed bloom, about as tall as it is wide, on a thin
       stem one and a half times the bloom, with two small angled leaf blades
       and nothing thick at the base. */
    var Hf=Math.max(u*4,Math.round((H*0.85)/u)*u);
    var n=Math.max(7,Math.round((Hf*0.26)/u)), maxHW=Math.max(2,Math.round(n*0.4375));
    var bh=n*u, sh=Math.round((bh*1.5)/u)*u;
    blk(x-u/2,y-sh,u,sh,u,C.stem,A);
    var l1=y-Math.round(sh*0.50/u)*u, l2=y-Math.round(sh*0.68/u)*u;
    blk(x-u*1.5,l1,u,u,u,C.leaf,A*0.92);  blk(x-u*2.5,l1-u,u,u,u,C.leaf,A*0.92);
    blk(x+u*0.5,l2,u,u,u,C.leafLit,A*0.88); blk(x+u*1.5,l2-u,u,u,u,C.leafLit,A*0.88);
    var isW=p.tone===1;
    var bDk=isW?'#A79C8C':C.redDark,
        bMd=isW?'#CFC8BB':C.red,
        bLt=isW?'#D8D2C6':C.redLit,
        bHi=isW?'#D8D2C6':'#E24B58',
        bFd=isW?'#8A7E6E':C.centre;
    var PA=Math.min(1,A*(isW?1.5:1.3));
    var prof=[[0,0.30],[0.10,0.55],[0.22,0.85],[0.35,1.00],[0.55,1.00],[0.70,0.80],[0.85,0.60],[1,0.40]];
    function hwAt(f){
      for(var k=1;k<prof.length;k++){
        if(f<=prof[k][0]){
          var f0=prof[k-1][0],f1=prof[k][0],v0=prof[k-1][1],v1=prof[k][1];
          var tt=(f-f0)/Math.max(0.0001,f1-f0);
          return Math.max(1,Math.round(maxHW*(v0+(v1-v0)*tt)));
        }
      }
      return Math.max(1,Math.round(maxHW*0.4));
    }
    var rtop=y-sh-bh, cx=x-u/2, fold=Math.max(1,Math.round(maxHW*0.34));
    for(var r=0;r<n;r++){
      var f=n>1?r/(n-1):0, hw=hwAt(f);
      for(var i=-hw;i<=hw;i++){
        var tone;
        if(f>=0.80) tone=bDk;
        else if(Math.abs(i)===hw) tone=bDk;
        else if(i===fold) tone=bFd;
        else if(f<0.30) tone=(i<fold?bLt:bMd);
        else tone=bMd;
        blk(cx+i*u,rtop+r*u,u,u,u,tone,PA);
      }
    }
    if(n>4) blk(cx-fold*u,rtop+u,u,u,u,bHi,PA);
  } else {
    /* the tuft: the smallest form on the ground, three block blades.
       variant 3 draws every plant through blockPlant, and this branch was
       missing, so a note that hashed to kind 2 drew nothing at all. */
    var Ht=Math.max(u*5,Math.round((H*0.60)/u)*u);
    for(var b3=0;b3<3;b3++){
      var bh3=Math.round(Ht*(0.62+0.38*h('g'+b3+p.x))/u)*u;
      var bx3=Math.round(x/u)*u+(b3-1)*u*2;
      blk(bx3-u/2,y-bh3,u,bh3,u,b3===1?C.leafDeep:C.leafDeepest,A);
    }
  }
}

/* one brown bear, drawn with the same curve language as the planting:
   soft quadratic sides, one lit edge, no hard corners. It walks the ground band. */
function animal(a,t,groundY,scale){
  var s=scale*0.95, ph=t*0.004*a.sp+a.ph;
  var step=Math.sin(ph)*1.8*s, step2=Math.sin(ph+3.14)*1.8*s;
  var x=a.x,y=groundY,dir=a.dir,A=0.95;
  cvs.save(); cvs.translate(x,y); cvs.scale(dir*s,s);

  /* legs: tapered strokes with round caps */
  function leg(lx,off,alpha){
    cvs.globalAlpha=A*alpha; cvs.strokeStyle=C.bear; cvs.lineWidth=3.9; cvs.lineCap='round';
    cvs.beginPath(); cvs.moveTo(lx,-9.4);
    cvs.quadraticCurveTo(lx+off*0.6,-5.2,lx+off,-0.8); cvs.stroke();
    cvs.globalAlpha=1;
  }
  leg(-10.6,step,0.70); leg(-5.6,step2,0.70); leg(6.4,step2,0.95); leg(10.4,step,0.95);

  /* body: round rump, a hump over the shoulder, a deep chest */
  cvs.beginPath();
  cvs.moveTo(-13.6,-8.5);
  cvs.bezierCurveTo(-16.4,-12.5,-15.8,-19.4,-9.4,-20.6);
  cvs.bezierCurveTo(-4.4,-21.6,-0.6,-24.6,4.6,-23.8);
  cvs.bezierCurveTo(8.6,-23.2,10.4,-21.0,11.0,-18.4);
  cvs.bezierCurveTo(11.6,-15.6,11.2,-12.6,10.4,-10.8);
  cvs.bezierCurveTo(7.6,-8.2,2.0,-7.6,-3.6,-7.8);
  cvs.bezierCurveTo(-8.6,-8.0,-11.8,-7.6,-13.6,-8.5);
  cvs.closePath();
  cvs.globalAlpha=A; cvs.fillStyle=C.bear; cvs.fill(); cvs.globalAlpha=1;

  /* the lit edge along the back, the same light the tiers carry */
  cvs.globalAlpha=A*0.32; cvs.strokeStyle=C.bearLit; cvs.lineWidth=1.3; cvs.lineCap='round';
  cvs.beginPath(); cvs.moveTo(-11.5,-17.6);
  cvs.bezierCurveTo(-6.5,-19.6,-1.4,-22.6,4.6,-22.2);
  cvs.stroke(); cvs.globalAlpha=1;

  /* head, carried low and forward */
  cvs.beginPath();
  cvs.moveTo(9.6,-20.4);
  cvs.bezierCurveTo(12.6,-22.8,17.2,-22.4,18.6,-19.2);
  cvs.bezierCurveTo(19.8,-16.4,18.0,-13.4,15.0,-12.9);
  cvs.bezierCurveTo(12.2,-12.4,9.9,-14.0,9.3,-16.4);
  cvs.bezierCurveTo(8.9,-18.0,9.0,-19.2,9.6,-20.4);
  cvs.closePath();
  cvs.globalAlpha=A; cvs.fillStyle=C.bear; cvs.fill(); cvs.globalAlpha=1;

  /* ears */
  cvs.globalAlpha=A; cvs.fillStyle=C.bear;
  cvs.beginPath(); cvs.arc(11.2,-23.0,2.9,0,6.28318); cvs.fill();
  cvs.beginPath(); cvs.arc(15.6,-22.6,2.5,0,6.28318); cvs.fill();
  cvs.globalAlpha=A*0.45; cvs.fillStyle=C.bearLit;
  cvs.beginPath(); cvs.arc(11.2,-23.2,1.2,0,6.28318); cvs.fill();
  cvs.beginPath(); cvs.arc(15.6,-22.8,1.0,0,6.28318); cvs.fill();

  /* muzzle, nose, eye */
  cvs.globalAlpha=A; cvs.fillStyle=C.muzzle;
  cvs.beginPath(); cvs.ellipse(18.6,-15.9,4.1,3.0,0,0,6.28318); cvs.fill();
  cvs.fillStyle='#241811';
  cvs.beginPath(); cvs.ellipse(21.0,-16.4,1.6,1.25,0,0,6.28318); cvs.fill();
  cvs.beginPath(); cvs.arc(14.7,-19.4,1.15,0,6.28318); cvs.fill();
  cvs.globalAlpha=A*0.8; cvs.fillStyle='rgba(255,214,150,.9)';
  cvs.beginPath(); cvs.arc(15.1,-19.8,0.55,0,6.28318); cvs.fill();

  /* tail */
  cvs.globalAlpha=A*0.9; cvs.fillStyle=C.bear;
  cvs.beginPath(); cvs.arc(-14.4,-12.4,2.1,0,6.28318); cvs.fill();
  cvs.globalAlpha=1;
  cvs.restore();

  var sg=cvs.createRadialGradient(x,y-2,0,x,y-2,28*s);
  sg.addColorStop(0,'rgba(160,190,220,.08)'); sg.addColorStop(1,'rgba(160,190,220,0)');
  cvs.fillStyle=sg; cvs.beginPath(); cvs.arc(x,y-2,28*s,0,6.28318); cvs.fill();
}


/* one soft sprite per colour, built once: a radial gradient per mote per frame
   was the most expensive thing on the page */
var SPRI={};
function spriteFor(c){
  if(SPRI[c]) return SPRI[c];
  var s=document.createElement('canvas'); s.width=s.height=64;
  var x2=s.getContext('2d'), gr=x2.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,'rgba('+c+',1)');
  gr.addColorStop(0.45,'rgba('+c+',0.35)');
  gr.addColorStop(1,'rgba('+c+',0)');
  x2.fillStyle=gr; x2.fillRect(0,0,64,64);
  SPRI[c]=s; return s;
}

function draw(t){
  var B=bands();
  cvs.clearRect(0,0,W,H);
  /* sky */
  /* the page keeps its own surface: the field only adds light */
  /* ground line */
  cvs.strokeStyle='rgba(150,182,214,.18)';
  cvs.lineWidth=1;
  cvs.beginPath();
  cvs.moveTo(0,B.groundY+0.5); cvs.lineTo(W,B.groundY+0.5); cvs.stroke();

  /* stars, additive */
  cvs.globalCompositeOperation='lighter';
  for(var si2=0;si2<spots.length;si2++){
    var sp3=spots[si2], pu=1;
    var gg=cvs.createRadialGradient(sp3.x,sp3.y,0,sp3.x,sp3.y,sp3.r);
    gg.addColorStop(0,'rgba('+sp3.c+','+(sp3.a*pu).toFixed(3)+')');
    gg.addColorStop(0.55,'rgba('+sp3.c+','+(sp3.a*pu*0.34).toFixed(3)+')');
    gg.addColorStop(1,'rgba('+sp3.c+',0)');
    cvs.fillStyle=gg; cvs.beginPath(); cvs.arc(sp3.x,sp3.y,sp3.r,0,6.28318); cvs.fill();
    for(var m2=0;m2<2;m2++){
      var ma=t*0.00012+sp3.ph+m2*2.4, mr=sp3.r*0.42;
      cvs.fillStyle='rgba('+sp3.c+','+(0.30*pu).toFixed(3)+')';
      cvs.beginPath(); cvs.arc(sp3.x+Math.cos(ma)*mr,sp3.y+Math.sin(ma*1.3)*mr*0.6,1.4,0,6.28318); cvs.fill();
    }
  }
  for(var du=0;du<dust.length;du++){
    var d0=dust[du], tw0=1;
    if(d0.soft){
      /* no chromatic fringe in the field: on a soft mass it reads as colour, and
         the sky is black and white only */
      var sp0=spriteFor(d0.c), R0=d0.r*4.2;
      cvs.globalAlpha=Math.min(1,d0.a*tw0);
      cvs.drawImage(sp0,d0.x-R0,d0.y-R0,R0*2,R0*2);
      cvs.globalAlpha=1;
    } else if(d0.ch){
      /* a few points carry the chromatic split: a hair of red left, cyan right */
      var off1=Math.max(0.6,d0.r*0.7);
      cvs.fillStyle='rgba(255,64,72,'+(d0.a*tw0*0.55).toFixed(3)+')';
      cvs.beginPath(); cvs.arc(d0.x-off1,d0.y,d0.r,0,6.28318); cvs.fill();
      cvs.fillStyle='rgba(64,190,255,'+(d0.a*tw0*0.55).toFixed(3)+')';
      cvs.beginPath(); cvs.arc(d0.x+off1,d0.y,d0.r,0,6.28318); cvs.fill();
      cvs.fillStyle='rgba('+d0.c+','+(d0.a*tw0).toFixed(3)+')';
      cvs.beginPath(); cvs.arc(d0.x,d0.y,d0.r,0,6.28318); cvs.fill();
    } else {
      cvs.fillStyle='rgba('+d0.c+','+(d0.a*tw0).toFixed(3)+')';
      cvs.beginPath(); cvs.arc(d0.x,d0.y,d0.r,0,6.28318); cvs.fill();
    }
  }
  for(var i=0;i<stars.length;i++){
    var st=stars[i], tw=0.72+0.28*Math.sin(t*0.0016+st.ph), r=st.r*(i===sel?1.9:1), HR=r*LIGHT.halo;
    /* a note that has just been planted: the star waits for the plant, then lifts
       off the plant and settles in its own place in the sky */
    if(GROW.id&&st.e&&st.e.id===GROW.id){
      var el4=t-GROW.t0;
      if(el4<GROW.GROW) continue;
      var lf=Math.min(1,(el4-GROW.GROW)/GROW.LIFT), e4=1-Math.pow(1-lf,3);
      var pl4=plants[st.pi], ox4=pl4?pl4.x:st.x, oy4=pl4?pl4.y-pl4.hgt:st.y;
      if(st._x==null){ st._x=st.x; st._y=st.y; }
      st.x=ox4+(st._x-ox4)*e4; st.y=oy4+(st._y-oy4)*e4;
      r*=(0.55+0.45*e4);
      if(lf>=1){ GROW.id=null; st.x=st._x; st.y=st._y; }
    }
    if(SKY.glow){
      var halo=cvs.createRadialGradient(st.x,st.y,0,st.x,st.y,HR*1.6);
      halo.addColorStop(0,'rgba(214,236,255,'+(0.42*tw)+')');
      halo.addColorStop(0.22,'rgba(170,206,246,'+(0.13*tw)+')');
      halo.addColorStop(1,'rgba(120,160,210,0)');
      cvs.fillStyle=halo; cvs.beginPath(); cvs.arc(st.x,st.y,HR*1.6,0,6.28318); cvs.fill();
      var sp=cvs.createRadialGradient(st.x,st.y,0,st.x,st.y,HR*5.2);
      sp.addColorStop(0,'rgba(190,220,255,'+(0.05*LIGHT.spill*tw)+')');
      sp.addColorStop(1,'rgba(120,160,210,0)');
      cvs.fillStyle=sp; cvs.beginPath(); cvs.arc(st.x,st.y,HR*5.2,0,6.28318); cvs.fill();
    }
    if(SKY.points){
      var ncore=Math.max(0.9,r*0.62), ng=cvs.createRadialGradient(st.x,st.y,0,st.x,st.y,ncore*3.0);
      var tc2=st.tint||[232,244,255];
      ng.addColorStop(0,'rgba('+tc2[0]+','+tc2[1]+','+tc2[2]+','+(0.78*tw)+')');
      ng.addColorStop(0.35,'rgba('+tc2[0]+','+tc2[1]+','+tc2[2]+','+(0.22*tw)+')');
      ng.addColorStop(1,'rgba(190,215,255,0)');
      cvs.fillStyle=ng; cvs.beginPath(); cvs.arc(st.x,st.y,ncore*3.0,0,6.28318); cvs.fill();
      /* a note reads as a star: five points, not a dot, in the note's own colour */
      var tc=st.tint||[244,250,255];
      cvs.fillStyle='rgba('+tc[0]+','+tc[1]+','+tc[2]+','+(0.92*tw)+')';
      starPoly(cvs,st.x,st.y,ncore*2.0,ncore*0.72,t*0.00025+st.ph,st.pts||5);
      cvs.fill();
    }
  }
  /* beams from plant to star */
  for(var j=0;j<stars.length;j++){
    var s2=stars[j], bpi=(s2.pi!=null?s2.pi:j), p=plants[bpi]; if(!p) continue;
    if(j!==sel&&j!==hover) continue;   /* the line only lights when you touch the star */
    var topY=p.y-p.hgt;
    var bg2=cvs.createLinearGradient(p.x,topY,s2.x,s2.y);
    var on=(j===sel||j===hover);
    bg2.addColorStop(0,'rgba(150,196,240,'+(on?0.34:0.10)+')');
    bg2.addColorStop(1,'rgba(190,220,255,'+(on?0.42:0.13)+')');
    cvs.strokeStyle=bg2; cvs.lineWidth=on?1.1:0.7;
    cvs.beginPath(); cvs.moveTo(p.x,topY); cvs.lineTo(s2.x,s2.y); cvs.stroke();
  }
  /* the beam you asked for: from the plant you picked to its own star */
  if(focus&&focus.pi>=0&&focus.si>=0&&plants[focus.pi]&&stars[focus.si]){
    var fp=plants[focus.pi], fs=stars[focus.si], ftop=fp.y-fp.hgt;
    var fb=cvs.createLinearGradient(fp.x,ftop,fs.x,fs.y);
    var fc=fs.tint||[190,220,255];
    fb.addColorStop(0,'rgba('+fc[0]+','+fc[1]+','+fc[2]+',0.65)');
    fb.addColorStop(1,'rgba('+fc[0]+','+fc[1]+','+fc[2]+',0.95)');
    cvs.strokeStyle=fb; cvs.lineWidth=1.6;
    cvs.beginPath(); cvs.moveTo(fp.x,ftop); cvs.lineTo(fs.x,fs.y); cvs.stroke();
    cvs.fillStyle='rgba('+fc[0]+','+fc[1]+','+fc[2]+',0.95)';
    cvs.beginPath(); cvs.arc(fp.x,ftop,2.4,0,6.28318); cvs.fill();
  }
  cvs.globalCompositeOperation='source-over';

  /* ground cover, behind everything */
  /* grass along the bottom edge: single short blades, one at a time, with
     irregular bare gaps between them. Minecraft blocks, never in clumps. */
  var gu=4;
  for(var gx=gu*2; gx<W; gx+=gu*6){
    var hsh=Math.abs(((gx*7.13+13)|0))%100;
    if(hsh<24) continue;                        /* irregular bare gaps, no clumps */
    var rows=hsh>82?2:1;                        /* short: one block, sometimes two */
    var bx=Math.round(gx/gu)*gu;
    for(var r2=0;r2<rows;r2++){
      cvs.globalAlpha=r2===rows-1?0.34:0.24;
      cvs.fillStyle=r2===rows-1?C.leafDeep:C.leafDeepest;
      cvs.fillRect(bx, Math.round((B.groundY-r2*gu)/gu)*gu-gu, gu, gu);
    }
  }
  cvs.globalAlpha=1;

  /* animals behind the near plants, in front of the far ones */
  for(var a2=0;a2<animals.length;a2++){
    var an=animals[a2];
    if(V===3) animal(an,t,B.groundY,0.85);
    else animal(an,t,B.groundY+2,V===2?1.25:1.0);
  }
  /* plants, far to near */
  var order=plants.slice().sort(function(a,b){return (a.z||1)-(b.z||1);});
  for(var k2=0;k2<order.length;k2++){
    var pp=order[k2], _h=pp.hgt;
    if(GROW.id&&pp.e&&pp.e.id===GROW.id){
      var el3=t-GROW.t0;
      if(el3<0) continue;
      var g3=Math.min(1,el3/GROW.GROW); g3=1-Math.pow(1-g3,3);
      pp.hgt=Math.max(0.6,_h*g3);
    }
    plantSprite(pp,t);
    pp.hgt=_h;
  }
  bird(t,B);
}

/* the bird: it crosses from one tree top to the next, wings working */
var BIRD={i:0,t0:0,flying:true,FLY:3800,WAIT:5000};
var BIRD={state:'perch',t0:0,i:0,ang:0,x:0,y:0,dir:1,flap:0,last:0,from:null,dest:null,dur:3000,
  perchFor:4200,shape:0,
  NEAR_IN:180, NEAR_OUT:250, ORBIT_R:46, SPIN:1.55, FOLLOW:260,
  PERCH_MIN:3200, PERCH_MAX:5200, TRAVEL_MIN:2200, TRAVEL_MAX:4000};

function plantAnchor(p){
  return p.kind===0 ? {x:p.x, y:p.y-p.hgt*0.80} : {x:p.x, y:p.y-p.hgt*0.90};
}
function treesOnly(){ var o=[]; for(var i=0;i<plants.length;i++) if(plants[i].kind===0) o.push(plants[i]); return o; }
function nearestTreeToMouse(){
  if(!mouse.on||touchPointer) return null;
  var T=treesOnly(), best=null, bd=1e9;
  for(var i=0;i<T.length;i++){
    var a=plantAnchor(T[i]), d=Math.hypot(mouse.x-a.x,mouse.y-a.y);
    if(d<bd){ bd=d; best=T[i]; }
  }
  return best?{p:best,d:bd}:null;
}
function nextPerch(){
  var T=treesOnly(); if(!T.length) return {x:W*0.5,y:bands().skyTop+40};
  var i=Math.floor(Math.random()*T.length);
  if(T.length>1&&T[i]===BIRD.dest) i=(i+1)%T.length;
  BIRD.dest=T[i];
  return plantAnchor(T[i]);
}

/* the bird has five states.
   perch:      sits on a tree for 3.2-5.2s, then travels again;
   travel:     from one plant to the next, 2.2-4.0s, on an arc;
   toCursor:   the cursor came into the zone, so it flies from wherever it is to
               the cursor, 0.95-2.0s scaled by the distance, and lands in orbit;
   orbit:      circles the cursor at 46px radius, 1.55 rad/s, and stays with it
               while the cursor moves or rests inside the zone;
   fromCursor: the cursor left the zone, so it flies back to a tree, 1.5-2.2s,
               spiralling as it goes, and perches. */
function bird(t,B){
  if(!plants.length) return;
  var dt=Math.min(64,Math.max(0,t-(BIRD.last||t))); BIRD.last=t;
  if(!BIRD.x){ var a0=plantAnchor(plants[plants.length-1]); BIRD.x=a0.x; BIRD.y=a0.y; BIRD.dest=plants[plants.length-1]; }

  /* the bird's zone is the band its own trees occupy: from just above the
     tallest crown down to the ground, right across the garden. The top edge has
     a gap so the bird does not flicker when the cursor sits on the boundary. */
  var zTop=B.groundY-80;                      /* a fallback only; the trees set it */
  for(var zi=0;zi<plants.length;zi++){
    if(plants[zi].kind===0){ var ct=plants[zi].y-plants[zi].hgt; if(ct<zTop) zTop=ct; }
  }
  zTop-=60;                                   /* a little air above the tallest crown */
  var zBot=B.groundY+60;
  var inZone=mouse.on&&!touchPointer&&mouse.x>=0&&mouse.x<=W&&mouse.y>=zTop&&mouse.y<=zBot;
  var outZone=!mouse.on||touchPointer||mouse.x<0||mouse.x>W||mouse.y<zTop-90||mouse.y>zBot+90;

  /* the cursor comes into the zone: fly to it from wherever the bird is, its tree
     included, over a distance-scaled arc. It is a real flight, never a jump. */
  if(inZone&&BIRD.state!=='toCursor'&&BIRD.state!=='orbit'){
    BIRD.state='toCursor'; BIRD.t0=t; BIRD.from={x:BIRD.x,y:BIRD.y};
    /* the point the bird circles is its own: it starts where the cursor is and
       is then dragged along at the bird's speed, never the cursor's */
    BIRD.cx=mouse.x; BIRD.cy=mouse.y;
    BIRD.ang=Math.atan2(BIRD.y-mouse.y,BIRD.x-mouse.x);
    var d0=Math.hypot(mouse.x-BIRD.x,mouse.y-BIRD.y);
    BIRD.dur=Math.max(1200,Math.min(2200,700+d0*1.55));
  }
  /* the cursor leaves the zone: fly back to a tree, circling as it goes. */
  if(outZone&&(BIRD.state==='orbit'||BIRD.state==='toCursor')){
    BIRD.state='fromCursor'; BIRD.t0=t; BIRD.from={x:BIRD.x,y:BIRD.y};
    BIRD.dur=1500+Math.random()*700; BIRD.dest0=nextPerch(); BIRD.ang0=BIRD.ang||0; BIRD.cx=null; BIRD.cy=null;
  }

  if(BIRD.state==='orbit'){
    /* the centre chases the cursor at a capped speed: a cursor flung across the
       garden leaves the bird behind instead of carrying it along */
    if(BIRD.cx==null){ BIRD.cx=mouse.x; BIRD.cy=mouse.y; }
    var mdx=mouse.x-BIRD.cx, mdy=mouse.y-BIRD.cy, md=Math.hypot(mdx,mdy);
    if(md>0.5){
      var step=Math.min(md, BIRD.FOLLOW*dt/1000);
      BIRD.cx+=mdx/md*step; BIRD.cy+=mdy/md*step;
    }
    BIRD.ang+=dt*0.001*BIRD.SPIN;
    var r=BIRD.ORBIT_R*(0.86+0.14*Math.sin(t*0.0016));
    BIRD.x=BIRD.cx+Math.cos(BIRD.ang)*r;
    BIRD.y=BIRD.cy+Math.sin(BIRD.ang)*r*0.60-6;
    BIRD.dir=Math.cos(BIRD.ang)>=0?1:-1;
    BIRD.flap=Math.sin(t*0.013);
  } else if(BIRD.state==='toCursor'){
    var fT=Math.min(1,(t-BIRD.t0)/BIRD.dur);
    var eT=fT<0.5?2*fT*fT:1-Math.pow(-2*fT+2,2)/2;
    BIRD.ang+=dt*0.001*BIRD.SPIN*1.35;
    var rT=BIRD.ORBIT_R*(0.86+0.14*Math.sin(t*0.0016));
    var tx=(BIRD.cx==null?mouse.x:BIRD.cx)+Math.cos(BIRD.ang)*rT, ty=(BIRD.cy==null?mouse.y:BIRD.cy)+Math.sin(BIRD.ang)*rT*0.60-6;
    BIRD.x=BIRD.from.x+(tx-BIRD.from.x)*eT;
    BIRD.y=BIRD.from.y+(ty-BIRD.from.y)*eT-Math.sin(fT*Math.PI)*(28+Math.hypot(tx-BIRD.from.x,ty-BIRD.from.y)*0.10);
    BIRD.dir=(tx>=BIRD.x)?1:-1;
    BIRD.flap=Math.sin(t*0.012);
    if(fT>=1){ BIRD.state='orbit'; BIRD.t0=t; }
  } else if(BIRD.state==='fromCursor'){
    var fB=Math.min(1,(t-BIRD.t0)/BIRD.dur);
    var eB=fB<0.5?2*fB*fB:1-Math.pow(-2*fB+2,2)/2;
    var B0=BIRD.from, B1=BIRD.dest0||nextPerch();
    var ph=fB*Math.PI*2.4+(BIRD.ang0||0);
    BIRD.x=B0.x+(B1.x-B0.x)*eB+Math.cos(ph)*30*(1-fB);
    BIRD.y=B0.y+(B1.y-B0.y)*eB-Math.sin(fB*Math.PI)*(46+Math.abs(B1.x-B0.x)*0.05)+Math.sin(ph)*14*(1-fB);
    BIRD.dir=(B1.x>=B0.x)?1:-1;
    BIRD.flap=Math.sin(t*0.013);
    if(fB>=1){
      BIRD.state='perch'; BIRD.t0=t; BIRD.x=B1.x; BIRD.y=B1.y; BIRD.from=null; BIRD.dest0=null;
      BIRD.perchFor=BIRD.PERCH_MIN+Math.random()*(BIRD.PERCH_MAX-BIRD.PERCH_MIN);
      BIRD.shape=Math.floor(Math.random()*3);
    }
  } else if(BIRD.state==='travel'){
    if(!BIRD.from) BIRD.from={x:BIRD.x,y:BIRD.y};
    if(!BIRD.dest0) BIRD.dest0=nextPerch();
    var f=Math.min(1,(t-BIRD.t0)/BIRD.dur);
    var e=f<0.5?2*f*f:1-Math.pow(-2*f+2,2)/2;
    var A0=BIRD.from, A1=BIRD.dest0;
    BIRD.x=A0.x+(A1.x-A0.x)*e;
    BIRD.y=A0.y+(A1.y-A0.y)*e-Math.sin(f*Math.PI)*(30+Math.abs(A1.x-A0.x)*0.06);
    BIRD.dir=(A1.x>=A0.x)?1:-1;
    BIRD.flap=Math.sin(t*0.012);
    if(f>=1){
      BIRD.state='perch'; BIRD.t0=t; BIRD.x=A1.x; BIRD.y=A1.y; BIRD.from=null; BIRD.dest0=null;
      BIRD.perchFor=BIRD.PERCH_MIN+Math.random()*(BIRD.PERCH_MAX-BIRD.PERCH_MIN);
      BIRD.shape=Math.floor(Math.random()*3);
    }
  } else {
    if(t-BIRD.t0>BIRD.perchFor){
      BIRD.state='travel'; BIRD.t0=t; BIRD.from={x:BIRD.x,y:BIRD.y};
      BIRD.dur=BIRD.TRAVEL_MIN+Math.random()*(BIRD.TRAVEL_MAX-BIRD.TRAVEL_MIN);
      BIRD.dest0=nextPerch();
    }
    BIRD.flap=0;
  }
  BIRD.x=Math.max(16,Math.min(W-16,BIRD.x));
  BIRD.y=Math.max(B.skyTop+16,Math.min(B.groundY-8,BIRD.y));

  var x=BIRD.x, y=BIRD.y, dir=BIRD.dir||1, flap=BIRD.flap;
  cvs.save(); cvs.translate(x,y); cvs.scale(dir,1);
  cvs.globalAlpha=0.92; cvs.fillStyle=C.trunk;
  var bshape=BIRD.shape||0;
  if(bshape===1){
    cvs.strokeStyle=C.trunk; cvs.lineWidth=1.35; cvs.lineCap='round';
    var wy1=-flap*2.6;
    cvs.beginPath(); cvs.moveTo(0,0); cvs.quadraticCurveTo(-4.2,wy1-2.6,-9.2,wy1-0.4); cvs.stroke();
    cvs.beginPath(); cvs.moveTo(0,0); cvs.quadraticCurveTo(4.2,wy1-2.6,9.2,wy1-0.4); cvs.stroke();
    cvs.beginPath(); cvs.ellipse(0,0,2.2,1.5,0,0,6.28318); cvs.fill();
    cvs.globalAlpha=1; cvs.restore(); return;
  }
  if(bshape===2){
    var bwb=Math.max(2,Math.round(3.2+flap*1.2));
    cvs.beginPath(); cvs.ellipse(0,0,4.0,2.6,0,0,6.28318); cvs.fill();
    cvs.beginPath(); cvs.moveTo(-3.6,-1.0); cvs.lineTo(-6.6,-0.2); cvs.lineTo(-3.6,1.2); cvs.closePath(); cvs.fill();
    cvs.fillRect(-1.2,-bwb,2.4,bwb);
    cvs.fillRect(-6.4,-bwb*0.7,3.2,Math.max(1.4,bwb*0.7));
    cvs.beginPath(); cvs.moveTo(3.4,-0.4); cvs.lineTo(5.9,0.4); cvs.lineTo(3.4,1.0); cvs.closePath(); cvs.fill();
    cvs.globalAlpha=1; cvs.restore(); return;
  }
  cvs.beginPath(); cvs.ellipse(0,0,3.4,2.1,0,0,6.28318); cvs.fill();
  cvs.beginPath(); cvs.moveTo(3.2,-0.4); cvs.lineTo(5.8,0.3); cvs.lineTo(3.2,1.0); cvs.closePath(); cvs.fill();
  cvs.strokeStyle=C.trunk; cvs.lineWidth=1.15; cvs.lineCap='round';
  var wy=BIRD.state==='perch'?-1.2:-1.4-flap*3.4;
  cvs.beginPath(); cvs.moveTo(-0.6,-0.6); cvs.quadraticCurveTo(-3.4,wy-2.2,-6.4,wy); cvs.stroke();
  cvs.beginPath(); cvs.moveTo(0.6,-0.6); cvs.quadraticCurveTo(2.6,wy-1.6,4.8,wy-0.4); cvs.stroke();
  cvs.globalAlpha=1; cvs.restore();
}

/* a click on the field sends the perched bird on to the next tree */
document.addEventListener('pointerdown',function(e){
  if(e.target&&e.target.closest&&e.target.closest('a,button,input,label,form')) return;
  if(BIRD.state==='perch'){ BIRD.state='travel'; BIRD.t0=performance.now(); BIRD.from={x:BIRD.x,y:BIRD.y}; BIRD.dur=BIRD.TRAVEL_MIN; BIRD.dest0=nextPerch(); }
},true);

function step(){
  var now=performance.now(), BB=bands();
  /* the band the animals live in: the ground strip at the bottom of the viewport */
  var bandTop=BB.groundY-Math.max(110,BB.band*1.15);
  var inBand=mouse.on&&mouse.y>=bandTop;
  for(var i=0;i<animals.length;i++){
    var a=animals[i];
    var tx=a.x+a.dir*100, sp=a.sp*4*0.016;
    if(V===3){
      if(inBand){
        /* it walks toward the cursor's x along the ground, and stops when it gets there */
        var dd=Math.abs(mouse.x-a.x);
        tx=mouse.x;
        sp=(dd>110?82:(dd>24?34:0))*0.016;
        if(dd<8) tx=a.x;
      }
      /* anywhere above the band it does not react at all: it keeps its own slow walk */
    } else if(mouse.on){
      var d=Math.hypot(mouse.x-a.x,mouse.y-a.y);
      if(d<560){
        tx=mouse.x+(LIGHT.arc?Math.cos(a.ph)*LIGHT.approach*1.4:a.dir*LIGHT.approach);
        if(d<LIGHT.approach) tx=a.x;
        sp=95*0.016;
      }
    }
    var dx=tx-a.x;
    if(Math.abs(dx)>1){ a.dir=dx>0?1:-1; a.x+=Math.sign(dx)*Math.min(Math.abs(dx),sp); }
    else if(sp>0) a.x+=a.dir*sp*0.35;
    if(a.x>W-40){a.dir=-1;} if(a.x<40){a.dir=1;}
  }
  /* the field is ambient: 30fps is invisible on dust, and it halves the work.
     hover and selection still draw every frame. */
  if(hover<0&&sel<0&&now-(step._last||0)<32){ if(!reduce&&!document.hidden) requestAnimationFrame(step); return; }
  step._last=now;
  draw(now);
  if(!reduce&&!document.hidden) requestAnimationFrame(step);
}

/* ---------- interaction ---------- */
function starAt(x,y){
  var best=-1,bd=1e9;
  for(var i=0;i<stars.length;i++){
    var s=stars[i],d=Math.hypot(s.x-x,s.y-y);
    if(d<Math.max(18,s.r*6)&&d<bd){bd=d;best=i;}
  }
  return best;
}
/* a plant is a hit target too: tap the tree or the flower and it says who put it there */
function plantAt(x,y){
  var best=-1,bd=1e9;
  for(var i=0;i<plants.length;i++){
    var p=plants[i], halfW=Math.max(18,p.hgt*0.45), top=p.y-p.hgt-6, bot=p.y+10;
    if(y>=top&&y<=bot&&Math.abs(p.x-x)<=halfW){
      var d=Math.hypot(p.x-x,(p.y-p.hgt*0.5)-y);
      if(d<bd){ bd=d; best=i; }
    }
  }
  return best;
}
/* the name shows over the head of a plant, its topmost part */
function plantHeadAt(x,y){
  var best=-1,bd=1e9;
  for(var i=0;i<plants.length;i++){
    var p=plants[i], top=p.y-p.hgt, headH=Math.max(14,p.hgt*0.34), halfW=Math.max(14,p.hgt*0.30);
    if(y>=top-8&&y<=top+headH&&Math.abs(p.x-x)<=halfW){
      var d=Math.hypot(p.x-x,top+headH*0.5-y);
      if(d<bd){ bd=d; best=i; }
    }
  }
  return best;
}
var focus=null;   /* {pi,si}: the plant you picked and the star of its note */
function enterFocus(pi,si){
  focus={pi:pi,si:si}; sel=si;
  document.documentElement.classList.add('gl-focus');
  if(si>=0&&stars[si]){ reveal(); }
}
function leaveFocus(){
  focus=null;
  document.documentElement.classList.remove('gl-focus');
}
document.addEventListener('click',function(e){
  if(e.target&&e.target.closest&&e.target.closest('.gl-pop')) return;   /* inside the card: not a backdrop click */
  if(e.target&&e.target.closest&&e.target.closest('a,button,input,label,form')) return;
  var pi=plantAt(e.clientX,e.clientY);
  if(pi>=0){
    var pl=plants[pi], si=-1;
    for(var q=0;q<stars.length;q++){ if(stars[q].e===pl.e){ si=q; break; } }
    enterFocus(pi,si);
    openPop({e:pl.e,x:pl.x,y:pl.y-pl.hgt,above:true});
    return;
  }
  var i=starAt(e.clientX,e.clientY);
  if(i<0){ closePop(); return; }   /* a click anywhere on the sky closes the card */
  sel=i;
  var pi2=-1;
  for(var q2=0;q2<plants.length;q2++){ if(plants[q2].e===stars[i].e){ pi2=q2; break; } }
  enterFocus(pi2,i);
  openPop(stars[i]);
});
function openPop(s){
  var n=document.querySelector('.gl-pn'), m=document.querySelector('.gl-pm');
  n.textContent=(s.e.n&&s.e.n.trim())?s.e.n:'Visitor';
  m.textContent=s.e.m||'';
  pop.hidden=false;
  /* measure the card after it has content, then keep it inside the window */
  var pw=pop.offsetWidth||320, ph=pop.offsetHeight||160;
  var px=Math.min(Math.max(12,W-pw-12),Math.max(12,s.x-pw/2));
  var py=s.above?Math.max(12,s.y-ph-14):Math.min(Math.max(12,H-ph-12),Math.max(12,s.y+18));
  pop.style.left=px+'px'; pop.style.top=py+'px';
}
function closePop(){
  sel=-1;
  if(pop.hidden){ leaveFocus(); return; }
  var root=document.documentElement;
  /* gl-focus carries the card's own design: it stays until the card is gone,
     so the old look can never flash back on the way out */
  root.classList.add('gl-closing');
  setTimeout(function(){ root.classList.remove('gl-closing'); pop.hidden=true; leaveFocus(); },250);
}
pop.addEventListener('click',function(e){ if(e.target.closest('.gl-x')) closePop(); });
document.addEventListener('keydown',function(e){ if(e.key==='Escape'){ closePop(); setForm(false); } });

function setForm(v){
  formOpen=v; plus.setAttribute('aria-expanded',v?'true':'false');
  form.classList.toggle('on',v); layer.classList.toggle('editing',v); if(v&&tip) tip.hidden=true;
  if(v){
    var say=form.querySelector('.gl-say'); if(say) say.textContent='';
    var f=form.querySelector('input');
    if(f) setTimeout(function(){ if(formOpen) f.focus(); },140);
  } else if(document.activeElement&&form.contains(document.activeElement)){
    /* closing puts the caret back on the button, so nothing is left focused inside a closed panel */
    try{ plus.focus({preventScroll:true}); }catch(e){ plus.focus(); }
  }
}
plus.addEventListener('click',function(){ setForm(!formOpen); });
form.querySelector('.gl-x').addEventListener('click',function(){ setForm(false); });
form.addEventListener('submit',function(e){
  e.preventDefault();
  var ni=form.querySelector('input[name=name]'), mi=form.querySelector('input[name=note]'), say=form.querySelector('.gl-say');
  var raw={n:ni.value, m:mi.value};
  if(window.NotesStore&&window.NotesStore.check){
    var bad=window.NotesStore.check(raw);
    if(bad){
      say.classList.add('bad');
      say.textContent=bad.reason||bad.message||'please check your input';
      (bad.field==='note'?mi:ni).focus();
      return;
    }
  }
  var clean=window.NotesStore&&window.NotesStore.clean;
  var nm=clean?clean(ni.value,window.NotesStore.MAX_NAME):(ni.value||'').trim().slice(0,24);
  var msg=clean?clean(mi.value,window.NotesStore.MAX_MSG):(mi.value||'').trim().slice(0,140);
  if(!nm){
    say.classList.add('bad');
    say.textContent='please enter your name';
    ni.focus();
    return;
  }
  say.classList.remove('bad'); say.textContent='planting\u2026';
  var entry={id:(window.NotesStore&&window.NotesStore.makeId)?window.NotesStore.makeId():(Date.now().toString(36)+Math.random().toString(36).slice(2,6)),
             n:nm, m:msg, t:Date.now()};
  function landed(list){
    if(list&&list.length) notes=list.slice().reverse(); else notes=notes.concat([entry]);
    build(); draw(performance.now()); sayLive();
    GROW.id=entry.id; GROW.t0=performance.now();
    say.textContent='you are in the ground'+(msg?', and your note is a star':'');
    ni.value=''; mi.value='';
    setTimeout(function(){ setForm(false); },900);
  }
  function lost(err){
    say.classList.add('bad');
    var why=(err&&(err.reason||err.message))?String(err.reason||err.message):'';
    say.textContent=why?('that did not save: '+why):'that did not save, so nothing was planted. try again';
  }
  /* the plant is drawn only once the write resolves: nothing on screen that is not saved */
  if(window.NotesStore&&window.NotesStore.add){ window.NotesStore.add(entry).then(landed).catch(lost); }
  else landed(null);
});

/* reveal the + once the visitor scrolls, or once the fold settles on a page that cannot scroll */
function reveal(){
  if(revealed) return; revealed=true; layer.classList.add('ready');
}
if(document.documentElement.scrollHeight>window.innerHeight+40){
  var onScroll=function(){ if(window.scrollY>40) reveal(); };
  window.addEventListener('scroll',onScroll,{passive:true}); onScroll();
} else setTimeout(reveal,1500);
if(P.has('mx')&&P.has('my')){ mouse.x=Number(P.get('mx')); mouse.y=Number(P.get('my')); mouse.on=true; }
if(FORCE_OPEN){ reveal(); setForm(true); }

measure();
document.addEventListener('visibilitychange',function(){ if(!document.hidden&&!reduce) requestAnimationFrame(step); });
loadNotes();
window.addEventListener('resize',function(){ measure(); draw(performance.now()); });
addEventListener('load',function(){ measure(); draw(performance.now()); });
if(OPEN_NOTE!==null&&OPEN_NOTE!==undefined&&OPEN_NOTE!==''){
  var k=parseInt(OPEN_NOTE,10);
  if(stars[k]){ reveal(); sel=k; openPop(stars[k]); }
}
draw(performance.now());
window.__gl={get b(){return bands();},get rects(){return textRects();},get stars(){return stars;},get plants(){return plants;}};
if(!reduce) requestAnimationFrame(step);
})();
