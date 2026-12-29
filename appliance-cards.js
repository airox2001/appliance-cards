/* Appliance Cards — futuristic animated washing machine & dishwasher cards for Home Assistant */
const APC_VERSION = "1.0.1";
// Escape for every value that comes from entities or config before it goes into innerHTML
const APC_ESC = v => String(v ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
(()=>{ if(!document.getElementById('apc-font')){ const l=document.createElement('link'); l.id='apc-font'; l.rel='stylesheet'; l.href='https://fonts.googleapis.com/css2?family=Orbitron:wght@500;700;900&family=Rajdhani:wght@500;700&display=swap'; document.head.appendChild(l); } })();
const APC_T = {
  it:{off:'Spenta',weigh:'Pesatura',pre:'Prelavaggio',wash:'Lavaggio',heat:'Riscaldamento',rinse:'Risciacquo',spin:'Centrifuga',dry:'Asciugatura',cool:'Raffreddamento',end:'Finito',wrinkle:'Antipiega',delay:'Avvio ritardato',pause:'In pausa',air:'Air wash',
      s_weigh:'Peso',s_wash:'Lavaggio',s_rinse:'Risciacquo',s_spin:'Centrif.',s_end:'Fine',
      left:'Mancano',endat:'Fine alle',prog:'Avanzamento',temp:'Temperatura',rpm:'Centrifuga',rinses:'Risciacqui',cycle:'Consumo ciclo',cycles:'Cicli fatti',power:'Potenza',total:'Energia totale',
      heating:'Sta scaldando l\'acqua',hotair:'Aria calda in funzione',tumbling:'Cestello in rotazione',tumble:'Rotazione',idle:'In attesa',pump:'Pompa e bracci in funzione',done:'Bucato pronto',cold:'Fredda',rpmu:'giri',nospin:'No'},
  en:{off:'Off',weigh:'Weighing',pre:'Pre-wash',wash:'Washing',heat:'Heating',rinse:'Rinsing',spin:'Spinning',dry:'Drying',cool:'Cooling',end:'Finished',wrinkle:'Anti-crease',delay:'Delayed start',pause:'Paused',air:'Air wash',
      s_weigh:'Weigh',s_wash:'Wash',s_rinse:'Rinse',s_spin:'Spin',s_end:'End',
      left:'Time left',endat:'Ends at',prog:'Progress',temp:'Temperature',rpm:'Spin',rinses:'Rinses',cycle:'Cycle energy',cycles:'Cycles',power:'Power',total:'Total energy',
      heating:'Heating the water',hotair:'Hot air on',tumbling:'Drum turning',tumble:'Tumbling',idle:'Standby',pump:'Pump and spray arms running',done:'Laundry ready',cold:'Cold',rpmu:'rpm',nospin:'No'}
};
const APC_JOB = {none:['off',-1],stop:['off',-1],freeze_protection:['off',-1],weight_sensing:['weigh',0],weightSensing:['weigh',0],
  pre_wash:['pre',1],preWash:['pre',1],wash:['wash',1],ai_wash:['wash',1],air_wash:['air',1],rinse:['rinse',2],ai_rinse:['rinse',2],
  spin:['spin',3],ai_spin:['spin',3],drying:['dry',3],cooling:['cool',3],finish:['end',4],wrinkle_prevent:['wrinkle',4],wrinklePrevent:['wrinkle',4],delay_wash:['delay',-1],delayWash:['delay',-1]};

class ApplianceCard extends HTMLElement {
  setConfig(c){ if(!c||!c.entity) throw new Error('entity is required'); this.c=Object.assign({max:2500,lang:'it',heat_threshold:1200,spin_threshold:250,off_threshold:5},c); if(!this.shadowRoot){ this.attachShadow({mode:'open'}); this.shadowRoot.addEventListener('click',e=>{ const b=e.target.closest('[data-a="sw"]'); if(b){ e.stopPropagation(); if(this._h&&this.c.switch) this._h.callService('switch','toggle',{entity_id:this.c.switch}); return; } const ev=new Event('hass-more-info',{bubbles:true,composed:true}); ev.detail={entityId:this.c.phase||this.c.entity}; this.dispatchEvent(ev); }); } this._k=null; }
  getCardSize(){ return 5; }
  getGridOptions(){ return {columns:12, rows:5}; }
  set hass(h){
    this._h=h; const c=this.c, T=APC_T[c.lang]||APC_T.it, sv=e=>(e&&h.states[e]?h.states[e].state:''), nf=(x,d)=>Number(x).toLocaleString(c.lang==='en'?'en-GB':'it-IT',{minimumFractionDigits:d,maximumFractionDigits:d});
    const raw=parseFloat(sv(c.entity)), w=isNaN(raw)?0:raw, p=Math.max(0,Math.min(1,w/c.max)), kind=this.kind;
    const name=c.name||(h.states[c.entity]?.attributes.friendly_name)||c.entity;
    const job=sv(c.phase), mst=sv(c.state);
    let key, step=-1, on=w>c.off_threshold;
    if(job&&APC_JOB[job]){ [key,step]=APC_JOB[job]; on=step>=0&&step<4; }
    else if(job&&job!=='unavailable'&&job!=='unknown'){ key=null; on=true; }
    else if(kind==='dryer') key=!on?'off':(w>(c.dry_threshold||400)?'dry':'tumble');
    else key=!on?'off':(w>c.heat_threshold?'heat':(kind==='washer'&&w>c.spin_threshold?'spin':'wash'));
    if(mst==='pause'){ key='pause'; on=false; }
    const heat=on&&(kind==='dryer'?key==='dry':w>c.heat_threshold&&key!=='spin'), spin=key==='spin', done=key==='end'||key==='wrinkle';
    const label=key?T[key]:job.replace(/_/g,' ');
    let mins=null, endAt=''; if(c.end&&on){ const t=Date.parse(sv(c.end)); if(!isNaN(t)){ mins=Math.round((t-Date.now())/60000); endAt=new Date(t).toLocaleTimeString(c.lang==='en'?'en-GB':'it-IT',{hour:'2-digit',minute:'2-digit'}); } }
    const rem=mins!=null&&mins>0?(mins>=60?`${Math.floor(mins/60)}h ${String(mins%60).padStart(2,'0')}′`:`${mins} min`):'';
    const prog=c.progress&&on?parseFloat(sv(c.progress)):(done?100:NaN);
    const col=done?'#39FF88':!on?'#5b7a99':heat?'#FF5E3A':spin?'#C77DFF':'#00E5FF';
    // stats
    const stats=[];
    if(kind==='washer'){
      if(c.end) stats.push([T.left, rem||'—', endAt?`${T.endat} ${endAt}`:'']);
      if(c.progress) stats.push([T.prog, isNaN(prog)?'—':Math.round(prog)+'%','']);
      if(c.temp){ const t=sv(c.temp); stats.push([T.temp, t==='none'||!t?'—':t==='cold'?T.cold:t+'°C','']); }
      if(c.spin){ const s=sv(c.spin); stats.push([T.rpm, s==='no_spin'?T.nospin:s==='rinse_hold'?'Stop':(s||'—'), /^\d+$/.test(s)?T.rpmu:'']); }
      if(c.rinse){ const r=parseFloat(sv(c.rinse)); stats.push([T.rinses, isNaN(r)?'—':String(r),'']); }
    }
    if(c.cycle_energy){ const e=parseFloat(sv(c.cycle_energy)); const pr=typeof c.price==='number'?c.price:parseFloat(sv(c.price)); stats.push([T.cycle, isNaN(e)?'—':nf(e,2)+' kWh', !isNaN(e)&&!isNaN(pr)?nf(e*pr,2)+' €':'']); }
    if(c.cycles){ const n=parseFloat(sv(c.cycles)); stats.push([T.cycles, isNaN(n)?'—':String(n),'']); }
    if(c.energy){ const e=parseFloat(sv(c.energy)); stats.push([T.total, isNaN(e)?'—':nf(e,1)+' kWh','']); }
    stats.push([T.power, Math.round(w)+' W','']);
    let sub=heat?(kind==='dryer'?T.hotair:T.heating):done?T.done:!on?(key==='pause'?'':T.idle):kind==='dishwasher'?T.pump:kind==='dryer'?T.tumbling:'';
    const k=[kind,Math.round(w),label,step,heat,rem,endAt,name,JSON.stringify(stats),sv(c.switch)].join('|'); if(k===this._k) return; this._k=k;
    let steps='';
    if(kind==='washer'&&c.phase){ const S=['s_weigh','s_wash','s_rinse','s_spin','s_end']; steps=`<div class="steps">${S.map((s,i)=>`<div class="sg ${i<step||(done&&i===4)?'ok':i===step?'cur':''}"><b></b><span>${APC_ESC(T[s])}</span></div>`).join('')}</div>`; }
    const svg=kind==='washer'?this.washer(on,spin,heat,done,key==='rinse',col,isNaN(prog)?NaN:prog/100):kind==='dryer'?this.dryer(on,heat,col):this.dish(on,heat,col);
    this.shadowRoot.innerHTML=`<style>
      :host{--c:${col}}
      ha-card{position:relative;display:flex;gap:12px;align-items:center;padding:14px 16px;cursor:pointer;color:#dff8ff;overflow:hidden;border-radius:18px;
        background:radial-gradient(120% 90% at 0% 0%,${col}22 0%,transparent 55%),linear-gradient(160deg,#060d1f,#0a1530 60%,#050a18);
        border:1px solid ${col}66;box-shadow:0 0 22px ${on?col+'44':'#0000'},inset 0 0 30px ${col}14;font-family:Rajdhani,Inter,sans-serif}
      ha-card::before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(0deg,#ffffff06 0 1px,transparent 1px 18px),repeating-linear-gradient(90deg,#ffffff06 0 1px,transparent 1px 18px);pointer-events:none}
      ha-card::after{content:'';position:absolute;left:0;right:0;height:40%;top:-40%;background:linear-gradient(180deg,transparent,${col}14,transparent);animation:scan ${on?3:7}s linear infinite;pointer-events:none}
      .cn{position:absolute;width:14px;height:14px;border:2px solid var(--c);filter:drop-shadow(0 0 4px var(--c))} .c1{top:6px;left:6px;border-right:0;border-bottom:0}.c2{top:6px;right:6px;border-left:0;border-bottom:0}.c3{bottom:6px;left:6px;border-right:0;border-top:0}.c4{bottom:6px;right:6px;border-left:0;border-top:0}
      .art{flex:0 0 36%;max-width:180px;position:relative;z-index:1} .art svg{width:100%;height:auto;display:block}
      .info{flex:1;min-width:0;position:relative;z-index:1}
      .nm{font:600 11px Orbitron,monospace;letter-spacing:2px;text-transform:uppercase;opacity:.7;display:flex;align-items:center;gap:6px}
      .nm i{width:7px;height:7px;border-radius:50%;background:var(--c);box-shadow:0 0 8px var(--c);${on?'animation:bl 1.2s infinite':''}}
      .swb{all:unset;margin-left:auto;cursor:pointer;width:26px;height:26px;border-radius:50%;border:1.5px solid #5b7a99;color:#5b7a99;font-size:13px;text-align:center;line-height:24px;opacity:1}.swb.on{border-color:#39FF88;color:#39FF88;box-shadow:0 0 8px #39FF88}
      .ph{font:900 24px/1.05 Orbitron,monospace;text-transform:uppercase;color:var(--c);text-shadow:0 0 6px var(--c),0 0 18px ${col}aa;margin:4px 0 2px;letter-spacing:1px}
      .sub{font-size:13px;color:#bfefff;opacity:.85;min-height:15px;letter-spacing:.5px}
      .steps{display:flex;gap:4px;margin:10px 0 8px}
      .sg{flex:1;text-align:center;font:600 8.5px Orbitron,monospace;letter-spacing:.5px;text-transform:uppercase;opacity:.4}
      .sg b{display:block;height:5px;border-radius:2px;margin-bottom:4px;background:#ffffff1f;transform:skewX(-20deg)}
      .sg.ok{opacity:.85;color:#39FF88} .sg.ok b{background:#39FF88;box-shadow:0 0 6px #39FF88}
      .sg.cur{opacity:1;color:var(--c)} .sg.cur b{background:var(--c);box-shadow:0 0 10px var(--c);animation:bl 1s infinite}
      .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:5px}
      .ch{background:#ffffff08;border:1px solid ${col}33;border-left:2px solid var(--c);border-radius:4px;padding:3px 7px;line-height:1.15}
      .ch small{display:block;font:500 7.5px Orbitron,monospace;letter-spacing:1px;text-transform:uppercase;color:var(--c);opacity:.85}
      .ch b{font:700 15px Rajdhani,sans-serif;color:#fff} .ch em{font-style:normal;font-size:10.5px;opacity:.7;margin-left:3px}
      @keyframes scan{to{top:110%}} @keyframes bl{50%{opacity:.3}}
      @keyframes rt{to{transform:rotate(360deg)}} @keyframes rr{to{transform:rotate(-360deg)}} @keyframes tb{0%,100%{transform:rotate(-75deg)}50%{transform:rotate(75deg)}}
      @keyframes wv{to{transform:translateX(-24px)}} @keyframes bu{0%{transform:translateY(0);opacity:0}20%{opacity:1}100%{transform:translateY(-26px);opacity:0}}
      @keyframes sh{0%,100%{transform:translate(0,0)}25%{transform:translate(1px,-.6px)}75%{transform:translate(-1px,.6px)}}
      @keyframes gl{50%{opacity:.3}} @keyframes ar{0%,100%{transform:scaleX(1)}50%{transform:scaleX(-1)}}
      @keyframes jt{0%{transform:translateY(0);opacity:0}15%{opacity:1}100%{transform:translateY(-60px);opacity:0}}
      @keyframes stm{0%{transform:translateY(0) scale(.6);opacity:0}25%{opacity:.6}100%{transform:translateY(-22px) scale(1.7);opacity:0}}
      .hud{transform-origin:70px 100px;animation:rt 14s linear infinite} .hud2{transform-origin:70px 100px;animation:rr 9s linear infinite}
      .tb{transform-origin:70px 100px;animation:tb 2.6s ease-in-out infinite} .sp{transform-origin:70px 100px;animation:rt .32s linear infinite}
      .wv{animation:wv 1.5s linear infinite} .bu{animation:bu 2.2s ease-in infinite;opacity:0} .sh{animation:sh .1s linear infinite}
      .gl{animation:gl 1s ease-in-out infinite} .arm{transform-origin:70px 128px;animation:ar .8s linear infinite} .arm2{transform-origin:70px 80px;animation:ar 1.2s linear infinite reverse}
      .jt{animation:jt 1.1s ease-out infinite;opacity:0} .stm{animation:stm 2.4s ease-out infinite;opacity:0}
      .dy{transform-origin:70px 98px;animation:rt 2.6s linear infinite} .hud3{transform-origin:70px 98px;animation:rt 14s linear infinite} .hw{animation:hw 1.4s ease-in-out infinite;opacity:0} @keyframes hw{0%{transform:translateY(6px);opacity:0}40%{opacity:.9}100%{transform:translateY(-16px);opacity:0}}
    </style><ha-card><span class="cn c1"></span><span class="cn c2"></span><span class="cn c3"></span><span class="cn c4"></span>
      <div class="art">${svg}</div>
      <div class="info"><div class="nm"><i></i>${APC_ESC(name)}${c.switch?`<button class="swb ${sv(c.switch)==='on'?'on':''}" data-a="sw" title="Presa">⏻</button>`:''}</div><div class="ph">${APC_ESC(label)}</div><div class="sub">${APC_ESC(sub)}</div>${steps}<div class="grid">${stats.map(([l,v,x])=>`<div class="ch"><small>${APC_ESC(l)}</small><b>${APC_ESC(v)}</b>${x?`<em>${APC_ESC(x)}</em>`:''}</div>`).join('')}</div></div></ha-card>`;
  }
  washer(on,spin,heat,done,rinse,col,pr){
    const N='#00E5FF', lvl=spin?126:rinse?94:104, L=2*Math.PI*47;
    const holes=[...Array(16)].map((_,i)=>{const a=i*Math.PI/8;return `<circle cx="${70+27*Math.cos(a)}" cy="${100+27*Math.sin(a)}" r="1.2" fill="${N}55"/>`}).join('');
    const ticks=[...Array(36)].map((_,i)=>{const a=i*Math.PI/18,r1=i%3?50:48.5;return `<line x1="${70+r1*Math.cos(a)}" y1="${100+r1*Math.sin(a)}" x2="${70+52*Math.cos(a)}" y2="${100+52*Math.sin(a)}" stroke="${N}" stroke-width="${i%3?.6:1.2}" opacity=".5"/>`}).join('');
    const cl=(d,k)=>`<path d="${d}" fill="${k}33" stroke="${k}" stroke-width="1.2" style="filter:drop-shadow(0 0 2px ${k})"/>`;
    const clothes=spin?`<g class="sp">${cl('M70 70 a30 30 0 0 1 27 17 l-8 4 a21 21 0 0 0 -19 -12 Z','#FF4FD8')}${cl('M100 108 a30 30 0 0 1 -21 21 l-3 -8 a21 21 0 0 0 15 -15 Z','#00E5FF')}${cl('M58 129 a30 30 0 0 1 -17 -25 l9 -1 a21 21 0 0 0 11 18 Z','#FFE14F')}${holes}</g><circle cx="70" cy="100" r="19" fill="none" stroke="${col}44" stroke-width="9" stroke-dasharray="5 9" class="sp"/>`
      :`<g class="${on?'tb':''}">${holes}${cl('M52 118 q8 -12 18 -4 q8 -10 18 2 q-6 14 -18 12 q-12 4 -18 -10Z','#FF4FD8')}${cl('M60 104 q6 -8 14 -2 l4 10 q-10 6 -18 -8Z','#FFE14F')}${cl('M76 106 q8 -6 16 2 q-4 8 -14 6Z','#00E5FF')}</g>`;
    let bub=''; if(on&&!spin) [[58,112,0],[74,116,-.6],[84,108,-1.2],[66,106,-1.7],[90,114,-.3]].forEach(([x,y,d])=>bub+=`<circle cx="${x}" cy="${y}" r="2.3" fill="none" stroke="${N}" stroke-width=".8" class="bu" style="animation-delay:${d}s"/>`);
    return `<svg viewBox="0 0 140 172"><defs><radialGradient id="gs" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#0e3a63"/><stop offset="1" stop-color="#020814"/></radialGradient><clipPath id="drc"><circle cx="70" cy="100" r="33"/></clipPath><linearGradient id="bdy" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${N}1c"/><stop offset="1" stop-color="${N}05"/></linearGradient></defs>
      <ellipse cx="70" cy="166" rx="56" ry="4" fill="${col}" opacity="${on?.35:.12}" style="filter:blur(3px)"/>
      <g class="${spin?'sh':''}" style="filter:drop-shadow(0 0 3px ${N}88)">
      <rect x="8" y="6" width="124" height="156" rx="12" fill="url(#bdy)" stroke="${N}" stroke-width="1.4"/>
      <line x1="8" y1="38" x2="132" y2="38" stroke="${N}" stroke-width=".8" opacity=".6"/>
      <rect x="16" y="14" width="28" height="16" rx="3" fill="none" stroke="${N}" stroke-width=".8" opacity=".7"/>
      <rect x="54" y="13" width="44" height="18" rx="3" fill="#020814" stroke="${col}" stroke-width=".8"/><text x="76" y="26" text-anchor="middle" font-size="9" font-weight="700" font-family="Orbitron,monospace" fill="${col}" style="filter:drop-shadow(0 0 3px ${col})">${on?(isNaN(pr)?'RUN':Math.round(pr*100)+'%'):done?'END':'OFF'}</text>
      <circle cx="116" cy="22" r="8.5" fill="none" stroke="${N}" stroke-width="1"/><line x1="116" y1="22" x2="116" y2="15" stroke="${col}" stroke-width="1.6" stroke-linecap="round"/>
      <rect x="114" y="92" width="5" height="18" rx="2.5" fill="none" stroke="${N}" stroke-width="1"/>
      <rect x="18" y="158" width="12" height="5" rx="2" fill="${N}55"/><rect x="110" y="158" width="12" height="5" rx="2" fill="${N}55"/></g>
      <g class="${on?'hud':''}">${ticks}</g>
      <circle cx="70" cy="100" r="47" fill="none" stroke="#ffffff14" stroke-width="3"/>
      <circle cx="70" cy="100" r="47" fill="none" stroke="${col}" stroke-width="3" stroke-linecap="round" stroke-dasharray="${(L*(pr||0)).toFixed(1)} ${L.toFixed(1)}" transform="rotate(-90 70 100)" style="filter:drop-shadow(0 0 4px ${col})"/>
      <circle cx="70" cy="100" r="41" fill="none" stroke="${N}66" stroke-width="1" stroke-dasharray="3 5" class="${on?'hud2':''}"/>
      <circle cx="70" cy="100" r="35" fill="url(#gs)" stroke="${N}" stroke-width="1.2"/>
      <g clip-path="url(#drc)">
        ${on?`<g class="wv"><path d="M20 ${lvl} q6 -4 12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0 V140 H20 Z" fill="${N}" opacity=".18" stroke="${N}" stroke-width=".8"/></g>`:''}
        ${clothes}${bub}
      </g>
      <path d="M46 86 a28 28 0 0 1 20 -18" stroke="#fff" stroke-width="2" fill="none" opacity=".3" stroke-linecap="round"/>
      ${heat?`<rect x="36" y="150" width="68" height="3" rx="1.5" fill="#FF5E3A" class="gl" style="filter:drop-shadow(0 0 6px #FF5E3A)"/>`:''}
      ${done?`<circle cx="70" cy="100" r="14" fill="#020814cc" stroke="#39FF88" stroke-width="1.5" style="filter:drop-shadow(0 0 6px #39FF88)"/><path d="M63 100 l5 5 l9 -10" stroke="#39FF88" stroke-width="2.5" fill="none" stroke-linecap="round"/>`:''}</svg>`;
  }
  dryer(on,heat,col){
    const N='#00E5FF';
    const ticks=[...Array(36)].map((_,i)=>{const a=i*Math.PI/18,r1=i%3?50:48.5;return `<line x1="${70+r1*Math.cos(a)}" y1="${98+r1*Math.sin(a)}" x2="${70+52*Math.cos(a)}" y2="${98+52*Math.sin(a)}" stroke="${N}" stroke-width="${i%3?.6:1.2}" opacity=".5"/>`}).join('');
    const cl=(d,k)=>`<path d="${d}" fill="${k}33" stroke="${k}" stroke-width="1.2" style="filter:drop-shadow(0 0 2px ${k})"/>`;
    let waves=''; if(heat) [[56,0],[70,-.45],[84,-.9],[63,-1.1],[77,-.2]].forEach(([x,d])=>waves+=`<path d="M${x} 124 q4 -5 0 -10 q-4 -5 0 -10" stroke="#FF8A3A" stroke-width="1.4" fill="none" stroke-linecap="round" class="hw" style="animation-delay:${d}s;filter:drop-shadow(0 0 3px #FF8A3A)"/>`);
    return `<svg viewBox="0 0 140 172"><defs><radialGradient id="gdy" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="${heat?'#4a1a0a':'#0e3a63'}"/><stop offset="1" stop-color="#020814"/></radialGradient><clipPath id="dyc"><circle cx="70" cy="98" r="33"/></clipPath><linearGradient id="bdy3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${N}1c"/><stop offset="1" stop-color="${N}05"/></linearGradient></defs>
      <ellipse cx="70" cy="166" rx="56" ry="4" fill="${col}" opacity="${on?.35:.12}" style="filter:blur(3px)"/>
      <g style="filter:drop-shadow(0 0 3px ${N}88)">
      <rect x="8" y="6" width="124" height="156" rx="12" fill="url(#bdy3)" stroke="${N}" stroke-width="1.4"/>
      <line x1="8" y1="36" x2="132" y2="36" stroke="${N}" stroke-width=".8" opacity=".6"/>
      <rect x="16" y="13" width="30" height="16" rx="3" fill="none" stroke="${N}" stroke-width=".8" opacity=".7"/><path d="M31 16 q3 4 0 6 q-3 -2 0 -6Z" fill="${N}88"/>
      <rect x="54" y="12" width="44" height="18" rx="3" fill="#020814" stroke="${col}" stroke-width=".8"/><text x="76" y="25" text-anchor="middle" font-size="9" font-weight="700" font-family="Orbitron,monospace" fill="${col}" style="filter:drop-shadow(0 0 3px ${col})">${heat?'DRY':on?'TUMB':'OFF'}</text>
      <circle cx="116" cy="21" r="8.5" fill="none" stroke="${N}" stroke-width="1"/><line x1="116" y1="21" x2="122" y2="17" stroke="${col}" stroke-width="1.6" stroke-linecap="round"/>
      <rect x="40" y="148" width="60" height="6" rx="3" fill="none" stroke="${N}" stroke-width=".9"/><line x1="46" y1="151" x2="94" y2="151" stroke="${N}66" stroke-width=".6" stroke-dasharray="2 2"/>
      <rect x="18" y="158" width="12" height="5" rx="2" fill="${N}55"/><rect x="110" y="158" width="12" height="5" rx="2" fill="${N}55"/></g>
      <g class="${on?'hud3':''}">${ticks}</g>
      <circle cx="70" cy="98" r="44" fill="none" stroke="${N}" stroke-width="2.5" opacity=".8" style="filter:drop-shadow(0 0 4px ${N})"/>
      <circle cx="70" cy="98" r="35" fill="url(#gdy)" stroke="${col}" stroke-width="1.2"/>
      <g clip-path="url(#dyc)">${waves}
        <g class="${on?'dy':''}">${cl('M52 112 q10 -14 22 -6 q10 -6 16 6 q-8 12 -20 10 q-12 2 -18 -10Z','#FF4FD8')}${cl('M58 86 q8 -8 16 -2 l2 10 q-10 4 -18 -8Z','#FFE14F')}${cl('M78 92 q10 -4 14 6 q-6 8 -14 4Z','#00E5FF')}${cl('M60 98 q6 4 12 0 l2 5 q-8 4 -14 0Z','#ecf0f1')}</g>
      </g>
      <path d="M46 84 a28 28 0 0 1 20 -18" stroke="#fff" stroke-width="2" fill="none" opacity=".3" stroke-linecap="round"/>
      <rect x="112" y="90" width="5" height="16" rx="2.5" fill="none" stroke="${N}" stroke-width="1"/>
      ${heat?`<rect x="36" y="140" width="68" height="3" rx="1.5" fill="#FF5E3A" class="gl" style="filter:drop-shadow(0 0 6px #FF5E3A)"/>`:''}</svg>`;
  }
  dish(on,heat,col){
    const N='#00E5FF';
    let jets=''; if(on) [[34,0],[46,-.5],[58,-.25],[70,-.75],[82,-.4],[94,-1],[106,-.15],[40,-.9],[100,-.6]].forEach(([x,d])=>jets+=`<circle cx="${x}" cy="126" r="1.5" fill="${N}" class="jt" style="animation-delay:${d}s;filter:drop-shadow(0 0 2px ${N})"/>`);
    let steam=''; if(heat) [[44,0],[70,-.8],[96,-1.6]].forEach(([x,d])=>steam+=`<circle cx="${x}" cy="12" r="6" fill="#bfefff" class="stm" style="animation-delay:${d}s"/>`);
    const plates=[34,45,56,67,78,89,100].map(x=>`<ellipse cx="${x}" cy="104" rx="3.6" ry="15" fill="${N}14" stroke="${N}" stroke-width=".9"/>`).join('');
    const cups=[[30,'#FF4FD8'],[48,'#FFE14F'],[66,N],[84,'#FF4FD8'],[100,'#C77DFF']].map(([x,k])=>`<path d="M${x} 52 h11 l-1.6 16 h-7.8 Z" fill="${k}22" stroke="${k}" stroke-width="1" style="filter:drop-shadow(0 0 2px ${k})"/>`).join('');
    return `<svg viewBox="0 0 140 172"><defs><linearGradient id="bdy2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${N}1c"/><stop offset="1" stop-color="${N}05"/></linearGradient><clipPath id="ic"><rect x="20" y="34" width="100" height="108" rx="4"/></clipPath></defs>
      <ellipse cx="70" cy="166" rx="56" ry="4" fill="${col}" opacity="${on?.35:.12}" style="filter:blur(3px)"/>${steam}
      <g style="filter:drop-shadow(0 0 3px ${N}88)"><rect x="8" y="16" width="124" height="148" rx="8" fill="url(#bdy2)" stroke="${N}" stroke-width="1.4"/>
      <line x1="8" y1="30" x2="132" y2="30" stroke="${N}" stroke-width=".8" opacity=".6"/><circle cx="18" cy="23" r="2" fill="${on?'#39FF88':'#5b7a99'}"/>
      <rect x="88" y="18" width="36" height="10" rx="2" fill="#020814" stroke="${col}" stroke-width=".8"/><text x="106" y="25.8" text-anchor="middle" font-size="6.5" font-weight="700" font-family="Orbitron,monospace" fill="${col}">${heat?'HEAT':on?'WASH':'OFF'}</text>
      <rect x="20" y="34" width="100" height="108" rx="4" fill="#020814" stroke="${N}" stroke-width="1"/></g>
      <g clip-path="url(#ic)">
        ${on?`<rect x="20" y="34" width="100" height="108" fill="${N}" opacity=".06"/>`:''}
        ${cups}<line x1="22" y1="70" x2="118" y2="70" stroke="${N}" stroke-width="1.4" opacity=".8"/>
        <g class="${on?'arm2':''}"><rect x="46" y="78" width="48" height="3" rx="1.5" fill="${N}55" stroke="${N}" stroke-width=".6"/></g>
        ${plates}<line x1="22" y1="120" x2="118" y2="120" stroke="${N}" stroke-width="1.4" opacity=".8"/>
        ${jets}<g class="${on?'arm':''}"><rect x="30" y="126.5" width="80" height="3.5" rx="1.7" fill="${N}55" stroke="${N}" stroke-width=".7"/></g><circle cx="70" cy="128" r="3.5" fill="#020814" stroke="${N}"/>
        ${heat?`<rect x="26" y="136" width="88" height="3" rx="1.5" fill="#FF5E3A" class="gl" style="filter:drop-shadow(0 0 6px #FF5E3A)"/>`:''}
      </g>
      <rect x="54" y="148" width="32" height="4" rx="2" fill="none" stroke="${N}" stroke-width=".8"/>
      ${on?`<ellipse cx="70" cy="167" rx="10" ry="2.5" fill="#FF3B3B" class="gl" style="filter:drop-shadow(0 0 4px #FF3B3B)"/>`:''}</svg>`;
  }
}
class WasherCard extends ApplianceCard { get kind(){ return 'washer'; } }
class DishwasherCard extends ApplianceCard { get kind(){ return 'dishwasher'; } }
class DryerCard extends ApplianceCard { get kind(){ return 'dryer'; } }
if(!customElements.get('dryer-card')) customElements.define('dryer-card',DryerCard);
if(!customElements.get('washer-card')) customElements.define('washer-card',WasherCard);
if(!customElements.get('dishwasher-card')) customElements.define('dishwasher-card',DishwasherCard);
window.customCards=window.customCards||[];
window.customCards.push({type:'washer-card',name:'Washer Card',description:'Futuristic animated washing machine with real phase, steps, remaining time and cycle energy'},{type:'dishwasher-card',name:'Dishwasher Card',description:'Futuristic animated dishwasher with spray arms, jets and heating'},{type:'dryer-card',name:'Dryer Card',description:'Futuristic animated tumble dryer (phase from a smart plug power reading)'});
console.info(`%c APPLIANCE-CARDS %c v${APC_VERSION} `,'color:#020814;background:#00E5FF;font-weight:700','color:#00E5FF;background:#020814');
