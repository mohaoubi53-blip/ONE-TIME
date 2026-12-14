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

/* ───────── Logo : fichier /public/logo.png ───────── */
const Logo=({nav})=>h`<img src="/logo.png" alt="École d'Ingénieurs - Institut en Innovation Logistique" className=${nav?"h-10 w-auto object-contain":"h-16 w-auto object-contain mx-auto"} />`;

/* ───────── Icônes (style Lucide, trait fin) ───────── */
const P={
clock:`<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>`,
camera:`<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>`,
cameraoff:`<path d="m2 2 20 20"/><path d="M9.5 4h5L17 7h3a2 2 0 0 1 2 2v8"/><path d="M4 7a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h14"/><path d="M9.5 12.5a3 3 0 0 0 4 4"/>`,
check:`<path d="M20 6 9 17l-5-5"/>`,
checkc:`<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/>`,
x:`<path d="M18 6 6 18"/><path d="m6 6 12 12"/>`,
clip:`<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>`,
upload:`<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>`,
download:`<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>`,
cal:`<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>`,
grad:`<path d="M22 10v6"/><path d="M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>`,
board:`<path d="M2 3h20"/><path d="M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3"/><path d="m7 21 5-5 5 5"/>`,
shield:`<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>`,
flame:`<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>`,
tram:`<rect width="16" height="16" x="4" y="3" rx="2"/><path d="M4 11h16"/><path d="M12 3v8"/><path d="m8 19-2 3"/><path d="m18 22-2-3"/><path d="M8 15h.01"/><path d="M16 15h.01"/>`,
bike:`<circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/>`,
car:`<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>`,
walk:`<circle cx="12" cy="5" r="1"/><path d="m9 20 3-6 3 6"/><path d="m6 8 6 2 6-2"/><path d="M12 10v4"/>`,
trophy:`<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>`,
gift:`<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>`,
coffee:`<path d="M10 2v2"/><path d="M14 2v2"/><path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"/><path d="M6 2v2"/>`,
bag:`<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>`,
eye:`<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>`,
eyeoff:`<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/>`,
warn:`<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>`,
inbox:`<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>`,
search:`<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>`,
plus:`<path d="M5 12h14"/><path d="M12 5v14"/>`,
dash:`<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>`,
users:`<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>`,
logout:`<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>`,
right:`<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>`,
left:`<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>`,
send:`<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>`,
trash:`<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>`,
edit:`<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>`,
file:`<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>`,
image:`<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>`,
award:`<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>`,
zap:`<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>`,
gem:`<path d="M6 3h12l4 6-10 13L2 9Z"/><path d="M11 3 8 9l4 13 4-13-3-6"/><path d="M2 9h20"/>`,
sunrise:`<path d="M12 2v8"/><path d="m4.93 10.93 1.41 1.41"/><path d="M2 18h2"/><path d="M20 18h2"/><path d="m19.07 10.93-1.41 1.41"/><path d="M22 22H2"/><path d="m8 6 4-4 4 4"/><path d="M16 18a4 4 0 0 0-8 0"/>`,
pin:`<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>`,
lock:`<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>`,
unlock:`<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>`
};
/* dégradés métalliques + couleur du halo (rgb) par teinte */
const GR={
gold:["#FFF1BE","#D4AF37","#9A7420","212,175,55"],
blue:["#DBEAFE","#60A5FA","#2563EB","96,165,250"],
emerald:["#D1FAE5","#34D399","#059669","52,211,153"],
rose:["#FFE4E6","#FB7185","#E11D48","251,113,133"],
amber:["#FEF3C7","#FBBF24","#D97706","251,191,36"],
violet:["#EDE9FE","#A78BFA","#6D28D9","167,139,250"],
slate:["#F8FAFC","#94A3B8","#475569","148,163,184"]
};
const Defs=()=>h`<svg width="0" height="0" style=${{position:"absolute"}} aria-hidden="true" focusable="false"><defs>${Object.entries(GR).map(([k,v])=>h`<linearGradient key=${k} id=${"g-"+k} gradientUnits="userSpaceOnUse" x1="3" y1="2" x2="21" y2="22"><stop offset="0" stopColor=${v[0]}/><stop offset=".55" stopColor=${v[1]}/><stop offset="1" stopColor=${v[2]}/></linearGradient>`)}</defs></svg>`;
const Ic=({n,s=18,cls="",g})=>h`<svg class=${"ic "+cls} width=${s} height=${s} viewBox="0 0 24 24" fill="none" stroke=${g?"url(#g-"+g+")":"currentColor"} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style=${g?{filter:"drop-shadow(0 0 8px rgba("+GR[g][3]+",.55))"}:undefined} dangerouslySetInnerHTML=${{__html:P[n]||""}}/>`;
/* Conteneur d'icône Liquid Glass */
const Gi=({n,t="gold",s=44,z=22,cls="",dim})=>h`<span class=${"glass bg-gradient-to-br from-white/15 via-white/5 to-transparent backdrop-blur-xl border border-white/20 shadow-[inset_0_1px_1px_rgba(255,255,255,0.4),0_8px_20px_rgba(0,0,0,0.6)] "+(s>=48?"rounded-2xl ":"rounded-xl ")+cls} style=${{width:s+"px",height:s+"px",opacity:dim?.5:1}}><span class="halo" style=${{background:"radial-gradient(circle,rgba("+GR[t][3]+",.45),transparent 65%)"}}></span><${Ic} n=${n} s=${z} g=${t}/></span>`;

/* ───────── Thème ultra-dark ───────── */
const CSS=`
@import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&display=swap');
html,body{background:#04060A}
.ot{--bg:#04060A;--card:#0B0F19;--ln:rgba(255,255,255,.09);--mu:#94A3B8;--gold:#C5A059;--gold2:#D4AF37;position:relative;isolation:isolate;display:flex;flex-direction:column;min-height:100vh;min-height:100dvh;color:#F1F5F9;background:radial-gradient(1000px 460px at 50% -120px,rgba(212,175,55,.22),transparent 68%),radial-gradient(700px 380px at 88% 0%,rgba(245,158,11,.07),transparent 70%),linear-gradient(180deg,#080B12 0%,#04060A 55%);font-family:'Manrope',Inter,ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;-webkit-font-smoothing:antialiased;color-scheme:dark}
.ot::before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;background-image:linear-gradient(rgba(255,255,255,.04) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.04) 1px,transparent 1px);background-size:56px 56px;-webkit-mask-image:radial-gradient(ellipse 85% 65% at 50% 0%,#000 25%,transparent 80%);mask-image:radial-gradient(ellipse 85% 65% at 50% 0%,#000 25%,transparent 80%)}
.ot::after{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(ellipse 90% 60% at 50% 125%,rgba(0,0,0,.75),transparent 65%)}
:where(.ot *),:where(.ot *)::before,:where(.ot *)::after{border-color:var(--ln)}
.ot h1,.ot h2,.ot h3{letter-spacing:-.015em}
.ot .ic{flex:none}
.ot .foot{margin-top:auto;flex:none;letter-spacing:.01em}
.ot .card{background:rgba(11,15,25,.8);-webkit-backdrop-filter:blur(40px);backdrop-filter:blur(40px);border:1px solid rgba(255,255,255,.1);border-radius:16px;box-shadow:0 1px 0 rgba(255,255,255,.05) inset,0 16px 40px -20px rgba(0,0,0,.85);transition:transform .25s cubic-bezier(.2,.8,.2,1),border-color .25s,box-shadow .25s}
.ot .card:hover{border-color:rgba(212,175,55,.6);transform:translateY(-4px);box-shadow:0 1px 0 rgba(255,255,255,.07) inset,0 28px 60px -20px rgba(0,0,0,.95),0 0 40px -14px rgba(212,175,55,.3)}
.ot .ov .card:hover{transform:none;border-color:rgba(255,255,255,.1);box-shadow:0 1px 0 rgba(255,255,255,.05) inset,0 16px 40px -20px rgba(0,0,0,.85)}
.ot .soft{background:rgba(148,163,184,.08)}
.ot .panel{background:rgba(4,6,10,.55);border:1px solid rgba(255,255,255,.08);border-radius:12px}
.ot .panel-gold{background:rgba(212,175,55,.07);border:1px solid rgba(212,175,55,.3);border-radius:12px}
.ot .panel-ok{background:rgba(52,211,153,.07);border:1px solid rgba(52,211,153,.24);border-radius:12px}
.ot .panel-bad{background:rgba(251,113,133,.07);border:1px solid rgba(251,113,133,.26);border-radius:12px}
.ot .mu{color:var(--mu)}
.ot .ln{border-color:var(--ln)}
.ot .eyebrow{font-size:.78rem;font-weight:500;color:var(--mu)}
.ot .t-ok{color:#6EE7B7}.ot .t-late{color:#FCD34D}.ot .t-bad{color:#FDA4AF}.ot .t-info{color:#93C5FD}.ot .t-gold{color:#E2C277}.ot .t-w{color:#fff}
.ot .glass{position:relative;display:grid;place-items:center;flex:none;overflow:hidden;background:linear-gradient(135deg,rgba(255,255,255,.15),rgba(255,255,255,.05) 50%,transparent);-webkit-backdrop-filter:blur(24px);backdrop-filter:blur(24px);border:1px solid rgba(255,255,255,.2);box-shadow:inset 0 1px 1px rgba(255,255,255,.4),0 8px 20px rgba(0,0,0,.6)}
.ot .glass::before{content:"";position:absolute;inset:0;border-radius:inherit;background:linear-gradient(180deg,rgba(255,255,255,.2),transparent 42%);pointer-events:none}
.ot .glass>.halo{position:absolute;inset:-20%;opacity:.6;filter:blur(8px);pointer-events:none}
.ot .glass>svg{position:relative}
.ot .btn{display:inline-flex;align-items:center;justify-content:center;gap:.5rem;border:1px solid transparent;border-radius:10px;padding:.55rem .95rem;font-size:.875rem;font-weight:600;line-height:1.2;cursor:pointer;transition:background .15s,filter .15s,border-color .15s,transform .1s}
.ot .btn:active:not(:disabled){transform:translateY(1px)}
.ot .btn:disabled{opacity:.4;cursor:not-allowed}
.ot .btn:focus-visible,.ot .chip:focus-visible{outline:2px solid #D4AF37;outline-offset:2px}
.ot .b-gold{background:linear-gradient(180deg,#E6C45E,#C5A059);color:#0A0D14;box-shadow:inset 0 1px 0 rgba(255,255,255,.4),0 8px 22px -10px rgba(212,175,55,.65)}
.ot .b-gold:hover:not(:disabled){filter:brightness(1.08)}
.ot .b-ok{background:#10B981;color:#04231A}.ot .b-ok:hover:not(:disabled){filter:brightness(1.08)}
.ot .b-late{background:#F59E0B;color:#2B1A00}
.ot .b-bad{background:#F43F5E;color:#fff}.ot .b-bad:hover:not(:disabled){filter:brightness(1.08)}
.ot .b-ghost{background:rgba(255,255,255,.05);color:#CBD5E1;border-color:rgba(255,255,255,.1)}.ot .b-ghost:hover:not(:disabled){background:rgba(255,255,255,.1)}
.ot .b-flat{background:transparent;color:var(--mu)}.ot .b-flat:hover{color:#F1F5F9;background:rgba(255,255,255,.06)}
.ot .b-soft-bad{background:rgba(251,113,133,.1);color:#FDA4AF;border-color:rgba(251,113,133,.22)}
.ot input:not([type=file]):not([type=checkbox]),.ot select,.ot textarea{width:100%;background:rgba(4,6,10,.7);border:1px solid rgba(255,255,255,.12);color:#F1F5F9;border-radius:10px;padding:.62rem .85rem;font-size:.9rem;outline:none;transition:border-color .15s,box-shadow .15s}
.ot input::placeholder,.ot textarea::placeholder{color:#64748B}
.ot input:focus,.ot select:focus,.ot textarea:focus{border-color:#D4AF37;box-shadow:0 0 0 3px rgba(212,175,55,.2)}
.ot input:disabled,.ot select:disabled{opacity:.5}
.ot select{appearance:none;-webkit-appearance:none;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2394A3B8' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='m6 9 6 6 6-6'/></svg>");background-repeat:no-repeat;background-position:right .7rem center;padding-right:2.1rem}
.ot select option{background:#080B12;color:#F1F5F9}
.ot .pill{display:inline-flex;align-items:center;gap:.35rem;border:1px solid transparent;border-radius:999px;padding:.18rem .65rem;font-size:.72rem;font-weight:600;white-space:nowrap}
.ot .tn-ok{background:rgba(52,211,153,.12);color:#6EE7B7;border-color:rgba(52,211,153,.22)}
.ot .tn-late{background:rgba(251,191,36,.12);color:#FCD34D;border-color:rgba(251,191,36,.24)}
.ot .tn-bad{background:rgba(251,113,133,.12);color:#FDA4AF;border-color:rgba(251,113,133,.24)}
.ot .tn-info{background:rgba(96,165,250,.12);color:#93C5FD;border-color:rgba(96,165,250,.24)}
.ot .tn-gold{background:rgba(212,175,55,.14);color:#E8CB7F;border-color:rgba(212,175,55,.34)}
.ot .tn-vio{background:rgba(167,139,250,.12);color:#C4B5FD;border-color:rgba(167,139,250,.24)}
.ot .tn-mu{background:rgba(148,163,184,.1);color:#94A3B8;border-color:rgba(148,163,184,.18)}
.ot .dot{width:6px;height:6px;border-radius:50%;background:currentColor;display:inline-block}
.ot .chip{border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:.6rem .4rem;text-align:center;font-size:.75rem;font-weight:600;color:var(--mu);background:rgba(4,6,10,.45);cursor:pointer;transition:border-color .15s,background .15s,color .15s}
.ot .chip:hover{border-color:rgba(255,255,255,.22)}
.ot .chip.on{border-color:rgba(212,175,55,.7);background:rgba(212,175,55,.08);color:#F1F5F9}
.ot .bar{height:6px;border-radius:99px;background:rgba(148,163,184,.16);overflow:hidden}
.ot .fill{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#B8924A,#E6C45E)}
.ot .fill-warn{background:#F59E0B}
.ot .bv-hi{background:linear-gradient(180deg,#FB7185,#E11D48)}
.ot .bv-lo{background:linear-gradient(180deg,#E6C45E,#A8843F)}
.ot .d-ok{background:#10B981}.ot .d-late{background:#FBBF24}.ot .d-absent{background:#F43F5E}
.ot .drop{position:relative;display:block;border:1.5px dashed rgba(255,255,255,.18);border-radius:14px;padding:1.4rem 1rem;text-align:center;transition:border-color .15s,background .15s;background:rgba(4,6,10,.4)}
.ot .drop:hover,.ot .drop:focus-within{border-color:#D4AF37;background:rgba(212,175,55,.05)}
.ot .qrbox{background:#fff;padding:12px;border-radius:14px;box-shadow:0 0 0 1px rgba(212,175,55,.55),0 0 40px -8px rgba(212,175,55,.35),0 14px 30px -14px rgba(0,0,0,.8)}
.ot .cam{background:#04060A;border:1px solid rgba(255,255,255,.1);border-radius:12px}
.ot .ok-solid{background:linear-gradient(135deg,#059669,#10B981)}
.ot .ov{position:fixed;inset:0;z-index:50;display:grid;place-items:center;background:rgba(2,3,6,.78);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);padding:1rem}
.ot .rk{width:26px;height:26px;border-radius:50%;display:inline-grid;place-items:center;font-size:.75rem;font-weight:700;background:rgba(255,255,255,.07);color:var(--mu)}
.ot .rk1{background:#D4AF37;color:#2B1F00}.ot .rk2{background:#CBD5E1;color:#1E293B}.ot .rk3{background:#B87333;color:#fff}
.ot .tbl thead th{font-size:.75rem;font-weight:600;color:var(--mu);padding-bottom:.6rem}
.ot .tbl tbody tr:hover{background:rgba(255,255,255,.035)}
.ot .hdr{background:rgba(4,6,10,.68);-webkit-backdrop-filter:blur(24px);backdrop-filter:blur(24px)}
.ot .botnav{background:rgba(8,11,18,.88);-webkit-backdrop-filter:blur(24px);backdrop-filter:blur(24px)}
@keyframes pop{from{transform:scale(.94);opacity:0}to{transform:none;opacity:1}}
@keyframes draw{to{stroke-dashoffset:0}}
@keyframes burst{to{box-shadow:0 0 0 70px rgba(255,255,255,0)}}
@keyframes upl{from{width:0}to{width:100%}}
.ot .pop{animation:pop .32s cubic-bezier(.2,1.3,.4,1)}
.ot .draw{stroke-dasharray:30;stroke-dashoffset:30;animation:draw .5s .15s forwards}
.ot .burst{position:absolute;inset:0;box-shadow:0 0 0 0 rgba(255,255,255,.45);animation:burst .8s ease-out}
@media (prefers-reduced-motion:reduce){.ot .pop,.ot .draw,.ot .burst{animation:none}.ot .draw{stroke-dashoffset:0}.ot .card{transition:none}.ot .card:hover{transform:none}}
`;

/* ───────── Pied de page ───────── */
const Footer=({nav})=>h`<footer class=${"foot w-full border-t border-white/10 px-4 pt-4 text-center text-xs mu "+(nav?"pb-24 sm:pb-5":"pb-5")} style=${nav?undefined:{paddingBottom:"calc(1.25rem + env(safe-area-inset-bottom,0px))"}}><p class="leading-relaxed">© 2026 OnTime — Tous droits réservés • Made by <span class="font-medium" style=${{color:"#D4AF37"}}>Mohamed Oubihi</span> & <span class="font-semibold text-white">I2L</span></p></footer>`;
const Shell=({nav,children})=>h`<div class="ot"><style>${CSS}</style><${Defs}/><div style=${{position:"relative",flex:"1 0 auto",display:"flex",flexDirection:"column"}}>${children}</div><${Footer} nav=${nav}/></div>`;

const Pill=({c,i,dot,children})=>h`<span class=${"pill "+c}>${dot&&h`<span class="dot"></span>`}${i&&h`<${Ic} n=${i} s=${13}/>`}${children}</span>`;
const TONE={ok:"tn-ok",late:"tn-late",bad:"tn-bad",info:"tn-info",mu:"tn-mu"};
const PER=15000;
const pinFor=n=>String((Math.imul(n,2654435761)>>>0)%10000).padStart(4,"0");
const DL=ts=>new Date(ts).toLocaleDateString("fr-FR",{weekday:"short",day:"numeric",month:"short"})+" · "+T(ts);
const MOTIFS=["Certificat médical","Retard transport","Convocation","Autre"];
const JS={pending:["En attente",TONE.late,"clock"],approved:["Validé",TONE.ok,"check"],rejected:["Refusé",TONE.bad,"x"]};
const JSt=s=>JS[s]||JS.pending;
const SX=j=>j.sess||{subj:"Séance inconnue",ts:j.at||0,type:"Absence",min:0};
const MAX_BYTES=5*1024*1024;
const OK_MIME=["image/jpeg","image/png","image/webp","application/pdf"];
const EXT_MIME={jpg:"image/jpeg",jpeg:"image/jpeg",png:"image/png",webp:"image/webp",pdf:"application/pdf"};
const fmtSize=b=>b>=1048576?(b/1048576).toFixed(1).replace(".",",")+" Mo":Math.max(1,Math.round(b/1024))+" Ko";
const fileUrl=j=>j.fid?"/api/file/"+j.fid:(j.url||"");
const upFile=(fl,on)=>new Promise((ok,ko)=>{const x=new XMLHttpRequest();x.open("POST","/api/upload");x.setRequestHeader("Content-Type",fl.type||"application/octet-stream");
  x.upload.onprogress=ev=>{if(ev.lengthComputable)on(Math.round(ev.loaded/ev.total*100))};
  x.onload=()=>{let d={};try{d=JSON.parse(x.responseText)}catch(_){}if(x.status>=200&&x.status<300&&d.fid)ok(d);else ko(new Error(d.error||(x.status===413?"Fichier trop volumineux (5 Mo maximum).":"Le serveur a refusé le fichier.")))};
  x.onerror=()=>ko(new Error("Serveur injoignable. Vérifiez votre connexion puis réessayez."));x.send(fl)});
const endOf=x=>x.start+x.dur*60000;
const stOf=(x,id,rec,now)=>rec[x.id+"|"+id]||((x.closed||now-x.start>1800000)?{s:"absent",t:"",m:"",lm:0}:{s:"none"});
const SC=n=>n>=100?TONE.ok:n>=50?TONE.info:n>0?TONE.late:TONE.bad;
const Empty=({i,t,d})=>h`<div class="card p-8 text-center"><${Gi} n=${i} t="gold" s=${56} z=${26} cls="mx-auto mb-3"/><p class="font-semibold">${t}</p><p class="text-sm mu mt-1">${d}</p></div>`;

function CheckIn({now,sess,checked,doCheck,pinFor,profName,goJ,absentMark,agenda}){
  const [pin,setPin]=useState("");const [pinErr,setPinErr]=useState(false);const [sc,setSc]=useState("idle");const [scanErr,setScanErr]=useState("");const [noCam,setNoCam]=useState("");const busy=useRef(false);
  useEffect(()=>{if(!checked){setSc("idle");setPin("");setPinErr(false)}},[checked]);
  if(!sess)return h`<${Empty} i="inbox" t="Aucune séance programmée" d="Les séances créées par l’administration apparaîtront ici."/>`;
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
    <div class="flex items-start justify-between gap-3"><div class="min-w-0"><p class="eyebrow">${diff>0?"Prochaine séance":"Session en cours"}</p>
     <h2 class="text-xl font-semibold mt-0.5">${sess.subj}</h2><p class="text-sm mu mt-1">Salle ${sess.room} · ${profName} · ${DL(start)}</p></div>
     <${Pill} c=${TONE[tone]} dot=${1}>${live}<//></div>
    <div class=${"p-4 text-center "+(checked?"panel-ok":diff>0?"panel-gold":"panel")}><p class="eyebrow">${checked?"Pointé à "+checked.time:diff>0?"La session commence dans":"Session commencée depuis"}</p>
     <p class=${"text-5xl font-semibold tabular-nums mt-1 "+(diff>0?"t-gold":"t-late")}>${diff>0?mmss(diff):"+"+mmss(-diff)}</p></div>
    ${checked?h`<div class="pop panel-ok p-4 text-center"><${Gi} n="checkc" t="emerald" s=${56} z=${28} cls="mx-auto"/><p class="font-semibold t-ok mt-2">${ok?"Vous êtes à l’heure ! +1 série":"Pointage enregistré — "+checked.status}</p><p class="text-xs mu mt-1">${checked.method==="Manuel"?"Marqué par le professeur":"Vérifié par "+checked.method}</p></div>`:
    h`<div class="space-y-4">
     ${sc==="idle"?h`<button disabled=${absent} onClick=${scan} class="btn b-gold w-full py-3.5 text-base"><${Ic} n="camera" s=${20}/>Scanner le QR Code du professeur</button>`:
      h`<div class=${"relative cam overflow-hidden "+(sc==="ok"?"h-52 grid place-items-center":"")}>
       ${sc==="cam"&&h`<div class="p-2 space-y-2"><${QrScanner} onDecode=${onDecode} onNoCamera=${m=>{setNoCam(m);setSc("nocam")}}/><p class=${"text-xs text-center "+(scanErr?"t-bad":"mu")}>${scanErr||"Pointez la caméra vers le QR Code du professeur"}</p><button onClick=${()=>setSc("idle")} class="btn b-ghost w-full text-xs">Annuler</button></div>`}
       ${sc==="nocam"&&h`<div class="p-4 space-y-3 text-center"><${Gi} n="cameraoff" t="slate" s=${48} z=${24} cls="mx-auto"/><p class="text-sm t-w">${noCam}</p><p class="text-xs mu">Autorisez l’accès à la caméra dans le navigateur, puis réessayez.</p><button onClick=${scan} class="btn b-gold w-full">Réessayer la caméra</button><button onClick=${()=>setSc("idle")} class="btn b-ghost w-full text-xs">Annuler</button></div>`}
       ${sc==="ok"&&h`<div class="pop absolute inset-0 grid place-items-center ok-solid rounded-xl"><div class="text-center t-w"><svg viewBox="0 0 24 24" class="w-20 h-20 mx-auto" fill="none" stroke="#fff" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round"><path class="draw" d="M5 12.5l4.5 4.5L19 7.5"/></svg><p class="font-semibold">Scan réussi</p></div><span class="burst"></span></div>`}</div>`}
     ${absent&&h`<p class="text-xs t-bad text-center">${closed?"Session clôturée par le professeur.":"Fenêtre fermée."} <button onClick=${goJ} class="underline font-semibold">Déposer un justificatif</button></p>`}
     <div class="border-t ln pt-4"><p class="text-xs mu mb-2">Pas de caméra ? Saisissez le code PIN à 4 chiffres de la séance.</p>
      <div class="flex gap-2"><input inputMode="numeric" maxLength="4" placeholder="••••" value=${pin} onChange=${e=>{setPin(e.target.value.replace(/\D/g,"").slice(0,4));setPinErr(false)}} class="text-center font-mono tracking-widest"/><button disabled=${absent||sc!=="idle"||pin.length<4} onClick=${()=>{const p=Math.floor(now/PER);pin===pinFor(p)?run("Code PIN"):setPinErr(pin===pinFor(p-1)?"Ce code a expiré (il change toutes les 15 s). Saisissez le nouveau code.":"Code incorrect. Demandez le code au professeur.")}} class="btn b-gold">Valider</button></div>
      ${pinErr&&h`<p class="text-xs t-bad mt-1.5">${pinErr}</p>`}</div></div>`}
   </div>
   <div class="md:col-span-2 space-y-4"><div class="card p-5"><h3 class="font-semibold mb-3">Emploi du temps du jour</h3>
     ${agenda.length===0&&h`<p class="text-sm mu">Aucune séance aujourd’hui.</p>`}
     ${agenda.map(({x,st})=>h`<div key=${x.id} class="flex items-center gap-3 py-2.5 border-b ln last:border-0"><span class="text-xs font-mono mu w-12">${T(x.start)}</span><span class="flex-1 text-sm font-medium">${x.subj}</span><${Pill} c=${st.s==="ok"?TONE.ok:st.s==="late"?TONE.late:st.s==="absent"?TONE.bad:now<x.start?TONE.mu:TONE.info}>${st.s==="ok"?"À l’heure":st.s==="late"?"En retard":st.s==="absent"?"Absent":now<x.start?"À venir":"En cours"}<//></div>`)}</div></div></div>`;
}

function Prof({now,sess,roster,setMark,toggleClose,pinFor}){
  if(!sess)return h`<${Empty} i="inbox" t="Aucune séance à venir" d="Les séances qui vous sont assignées par l’administration apparaîtront ici."/>`;
  const left=PER-(now%PER),pinCode=pinFor(Math.floor(now/PER)),closed=sess.closed;
  const c=k=>roster.filter(r=>r.s===k).length;
  const rate=roster.length?Math.round((c("ok")+c("late"))/roster.length*100):0;
  const pc={ok:TONE.ok,late:TONE.late,absent:TONE.bad,none:TONE.mu};
  return h`<div class="grid gap-4 lg:grid-cols-5">
   <div class="card p-5 lg:col-span-2 text-center space-y-4">
    <div><p class="eyebrow">À projeter en classe</p><h2 class="font-semibold text-lg mt-0.5">${sess.subj}</h2><p class="text-xs mu">Salle ${sess.room} · ${DL(sess.start)}</p></div>
    <div class="flex justify-center"><div class="qrbox"><${QRCodeSVG} value=${"ONTIME|"+sess.id+"|"+Math.floor(now/PER)} size=${176} level="M"/></div></div>
    <div><div class="bar"><div class=${"fill transition-all "+(left<5000?"fill-warn":"")} style=${{width:left/150+"%"}}></div></div><p class="text-xs mu mt-1.5">QR Code et PIN renouvelés dans ${Math.ceil(left/1000)} s</p></div>
    <div class="panel-gold p-4"><p class="eyebrow">PIN de la séance</p><p key=${pinCode} class="pop text-4xl font-bold font-mono tracking-widest t-gold">${pinCode}</p><p class="text-[11px] mu">Expire dans ${Math.ceil(left/1000)} s</p></div></div>
   <div class="card p-5 lg:col-span-3">
    <div class="flex items-center justify-between gap-2 flex-wrap mb-3"><h3 class="font-semibold">Présences en direct</h3><${Pill} c=${closed?TONE.bad:TONE.ok} dot=${1}>${closed?"Session clôturée":"Session ouverte"}<//></div>
    <div class="grid grid-cols-4 gap-2 mb-4">${[["À l’heure",c("ok"),"t-ok"],["En retard",c("late"),"t-late"],["Absents",c("absent"),"t-bad"],["Présence",rate+"%","t-gold"]].map(([l,v,t])=>h`<div key=${l} class="panel p-2.5 text-center"><p class=${"text-xl font-semibold "+t}>${v}</p><p class="text-[11px] mu">${l}</p></div>`)}</div>
    ${roster.length===0&&h`<p class="text-sm mu text-center py-4">Aucun étudiant actif. L’administration doit créer les comptes étudiants.</p>`}
    ${roster.map(r=>h`<div key=${r.id} class="py-2.5 border-b ln last:border-0 flex items-center justify-between gap-2 flex-wrap"><div class="min-w-0"><p class="text-sm font-semibold truncate mb-1">${r.n}</p>
      <${Pill} c=${pc[r.s]}>${r.s==="ok"?"À l’heure · "+r.t:r.s==="late"?"En retard de "+r.lm+" min · "+r.t:r.s==="absent"?"Absent":"En attente"}<//></div>
      <div class="flex gap-1">${[["ok","Présent","b-ok"],["late","Retard","b-late"],["absent","Absent","b-bad"]].map(([k,l,b])=>h`<button key=${k} onClick=${()=>setMark(r.id,k)} class=${"btn text-xs px-2.5 py-1.5 "+(r.s===k?b:"b-ghost")}>${l}</button>`)}</div></div>`)}
    <button onClick=${toggleClose} class=${"btn w-full mt-4 "+(closed?"b-gold":"b-bad")}><${Ic} n=${closed?"unlock":"lock"} s=${16}/>${closed?"Rouvrir la session":"Clôturer la session"}</button></div></div>`;
}

function Welcome({pick}){
  const RL=[["student","grad","gold","Espace Étudiant","Scannez le QR du professeur, suivez votre série et vos trajets."],["prof","board","emerald","Espace Professeur","Projetez le QR et le PIN, suivez les présences en direct."],["admin","shield","blue","Espace Administration","Analyses globales, alertes précoces et justificatifs."]];
  return h`<div class="flex-1 grid place-items-center px-4 py-10"><div class="max-w-3xl w-full text-center">
   <div class="mb-6"><${Logo}/></div>
   <h1 class="text-3xl font-semibold">Bienvenue sur OnTime</h1><p class="mu mt-2 mb-8">Choisissez votre espace pour commencer.</p>
   <div class="grid gap-4 sm:grid-cols-3">${RL.map(([k,i,t,ti,d])=>h`<button key=${k} onClick=${()=>pick(k)} class="card p-6 text-left" style=${{cursor:"pointer"}}><div class="mb-4"><${Gi} n=${i} t=${t} s=${52} z=${26}/></div><p class="font-semibold">${ti}</p><p class="text-sm mu mt-1">${d}</p><p class="text-sm t-gold font-semibold mt-4 inline-flex items-center gap-1.5">Entrer<${Ic} n="right" s=${15}/></p></button>`)}</div></div></div>`;
}

const MODES=[["Tram / Bus","tram"],["Vélo","bike"],["Voiture","car"],["À pied","walk"]];
function Commute({now,start,checked}){
  const [mode,setMode]=useState(0);const [mins,setMins]=useState(20);const [snooze,setSnooze]=useState(0);
  if(!start)return h`<${Empty} i="tram" t="Aucune séance à venir" d="Le planificateur s’active dès qu’une séance est programmée."/>`;
  const total=(+mins||0)+5;const leave=start-total*60000+snooze*60000;const tl=leave-now;const lateBy=Math.ceil(Math.max(0,-tl)/60000);
  return h`<div class="card p-5 max-w-xl space-y-4"><h2 class="text-xl font-semibold">Planificateur de départ</h2>
   <div class=${"p-5 text-center "+(checked?"panel-ok":tl>0?"panel-gold":"panel-bad")}>
    ${checked?h`<div class="flex flex-col items-center gap-2"><${Gi} n="checkc" t="emerald" s=${48} z=${24}/><p class="font-semibold t-ok">Vous êtes déjà arrivé(e), bravo !</p></div>`:h`
    <p class="eyebrow">${tl>0?"Partez à":"Vous auriez dû partir à"}</p>
    <p class=${"text-5xl font-semibold tabular-nums "+(tl>0?"t-gold":"t-bad")}>${T(leave)}</p>
    <p class="text-sm mt-1">${tl>0?"dans "+mmss(tl):"Partez maintenant : retard probable d’environ "+lateBy+" min"}</p>`}</div>
   <div class="grid grid-cols-4 gap-2">${MODES.map(([k,i],n)=>h`<button key=${k} onClick=${()=>setMode(n)} class=${"chip "+(n===mode?"on":"")}><div class="flex justify-center mb-1.5"><${Gi} n=${i} t=${n===mode?"gold":"slate"} s=${40} z=${20}/></div>${k}</button>`)}</div>
   <label class="block text-xs mu font-semibold">Durée de mon trajet (min)<div class="mt-1"><input type="number" min="1" value=${mins} onChange=${e=>setMins(e.target.value)}/></div></label>
   <p class="text-xs mu">Trajet ${+mins||0} min + 5 min de marge = ${total} min avant la séance.</p>
   <button onClick=${()=>setSnooze(snooze+5)} class="btn b-ghost w-full"><${Ic} n="clock" s=${16}/>Reporter le rappel de 5 min</button></div>`;
}

const BADGES=[["flame","Série en feu","5 à l’heure d’affilée",5],["zap","Lève-tôt","10 arrivées à l’heure",10],["award","Habitude de fer","15 d’affilée",15],["gem","Diamant","30 d’affilée",30],["sunrise","Patrouille de l’aube","8 arrivées avant 8h30",8]];
function Rewards({streak,score,hist,rank,meId,points,buys,buy,subjects}){
  const [sub,setSub]=useState("");const [msg,setMsg]=useState("");
  const days=hist.slice(-21);const DC={ok:"d-ok",late:"d-late",absent:"d-absent"};
  return h`<div class="grid gap-4 md:grid-cols-5"><div class="space-y-4 md:col-span-3">
   <div class="grid grid-cols-2 gap-4"><div class="card p-5 text-center"><${Gi} n="flame" t="amber" s=${56} z=${28} cls="mx-auto"/><p class="text-4xl font-semibold t-gold mt-2">${points}</p><p class="text-xs mu font-semibold mt-1">Points Streak</p><p class="text-[11px] mu mt-1">Série en cours : ${streak} à l’heure d’affilée</p></div>
    <div class="card p-5 text-center"><div class="relative w-20 h-20 mx-auto"><svg viewBox="0 0 36 36" class="w-20 h-20 -rotate-90" style=${{filter:"drop-shadow(0 0 8px rgba(212,175,55,.45))"}}><circle cx="18" cy="18" r="15.9" fill="none" stroke="currentColor" class="mu opacity-20" strokeWidth="3.5"/><circle cx="18" cy="18" r="15.9" fill="none" stroke="#D4AF37" strokeWidth="3.5" strokeLinecap="round" strokeDasharray=${score+" 100"}/></svg><span class="absolute inset-0 grid place-items-center text-xl font-semibold">${score}%</span></div><p class="text-xs mu font-semibold mt-2">Score de fiabilité</p></div></div>
   <div class="card p-5"><div class="flex justify-between mb-3"><h3 class="font-semibold">Badges</h3><span class="text-xs mu">${BADGES.filter(b=>streak>=b[3]).length}/${BADGES.length} débloqués</span></div>
    <div class="grid grid-cols-3 sm:grid-cols-5 gap-3">${BADGES.map(([e,n,d,t])=>{const on=streak>=t;return h`<div key=${n} class=${"rounded-xl p-3 text-center border "+(on?"panel-gold":"panel")}><${Gi} n=${e} t=${on?"gold":"slate"} s=${44} z=${22} dim=${!on} cls="mx-auto"/><p class="text-xs font-semibold mt-2">${n}</p><p class="text-[10px] mu">${on?"Débloqué":d}</p></div>`})}</div></div>
   <div class="card p-5"><h3 class="font-semibold mb-3">Mes dernières séances</h3>${days.length===0?h`<p class="text-sm mu">Aucune séance enregistrée pour le moment.</p>`:h`<div class="grid grid-cols-7 gap-1.5">${days.map((d,i)=>h`<div key=${i} class=${"aspect-square rounded-md "+DC[d]} title=${{ok:"À l’heure",late:"En retard",absent:"Absent"}[d]}></div>`)}</div>`}</div></div>
   <div class="md:col-span-2 space-y-4"><div class="card p-5 space-y-3"><div class="flex justify-between items-center gap-2"><h3 class="font-semibold inline-flex items-center gap-2"><${Ic} n="bag" s=${18}/>Boutique Récompenses</h3><${Pill} c="tn-gold" i="flame">${points}<//></div><p class="text-xs mu">+10 points à chaque pointage à l’heure.</p>
    <div class="panel p-3 space-y-2"><div class="flex justify-between items-center gap-2"><div class="flex items-center gap-3"><${Gi} n="coffee" t="amber" s=${40} z=${20}/><div><p class="text-sm font-semibold">1 café offert</p><p class="text-xs mu">1 200 points · ticket utilisable à la cafétéria</p></div></div><button disabled=${points<1200} onClick=${()=>setMsg(buy("cafe")?"Ticket café généré : voir « Mes tickets et bonus ».":"")} class="btn text-xs b-gold">Échanger</button></div><div class="bar"><div class="fill" style=${{width:Math.min(100,points/12)+"%"}}></div></div></div>
    <div class="panel p-3 space-y-2"><div class="flex items-center gap-3"><${Gi} n="grad" t="blue" s=${40} z=${20}/><div><p class="text-sm font-semibold">+1 point bonus sur une matière</p><p class="text-xs mu">2 500 points · matière de votre choix</p></div></div>
     <select value=${sub} onChange=${e=>setSub(e.target.value)}><option value="">${subjects.length?"Choisir une matière":"Aucune matière disponible"}</option>${subjects.map(x=>h`<option key=${x}>${x}</option>`)}</select>
     <button disabled=${points<2500||!sub} onClick=${()=>{if(buy("bonus",sub)){setMsg("Bonus validé sur "+sub+".");setSub("")}}} class="btn w-full text-xs b-gold">Échanger 2 500 points</button><div class="bar"><div class="fill" style=${{width:Math.min(100,points/25)+"%"}}></div></div></div>
    ${msg&&h`<p class="text-xs t-ok font-medium inline-flex items-center gap-1.5"><${Ic} n="check" s=${14}/>${msg}</p>`}</div>
    <div class="card p-5"><h3 class="font-semibold mb-3">Mes tickets et bonus</h3>${buys.length===0&&h`<p class="text-sm mu">Aucun échange pour le moment.</p>`}
     ${buys.map(b=>h`<div key=${b.id} class="py-2.5 border-b ln last:border-0 text-sm"><div class="flex justify-between gap-2"><span class="font-semibold inline-flex items-center gap-2"><${Ic} n=${b.kind==="cafe"?"coffee":"grad"} s=${16}/>${b.kind==="cafe"?"Café offert":"+1 point · "+b.subj}</span><span class="text-xs mu">−${b.cost} points</span></div>${b.kind==="cafe"?h`<p class="font-mono text-xs mt-1 soft rounded-lg px-2 py-1 inline-block">${b.code}</p>`:h`<p class="text-xs t-ok">Bonus validé</p>`}<p class="text-[11px] mu">${DL(b.ts)}</p></div>`)}</div>
    <div class="card p-5"><h3 class="font-semibold mb-3 inline-flex items-center gap-2"><${Ic} n="trophy" s=${18}/>Classement de la classe</h3>${rank.length===0&&h`<p class="text-sm mu">Aucun classement.</p>`}${rank.map((r,i)=>h`<div key=${r.id} class=${"flex items-center justify-between py-1.5 text-sm "+(r.id===meId?"font-semibold t-gold":"")}><span class="flex items-center gap-2.5"><span class=${"rk "+(i<3?"rk"+(i+1):"")}>${i+1}</span>${r.id===meId?"Vous":r.n}</span><span class="inline-flex items-center gap-1"><${Ic} n="flame" s=${14}/>${r.s}</span></div>`)}</div></div></div>`;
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
   ${[["Taux de présence",tot?Math.round((agg.ok+agg.late)/tot*100)+"%":"—","t-ok",tot+" pointage(s)","checkc","emerald"],["Retards",String(agg.late),"t-late","Total enregistré","clock","amber"],["Personnes à risque",String(risky.length),"t-bad","Limite : "+LIMIT+" absences","warn","rose"],["Justificatifs en attente",String(pend),"t-gold","À examiner","clip","gold"]].map(([l,v,c,s,i,tn])=>h`<div key=${l} class="card p-4 flex items-start justify-between gap-2"><div class="min-w-0"><p class="text-xs mu font-semibold">${l}</p><p class=${"text-3xl font-semibold mt-1 "+c}>${v}</p><p class="text-xs mu">${s}</p></div><${Gi} n=${i} t=${tn} s=${40} z=${20}/></div>`)}</div>
   <div class="grid gap-4 lg:grid-cols-5"><div class="card p-5 lg:col-span-3"><div class="flex justify-between mb-4"><h3 class="font-semibold">Retards et absences par heure</h3><span class="text-xs mu">nombre d’incidents</span></div>
    ${slots.length===0?h`<p class="text-sm mu text-center py-12">Aucune donnée pour le moment.</p>`:h`<div class="flex items-end gap-2 h-44">${slots.map(([t,v])=>h`<div key=${t} class="flex-1 flex flex-col items-center justify-end h-full gap-1"><span class="text-xs font-semibold">${v}</span><div class=${"w-full rounded-t-md "+(v===max?"bv-hi":"bv-lo")} style=${{height:v/max*80+"%"}}></div><span class="text-[11px] mu">${t}h</span></div>`)}</div>`}</div>
   <div class="card p-5 lg:col-span-2"><h3 class="font-semibold mb-3 inline-flex items-center gap-2"><${Ic} n="warn" s=${18} g="amber"/>Alertes précoces</h3>
    ${risky.length===0&&h`<p class="text-sm mu">Personne près du seuil.</p>`}
    ${risky.map(p=>h`<div key=${p.id} class="py-2.5 border-b ln last:border-0"><div class="flex justify-between items-center gap-2"><div><p class="text-sm font-semibold">${p.n}</p><p class=${"text-xs "+(p.a>=LIMIT?"t-bad":"t-late")}>${p.a}/${LIMIT} absences non justifiées</p></div>
     <button disabled=${sent[p.id]} onClick=${()=>setSent({...sent,[p.id]:1})} class=${"btn text-xs "+(sent[p.id]?"b-ghost":"b-gold")}><${Ic} n=${sent[p.id]?"check":"send"} s=${14}/>${sent[p.id]?"Rappel envoyé":"Envoyer un rappel"}</button></div></div>`)}</div></div>
   <div class="card p-5 flex items-center justify-between gap-3 flex-wrap"><div><h3 class="font-semibold">Justificatifs à traiter</h3><p class="text-xs mu">${pend} en attente de décision</p></div><button onClick=${goJ} class="btn b-gold">Ouvrir la vue<${Ic} n="right" s=${16}/></button></div></div>`;
}

function Seances({users,sessions,setSessions,now}){
  const profs=users.filter(u=>u.role==="Professeur"&&u.status==="Actif");
  const lv=ms=>new Date(ms-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,16);
  const blank=()=>({subj:"",room:"",profId:"",when:lv(Math.ceil(Date.now()/36e5)*36e5),dur:120});
  const [f,setF]=useState(blank);const [err,setErr]=useState("");const pid=profs.some(p=>p.id===f.profId)?f.profId:(profs[0]?profs[0].id:"");
  const add=()=>{if(!f.subj.trim()||!f.room.trim())return setErr("Matière et salle obligatoires.");if(!pid)return setErr("Créez d’abord un compte Professeur (onglet Utilisateurs).");const st=new Date(f.when).getTime();if(!st)return setErr("Date et heure invalides.");
    setSessions(x=>[...x,{id:"s"+Date.now(),subj:f.subj.trim(),room:f.room.trim(),profId:pid,start:st,dur:Math.max(15,+f.dur||120),closed:false}]);setF(blank());setErr("")};
  const list=[...sessions].sort((a,b)=>a.start-b.start);const pn=id=>(users.find(u=>u.id===id)||{name:"Professeur supprimé"}).name;
  return h`<div class="grid gap-4 lg:grid-cols-5"><div class="card p-5 lg:col-span-2 space-y-3"><h3 class="font-semibold">Créer une séance</h3>
   <label class="block text-xs mu font-semibold">Matière<div class="mt-1"><input value=${f.subj} onChange=${e=>setF({...f,subj:e.target.value})} placeholder="ex. Algorithmique"/></div></label>
   <div class="grid grid-cols-2 gap-3"><label class="block text-xs mu font-semibold">Salle<div class="mt-1"><input value=${f.room} onChange=${e=>setF({...f,room:e.target.value})}/></div></label>
   <label class="block text-xs mu font-semibold">Durée (min)<div class="mt-1"><input type="number" min="15" value=${f.dur} onChange=${e=>setF({...f,dur:e.target.value})}/></div></label></div>
   <label class="block text-xs mu font-semibold">Professeur<div class="mt-1"><select value=${pid} onChange=${e=>setF({...f,profId:e.target.value})}>${profs.length===0&&h`<option value="">Aucun professeur</option>`}${profs.map(p=>h`<option key=${p.id} value=${p.id}>${p.name}</option>`)}</select></div></label>
   <label class="block text-xs mu font-semibold">Date et heure de début<div class="mt-1"><input type="datetime-local" value=${f.when} onChange=${e=>setF({...f,when:e.target.value})}/></div></label>
   ${err&&h`<p class="text-xs t-bad font-medium">${err}</p>`}<button onClick=${add} class="btn w-full b-gold"><${Ic} n="plus" s=${16}/>Ajouter la séance</button></div>
   <div class="card p-5 lg:col-span-3"><h3 class="font-semibold mb-3">Séances programmées (${list.length})</h3>${list.length===0&&h`<p class="text-sm mu text-center py-6">Aucune séance. Créez-en une pour démarrer.</p>`}
    ${list.map(x=>h`<div key=${x.id} class="py-2.5 border-b ln last:border-0 flex items-center justify-between gap-2 flex-wrap"><div class="min-w-0"><p class="text-sm font-semibold">${x.subj} · salle ${x.room}</p><p class="text-xs mu">${DL(x.start)} · ${x.dur} min · ${pn(x.profId)}</p></div>
     <div class="flex items-center gap-2"><${Pill} c=${x.closed?TONE.bad:now<x.start?TONE.mu:now<endOf(x)?TONE.info:TONE.ok}>${x.closed?"Clôturée":now<x.start?"À venir":now<endOf(x)?"En cours":"Terminée"}<//><button onClick=${()=>setSessions(sessions.filter(y=>y.id!==x.id))} class="btn text-xs px-2.5 py-1.5 b-soft-bad"><${Ic} n="trash" s=${14}/>Supprimer</button></div></div>`)}</div></div>`;
}

function Justifs({me,entries,justifs,add}){
  const mine=entries.filter(e=>e.uid===me);const opts=mine.filter(e=>!justifs.some(j=>j.eid===e.id&&j.s!=="rejected"));
  const blank={eid:"",reason:MOTIFS[0],comment:"",file:null};
  const [f,setF]=useState(blank);const [busy,setBusy]=useState(false);const [pct,setPct]=useState(0);const [msg,setMsg]=useState("");const [err,setErr]=useState(null);const [prev,setPrev]=useState("");
  const eid=opts.some(o=>o.id===f.eid)?f.eid:(opts[0]?opts[0].id:"");const myJ=justifs.filter(j=>j.uid===me);
  useEffect(()=>{if(f.file&&/^image\//.test(f.file.type)){const u=URL.createObjectURL(f.file);setPrev(u);return()=>URL.revokeObjectURL(u)}setPrev("")},[f.file]);
  const pick=e=>{const fl=e.target.files[0];setErr(null);setMsg("");
    if(!fl){setF(p=>({...p,file:null}));return}
    const ext=(fl.name.split(".").pop()||"").toLowerCase();const mime=fl.type||EXT_MIME[ext]||"";
    const bad=er=>{e.target.value="";setF(p=>({...p,file:null}));setErr(er)};
    if(!OK_MIME.includes(mime))return bad({t:"Format non accepté",d:"Formats autorisés : JPG, PNG, WEBP ou PDF."});
    if(fl.size===0)return bad({t:"Fichier vide",d:"« "+fl.name+" » ne contient aucune donnée."});
    if(fl.size>MAX_BYTES)return bad({t:"Fichier trop volumineux",d:"« "+fl.name+" » pèse "+fmtSize(fl.size)+". La taille maximale autorisée est de 5 Mo."});
    setF(p=>({...p,file:fl}))};
  const send=async()=>{if(!eid||busy)return;const fl=f.file;
    if(!fl)return setErr({t:"Document manquant",d:"Ajoutez un fichier (PDF, JPG, PNG ou WEBP)."});
    if(fl.size>MAX_BYTES)return setErr({t:"Fichier trop volumineux",d:"La taille maximale autorisée est de 5 Mo."});
    const e=mine.find(x=>x.id===eid);if(!e)return setErr({t:"Séance introuvable",d:"Cette séance n’est plus à justifier."});
    setErr(null);setMsg("");setPct(0);setBusy(true);
    try{
      const d=await upFile(fl,setPct);
      add({id:"j"+Date.now(),uid:me,eid,reason:f.reason,comment:f.comment.trim(),file:fl.name,fid:d.fid,mime:d.mime,size:d.size,s:"pending",at:Date.now(),sess:{subj:e.subj,ts:e.ts,type:e.type,min:e.min}});
      setF(blank);setMsg("Justificatif envoyé, en attente de validation.");
    }catch(x){setErr({t:"Envoi impossible",d:x.message||"Réessayez dans un instant."})}
    setBusy(false)};
  return h`<div class="grid gap-4 md:grid-cols-5"><div class="card p-5 md:col-span-3 space-y-4"><h2 class="text-xl font-semibold">Déposer un justificatif</h2>
   ${opts.length===0?h`<p class="text-sm mu panel p-4">Aucune séance à justifier pour le moment. Vos retards et absences apparaîtront ici.</p>`:h`
   <label class="block text-xs mu font-semibold">Séance concernée<div class="mt-1"><select value=${eid} onChange=${e=>setF({...f,eid:e.target.value})}>${opts.map(o=>h`<option key=${o.id} value=${o.id}>${DL(o.ts)} · ${o.subj} · ${o.type==="Retard"?o.min+" min de retard":"absence"}</option>`)}</select></div></label>
   <label class="block text-xs mu font-semibold">Motif<div class="mt-1"><select value=${f.reason} onChange=${e=>setF({...f,reason:e.target.value})}>${MOTIFS.map(m=>h`<option key=${m}>${m}</option>`)}</select></div></label>
   <label class="block text-xs mu font-semibold">Commentaire<div class="mt-1"><textarea rows="3" value=${f.comment} onChange=${e=>setF({...f,comment:e.target.value})} placeholder="Précisions pour l’administration…"></textarea></div></label>
   <div class="space-y-2"><p class="text-xs mu font-semibold">Document justificatif</p>
    <div class="drop"><input key=${justifs.length} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange=${pick} disabled=${busy} aria-label="Choisir un document justificatif" class="absolute inset-0 w-full h-full opacity-0" style=${{cursor:"pointer"}}/>
     <${Gi} n="upload" t="gold" s=${56} z=${26} cls="mx-auto mb-3"/>
     <p class="text-sm font-semibold">Déposez un fichier ou <span class="t-gold underline">parcourez</span></p>
     <p class="text-xs mu mt-1">JPG, PNG, WEBP ou PDF · 5 Mo maximum · le fichier est conservé tel quel, sans compression</p></div>
    ${f.file&&h`<div class="panel p-3 flex items-center gap-3"><${Gi} n=${/^image\//.test(f.file.type)?"image":"file"} t=${/^image\//.test(f.file.type)?"blue":"rose"} s=${40} z=${20}/><div class="min-w-0 flex-1"><p class="text-sm font-medium truncate">${f.file.name}</p><p class="text-xs mu">${fmtSize(f.file.size)} · ${busy?"Envoi "+pct+" %":"Prêt à l’envoi"}</p></div>${busy?h`<${Pill} c=${TONE.late} i="clock">Envoi<//>`:h`<${Pill} c=${TONE.ok} i="check">Prêt<//>`}</div>`}
    ${prev&&h`<img src=${prev} alt="Aperçu du justificatif" class="max-h-40 rounded-xl border ln"/>`}
    ${busy&&h`<div class="bar"><div class="fill" style=${{width:pct+"%",transition:"width .2s linear"}}></div></div>`}</div>
   <button disabled=${busy} onClick=${send} class="btn w-full b-gold py-3"><${Ic} n="send" s=${16}/>${busy?"Envoi en cours…":"Envoyer le justificatif"}</button>`}
   ${err&&h`<div class="pop panel-bad p-3 flex items-start gap-3" role="alert"><${Gi} n="warn" t="rose" s=${40} z=${20}/><div class="min-w-0"><p class="text-sm font-semibold t-bad">${err.t}</p><p class="text-xs mu mt-0.5">${err.d}</p></div></div>`}
   ${msg&&h`<p class="text-xs font-medium inline-flex items-center gap-1.5 t-ok"><${Ic} n="checkc" s=${14}/>${msg}</p>`}</div>
   <div class="card p-5 md:col-span-2"><h3 class="font-semibold mb-3">Mes justificatifs</h3>${myJ.length===0&&h`<p class="text-sm mu">Aucun justificatif envoyé.</p>`}
    ${myJ.map(j=>h`<div key=${j.id} class="py-2.5 border-b ln last:border-0 space-y-1"><div class="flex justify-between gap-2 items-start"><p class="text-sm font-semibold">${SX(j).subj} · ${j.reason}</p><${Pill} c=${JSt(j.s)[1]} i=${JSt(j.s)[2]}>${JSt(j.s)[0]}<//></div>
     <p class="text-xs mu">${DL(SX(j).ts)} · ${SX(j).type==="Retard"?SX(j).min+" min de retard":"absence"}</p><p class="text-xs mu inline-flex items-center gap-1"><${Ic} n="clip" s=${12}/>${j.file||"Document"}${j.size?" · "+fmtSize(j.size):""}</p>${j.comment&&h`<p class="text-xs">“${j.comment}”</p>`}
     ${j.s==="rejected"&&h`<p class="text-[11px] t-bad">Refusé par l’administration : vous pouvez redéposer un justificatif.</p>`}</div>`)}</div></div>`;
}

const MISSING={none:"Aucun fichier n’a été enregistré pour ce justificatif (dépôt ancien). Vous pouvez tout de même le traiter, ou demander à l’étudiant de le redéposer.",gone:"Le fichier n’est plus disponible sur le serveur. Vous pouvez tout de même traiter la demande, ou demander à l’étudiant de le redéposer."};
function DocView({j}){
  const src=fileUrl(j);const mime=j.mime||(j.fid?EXT_MIME[j.fid.split(".").pop()]:"")||"";
  const isImg=!!src&&/^image\//.test(mime),isPdf=!!src&&mime==="application/pdf";
  const box=useRef(null);const [st,setSt]=useState(isImg||isPdf?"load":"none");const [info,setInfo]=useState("");
  useEffect(()=>{
    if(!isPdf)return;let dead=false,doc=null;setSt("load");setInfo("");
    (async()=>{
      try{
        let data;
        if(src.startsWith("data:")){const b=atob(src.split(",")[1]);data=new Uint8Array(b.length);for(let i=0;i<b.length;i++)data[i]=b.charCodeAt(i)}
        else{const r=await fetch(src);if(!r.ok){if(!dead)setSt(r.status===404?"gone":"err");return}data=new Uint8Array(await r.arrayBuffer())}
        if(dead)return;
        pdfjsLib.GlobalWorkerOptions.workerSrc=pdfWorker;
        doc=await pdfjsLib.getDocument({data}).promise;if(dead)return;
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
    })();
    return()=>{dead=true;if(doc)doc.destroy()};
  },[src,isPdf]);
  const missing=st==="none"||st==="gone";
  return h`<div class="space-y-2">
   ${isImg&&!missing&&h`<div>${st==="load"&&h`<p class="text-xs mu text-center py-2">Chargement de l’image…</p>`}<img src=${src} alt=${j.file||"Justificatif"} onLoad=${()=>setSt("ok")} onError=${()=>setSt("gone")} class="w-full max-h-[60vh] object-contain rounded-xl bg-white"/></div>`}
   ${isPdf&&h`<div><div ref=${box} class=${"overflow-y-auto rounded-xl soft p-2"+(missing||st==="err"?" hidden":"")} style=${{maxHeight:"60vh"}}></div>
    ${st==="load"&&h`<p class="text-xs mu text-center py-2">Chargement du PDF…</p>`}
    ${st==="err"&&h`<p class="text-xs t-bad text-center py-2">Impossible d’afficher ce PDF. Utilisez « Télécharger le fichier ».</p>`}
    ${st==="ok"&&info&&h`<p class="text-[11px] mu text-center">${info}</p>`}</div>`}
   ${missing&&h`<div class="panel p-4 text-center space-y-2"><${Gi} n="file" t="slate" s=${48} z=${24} cls="mx-auto"/><p class="text-sm font-semibold">Document indisponible</p><p class="text-xs mu">${MISSING[st]}</p></div>`}
   ${src&&!missing&&h`<a download=${j.file||"justificatif"} href=${src} class="btn b-gold w-full text-center"><${Ic} n="download" s=${16}/>Télécharger le fichier</a>`}</div>`;
}

function Absences({users,entries,justifs,decide}){
  const [flt,setFlt]=useState("pending");const [ty,setTy]=useState("Tous");const [jf,setJf]=useState("Tous");const [open,setOpen]=useState(null);
  const nm=id=>(users.find(u=>u.id===id)||{name:"Compte supprimé"}).name;const vj=justifs.find(j=>j.id===open);const jOf=id=>justifs.find(j=>j.eid===id);
  const lab=e=>{const j=jOf(e.id);return j?{pending:"En attente",approved:"Justifié",rejected:"Refusé"}[j.s]:"Non justifié"};
  const LT={"Justifié":TONE.ok,"En attente":TONE.late,"Refusé":TONE.bad,"Non justifié":TONE.mu};
  const c=k=>justifs.filter(j=>j.s===k).length;const list=justifs.filter(j=>flt==="all"||j.s===flt);
  const rows=entries.filter(e=>(ty==="Tous"||e.type===ty)&&(jf==="Tous"||lab(e)===jf));const auto={width:"auto"};
  return h`<div class="space-y-4"><div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
   ${[["En attente",c("pending"),"t-late","clock","amber"],["Validés",c("approved"),"t-ok","check","emerald"],["Refusés",c("rejected"),"t-bad","x","rose"],["Non justifiés",entries.filter(e=>!jOf(e.id)).length,"t-gold","file","gold"]].map(([l,v,t,i,tn])=>h`<div key=${l} class="card p-4 flex items-start justify-between gap-2"><div><p class="text-xs mu font-semibold">${l}</p><p class=${"text-3xl font-semibold mt-1 "+t}>${v}</p></div><${Gi} n=${i} t=${tn} s=${40} z=${20}/></div>`)}</div>
   <div class="card p-5"><div class="flex justify-between items-center gap-2 flex-wrap mb-3"><h3 class="font-semibold inline-flex items-center gap-2"><${Ic} n="clip" s=${18}/>Justificatifs reçus <span class="text-xs mu font-normal">· temps réel</span></h3>
    <div class="flex gap-1 flex-wrap">${[["pending","En attente"],["approved","Validés"],["rejected","Refusés"],["all","Tous"]].map(([k,l])=>h`<button key=${k} onClick=${()=>setFlt(k)} class=${"btn text-xs px-2.5 py-1.5 "+(flt===k?"b-gold":"b-ghost")}>${l}</button>`)}</div></div>
    ${list.length===0&&h`<p class="text-sm mu text-center py-4">Aucun justificatif dans cette catégorie.</p>`}
    <div class="space-y-2">${list.map(j=>h`<div key=${j.id} class="panel p-3 space-y-2"><div class="flex items-start justify-between gap-2 flex-wrap"><div class="min-w-0"><p class="text-sm font-semibold">${nm(j.uid)} · ${j.reason}</p><p class="text-xs mu">${SX(j).subj} · ${DL(SX(j).ts)} · ${SX(j).type==="Retard"?SX(j).min+" min de retard":"absence"}</p></div><${Pill} c=${JSt(j.s)[1]} i=${JSt(j.s)[2]}>${JSt(j.s)[0]}<//></div>
     ${j.comment&&h`<p class="text-xs">“${j.comment}”</p>`}
     <div class="flex gap-2 flex-wrap items-center"><button onClick=${()=>setOpen(j.id)} class="btn b-ghost text-xs px-2.5 py-1.5"><${Ic} n="eye" s=${14}/>Voir le document</button><span class="text-xs mu truncate inline-flex items-center gap-1"><${Ic} n="clip" s=${12}/>${j.file||"—"}</span>
      ${j.s!=="approved"&&h`<button onClick=${()=>decide(j.id,"approved")} class="btn b-ok text-xs px-3 py-1.5"><${Ic} n="check" s=${14}/>Accepter</button>`}${j.s!=="rejected"&&h`<button onClick=${()=>decide(j.id,"rejected")} class="btn b-bad text-xs px-3 py-1.5"><${Ic} n="x" s=${14}/>Refuser</button>`}</div>
</div>`)}</div></div>
   <div class="card p-5"><div class="flex items-center gap-2 flex-wrap mb-3"><h3 class="font-semibold flex-1 inline-flex items-center gap-2"><${Ic} n="clock" s=${18}/>Registre des retards et absences</h3>
    <select style=${auto} value=${ty} onChange=${e=>setTy(e.target.value)}>${["Tous","Retard","Absence"].map(x=>h`<option key=${x} value=${x}>${x==="Tous"?"Tous les types":x+"s"}</option>`)}</select>
    <select style=${auto} value=${jf} onChange=${e=>setJf(e.target.value)}>${["Tous","Non justifié","En attente","Justifié","Refusé"].map(x=>h`<option key=${x} value=${x}>${x==="Tous"?"Toutes justifications":x}</option>`)}</select></div>
    <p class="text-xs mu mb-2">${rows.length} entrée(s)</p>
    <div class="overflow-x-auto"><table class="w-full text-sm tbl" style=${{minWidth:"720px"}}><thead><tr class="text-left">${["Étudiant","Matière","Date / heure","Type","Durée","Justification"].map(x=>h`<th key=${x} class="pr-3">${x}</th>`)}</tr></thead><tbody>
    ${rows.map(e=>h`<tr key=${e.id} class="border-t ln"><td class="py-2.5 pr-3 font-semibold">${nm(e.uid)}${e.live&&h`<span class="ml-1.5 text-[10px] t-ok">en direct</span>`}</td><td class="pr-3">${e.subj}</td><td class="pr-3 whitespace-nowrap">${DL(e.ts)}</td>
     <td class="pr-3"><${Pill} c=${e.type==="Retard"?TONE.late:TONE.bad}>${e.type}<//></td><td class="pr-3 whitespace-nowrap">${e.type==="Retard"?e.min+" min de retard":e.min+" min manquées"}</td><td><${Pill} c=${LT[lab(e)]}>${lab(e)}<//></td></tr>`)}</tbody></table>
    ${rows.length===0&&h`<p class="text-sm mu text-center py-6">Aucune entrée.</p>`}</div></div>${vj&&h`<div class="ov" onClick=${()=>setOpen(null)}><div class="card p-5 w-full max-w-lg max-h-[90vh] overflow-y-auto space-y-3 pop" onClick=${e=>e.stopPropagation()}>
   <div class="flex justify-between items-start gap-2"><div><h3 class="font-semibold">Justificatif de ${nm(vj.uid)}</h3><p class="text-xs mu">Déposé le ${DL(vj.at)}</p></div><${Pill} c=${JSt(vj.s)[1]} i=${JSt(vj.s)[2]}>${JSt(vj.s)[0]}<//></div>
   <div class="grid grid-cols-2 gap-2">${[["Matière",SX(vj).subj],["Séance",DL(SX(vj).ts)],["Type",SX(vj).type==="Retard"?"Retard de "+SX(vj).min+" min":"Absence"],["Motif",vj.reason]].map(([l,v])=>h`<div key=${l} class="panel p-2.5"><p class="text-[11px] mu font-semibold">${l}</p><p class="text-sm font-semibold">${v}</p></div>`)}</div>
   <div class="panel p-3"><p class="text-[11px] mu font-semibold mb-1">Commentaire</p><p class="text-sm">${vj.comment||"Aucun commentaire."}</p></div>
   <div><p class="text-[11px] mu font-semibold mb-1">Document joint · ${vj.file||"—"}</p>
    <${DocView} key=${vj.id} j=${vj}/></div>
   <div class="flex gap-2 justify-end flex-wrap"><button onClick=${()=>setOpen(null)} class="btn b-ghost">Fermer</button>${vj.s!=="rejected"&&h`<button onClick=${()=>{decide(vj.id,"rejected");setOpen(null)}} class="btn b-bad"><${Ic} n="x" s=${16}/>Refuser</button>`}${vj.s!=="approved"&&h`<button onClick=${()=>{decide(vj.id,"approved");setOpen(null)}} class="btn b-ok"><${Ic} n="check" s=${16}/>Accepter</button>`}</div></div></div>`}</div>`;
}

function Ranking({users,streakOf}){
  const L=users.filter(u=>u.role==="Étudiant"&&u.status==="Actif").map(u=>({u,s:streakOf(u.id)})).sort((a,b)=>b.s-a.s||a.u.name.localeCompare(b.u.name));const mx=Math.max(1,...L.map(x=>x.s));
  return h`<div class="card p-5"><h3 class="font-semibold mb-1 inline-flex items-center gap-2"><${Ic} n="trophy" s=${18} g="gold"/>Classement des plus assidus</h3><p class="text-xs mu mb-3">Solde de points Streak (+10 par pointage à l’heure) · en direct</p>${L.length===0&&h`<p class="text-sm mu">Aucun étudiant actif.</p>`}
   ${L.map(({u,s},i)=>h`<div key=${u.id} class="flex items-center gap-3 py-1.5"><span class=${"rk "+(i<3?"rk"+(i+1):"")}>${i+1}</span><span class="w-36 text-sm font-semibold truncate">${u.name}</span><div class="flex-1 bar"><div class="fill" style=${{width:s/mx*100+"%"}}></div></div><${Pill} c=${SC(s)} i="flame">${s}<//></div>`)}</div>`;
}

const SEED=[{id:"u1",name:"Administrateur",role:"Admin",user:"admin",pass:"admin123",status:"Actif"}];
const RKEY={"Étudiant":"student","Professeur":"prof","Admin":"admin"};
const RLBL={student:"Étudiant",prof:"Professeur",admin:"Admin"};
const SPACE={student:["grad","Espace Étudiant"],prof:["board","Espace Professeur"],admin:["shield","Espace Administration"]};

function Login({role,users,onLogin,back}){
  const [u,setU]=useState("");const [pw,setPw]=useState("");const [err,setErr]=useState("");const [show,setShow]=useState(false);
  const submit=()=>{const f=users.find(x=>x.user.toLowerCase()===u.trim().toLowerCase());
    if(!f||f.pass!==pw)return setErr("Identifiant ou mot de passe incorrect.");
    if(f.role!==RLBL[role])return setErr("Ce compte n’a pas accès à cet espace.");
    if(f.status!=="Actif")return setErr("Ce compte est suspendu. Contactez l’administration.");
    onLogin(f.id)};
  const key=e=>{if(e.key==="Enter")submit()};
  return h`<div class="flex-1 grid place-items-center px-4 py-10"><div class="card p-6 sm:p-8 w-full max-w-sm space-y-5">
   <div class="text-center"><div class="mb-5"><${Logo}/></div><h1 class="text-xl font-semibold">Connexion</h1><p class="text-sm mu mt-1 inline-flex items-center gap-1.5"><${Ic} n=${SPACE[role][0]} s=${15} g="gold"/>${SPACE[role][1]}</p></div>
   <label class="block text-xs mu font-semibold">Identifiant<div class="mt-1"><input value=${u} onChange=${e=>{setU(e.target.value);setErr("")}} onKeyDown=${key} placeholder="Identifiant" autoCapitalize="none" autoComplete="username"/></div></label>
   <label class="block text-xs mu font-semibold">Mot de passe<div class="mt-1 flex gap-2"><input type=${show?"text":"password"} value=${pw} onChange=${e=>{setPw(e.target.value);setErr("")}} onKeyDown=${key} placeholder="••••••••" autoComplete="current-password"/><button onClick=${()=>setShow(!show)} class="btn b-ghost px-3" aria-label=${show?"Masquer le mot de passe":"Afficher le mot de passe"}><${Ic} n=${show?"eyeoff":"eye"} s=${18}/></button></div></label>
   ${err&&h`<p class="text-xs t-bad font-medium inline-flex items-center gap-1.5"><${Ic} n="warn" s=${14}/>${err}</p>`}
   <button onClick=${submit} class="btn w-full b-gold py-3">Se connecter</button>
    <button onClick=${back} class="w-full text-xs mu inline-flex items-center justify-center gap-1.5"><${Ic} n="left" s=${14}/>Choisir un autre espace</button></div></div>`;
}

function Users({users,setUsers,meId,streakOf}){
  const [q,setQ]=useState("");const [rf,setRf]=useState("Tous");const [sf,setSf]=useState("Tous");
  const [shown,setShown]=useState({});const [m,setM]=useState(null);const [del,setDel]=useState(null);const [err,setErr]=useState("");
  const list=users.filter(u=>(rf==="Tous"||u.role===rf)&&(sf==="Tous"||u.status===sf)&&(u.name+" "+u.user).toLowerCase().includes(q.toLowerCase()));
  const RT={"Étudiant":TONE.info,"Professeur":TONE.ok,"Admin":"tn-vio"};
  const open=u=>{setErr("");setM(u?{...u}:{id:null,name:"",role:"Étudiant",user:"",pass:"",status:"Actif"})};
  const save=()=>{const d={...m,name:m.name.trim(),user:m.user.trim()};
    if(!d.name||!d.user||!d.pass)return setErr("Tous les champs sont obligatoires.");
    if(users.some(x=>x.id!==d.id&&x.user.toLowerCase()===d.user.toLowerCase()))return setErr("Cet identifiant existe déjà.");
    setUsers(d.id?users.map(x=>x.id===d.id?{...x,...d}:x):[...users,{...d,id:"u"+Date.now()}]);setM(null)};
  const auto={width:"auto"};const self=m&&m.id===meId;
  return h`<div><div class="card p-5"><h3 class="font-semibold mb-1">Base de données Utilisateurs</h3><p class="text-xs mu mb-4">Les comptes créés ici peuvent se connecter immédiatement.</p>
   <div class="flex flex-wrap items-center gap-2 mb-3"><div class="flex-1 min-w-[180px] relative"><span class="mu absolute" style=${{left:"12px",top:"50%",transform:"translateY(-50%)",pointerEvents:"none"}}><${Ic} n="search" s=${16}/></span><input style=${{paddingLeft:"2.4rem"}} placeholder="Rechercher un nom ou un identifiant…" value=${q} onChange=${e=>setQ(e.target.value)}/></div>
    <select style=${auto} value=${rf} onChange=${e=>setRf(e.target.value)}>${["Tous","Étudiant","Professeur","Admin"].map(r=>h`<option key=${r} value=${r}>${r==="Tous"?"Tous les rôles":r}</option>`)}</select>
    <select style=${auto} value=${sf} onChange=${e=>setSf(e.target.value)}>${["Tous","Actif","Suspendu"].map(r=>h`<option key=${r} value=${r}>${r==="Tous"?"Tous les statuts":r}</option>`)}</select>
    <button onClick=${()=>open()} class="btn b-gold"><${Ic} n="plus" s=${16}/>Ajouter un utilisateur</button></div>
   <p class="text-xs mu mb-2">${list.length} compte(s) sur ${users.length}</p>
   <div class="overflow-x-auto"><table class="w-full text-sm tbl" style=${{minWidth:"780px"}}><thead><tr class="text-left">${["Nom complet","Rôle","Identifiant","Code","Points Streak","Statut",""].map((c,i)=>h`<th key=${i} class="pr-3">${c}</th>`)}</tr></thead><tbody>
   ${list.map(u=>h`<tr key=${u.id} class="border-t ln"><td class="py-2.5 pr-3 font-semibold">${u.name}${u.id===meId?" (vous)":""}</td><td class="pr-3"><${Pill} c=${RT[u.role]}>${u.role}<//></td><td class="pr-3 font-mono text-xs">${u.user}</td>
    <td class="pr-3 font-mono text-xs whitespace-nowrap"><span class="inline-flex items-center gap-2">${shown[u.id]?u.pass:"•".repeat(Math.min(8,u.pass.length))}<button onClick=${()=>setShown({...shown,[u.id]:!shown[u.id]})} class="mu" aria-label=${shown[u.id]?"Masquer le code":"Afficher le code"}><${Ic} n=${shown[u.id]?"eyeoff":"eye"} s=${15}/></button></span></td>
    <td class="pr-3 whitespace-nowrap">${u.role==="Étudiant"?h`<${Pill} c=${SC(streakOf(u.id))} i="flame">${streakOf(u.id)}<//>`:h`<span class="mu">—</span>`}</td>
    <td class="pr-3"><${Pill} c=${u.status==="Actif"?TONE.ok:TONE.bad}>${u.status}<//></td>
    <td class="text-right whitespace-nowrap"><button onClick=${()=>open(u)} class="btn b-ghost text-xs px-2.5 py-1.5 mr-1"><${Ic} n="edit" s=${14}/>Modifier</button><button disabled=${u.id===meId} onClick=${()=>setDel(u)} class="btn text-xs px-2.5 py-1.5 b-soft-bad"><${Ic} n="trash" s=${14}/>Supprimer</button></td></tr>`)}</tbody></table>
   ${list.length===0&&h`<p class="text-sm mu text-center py-6">Aucun utilisateur trouvé.</p>`}</div></div>
   ${m&&h`<div class="ov"><div class="card p-5 w-full max-w-md space-y-3 pop"><h3 class="font-semibold">${m.id?"Modifier l’utilisateur":"Ajouter un utilisateur"}</h3>
    <label class="block text-xs mu font-semibold">Nom complet<div class="mt-1"><input value=${m.name} onChange=${e=>setM({...m,name:e.target.value})}/></div></label>
    <div class="grid grid-cols-2 gap-3"><label class="block text-xs mu font-semibold">Rôle<div class="mt-1"><select disabled=${self} value=${m.role} onChange=${e=>setM({...m,role:e.target.value})}>${["Étudiant","Professeur","Admin"].map(r=>h`<option key=${r}>${r}</option>`)}</select></div></label>
     <label class="block text-xs mu font-semibold">Statut<div class="mt-1"><select disabled=${self} value=${m.status} onChange=${e=>setM({...m,status:e.target.value})}><option>Actif</option><option>Suspendu</option></select></div></label></div>
    <label class="block text-xs mu font-semibold">Identifiant<div class="mt-1"><input value=${m.user} autoCapitalize="none" onChange=${e=>setM({...m,user:e.target.value})}/></div></label>
    <label class="block text-xs mu font-semibold">Code / Mot de passe<div class="mt-1"><input value=${m.pass} onChange=${e=>setM({...m,pass:e.target.value})}/></div></label>
    ${err&&h`<p class="text-xs t-bad font-medium">${err}</p>`}
    <div class="flex gap-2 justify-end"><button onClick=${()=>setM(null)} class="btn b-ghost">Annuler</button><button onClick=${save} class="btn b-gold">Enregistrer</button></div></div></div>`}
   ${del&&h`<div class="ov"><div class="card p-5 w-full max-w-sm space-y-3 pop"><h3 class="font-semibold">Supprimer ce compte ?</h3><p class="text-sm mu">${del.name} (${del.user}) ne pourra plus se connecter.</p>
    <div class="flex gap-2 justify-end"><button onClick=${()=>setDel(null)} class="btn b-ghost">Annuler</button><button onClick=${()=>{setUsers(users.filter(x=>x.id!==del.id));setDel(null)}} class="btn b-bad">Supprimer</button></div></div></div>`}</div>`;
}

function Rewds({users,buys}){
  const nm=id=>(users.find(u=>u.id===id)||{name:"Compte supprimé"}).name;
  return h`<div class="card p-5"><h3 class="font-semibold mb-1 inline-flex items-center gap-2"><${Ic} n="gift" s=${18} g="gold"/>Récompenses échangées</h3><p class="text-xs mu mb-3">${buys.filter(b=>b.kind==="cafe").length} café(s) · ${buys.filter(b=>b.kind==="bonus").length} bonus validé(s)</p>
   ${buys.length===0&&h`<p class="text-sm mu text-center py-6">Aucun échange pour le moment.</p>`}
   <div class="overflow-x-auto">${buys.length>0&&h`<table class="w-full text-sm tbl" style=${{minWidth:"560px"}}><thead><tr class="text-left">${["Étudiant","Récompense","Détail","Coût","Date"].map(x=>h`<th key=${x} class="pr-3">${x}</th>`)}</tr></thead><tbody>
   ${buys.map(b=>h`<tr key=${b.id} class="border-t ln"><td class="py-2.5 pr-3 font-semibold">${nm(b.uid)}</td><td class="pr-3"><span class="inline-flex items-center gap-2"><${Ic} n=${b.kind==="cafe"?"coffee":"grad"} s=${15}/>${b.kind==="cafe"?"Café offert":"+1 point bonus"}</span></td><td class="pr-3">${b.kind==="cafe"?h`<span class="font-mono text-xs">${b.code}</span>`:b.subj+" · validé"}</td><td class="pr-3 whitespace-nowrap">${b.cost} points</td><td class="whitespace-nowrap">${DL(b.ts)}</td></tr>`)}</tbody></table>`}</div></div>`;
}

function AdminSpace({users,setUsers,meId,justifs,decide,entries,streakOf,agg,sessions,setSessions,now,buys}){
  const [t,setT]=useState("dash");const pend=justifs.filter(j=>j.s==="pending").length;
  return h`<div><div class="flex gap-2 mb-4 flex-wrap">${[["dash","dash","Tableau de bord"],["users","users","Utilisateurs & Accès"],["ses","cal","Séances"],["rew","gift","Récompenses"],["just","clip","Justificatifs & absences"+(pend?" ("+pend+")":"")]].map(([k,i,l])=>h`<button key=${k} onClick=${()=>setT(k)} class=${"btn "+(t===k?"b-gold":"b-ghost")}><${Ic} n=${i} s=${16}/>${l}</button>`)}</div>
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
  if(!cur)return h`<${Shell}>${pending?h`<${Login} role=${pending} users=${users} onLogin=${id=>{setUid(id);setPending(null);setTab("checkin")}} back=${()=>setPending(null)}/>`:h`<${Welcome} pick=${setPending}/>`}<//>`;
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
  const TABS=[["checkin","Pointage","pin"],["commute","Trajet","tram"],["rewards","Série","flame"],["just","Justificatifs","clip"]];
  const nameOf=x=>x?(users.find(u=>u.id===x.profId)||{name:"Professeur"}).name:"";
  return h`<${Shell} nav=${stu}><div class="flex-1 pb-8"><header class="hdr sticky top-0 z-20 border-b ln">
   <div class="max-w-5xl mx-auto px-4 py-2 flex items-center gap-3"><div class="flex items-center gap-3"><${Logo} nav=${1}/><span class="hidden md:block w-px h-7" style=${{background:"var(--ln)"}}></span><span class="hidden md:block font-semibold tracking-tight">OnTime</span></div>
    ${stu&&h`<nav class="hidden sm:flex gap-1 ml-2">${TABS.map(([k,l,i])=>h`<button key=${k} onClick=${()=>setTab(k)} class=${"btn "+(tab===k?"b-gold":"b-flat")}><${Ic} n=${i} s=${16}/>${l}</button>`)}</nav>`}
    <div class="ml-auto flex items-center gap-2 text-sm min-w-0"><div class="text-right leading-tight min-w-0"><p class="font-semibold text-sm truncate">${cur.name}</p><p class="text-[11px] mu inline-flex items-center gap-1"><${Ic} n=${SPACE[role][0]} s=${11}/>${cur.role}</p></div>${stu&&h`<${Pill} c="tn-gold" i="flame">${pts(uid)}<//>`}
     <button onClick=${logout} class="btn b-ghost text-xs px-3 py-2" aria-label="Déconnexion"><${Ic} n="logout" s=${15}/><span class="hidden sm:inline">Déconnexion</span></button></div></div></header>
   <main class="max-w-5xl mx-auto px-4 pt-6"><div class="mb-5"><h1 class="text-2xl font-semibold">Bonjour, ${stu?cur.name.split(" ")[0]:cur.name}</h1><p class="text-sm mu mt-0.5">${cur.role} · ${new Date(now).toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"})} · ${T(now)}</p></div>
    ${stu&&tab==="checkin"&&h`<${CheckIn} now=${now} sess=${cs} checked=${checked} doCheck=${doCheck} pinFor=${pinFor} profName=${nameOf(cs)} goJ=${()=>setTab("just")} absentMark=${me.s==="absent"} agenda=${agenda}/>`}
    ${stu&&tab==="commute"&&h`<${Commute} now=${now} start=${cs?cs.start:null} checked=${checked}/>`}
    ${stu&&tab==="rewards"&&h`<${Rewards} points=${pts(uid)} buys=${buys.filter(b=>b.uid===uid)} buy=${buy} subjects=${[...new Set(sessions.map(x=>x.subj))]} streak=${streakOf(uid)} score=${scoreOf(uid)} hist=${hist(uid)} rank=${rank} meId=${uid}/>`}
    ${stu&&tab==="just"&&h`<${Justifs} me=${uid} entries=${entries} justifs=${justifs} add=${addJ}/>`}
    ${role==="prof"&&h`<${Prof} now=${now} sess=${ps} roster=${roster} setMark=${setMark} toggleClose=${toggleClose} pinFor=${pinFor}/>`}
    ${role==="admin"&&h`<${AdminSpace} users=${users} setUsers=${setUsers} meId=${cur.id} justifs=${justifs} decide=${decide} entries=${entries} streakOf=${pts} buys=${buys} agg=${agg} sessions=${sessions} setSessions=${setSessions} now=${now}/>`}</main>
   ${stu&&h`<nav class="botnav sm:hidden fixed bottom-0 inset-x-0 z-30 border-t ln grid grid-cols-4" style=${{paddingBottom:"env(safe-area-inset-bottom,0px)"}}>
    ${TABS.map(([k,l,i])=>h`<button key=${k} onClick=${()=>setTab(k)} class=${"py-2.5 text-xs font-semibold flex flex-col items-center gap-1 "+(tab===k?"t-gold":"mu")}><${Ic} n=${i} s=${20} g=${tab===k?"gold":undefined}/>${l}</button>`)}</nav>`}</div><//>`;
}
export default App;
