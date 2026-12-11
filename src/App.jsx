import React,{useState,useEffect,useRef,useMemo} from "react";
import htm from "htm";
import {QRCodeSVG} from "qrcode.react";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.js?url";
import QrScanner from "./QrScanner.jsx";
const h=htm.bind(React.createElement);
const KEY="ontime.v1";
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}};
const T=ms=>new Date(ms).toLocaleTimeString("fr-FR", {hour:"2-digit",minute:"2-digit"});
const mmss=ms=>{const s=Math.max(0,Math.floor(ms/1000));const hh=Math.floor(s/3600),m=Math.floor(s%3600/60),ss=s%60;return (hh?hh+":":"")+String(m).padStart(2,"0")+":"+String(ss).padStart(2,"0")};
const Pill=({c,children})=>h`<span class=${"inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold "+c}>${children}</span>`;
const TONE={ok:"bg-emerald-500/15 text-emerald-600",late:"bg-amber-500/15 text-amber-600",bad:"bg-rose-500/15 text-rose-600",info:"bg-blue-500/15 text-blue-600"};
const PER=15000;
const pinFor=n=>String((Math.imul(n,2654435761)>>>0)%10000).padStart(4,"0");
const DL=ts=>new Date(ts).toLocaleDateString("fr-FR",{weekday:"short",day:"numeric",month:"short"})+" · "+T(ts);
const MOTIFS=["Certificat médical","Retard transport","Convocation","Autre"];
const JS={pending:["En attente",TONE.late],approved:["Validé",TONE.ok],rejected:["Refusé",TONE.bad]};
const endOf=x=>x.start+x.dur*60000;
const stOf=(x,id,rec,now)=>rec[x.id+"|"+id]||((x.closed||now-x.start>1800000)?{s:"absent",t:"",m:"",lm:0}:{s:"none"});
const SC=n=>n>=100?TONE.ok:n>=50?TONE.info:n>0?TONE.late:TONE.bad;

function CheckIn({now,sess,checked,doCheck,pinFor,profName,goJ,absentMark,agenda}){
  const [pin,setPin]=useState("");const [pinErr,setPinErr]=useState(false);const [sc,setSc]=useState("idle");const [scanErr,setScanErr]=useState("");const [noCam,setNoCam]=useState("");const busy=useRef(false);
  useEffect(()=>{if(!checked){setSc("idle");setPin("");setPinErr(false)}},[checked]);
  if(!sess)return h`<div class="card p-8 text-center"><p class="text-3xl mb-2">📭</p><p class="font-bold">Aucune séance programmée</p><p class="text-sm mu mt-1">Les séances créées par l’administration apparaîtront ici.</p></div>`;
  const start=sess.start,closed=sess.closed;const diff=start-now,mins=(now-start)/60000;
  const absent=!checked&&(closed||mins>30||absentMark);
  const live=checked?checked.status:absent?"Absent":diff>0?"Prêt":`En retard de ${Math.ceil(mins)} min`;
  const tone=checked?(checked.status==="À l’heure"?"ok":"late"):absent?"bad":diff>0?"info":"late";
  const run=m=>{setSc("ok");setTimeout(()=>doCheck(m),1300)};
  const scan=()=>{busy.current=false;setScanErr("");setSc("cam")};
  const onDecode=txt=>{if(busy.current)return;const p=String(txt).split("|");
    if(p[0]!=="ONTIME"||p.length<3)return setScanErr("QR Code non reconnu : scannez celui du professeur.");
    if(p[1]!==sess.id)return setScanErr("Ce QR Code correspond à une autre séance.");
    const cur=Math.floor(Date.now()/PER),sl=+p[2];
    if(sl!==cur&&!(sl===cur-1&&Date.now()%PER<1500))return setScanErr(sl===cur-1?"QR Code expiré : scannez le nouveau code affiché.":"QR Code invalide.");
    busy.current=true;run("Scan QR")};
  const ok=checked&&checked.status==="À l’heure";
  return h`<div class="grid gap-4 md:grid-cols-5">
   <div class="card p-5 md:col-span-3 space-y-5">
    <div class="flex items-start justify-between gap-3"><div><p class="text-xs mu uppercase tracking-wide font-semibold">${diff>0?"Prochaine séance":"Session en cours"}</p>
     <h2 class="text-xl font-bold">${sess.subj}</h2><p class="text-sm mu">Salle ${sess.room} · ${profName} · ${DL(start)}</p></div>
     <${Pill} c=${TONE[tone]}>● ${live}<//></div>
    <div class="soft rounded-xl p-4 text-center"><p class="text-xs mu font-semibold uppercase">${checked?"Pointé à "+checked.time:diff>0?"La session commence dans":"Session commencée"}</p>
     <p class=${"text-5xl font-bold tabular-nums mt-1 "+(diff>0?"text-blue-600":"text-amber-600")}>${diff>0?mmss(diff):"+"+mmss(-diff)}</p></div>
    ${checked?h`<div class="pop rounded-xl bg-emerald-500/10 p-4 text-center"><p class="text-3xl">${ok?"🎉":"✅"}</p><p class="font-bold text-emerald-600">${ok?"Vous êtes à l’heure ! +1 série":"Pointage enregistré — "+checked.status}</p><p class="text-xs mu mt-1">${checked.method==="Manuel"?"Marqué par le professeur":"Vérifié par "+checked.method}</p></div>`:
    h`<div class="space-y-4">
     ${sc==="idle"?h`<button disabled=${absent} onClick=${scan} class="btn w-full bg-blue-600 text-white py-4 text-base disabled:opacity-40">📷 Scanner le QR Code du professeur</button>`:
      h`<div class=${"relative rounded-xl bg-slate-900 overflow-hidden "+(sc==="ok"?"h-52 grid place-items-center":"")}>
       ${sc==="cam"&&h`<div class="p-2 space-y-2"><${QrScanner} onDecode=${onDecode} onNoCamera=${m=>{setNoCam(m);setSc("nocam")}}/><p class=${"text-xs text-center "+(scanErr?"text-rose-400":"text-white/70")}>${scanErr||"Pointez la caméra vers le QR Code du professeur"}</p><button onClick=${()=>setSc("idle")} class="btn soft w-full text-xs">Annuler</button></div>`}
       ${sc==="nocam"&&h`<div class="p-4 space-y-3 text-center"><p class="text-sm text-white">📵 ${noCam}</p><p class="text-xs text-white/60">Option de secours : simulation du scan.</p><button onClick=${()=>run("Scan QR (simulation)")} class="btn bg-blue-600 text-white w-full">Simuler le scan</button><button onClick=${scan} class="btn soft w-full text-xs">Réessayer la caméra</button></div>`}
       ${sc==="ok"&&h`<div class="pop absolute inset-0 grid place-items-center bg-emerald-500"><div class="text-center text-white"><svg viewBox="0 0 24 24" class="w-20 h-20 mx-auto" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path class="draw" d="M5 12.5l4.5 4.5L19 7.5"/></svg><p class="font-bold">Scan réussi !</p></div><span class="burst"></span></div>`}</div>`}
     ${absent&&h`<p class="text-xs text-rose-600 text-center">${closed?"Session clôturée par le professeur.":"Fenêtre fermée."} <button onClick=${goJ} class="underline font-semibold">Déposer un justificatif</button></p>`}
     <div class="border-t ln pt-3"><p class="text-xs mu mb-2">Pas de caméra ? Saisissez le code PIN à 4 chiffres de la séance</p>
      <div class="flex gap-2"><input inputMode="numeric" maxLength="4" placeholder="••••" value=${pin} onChange=${e=>{setPin(e.target.value.replace(/\D/g,"").slice(0,4));setPinErr(false)}} class="text-center font-mono tracking-widest"/><button disabled=${absent||sc!=="idle"||pin.length<4} onClick=${()=>{const p=Math.floor(now/PER);pin===pinFor(p)?run("Code PIN"):setPinErr(pin===pinFor(p-1)?"Ce code a expiré (il change toutes les 15 s). Saisissez le nouveau code.":"Code incorrect. Demandez le code au professeur.")}} class="btn bg-emerald-500 text-white disabled:opacity-40">Valider</button></div>
      ${pinErr&&h`<p class="text-xs text-rose-600 mt-1">${pinErr}</p>`}</div></div>`}
   </div>
   <div class="md:col-span-2 space-y-4"><div class="card p-5"><h3 class="font-bold mb-3">Emploi du temps du jour</h3>
     ${agenda.length===0&&h`<p class="text-sm mu">Aucune séance aujourd’hui.</p>`}
     ${agenda.map(({x,st})=>h`<div key=${x.id} class="flex items-center gap-3 py-2 border-b ln last:border-0"><span class="text-xs font-mono mu w-12">${T(x.start)}</span><span class="flex-1 text-sm font-medium">${x.subj}</span><${Pill} c=${st.s==="ok"?TONE.ok:st.s==="late"?TONE.late:st.s==="absent"?TONE.bad:now<x.start?"soft mu":TONE.info}>${st.s==="ok"?"À l’heure":st.s==="late"?"En retard":st.s==="absent"?"Absent":now<x.start?"À venir":"En cours"}<//></div>`)}</div></div></div>`;
}

function Prof({now,sess,roster,setMark,toggleClose,pinFor}){
  if(!sess)return h`<div class="card p-8 text-center"><p class="text-3xl mb-2">📭</p><p class="font-bold">Aucune séance à venir</p><p class="text-sm mu mt-1">Les séances qui vous sont assignées par l’administration apparaîtront ici.</p></div>`;
  const left=PER-(now%PER),pinCode=pinFor(Math.floor(now/PER)),closed=sess.closed;
  const c=k=>roster.filter(r=>r.s===k).length;
  const rate=roster.length?Math.round((c("ok")+c("late"))/roster.length*100):0;
  const pc={ok:TONE.ok,late:TONE.late,absent:TONE.bad,none:"soft mu"};
  return h`<div class="grid gap-4 lg:grid-cols-5">
   <div class="card p-5 lg:col-span-2 text-center space-y-4">
    <div><p class="text-xs mu uppercase font-semibold">À projeter en classe</p><h2 class="font-bold text-lg">${sess.subj}</h2><p class="text-xs mu">Salle ${sess.room} · ${DL(sess.start)}</p></div>
    <div class="flex justify-center"><div class="bg-white p-3 rounded-xl"><${QRCodeSVG} value=${"ONTIME|"+sess.id+"|"+Math.floor(now/PER)} size=${176} level="M"/></div></div>
    <div><div class="h-2 soft rounded-full overflow-hidden"><div class=${"h-full transition-all "+(left<5000?"bg-amber-500":"bg-blue-600")} style=${{width:left/150+"%"}}></div></div><p class="text-xs mu mt-1">QR Code et PIN renouvelés dans ${Math.ceil(left/1000)} s</p></div>
    <div class="soft rounded-xl p-4"><p class="text-xs mu uppercase font-semibold">PIN de la séance</p><p key=${pinCode} class="pop text-4xl font-bold font-mono tracking-widest text-blue-600">${pinCode}</p><p class="text-[11px] mu">Expire dans ${Math.ceil(left/1000)} s</p></div></div>
   <div class="card p-5 lg:col-span-3">
    <div class="flex items-center justify-between gap-2 flex-wrap mb-3"><h3 class="font-bold">Présences en direct</h3><${Pill} c=${closed?TONE.bad:TONE.ok}>● ${closed?"Session clôturée":"Session ouverte"}<//></div>
    <div class="grid grid-cols-4 gap-2 mb-4">${[["À l’heure",c("ok"),"text-emerald-600"],["En retard",c("late"),"text-amber-600"],["Absents",c("absent"),"text-rose-600"],["Présence",rate+"%","text-blue-600"]].map(([l,v,t])=>h`<div key=${l} class="soft rounded-xl p-2.5 text-center"><p class=${"text-xl font-bold "+t}>${v}</p><p class="text-[11px] mu">${l}</p></div>`)}</div>
    ${roster.length===0&&h`<p class="text-sm mu text-center py-4">Aucun étudiant actif. L’administration doit créer les comptes étudiants.</p>`}
    ${roster.map(r=>h`<div key=${r.id} class="py-2.5 border-b ln last:border-0 flex items-center justify-between gap-2 flex-wrap"><div class="min-w-0"><p class="text-sm font-semibold truncate">${r.n}</p>
      <${Pill} c=${pc[r.s]}>${r.s==="ok"?"À l’heure · "+r.t:r.s==="late"?"En retard de "+r.lm+" min · "+r.t:r.s==="absent"?"Absent":"En attente"}<//></div>
      <div class="flex gap-1">${[["ok","Présent","bg-emerald-500"],["late","Retard","bg-amber-500"],["absent","Absent","bg-rose-500"]].map(([k,l,b])=>h`<button key=${k} onClick=${()=>setMark(r.id,k)} class=${"btn text-xs px-2.5 py-1.5 "+(r.s===k?b+" text-white":"soft mu")}>${l}</button>`)}</div></div>`)}
    <button onClick=${toggleClose} class=${"btn w-full mt-4 text-white "+(closed?"bg-blue-600":"bg-rose-500")}>${closed?"Rouvrir la session":"Clôturer la session"}</button></div></div>`;
}

function Welcome({pick}){
  const RL=[["student","🎓","Espace Étudiant","Scannez le QR du professeur, suivez votre série et vos trajets.","bg-blue-600"],["prof","👩‍🏫","Espace Professeur","Projetez le QR et le PIN, suivez les présences en direct.","bg-emerald-500"],["admin","🛡️","Espace Administration","Analyses globales, alertes précoces et justificatifs.","bg-slate-600"]];
  return h`<div class="min-h-screen grid place-items-center px-4 py-10"><div class="max-w-3xl w-full text-center">
   <div class="inline-grid place-items-center w-14 h-14 rounded-2xl bg-blue-600 text-white text-2xl mb-4">⏱</div>
   <h1 class="text-3xl font-bold">Bienvenue sur OnTime</h1><p class="mu mt-2 mb-8">Choisissez votre espace pour commencer.</p>
   <div class="grid gap-4 sm:grid-cols-3">${RL.map(([k,i,t,d,c])=>h`<button key=${k} onClick=${()=>pick(k)} class="card p-6 text-left hover:border-blue-500 hover:-translate-y-1 transition"><span class=${"grid place-items-center w-12 h-12 rounded-xl text-2xl text-white mb-4 "+c}>${i}</span><p class="font-bold">${t}</p><p class="text-sm mu mt-1">${d}</p><p class="text-sm text-blue-600 font-semibold mt-4">Entrer →</p></button>`)}</div></div></div>`;
}


const MODES=[["Tram / Bus","🚊"],["Vélo","🚲"],["Voiture","🚗"],["À pied","🚶"]];
function Commute({now,start,checked}){
  const [mode,setMode]=useState(0);const [mins,setMins]=useState(20);const [snooze,setSnooze]=useState(0);
  if(!start)return h`<div class="card p-8 text-center"><p class="text-3xl mb-2">🚊</p><p class="font-bold">Aucune séance à venir</p><p class="text-sm mu mt-1">Le planificateur s’active dès qu’une séance est programmée.</p></div>`;
  const total=(+mins||0)+5;const leave=start-total*60000+snooze*60000;const tl=leave-now;const lateBy=Math.ceil(Math.max(0,-tl)/60000);
  return h`<div class="card p-5 max-w-xl space-y-4"><h2 class="text-xl font-bold">Planificateur de départ</h2>
   <div class=${"rounded-xl p-5 text-center "+(checked?"soft":tl>0?"bg-blue-500/10":"bg-rose-500/10")}>
    ${checked?h`<p class="font-semibold text-emerald-600">✅ Vous êtes déjà arrivé(e) — bravo !</p>`:h`
    <p class="text-xs mu font-semibold uppercase">${tl>0?"Partez à":"Vous auriez dû partir à"}</p>
    <p class=${"text-5xl font-bold "+(tl>0?"text-blue-600":"text-rose-600")}>${T(leave)}</p>
    <p class="text-sm mt-1">${tl>0?"dans "+mmss(tl):"Partez maintenant — retard probable d’environ "+lateBy+" min"}</p>`}</div>
   <div class="grid grid-cols-4 gap-2">${MODES.map(([k,i],n)=>h`<button key=${k} onClick=${()=>setMode(n)} class=${"rounded-xl border p-2 text-center text-xs font-semibold "+(n===mode?"border-blue-600 bg-blue-500/10":"ln")}><div class="text-xl">${i}</div>${k}</button>`)}</div>
   <label class="block text-xs mu font-semibold">Durée de mon trajet (min)<div class="mt-1"><input type="number" min="1" value=${mins} onChange=${e=>setMins(e.target.value)}/></div></label>
   <p class="text-xs mu">Trajet ${+mins||0} min + 5 min de marge = ${total} min avant la séance.</p>
   <button onClick=${()=>setSnooze(snooze+5)} class="btn soft w-full">Reporter le rappel de 5 min</button></div>`;
}

const BADGES=[["🔥","Série en feu","5 à l’heure d’affilée",5],["⚡","Lève-tôt","10 arrivées à l’heure",10],["🏅","Habitude de fer","15 d’affilée",15],["💎","Diamant","30 d’affilée",30],["🌅","Patrouille de l’aube","8 arrivées avant 8h30",8]];
function Rewards({streak,score,hist,rank,meId,points,buys,buy,subjects}){
  const [sub,setSub]=useState("");const [msg,setMsg]=useState("");
  const days=hist.slice(-21);const DC={ok:"bg-emerald-500",late:"bg-amber-400",absent:"bg-rose-500"};
  return h`<div class="grid gap-4 md:grid-cols-5"><div class="space-y-4 md:col-span-3">
   <div class="grid grid-cols-2 gap-4"><div class="card p-5 text-center"><p class="text-4xl">🔥</p><p class="text-4xl font-bold text-blue-600">${points}</p><p class="text-xs mu font-semibold uppercase">Points Streak</p><p class="text-[11px] mu mt-1">Série en cours : ${streak} à l’heure d’affilée</p></div>
    <div class="card p-5 text-center"><div class="relative w-20 h-20 mx-auto"><svg viewBox="0 0 36 36" class="w-20 h-20 -rotate-90"><circle cx="18" cy="18" r="15.9" fill="none" stroke="currentColor" class="mu opacity-20" stroke-width="3.5"/><circle cx="18" cy="18" r="15.9" fill="none" stroke="#10b981" stroke-width="3.5" stroke-linecap="round" stroke-dasharray=${score+" 100"}/></svg><span class="absolute inset-0 grid place-items-center text-xl font-bold">${score}%</span></div><p class="text-xs mu font-semibold uppercase mt-2">Score de fiabilité</p></div></div>
   <div class="card p-5"><div class="flex justify-between mb-3"><h3 class="font-bold">Badges</h3><span class="text-xs mu">${BADGES.filter(b=>streak>=b[3]).length}/${BADGES.length} débloqués</span></div>
    <div class="grid grid-cols-3 sm:grid-cols-5 gap-3">${BADGES.map(([e,n,d,t])=>{const on=streak>=t;return h`<div key=${n} class=${"rounded-xl p-3 text-center border "+(on?"border-emerald-500/50 bg-emerald-500/10":"ln soft opacity-60")}><p class=${"text-2xl "+(on?"":"grayscale")}>${e}</p><p class="text-xs font-semibold mt-1">${n}</p><p class="text-[10px] mu">${on?"Débloqué":d}</p></div>`})}</div></div>
   <div class="card p-5"><h3 class="font-bold mb-3">Mes dernières séances</h3>${days.length===0?h`<p class="text-sm mu">Aucune séance enregistrée pour le moment.</p>`:h`<div class="grid grid-cols-7 gap-1.5">${days.map((d,i)=>h`<div key=${i} class=${"aspect-square rounded-md "+DC[d]} title=${{ok:"À l’heure",late:"En retard",absent:"Absent"}[d]}></div>`)}</div>`}</div></div>
   <div class="md:col-span-2 space-y-4"><div class="card p-5 space-y-3"><div class="flex justify-between items-center gap-2"><h3 class="font-bold">🛍️ Boutique Récompenses</h3><${Pill} c=${TONE.info}>🔥 ${points}<//></div><p class="text-xs mu">+10 🔥 à chaque pointage à l’heure.</p>
    <div class="soft rounded-xl p-3 space-y-2"><div class="flex justify-between items-center gap-2"><div><p class="text-sm font-semibold">☕ 1 Café offert</p><p class="text-xs mu">1 200 🔥 · ticket utilisable à la cafétéria</p></div><button disabled=${points<1200} onClick=${()=>setMsg(buy("cafe")?"✓ Ticket café généré : voir « Mes tickets et bonus ».":"")} class="btn text-xs bg-emerald-500 text-white disabled:opacity-40">Échanger</button></div><div class="h-1.5 rounded-full bg-slate-500/20 overflow-hidden"><div class="h-full bg-blue-600" style=${{width:Math.min(100,points/12)+"%"}}></div></div></div>
    <div class="soft rounded-xl p-3 space-y-2"><div><p class="text-sm font-semibold">🎓 +1 point bonus sur une matière</p><p class="text-xs mu">2 500 🔥 · matière de votre choix</p></div>
     <select value=${sub} onChange=${e=>setSub(e.target.value)}><option value="">${subjects.length?"Choisir une matière":"Aucune matière disponible"}</option>${subjects.map(x=>h`<option key=${x}>${x}</option>`)}</select>
     <button disabled=${points<2500||!sub} onClick=${()=>{if(buy("bonus",sub)){setMsg("✓ Bonus validé sur "+sub+".");setSub("")}}} class="btn w-full text-xs bg-emerald-500 text-white disabled:opacity-40">Échanger 2 500 🔥</button><div class="h-1.5 rounded-full bg-slate-500/20 overflow-hidden"><div class="h-full bg-blue-600" style=${{width:Math.min(100,points/25)+"%"}}></div></div></div>
    ${msg&&h`<p class="text-xs text-emerald-600 font-medium">${msg}</p>`}</div>
    <div class="card p-5"><h3 class="font-bold mb-3">Mes tickets et bonus</h3>${buys.length===0&&h`<p class="text-sm mu">Aucun échange pour le moment.</p>`}
     ${buys.map(b=>h`<div key=${b.id} class="py-2 border-b ln last:border-0 text-sm"><div class="flex justify-between gap-2"><span class="font-semibold">${b.kind==="cafe"?"☕ Café offert":"🎓 +1 point · "+b.subj}</span><span class="text-xs mu">−${b.cost} 🔥</span></div>${b.kind==="cafe"?h`<p class="font-mono text-xs mt-1 soft rounded-lg px-2 py-1 inline-block">${b.code}</p>`:h`<p class="text-xs text-emerald-600">Bonus validé</p>`}<p class="text-[11px] mu">${DL(b.ts)}</p></div>`)}</div>
    <div class="card p-5"><h3 class="font-bold mb-3">Classement de la classe</h3>${rank.length===0&&h`<p class="text-sm mu">Aucun classement.</p>`}${rank.map((r,i)=>h`<div key=${r.id} class=${"flex justify-between py-1.5 text-sm "+(r.id===meId?"font-bold text-blue-600":"")}><span>${i+1}. ${r.id===meId?"Vous":r.n}</span><span>${r.s} 🔥</span></div>`)}</div></div></div>`;
}

function Admin({users,entries,justifs,agg,goJ}){
  const LIMIT=4;const [sent,setSent]=useState({});
  const nm=id=>(users.find(u=>u.id===id)||{name:"Compte supprimé"}).name;const pend=justifs.filter(j=>j.s==="pending").length;
  const okE=new Set(justifs.filter(j=>j.s==="approved").map(j=>j.eid));
  const ab={};entries.forEach(e=>{if(e.type==="Absence"&&!okE.has(e.id))ab[e.uid]=(ab[e.uid]||0)+1});
  const risky=Object.entries(ab).filter(([,a])=>a>=LIMIT-1).map(([id,a])=>({id,n:nm(id),a})).sort((a,b)=>b.a-a.a);
  const byH={};entries.forEach(e=>{const k=new Date(e.ts).getHours();byH[k]=(byH[k]||0)+1});const slots=Object.entries(byH).sort((a,b)=>a[0]-b[0]);const max=Math.max(1,...slots.map(x=>x[1]));
  const tot=agg.ok+agg.late+agg.absent;
  return h`<div class="space-y-4"><div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
   ${[["Taux de présence",tot?Math.round((agg.ok+agg.late)/tot*100)+"%":"—","text-emerald-600",tot+" pointage(s)"],["Retards",String(agg.late),"text-amber-600","Total enregistré"],["Personnes à risque",String(risky.length),"text-rose-600","Limite : "+LIMIT+" absences"],["Justificatifs en attente",String(pend),"text-blue-600","À examiner"]].map(([l,v,c,s])=>h`<div key=${l} class="card p-4"><p class="text-xs mu font-semibold uppercase">${l}</p><p class=${"text-3xl font-bold "+c}>${v}</p><p class="text-xs mu">${s}</p></div>`)}</div>
   <div class="grid gap-4 lg:grid-cols-5"><div class="card p-5 lg:col-span-3"><div class="flex justify-between mb-4"><h3 class="font-bold">Retards et absences par heure</h3><span class="text-xs mu">nombre d’incidents</span></div>
    ${slots.length===0?h`<p class="text-sm mu text-center py-12">Aucune donnée pour le moment.</p>`:h`<div class="flex items-end gap-2 h-44">${slots.map(([t,v])=>h`<div key=${t} class="flex-1 flex flex-col items-center justify-end h-full gap-1"><span class="text-xs font-semibold">${v}</span><div class=${"w-full rounded-t-md "+(v===max?"bg-rose-500":"bg-blue-600")} style=${{height:v/max*80+"%"}}></div><span class="text-[11px] mu">${t}h</span></div>`)}</div>`}</div>
   <div class="card p-5 lg:col-span-2"><h3 class="font-bold mb-3">⚠️ Alertes précoces</h3>
    ${risky.length===0&&h`<p class="text-sm mu">Personne près du seuil 🎉</p>`}
    ${risky.map(p=>h`<div key=${p.id} class="py-2.5 border-b ln last:border-0"><div class="flex justify-between items-center gap-2"><div><p class="text-sm font-semibold">${p.n}</p><p class=${"text-xs "+(p.a>=LIMIT?"text-rose-600":"text-amber-600")}>${p.a}/${LIMIT} absences non justifiées</p></div>
     <button disabled=${sent[p.id]} onClick=${()=>setSent({...sent,[p.id]:1})} class=${"btn text-xs "+(sent[p.id]?"soft mu":"bg-blue-600 text-white")}>${sent[p.id]?"Rappel envoyé ✓":"Envoyer un rappel"}</button></div></div>`)}</div></div>
   <div class="card p-5 flex items-center justify-between gap-3 flex-wrap"><div><h3 class="font-bold">Justificatifs à traiter</h3><p class="text-xs mu">${pend} en attente de décision</p></div><button onClick=${goJ} class="btn bg-blue-600 text-white">Ouvrir la vue →</button></div></div>`;
}

function Seances({users,sessions,setSessions,now}){
  const profs=users.filter(u=>u.role==="Professeur"&&u.status==="Actif");
  const lv=ms=>new Date(ms-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,16);
  const blank=()=>({subj:"",room:"",profId:"",when:lv(Math.ceil(Date.now()/36e5)*36e5),dur:120});
  const [f,setF]=useState(blank);const [err,setErr]=useState("");const pid=profs.some(p=>p.id===f.profId)?f.profId:(profs[0]?profs[0].id:"");
  const add=()=>{if(!f.subj.trim()||!f.room.trim())return setErr("Matière et salle obligatoires.");if(!pid)return setErr("Créez d’abord un compte Professeur (onglet Utilisateurs).");const st=new Date(f.when).getTime();if(!st)return setErr("Date et heure invalides.");
    setSessions(x=>[...x,{id:"s"+Date.now(),subj:f.subj.trim(),room:f.room.trim(),profId:pid,start:st,dur:Math.max(15,+f.dur||120),closed:false}]);setF(blank());setErr("")};
  const list=[...sessions].sort((a,b)=>a.start-b.start);const pn=id=>(users.find(u=>u.id===id)||{name:"Professeur supprimé"}).name;
  return h`<div class="grid gap-4 lg:grid-cols-5"><div class="card p-5 lg:col-span-2 space-y-3"><h3 class="font-bold">Créer une séance</h3>
   <label class="block text-xs mu font-semibold">Matière<div class="mt-1"><input value=${f.subj} onChange=${e=>setF({...f,subj:e.target.value})} placeholder="ex. Algorithmique"/></div></label>
   <div class="grid grid-cols-2 gap-3"><label class="block text-xs mu font-semibold">Salle<div class="mt-1"><input value=${f.room} onChange=${e=>setF({...f,room:e.target.value})}/></div></label>
   <label class="block text-xs mu font-semibold">Durée (min)<div class="mt-1"><input type="number" min="15" value=${f.dur} onChange=${e=>setF({...f,dur:e.target.value})}/></div></label></div>
   <label class="block text-xs mu font-semibold">Professeur<div class="mt-1"><select value=${pid} onChange=${e=>setF({...f,profId:e.target.value})}>${profs.length===0&&h`<option value="">Aucun professeur</option>`}${profs.map(p=>h`<option key=${p.id} value=${p.id}>${p.name}</option>`)}</select></div></label>
   <label class="block text-xs mu font-semibold">Date et heure de début<div class="mt-1"><input type="datetime-local" value=${f.when} onChange=${e=>setF({...f,when:e.target.value})}/></div></label>
   ${err&&h`<p class="text-xs text-rose-600 font-medium">${err}</p>`}<button onClick=${add} class="btn w-full bg-emerald-500 text-white">＋ Ajouter la séance</button></div>
   <div class="card p-5 lg:col-span-3"><h3 class="font-bold mb-3">Séances programmées (${list.length})</h3>${list.length===0&&h`<p class="text-sm mu text-center py-6">Aucune séance. Créez-en une pour démarrer.</p>`}
    ${list.map(x=>h`<div key=${x.id} class="py-2.5 border-b ln last:border-0 flex items-center justify-between gap-2 flex-wrap"><div class="min-w-0"><p class="text-sm font-semibold">${x.subj} · salle ${x.room}</p><p class="text-xs mu">${DL(x.start)} · ${x.dur} min · ${pn(x.profId)}</p></div>
     <div class="flex items-center gap-2"><${Pill} c=${x.closed?TONE.bad:now<x.start?"soft mu":now<endOf(x)?TONE.info:TONE.ok}>${x.closed?"Clôturée":now<x.start?"À venir":now<endOf(x)?"En cours":"Terminée"}<//><button onClick=${()=>setSessions(sessions.filter(y=>y.id!==x.id))} class="btn text-xs px-2.5 py-1.5 bg-rose-500/15 text-rose-600">Supprimer</button></div></div>`)}</div></div>`;
}

function Justifs({me,entries,justifs,add}){
  const mine=entries.filter(e=>e.uid===me);const opts=mine.filter(e=>!justifs.some(j=>j.eid===e.id&&j.s!=="rejected"));
  const [f,setF]=useState({eid:"",reason:MOTIFS[0],comment:"",file:"",url:"",mime:""});const [busy,setBusy]=useState(false);const [msg,setMsg]=useState("");
  const eid=opts.some(o=>o.id===f.eid)?f.eid:(opts[0]?opts[0].id:"");const myJ=justifs.filter(j=>j.uid===me);
  const pick=e=>{const fl=e.target.files[0];setMsg("");if(!fl){setF(p=>({...p,file:"",url:"",mime:""}));return}
    const ext=(fl.name.split(".").pop()||"").toLowerCase();const mime=fl.type||(ext==="pdf"?"application/pdf":"");
    if(!(mime==="application/pdf"||mime.startsWith("image/"))){e.target.value="";return setMsg("Format non accepté : PDF ou image uniquement.")}
    if(fl.size>10e6){e.target.value="";return setMsg("Fichier trop volumineux (10 Mo maximum).")}
    if(mime==="application/pdf"){
      if(fl.size>65000){e.target.value="";return setMsg("PDF trop lourd (max 65 Ko). Prenez plutôt une photo du document.")}
      setF(p=>({...p,file:fl.name,url:"",mime}));const rd=new FileReader();rd.onload=()=>setF(p=>({...p,url:String(rd.result).replace(/^data:[^;,]*/,"data:"+mime)}));rd.onerror=()=>setMsg("Lecture du fichier impossible.");rd.readAsDataURL(fl);return;
    }
    setF(p=>({...p,file:fl.name,url:"",mime:"image/jpeg"}));
    const rd=new FileReader();
    rd.onload=()=>{
      const img=new Image();
      img.onload=()=>{
        const c=document.createElement("canvas");
        const s=Math.min(1,650/Math.max(img.width,img.height));
        c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);
        c.getContext("2d").drawImage(img,0,0,c.width,c.height);
        setF(p=>({...p,url:c.toDataURL("image/jpeg",0.55),mime:"image/jpeg"}));
      };
      img.onerror=()=>setMsg("Image illisible.");
      img.src=String(rd.result);
    };
    rd.onerror=()=>setMsg("Lecture du fichier impossible.");
    rd.readAsDataURL(fl);
  };
  const send=()=>{if(!eid)return;if(!f.file)return setMsg("Ajoutez un fichier (PDF ou photo).");if(!f.url)return setMsg("Lecture du fichier en cours, réessayez dans un instant.");setMsg("");setBusy(true);
    setTimeout(()=>{const e=mine.find(x=>x.id===eid);add({id:"j"+Date.now(),uid:me,eid,reason:f.reason,comment:f.comment.trim(),file:f.file,url:f.url,mime:f.mime,s:"pending",at:Date.now(),sess:{subj:e.subj,ts:e.ts,type:e.type,min:e.min}});setF({eid:"",reason:MOTIFS[0],comment:"",file:"",url:"",mime:""});setBusy(false);setMsg("✓ Justificatif envoyé, en attente de validation.")},1100)};
  return h`<div class="grid gap-4 md:grid-cols-5"><div class="card p-5 md:col-span-3 space-y-3"><h2 class="text-xl font-bold">Déposer un justificatif</h2>
   ${opts.length===0?h`<p class="text-sm mu soft rounded-xl p-4">Aucune séance à justifier pour le moment. Vos retards et absences apparaîtront ici.</p>`:h`
   <label class="block text-xs mu font-semibold">Séance concernée<div class="mt-1"><select value=${eid} onChange=${e=>setF({...f,eid:e.target.value})}>${opts.map(o=>h`<option key=${o.id} value=${o.id}>${DL(o.ts)} · ${o.subj} · ${o.type==="Retard"?o.min+" min de retard":"absence"}</option>`)}</select></div></label>
   <label class="block text-xs mu font-semibold">Motif<div class="mt-1"><select value=${f.reason} onChange=${e=>setF({...f,reason:e.target.value})}>${MOTIFS.map(m=>h`<option key=${m}>${m}</option>`)}</select></div></label>
   <label class="block text-xs mu font-semibold">Commentaire<div class="mt-1"><textarea rows="3" value=${f.comment} onChange=${e=>setF({...f,comment:e.target.value})} placeholder="Précisions pour l’administration…"></textarea></div></label>
   <div class="soft rounded-xl p-3 space-y-2"><p class="text-xs mu font-semibold">Document (PDF ou photo)</p><input type="file" accept="image/*,.pdf" onChange=${pick}/>
    ${f.file&&h`<p class="text-xs">📎 ${f.file} ${f.url?"· prêt ✓":"· lecture…"}</p>`}${f.url&&/^image\//.test(f.mime)&&h`<img src=${f.url} alt="" class="max-h-28 rounded-lg"/>`}${busy&&h`<div class="h-1.5 rounded-full bg-slate-500/30 overflow-hidden"><div class="h-full bg-blue-600" style=${{animation:"upl 1.1s linear forwards"}}></div></div>`}</div>
   <button disabled=${busy} onClick=${send} class="btn w-full bg-blue-600 text-white disabled:opacity-50">${busy?"Envoi en cours…":"Envoyer le justificatif"}</button>`}
   ${msg&&h`<p class=${"text-xs font-medium "+(msg[0]==="✓"?"text-emerald-600":"text-rose-600")}>${msg}</p>`}</div>
   <div class="card p-5 md:col-span-2"><h3 class="font-bold mb-3">Mes justificatifs</h3>${myJ.length===0&&h`<p class="text-sm mu">Aucun justificatif envoyé.</p>`}
    ${myJ.map(j=>h`<div key=${j.id} class="py-2.5 border-b ln last:border-0 space-y-1"><div class="flex justify-between gap-2 items-start"><p class="text-sm font-semibold">${j.sess.subj} · ${j.reason}</p><${Pill} c=${JS[j.s][1]}>${JS[j.s][0]}<//></div>
     <p class="text-xs mu">${DL(j.sess.ts)} · ${j.sess.type==="Retard"?j.sess.min+" min de retard":"absence"}</p><p class="text-xs mu">📎 ${j.file}</p>${j.comment&&h`<p class="text-xs">“${j.comment}”</p>`}
     ${j.s==="rejected"&&h`<p class="text-[11px] text-rose-600">Refusé par l’administration : vous pouvez redéposer un justificatif.</p>`}</div>`)}</div></div>`;
}

function DocView({j}){
  const isImg=!!j.url&&/^image\//.test(j.mime),isPdf=!!j.url&&j.mime==="application/pdf";
  const box=useRef(null);const [st,setSt]=useState(isPdf?"load":"");const [info,setInfo]=useState("");
  useEffect(()=>{
    if(!isPdf)return;let dead=false,doc=null,tries=0;setSt("load");
    const go=async()=>{
      const lib=pdfjsLib;
      if(!lib){if(++tries>40)return setSt("err");return setTimeout(go,150)}
      try{
        lib.GlobalWorkerOptions.workerSrc=pdfWorker;
        const b=atob(j.url.split(",")[1]);const data=new Uint8Array(b.length);for(let i=0;i<b.length;i++)data[i]=b.charCodeAt(i);
        doc=await lib.getDocument({data}).promise;if(dead)return;
        const el=box.current;el.innerHTML="";const n=Math.min(doc.numPages,15);setInfo(doc.numPages+" page(s)"+(doc.numPages>n?" · "+n+" affichées":""));
        const w=el.clientWidth||600,dpr=window.devicePixelRatio||1;
        for(let p=1;p<=n;p++){
          const pg=await doc.getPage(p);if(dead)return;
          const v0=pg.getViewport({scale:1}),sc=w/v0.width,v=pg.getViewport({scale:sc*dpr});
          const cv=document.createElement("canvas");cv.width=v.width;cv.height=v.height;cv.style.cssText="width:100%;height:auto;display:block;background:#fff;border-radius:8px;margin-bottom:8px";
          el.appendChild(cv);await pg.render({canvasContext:cv.getContext("2d"),viewport:v}).promise;
        }
        if(!dead)setSt("ok");
      }catch(e){if(!dead)setSt("err")}
    };
    go();return()=>{dead=true;if(doc)doc.destroy()};
  },[j.id]);
  return h`<div class="space-y-2">${isImg&&h`<img src=${j.url} alt=${j.file} class="w-full max-h-[60vh] object-contain rounded-xl bg-white"/>`}
   ${isPdf&&h`<div><div ref=${box} class="overflow-y-auto rounded-xl soft p-2" style=${{maxHeight:"60vh"}}></div>
    ${st==="load"&&h`<p class="text-xs mu text-center py-2">Chargement du PDF…</p>`}
    ${st==="err"&&h`<p class="text-xs text-rose-600 text-center py-2">Impossible d’afficher ce PDF. Utilisez « Télécharger le fichier ».</p>`}
    ${st==="ok"&&info&&h`<p class="text-[11px] mu text-center">${info}</p>`}</div>`}
   ${!isImg&&!isPdf&&h`<p class="text-sm mu soft rounded-xl p-4">Aucun fichier exploitable pour ce justificatif.</p>`}
   ${j.url&&h`<a download=${j.file} href=${j.url} class="btn bg-blue-600 text-white w-full text-center block">⬇ Télécharger le fichier</a>`}</div>`;
}

function Absences({users,entries,justifs,decide}){
  const [flt,setFlt]=useState("pending");const [ty,setTy]=useState("Tous");const [jf,setJf]=useState("Tous");const [open,setOpen]=useState(null);
  const nm=id=>(users.find(u=>u.id===id)||{name:"Compte supprimé"}).name;const vj=justifs.find(j=>j.id===open);const jOf=id=>justifs.find(j=>j.eid===id);
  const lab=e=>{const j=jOf(e.id);return j?{pending:"En attente",approved:"Justifié",rejected:"Refusé"}[j.s]:"Non justifié"};
  const LT={"Justifié":TONE.ok,"En attente":TONE.late,"Refusé":TONE.bad,"Non justifié":"soft mu"};
  const c=k=>justifs.filter(j=>j.s===k).length;const list=justifs.filter(j=>flt==="all"||j.s===flt);
  const rows=entries.filter(e=>(ty==="Tous"||e.type===ty)&&(jf==="Tous"||lab(e)===jf));const auto={width:"auto"};
  return h`<div class="space-y-4"><div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
   ${[["En attente",c("pending"),"text-amber-600"],["Validés",c("approved"),"text-emerald-600"],["Refusés",c("rejected"),"text-rose-600"],["Non justifiés",entries.filter(e=>!jOf(e.id)).length,"text-blue-600"]].map(([l,v,t])=>h`<div key=${l} class="card p-4"><p class="text-xs mu font-semibold uppercase">${l}</p><p class=${"text-3xl font-bold "+t}>${v}</p></div>`)}</div>
   <div class="card p-5"><div class="flex justify-between items-center gap-2 flex-wrap mb-3"><h3 class="font-bold">📎 Justificatifs reçus <span class="text-xs mu font-normal">· temps réel</span></h3>
    <div class="flex gap-1">${[["pending","En attente"],["approved","Validés"],["rejected","Refusés"],["all","Tous"]].map(([k,l])=>h`<button key=${k} onClick=${()=>setFlt(k)} class=${"btn text-xs px-2.5 py-1.5 "+(flt===k?"bg-blue-600 text-white":"soft mu")}>${l}</button>`)}</div></div>
    ${list.length===0&&h`<p class="text-sm mu text-center py-4">Aucun justificatif dans cette catégorie.</p>`}
    <div class="space-y-2">${list.map(j=>h`<div key=${j.id} class="soft rounded-xl p-3 space-y-2"><div class="flex items-start justify-between gap-2 flex-wrap"><div class="min-w-0"><p class="text-sm font-semibold">${nm(j.uid)} · ${j.reason}</p><p class="text-xs mu">${j.sess.subj} · ${DL(j.sess.ts)} · ${j.sess.type==="Retard"?j.sess.min+" min de retard":"absence"}</p></div><${Pill} c=${JS[j.s][1]}>${JS[j.s][0]}<//></div>
     ${j.comment&&h`<p class="text-xs">“${j.comment}”</p>`}
     <div class="flex gap-2 flex-wrap items-center"><button onClick=${()=>setOpen(j.id)} class="btn card text-xs px-2.5 py-1.5">👁 Voir le document</button><span class="text-xs mu truncate">📎 ${j.file}</span>
      ${j.s!=="approved"&&h`<button onClick=${()=>decide(j.id,"approved")} class="btn bg-emerald-500 text-white text-xs px-3 py-1.5">✓ Accepter</button>`}${j.s!=="rejected"&&h`<button onClick=${()=>decide(j.id,"rejected")} class="btn bg-rose-500 text-white text-xs px-3 py-1.5">✕ Refuser</button>`}</div>
</div>`)}</div></div>
   <div class="card p-5"><div class="flex items-center gap-2 flex-wrap mb-3"><h3 class="font-bold flex-1">🕒 Registre des retards et absences</h3>
    <select style=${auto} value=${ty} onChange=${e=>setTy(e.target.value)}>${["Tous","Retard","Absence"].map(x=>h`<option key=${x} value=${x}>${x==="Tous"?"Tous les types":x+"s"}</option>`)}</select>
    <select style=${auto} value=${jf} onChange=${e=>setJf(e.target.value)}>${["Tous","Non justifié","En attente","Justifié","Refusé"].map(x=>h`<option key=${x} value=${x}>${x==="Tous"?"Toutes justifications":x}</option>`)}</select></div>
    <p class="text-xs mu mb-2">${rows.length} entrée(s)</p>
    <div class="overflow-x-auto"><table class="w-full text-sm" style=${{minWidth:"720px"}}><thead><tr class="text-left text-xs mu uppercase">${["Étudiant","Matière","Date / heure","Type","Durée","Justification"].map(x=>h`<th key=${x} class="pb-2 font-semibold pr-3">${x}</th>`)}</tr></thead><tbody>
    ${rows.map(e=>h`<tr key=${e.id} class="border-t ln"><td class="py-2.5 pr-3 font-semibold">${nm(e.uid)}${e.live&&h`<span class="ml-1.5 text-[10px] text-emerald-600">● direct</span>`}</td><td class="pr-3">${e.subj}</td><td class="pr-3 whitespace-nowrap">${DL(e.ts)}</td>
     <td class="pr-3"><${Pill} c=${e.type==="Retard"?TONE.late:TONE.bad}>${e.type}<//></td><td class="pr-3 whitespace-nowrap">${e.type==="Retard"?e.min+" min de retard":e.min+" min manquées"}</td><td><${Pill} c=${LT[lab(e)]}>${lab(e)}<//></td></tr>`)}</tbody></table>
    ${rows.length===0&&h`<p class="text-sm mu text-center py-6">Aucune entrée.</p>`}</div></div>${vj&&h`<div class="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick=${()=>setOpen(null)}><div class="card p-5 w-full max-w-lg max-h-[90vh] overflow-y-auto space-y-3 pop" onClick=${e=>e.stopPropagation()}>
   <div class="flex justify-between items-start gap-2"><div><h3 class="font-bold">Justificatif de ${nm(vj.uid)}</h3><p class="text-xs mu">Déposé le ${DL(vj.at)}</p></div><${Pill} c=${JS[vj.s][1]}>${JS[vj.s][0]}<//></div>
   <div class="grid grid-cols-2 gap-2">${[["Matière",vj.sess.subj],["Séance",DL(vj.sess.ts)],["Type",vj.sess.type==="Retard"?"Retard de "+vj.sess.min+" min":"Absence"],["Motif",vj.reason]].map(([l,v])=>h`<div key=${l} class="soft rounded-xl p-2.5"><p class="text-[11px] mu font-semibold uppercase">${l}</p><p class="text-sm font-semibold">${v}</p></div>`)}</div>
   <div class="soft rounded-xl p-3"><p class="text-[11px] mu font-semibold uppercase mb-1">Commentaire</p><p class="text-sm">${vj.comment||"Aucun commentaire."}</p></div>
   <div><p class="text-[11px] mu font-semibold uppercase mb-1">Document joint · ${vj.file}</p>
    <${DocView} j=${vj}/></div>
   <div class="flex gap-2 justify-end flex-wrap"><button onClick=${()=>setOpen(null)} class="btn soft">Fermer</button>${vj.s!=="rejected"&&h`<button onClick=${()=>{decide(vj.id,"rejected");setOpen(null)}} class="btn bg-rose-500 text-white">✕ Refuser</button>`}${vj.s!=="approved"&&h`<button onClick=${()=>{decide(vj.id,"approved");setOpen(null)}} class="btn bg-emerald-500 text-white">✓ Accepter</button>`}</div></div></div>`}</div>`;
}

function Ranking({users,streakOf}){
  const L=users.filter(u=>u.role==="Étudiant"&&u.status==="Actif").map(u=>({u,s:streakOf(u.id)})).sort((a,b)=>b.s-a.s||a.u.name.localeCompare(b.u.name));const mx=Math.max(1,...L.map(x=>x.s));
  return h`<div class="card p-5"><h3 class="font-bold mb-1">🏆 Classement des plus assidus</h3><p class="text-xs mu mb-3">Solde de points Streak (+10 🔥 par pointage à l’heure) · en direct</p>${L.length===0&&h`<p class="text-sm mu">Aucun étudiant actif.</p>`}
   ${L.map(({u,s},i)=>h`<div key=${u.id} class="flex items-center gap-3 py-1.5"><span class="w-7 text-center text-sm">${["🥇","🥈","🥉"][i]||i+1}</span><span class="w-36 text-sm font-semibold truncate">${u.name}</span><div class="flex-1 h-2 soft rounded-full overflow-hidden"><div class="h-full bg-blue-600" style=${{width:s/mx*100+"%"}}></div></div><${Pill} c=${SC(s)}>🔥 ${s}<//></div>`)}</div>`;
}

const SEED=[{id:"u1",name:"Administrateur",role:"Admin",user:"admin",pass:"admin123",status:"Actif"}];
const RKEY={"Étudiant":"student","Professeur":"prof","Admin":"admin"};
const RLBL={student:"Étudiant",prof:"Professeur",admin:"Admin"};
const SPACE={student:["🎓","Espace Étudiant"],prof:["👩‍🏫","Espace Professeur"],admin:["🛡️","Espace Administration"]};

function Login({role,users,onLogin,back}){
  const [u,setU]=useState("");const [pw,setPw]=useState("");const [err,setErr]=useState("");const [show,setShow]=useState(false);
  const submit=()=>{const f=users.find(x=>x.user.toLowerCase()===u.trim().toLowerCase());
    if(!f||f.pass!==pw)return setErr("Identifiant ou mot de passe incorrect.");
    if(f.role!==RLBL[role])return setErr("Ce compte n’a pas accès à cet espace.");
    if(f.status!=="Actif")return setErr("Ce compte est suspendu. Contactez l’administration.");
    onLogin(f.id)};
  const key=e=>{if(e.key==="Enter")submit()};
  return h`<div class="min-h-screen grid place-items-center px-4 py-10"><div class="card p-6 w-full max-w-sm space-y-4">
   <div class="text-center"><span class="inline-grid place-items-center w-14 h-14 rounded-2xl bg-blue-600 text-2xl mb-3">${SPACE[role][0]}</span><h1 class="text-xl font-bold">Connexion</h1><p class="text-sm mu">${SPACE[role][1]}</p></div>
   <label class="block text-xs mu font-semibold">Identifiant<div class="mt-1"><input value=${u} onChange=${e=>{setU(e.target.value);setErr("")}} onKeyDown=${key} placeholder="Identifiant" autoCapitalize="none"/></div></label>
   <label class="block text-xs mu font-semibold">Mot de passe<div class="mt-1 flex gap-2"><input type=${show?"text":"password"} value=${pw} onChange=${e=>{setPw(e.target.value);setErr("")}} onKeyDown=${key} placeholder="••••••••"/><button onClick=${()=>setShow(!show)} class="btn soft px-3">${show?"🙈":"👁"}</button></div></label>
   ${err&&h`<p class="text-xs text-rose-600 font-medium">${err}</p>`}
   <button onClick=${submit} class="btn w-full bg-blue-600 text-white py-3">Se connecter</button>
    <button onClick=${back} class="w-full text-xs mu">← Choisir un autre espace</button></div></div>`;
}

function Users({users,setUsers,meId,streakOf}){
  const [q,setQ]=useState("");const [rf,setRf]=useState("Tous");const [sf,setSf]=useState("Tous");
  const [shown,setShown]=useState({});const [m,setM]=useState(null);const [del,setDel]=useState(null);const [err,setErr]=useState("");
  const list=users.filter(u=>(rf==="Tous"||u.role===rf)&&(sf==="Tous"||u.status===sf)&&(u.name+" "+u.user).toLowerCase().includes(q.toLowerCase()));
  const RT={"Étudiant":TONE.info,"Professeur":TONE.ok,"Admin":"bg-violet-500/15 text-violet-500"};
  const open=u=>{setErr("");setM(u?{...u}:{id:null,name:"",role:"Étudiant",user:"",pass:"",status:"Actif"})};
  const save=()=>{const d={...m,name:m.name.trim(),user:m.user.trim()};
    if(!d.name||!d.user||!d.pass)return setErr("Tous les champs sont obligatoires.");
    if(users.some(x=>x.id!==d.id&&x.user.toLowerCase()===d.user.toLowerCase()))return setErr("Cet identifiant existe déjà.");
    setUsers(d.id?users.map(x=>x.id===d.id?{...x,...d}:x):[...users,{...d,id:"u"+Date.now()}]);setM(null)};
  const auto={width:"auto"};const self=m&&m.id===meId;
  return h`<div class="card p-5"><h3 class="font-bold mb-1">Base de données Utilisateurs</h3><p class="text-xs mu mb-4">Les comptes créés ici peuvent se connecter immédiatement.</p>
   <div class="flex flex-wrap items-center gap-2 mb-3"><div class="flex-1 min-w-[180px]"><input placeholder="🔍 Rechercher un nom ou un identifiant…" value=${q} onChange=${e=>setQ(e.target.value)}/></div>
    <select style=${auto} value=${rf} onChange=${e=>setRf(e.target.value)}>${["Tous","Étudiant","Professeur","Admin"].map(r=>h`<option key=${r} value=${r}>${r==="Tous"?"Tous les rôles":r}</option>`)}</select>
    <select style=${auto} value=${sf} onChange=${e=>setSf(e.target.value)}>${["Tous","Actif","Suspendu"].map(r=>h`<option key=${r} value=${r}>${r==="Tous"?"Tous les statuts":r}</option>`)}</select>
    <button onClick=${()=>open()} class="btn bg-emerald-500 text-white">＋ Ajouter un utilisateur</button></div>
   <p class="text-xs mu mb-2">${list.length} compte(s) sur ${users.length}</p>
   <div class="overflow-x-auto"><table class="w-full text-sm" style=${{minWidth:"780px"}}><thead><tr class="text-left text-xs mu uppercase">${["Nom complet","Rôle","Identifiant","Code","Points Streak","Statut",""].map((c,i)=>h`<th key=${i} class="pb-2 font-semibold pr-3">${c}</th>`)}</tr></thead><tbody>
   ${list.map(u=>h`<tr key=${u.id} class="border-t ln"><td class="py-2.5 pr-3 font-semibold">${u.name}${u.id===meId?" (vous)":""}</td><td class="pr-3"><${Pill} c=${RT[u.role]}>${u.role}<//></td><td class="pr-3 font-mono text-xs">${u.user}</td>
    <td class="pr-3 font-mono text-xs whitespace-nowrap">${shown[u.id]?u.pass:"•".repeat(Math.min(8,u.pass.length))}<button onClick=${()=>setShown({...shown,[u.id]:!shown[u.id]})} class="ml-2">${shown[u.id]?"🙈":"👁"}</button></td>
    <td class="pr-3 whitespace-nowrap">${u.role==="Étudiant"?h`<${Pill} c=${SC(streakOf(u.id))}>🔥 ${streakOf(u.id)}<//>`:h`<span class="mu">—</span>`}</td>
    <td class="pr-3"><${Pill} c=${u.status==="Actif"?TONE.ok:TONE.bad}>${u.status}<//></td>
    <td class="text-right whitespace-nowrap"><button onClick=${()=>open(u)} class="btn soft text-xs px-2.5 py-1.5 mr-1">Modifier</button><button disabled=${u.id===meId} onClick=${()=>setDel(u)} class="btn text-xs px-2.5 py-1.5 bg-rose-500/15 text-rose-600 disabled:opacity-30">Supprimer</button></td></tr>`)}</tbody></table>
   ${list.length===0&&h`<p class="text-sm mu text-center py-6">Aucun utilisateur trouvé.</p>`}</div>
   ${m&&h`<div class="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4"><div class="card p-5 w-full max-w-md space-y-3 pop"><h3 class="font-bold">${m.id?"Modifier l’utilisateur":"Ajouter un utilisateur"}</h3>
    <label class="block text-xs mu font-semibold">Nom complet<div class="mt-1"><input value=${m.name} onChange=${e=>setM({...m,name:e.target.value})}/></div></label>
    <div class="grid grid-cols-2 gap-3"><label class="block text-xs mu font-semibold">Rôle<div class="mt-1"><select disabled=${self} value=${m.role} onChange=${e=>setM({...m,role:e.target.value})}>${["Étudiant","Professeur","Admin"].map(r=>h`<option key=${r}>${r}</option>`)}</select></div></label>
     <label class="block text-xs mu font-semibold">Statut<div class="mt-1"><select disabled=${self} value=${m.status} onChange=${e=>setM({...m,status:e.target.value})}><option>Actif</option><option>Suspendu</option></select></div></label></div>
    <label class="block text-xs mu font-semibold">Identifiant<div class="mt-1"><input value=${m.user} autoCapitalize="none" onChange=${e=>setM({...m,user:e.target.value})}/></div></label>
    <label class="block text-xs mu font-semibold">Code / Mot de passe<div class="mt-1"><input value=${m.pass} onChange=${e=>setM({...m,pass:e.target.value})}/></div></label>
    ${err&&h`<p class="text-xs text-rose-600 font-medium">${err}</p>`}
    <div class="flex gap-2 justify-end"><button onClick=${()=>setM(null)} class="btn soft">Annuler</button><button onClick=${save} class="btn bg-blue-600 text-white">Enregistrer</button></div></div></div>`}
   ${del&&h`<div class="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4"><div class="card p-5 w-full max-w-sm space-y-3 pop"><h3 class="font-bold">Supprimer ce compte ?</h3><p class="text-sm mu">${del.name} (${del.user}) ne pourra plus se connecter.</p>
    <div class="flex gap-2 justify-end"><button onClick=${()=>setDel(null)} class="btn soft">Annuler</button><button onClick=${()=>{setUsers(users.filter(x=>x.id!==del.id));setDel(null)}} class="btn bg-rose-500 text-white">Supprimer</button></div></div></div>`}</div>`;
}

function Rewds({users,buys}){
  const nm=id=>(users.find(u=>u.id===id)||{name:"Compte supprimé"}).name;
  return h`<div class="card p-5"><h3 class="font-bold mb-1">🎁 Récompenses échangées</h3><p class="text-xs mu mb-3">${buys.filter(b=>b.kind==="cafe").length} café(s) · ${buys.filter(b=>b.kind==="bonus").length} bonus validé(s)</p>
   ${buys.length===0&&h`<p class="text-sm mu text-center py-6">Aucun échange pour le moment.</p>`}
   <div class="overflow-x-auto">${buys.length>0&&h`<table class="w-full text-sm" style=${{minWidth:"560px"}}><thead><tr class="text-left text-xs mu uppercase">${["Étudiant","Récompense","Détail","Coût","Date"].map(x=>h`<th key=${x} class="pb-2 pr-3 font-semibold">${x}</th>`)}</tr></thead><tbody>
   ${buys.map(b=>h`<tr key=${b.id} class="border-t ln"><td class="py-2.5 pr-3 font-semibold">${nm(b.uid)}</td><td class="pr-3">${b.kind==="cafe"?"☕ Café offert":"🎓 +1 point bonus"}</td><td class="pr-3">${b.kind==="cafe"?h`<span class="font-mono text-xs">${b.code}</span>`:b.subj+" · validé"}</td><td class="pr-3 whitespace-nowrap">${b.cost} 🔥</td><td class="whitespace-nowrap">${DL(b.ts)}</td></tr>`)}</tbody></table>`}</div></div>`;
}

function AdminSpace({users,setUsers,meId,justifs,decide,entries,streakOf,agg,sessions,setSessions,now,buys}){
  const [t,setT]=useState("dash");const pend=justifs.filter(j=>j.s==="pending").length;
  return h`<div><div class="flex gap-2 mb-4 flex-wrap">${[["dash","📊 Tableau de bord"],["users","👥 Utilisateurs & Accès"],["ses","📅 Séances"],["rew","🎁 Récompenses"],["just","📎 Justificatifs & absences"+(pend?" ("+pend+")":"")]].map(([k,l])=>h`<button key=${k} onClick=${()=>setT(k)} class=${"btn "+(t===k?"bg-blue-600 text-white":"soft mu")}>${l}</button>`)}</div>
   <div class=${t==="dash"?"":"hidden"}><${Admin} users=${users} entries=${entries} justifs=${justifs} agg=${agg} goJ=${()=>setT("just")}/></div>
   <div class=${t==="users"?"space-y-4":"hidden"}><${Ranking} users=${users} streakOf=${streakOf}/><${Users} users=${users} setUsers=${setUsers} meId=${meId} streakOf=${streakOf}/></div>
   <div class=${t==="ses"?"":"hidden"}><${Seances} users=${users} sessions=${sessions} setSessions=${setSessions} now=${now}/></div>
   <div class=${t==="rew"?"":"hidden"}><${Rewds} users=${users} buys=${buys}/></div>
   <div class=${t==="just"?"":"hidden"}><${Absences} users=${users} entries=${entries} justifs=${justifs} decide=${decide}/></div></div>`;
}

function App(){
  const [users,setUsers]=useState(()=>load().users||SEED);const [uid,setUid]=useState(null);const [pending,setPending]=useState(null);
  const [tab,setTab]=useState("checkin");const [now,setNow]=useState(Date.now());
  const [sessions,setSessions]=useState(()=>load().sessions||[]);const [rec,setRec]=useState(()=>load().rec||{});const [justifs,setJustifs]=useState(()=>load().justifs||[]);const [buys,setBuys]=useState(()=>load().buys||[]);
  const ready=useRef(false);const lastSync=useRef(0);const skipPush=useRef(false);
  useEffect(()=>{const t=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(t)},[]);
  useEffect(()=>{
    const pull=async()=>{try{const r=await fetch("/api/state");if(!r.ok)return;const d=await r.json();if(d.updatedAt&&d.updatedAt>lastSync.current){lastSync.current=d.updatedAt;skipPush.current=true;setUsers(d.users||SEED);setSessions(d.sessions||[]);setRec(d.rec||{});setJustifs(d.justifs||[]);setBuys(d.buys||[]);try{localStorage.setItem(KEY,JSON.stringify(d))}catch(e){}}ready.current=true}catch(e){ready.current=true}};
    pull();const iv=setInterval(pull,15000);return()=>clearInterval(iv);
  },[]);
  useEffect(()=>{
    try{localStorage.setItem(KEY,JSON.stringify({users,sessions,rec,justifs,buys}))}catch(e){}
    if(!ready.current)return;
    if(skipPush.current){skipPush.current=false;return}
    fetch("/api/state",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({users,sessions,rec,justifs,buys})}).then(r=>r.json()).then(d=>{if(d.updatedAt)lastSync.current=d.updatedAt}).catch(()=>{});
  },[users,sessions,rec,justifs,buys]);
  const cur=users.find(u=>u.id===uid);
  useEffect(()=>{if(uid&&!cur)setUid(null)},[uid,cur]);
  const studs=users.filter(u=>u.role==="Étudiant"&&u.status==="Actif");
  const sorted=[...sessions].sort((a,b)=>a.start-b.start);const stat=(x,id)=>stOf(x,id,rec,now);
  const entries=[];const agg={ok:0,late:0,absent:0};
  sorted.forEach(x=>studs.forEach(u=>{if(now<x.start&&!rec[x.id+"|"+u.id])return;const r=stat(x,u.id);if(r.s==="none")return;agg[r.s]++;if(r.s!=="ok")entries.push({id:x.id+"|"+u.id,uid:u.id,sid:x.id,subj:x.subj,ts:x.start,type:r.s==="late"?"Retard":"Absence",min:r.s==="late"?r.lm:x.dur})}));
  entries.sort((a,b)=>b.ts-a.ts);
  const hist=id=>sorted.filter(x=>now>=x.start||rec[x.id+"|"+id]).map(x=>stat(x,id).s).filter(s=>s!=="none");
  const streakOf=id=>{const hh=hist(id);let n=0;for(let i=hh.length-1;i>=0&&hh[i]==="ok";i--)n++;return n};
  const scoreOf=id=>{const hh=hist(id);return hh.length?Math.round(hh.reduce((a,s)=>a+(s==="ok"?1:s==="late"?.5:0),0)/hh.length*100):100};
  const pts=id=>hist(id).filter(s=>s==="ok").length*10-buys.filter(b=>b.uid===id).reduce((a,b)=>a+b.cost,0);
  const decide=(id,s)=>setJustifs(js=>js.map(j=>j.id===id?{...j,s}:j));const addJ=j=>setJustifs(js=>[j,...js]);
  const logout=()=>{setUid(null);setPending(null)};
  if(!cur)return pending?h`<${Login} role=${pending} users=${users} onLogin=${id=>{setUid(id);setPending(null);setTab("checkin")}} back=${()=>setPending(null)}/>`:h`<${Welcome} pick=${setPending}/>`;
  const role=RKEY[cur.role];const stu=role==="student";
  const cs=stu?sorted.find(x=>now<endOf(x)):null;const ps=role==="prof"?sorted.find(x=>x.profId===cur.id&&now<endOf(x)):null;
  const me=cs?stat(cs,uid):{s:"none"};
  const checked=me.s==="ok"||me.s==="late"?{status:me.s==="ok"?"À l’heure":"En retard de "+me.lm+" min",time:me.t,method:me.m}:null;
  const day=new Date(now).toDateString();const agenda=stu?sorted.filter(x=>new Date(x.start).toDateString()===day).map(x=>({x,st:stat(x,uid)})):[];
  const buy=(kind,subj)=>{const cost=kind==="cafe"?1200:2500;if(pts(uid)<cost)return false;setBuys(b=>[{id:"b"+Date.now(),uid,kind,cost,subj:subj||"",code:kind==="cafe"?"CAFE-"+Math.random().toString(36).slice(2,8).toUpperCase():"",ts:Date.now()},...b]);return true};
  const doCheck=m=>{const mins=(now-cs.start)/60000;setRec(r=>({...r,[cs.id+"|"+uid]:{s:mins<=0?"ok":"late",t:T(now),m,lm:Math.max(1,Math.ceil(mins))}}))};
  const setMark=(id,k)=>setRec(r=>({...r,[ps.id+"|"+id]:{s:k,t:k==="absent"?"":T(now),m:"Manuel",lm:k==="late"?Math.max(1,Math.ceil((now-ps.start)/60000)):0}}));
  const toggleClose=()=>setSessions(ss=>ss.map(x=>x.id===ps.id?{...x,closed:!x.closed}:x));
  const roster=ps?studs.map(u=>({id:u.id,n:u.name,...stat(ps,u.id)})):[];
  const rank=studs.map(u=>({id:u.id,n:u.name,s:pts(u.id)})).sort((a,b)=>b.s-a.s);
  const TABS=[["checkin","Pointage","📍"],["commute","Trajet","🚊"],["rewards","Série","🔥"],["just","Justificatifs","📎"]];
  const nameOf=x=>x?(users.find(u=>u.id===x.profId)||{name:"Professeur"}).name:"";
  return h`<div class="min-h-screen pb-24 sm:pb-8"><header class="sticky top-0 z-20 backdrop-blur border-b ln" style=${{background:"color-mix(in srgb,var(--bg) 85%,transparent)"}}>
   <div class="max-w-5xl mx-auto px-4 py-3 flex items-center gap-3"><div class="flex items-center gap-2 font-bold text-lg"><span class="grid place-items-center w-8 h-8 rounded-lg bg-blue-600 text-white">⏱</span><span class="hidden sm:inline">OnTime</span></div>
    ${stu&&h`<nav class="hidden sm:flex gap-1 ml-2">${TABS.map(([k,l,i])=>h`<button key=${k} onClick=${()=>setTab(k)} class=${"btn "+(tab===k?"bg-blue-600 text-white":"mu")}>${i} ${l}</button>`)}</nav>`}
    <div class="ml-auto flex items-center gap-2 text-sm min-w-0"><div class="text-right leading-tight min-w-0"><p class="font-semibold text-sm truncate">${SPACE[role][0]} ${cur.name}</p><p class="text-[11px] mu">${cur.role}</p></div>${stu&&h`<${Pill} c=${TONE.ok}>🔥 ${pts(uid)}<//>`}
     <button onClick=${logout} class="btn soft text-xs px-3 py-2">Déconnexion</button></div></div></header>
   <main class="max-w-5xl mx-auto px-4 pt-5"><div class="mb-4"><h1 class="text-xl font-bold">Bonjour, ${stu?cur.name.split(" ")[0]:cur.name} 👋</h1><p class="text-sm mu">${cur.role} · ${new Date(now).toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"})} · ${T(now)}</p></div>
    ${stu&&tab==="checkin"&&h`<${CheckIn} now=${now} sess=${cs} checked=${checked} doCheck=${doCheck} pinFor=${pinFor} profName=${nameOf(cs)} goJ=${()=>setTab("just")} absentMark=${me.s==="absent"} agenda=${agenda}/>`}
    ${stu&&tab==="commute"&&h`<${Commute} now=${now} start=${cs?cs.start:null} checked=${checked}/>`}
    ${stu&&tab==="rewards"&&h`<${Rewards} points=${pts(uid)} buys=${buys.filter(b=>b.uid===uid)} buy=${buy} subjects=${[...new Set(sessions.map(x=>x.subj))]} streak=${streakOf(uid)} score=${scoreOf(uid)} hist=${hist(uid)} rank=${rank} meId=${uid}/>`}
    ${stu&&tab==="just"&&h`<${Justifs} me=${uid} entries=${entries} justifs=${justifs} add=${addJ}/>`}
    ${role==="prof"&&h`<${Prof} now=${now} sess=${ps} roster=${roster} setMark=${setMark} toggleClose=${toggleClose} pinFor=${pinFor}/>`}
    ${role==="admin"&&h`<${AdminSpace} users=${users} setUsers=${setUsers} meId=${cur.id} justifs=${justifs} decide=${decide} entries=${entries} streakOf=${pts} buys=${buys} agg=${agg} sessions=${sessions} setSessions=${setSessions} now=${now}/>`}</main>
   ${stu&&h`<nav class="sm:hidden fixed bottom-0 inset-x-0 z-30 border-t ln grid grid-cols-4" style=${{background:"var(--card)",paddingBottom:"env(safe-area-inset-bottom,0px)"}}>
    ${TABS.map(([k,l,i])=>h`<button key=${k} onClick=${()=>setTab(k)} class=${"py-2.5 text-xs font-semibold "+(tab===k?"text-blue-600":"mu")}><div class="text-lg">${i}</div>${l}</button>`)}</nav>`}</div>`;
}
export default App;

