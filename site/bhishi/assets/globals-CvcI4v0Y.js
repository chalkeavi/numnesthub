import{f as te,g as ne}from"./vendor-XABeVo8i.js";(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const s of document.querySelectorAll('link[rel="modulepreload"]'))r(s);new MutationObserver(s=>{for(const a of s)if(a.type==="childList")for(const f of a.addedNodes)f.tagName==="LINK"&&f.rel==="modulepreload"&&r(f)}).observe(document,{childList:!0,subtree:!0});function o(s){const a={};return s.integrity&&(a.integrity=s.integrity),s.referrerPolicy&&(a.referrerPolicy=s.referrerPolicy),s.crossOrigin==="use-credentials"?a.credentials="include":s.crossOrigin==="anonymous"?a.credentials="omit":a.credentials="same-origin",a}function r(s){if(s.ep)return;s.ep=!0;const a=o(s);fetch(s.href,a)}})();var D={exports:{}},_={};/**
 * @license React
 * react-jsx-runtime.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var q;function oe(){if(q)return _;q=1;var t=te(),e=Symbol.for("react.element"),o=Symbol.for("react.fragment"),r=Object.prototype.hasOwnProperty,s=t.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentOwner,a={key:!0,ref:!0,__self:!0,__source:!0};function f(m,p,u){var x,y={},l=null,g=null;u!==void 0&&(l=""+u),p.key!==void 0&&(l=""+p.key),p.ref!==void 0&&(g=p.ref);for(x in p)r.call(p,x)&&!a.hasOwnProperty(x)&&(y[x]=p[x]);if(m&&m.defaultProps)for(x in p=m.defaultProps,p)y[x]===void 0&&(y[x]=p[x]);return{$$typeof:e,type:m,key:l,ref:g,props:y,_owner:s.current}}return _.Fragment=o,_.jsx=f,_.jsxs=f,_}var W;function ie(){return W||(W=1,D.exports=oe()),D.exports}var n=ie(),P={},A;function re(){if(A)return P;A=1;var t=ne();return P.createRoot=t.createRoot,P.hydrateRoot=t.hydrateRoot,P}var _e=re();const se="_btn_if88d_2",ae="_primary_if88d_19",le="_secondary_if88d_27",de="_ghost_if88d_34",ce="_danger_if88d_41",pe="_sm_if88d_56",fe="_md_if88d_57",he="_lg_if88d_58",xe="_xl_if88d_59",me="_full_if88d_62",ue="_spinner_if88d_65",ye="_spin_if88d_65",v={btn:se,primary:ae,secondary:le,ghost:de,danger:ce,"success-outline":"_success-outline_if88d_48",sm:pe,md:fe,lg:he,xl:xe,full:me,spinner:ue,spin:ye};function ve({children:t,variant:e="primary",size:o="md",fullWidth:r=!1,disabled:s=!1,loading:a=!1,onClick:f,type:m="button",style:p,className:u=""}){const x=[v.btn,v[e],v[o],r?v.full:"",u].join(" ");return n.jsxs("button",{type:m,className:x,disabled:s||a,onClick:f,style:p,children:[a&&n.jsx("span",{className:v.spinner}),t]})}function $e({id:t="lg"}){return n.jsxs("svg",{className:"logo-mark",viewBox:"0 0 32 32","aria-hidden":"true",children:[n.jsx("defs",{children:n.jsxs("linearGradient",{id:t,x1:"0",y1:"0",x2:"1",y2:"1",children:[n.jsx("stop",{offset:"0",stopColor:"#0ea5b7"}),n.jsx("stop",{offset:"1",stopColor:"#2563eb"})]})}),n.jsx("rect",{width:"32",height:"32",rx:"9",fill:`url(#${t})`}),n.jsx("path",{d:"M7 19c2.5 4 15.5 4 18 0",fill:"none",stroke:"#fff",strokeWidth:"2.2",strokeLinecap:"round"}),n.jsx("circle",{cx:"11",cy:"13",r:"2.3",fill:"#fff"}),n.jsx("circle",{cx:"16",cy:"11",r:"2.3",fill:"#fff",opacity:".85"}),n.jsx("circle",{cx:"21",cy:"13",r:"2.3",fill:"#fff",opacity:".7"})]})}const j={className:"ico",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.8,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":!0},Be=()=>n.jsxs("svg",{...j,children:[n.jsx("path",{d:"M19 5L5 19"}),n.jsx("circle",{cx:"7",cy:"7",r:"2.5"}),n.jsx("circle",{cx:"17",cy:"17",r:"2.5"})]}),Me=()=>n.jsxs("svg",{...j,children:[n.jsx("circle",{cx:"9",cy:"8",r:"3"}),n.jsx("circle",{cx:"17",cy:"9",r:"2.3"}),n.jsx("path",{d:"M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"}),n.jsx("path",{d:"M15 14.5c2.8-.6 6 1 6 4.5"})]}),Ne=()=>n.jsxs("svg",{...j,children:[n.jsx("circle",{cx:"11",cy:"11",r:"7"}),n.jsx("path",{d:"M20 20l-4-4"})]}),Pe=()=>n.jsx("svg",{...j,children:n.jsx("path",{d:"M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"})}),ze=()=>n.jsxs("svg",{...j,children:[n.jsx("circle",{cx:"12",cy:"12",r:"1.6"}),n.jsx("ellipse",{cx:"12",cy:"12",rx:"9.5",ry:"3.8"}),n.jsx("ellipse",{cx:"12",cy:"12",rx:"9.5",ry:"3.8",transform:"rotate(60 12 12)"}),n.jsx("ellipse",{cx:"12",cy:"12",rx:"9.5",ry:"3.8",transform:"rotate(120 12 12)"})]}),Le=()=>n.jsx("svg",{...j,className:"ico chev",children:n.jsx("path",{d:"M6 9l6 6 6-6"})});function Re(){return n.jsxs("footer",{className:"site-footer",children:[n.jsxs("div",{className:"wrap footer-inner",children:[n.jsxs("div",{className:"footer-brand",children:[n.jsxs("a",{className:"brand",href:"/",children:[n.jsx($e,{id:"lg-foot"}),n.jsxs("span",{children:["NumNest",n.jsx("b",{children:"Hub"})]})]}),n.jsx("p",{children:"Free, fast, private calculators, plus a simple manager for Bhishi groups."})]}),n.jsxs("div",{className:"footer-cols",children:[n.jsxs("div",{children:[n.jsx("h3",{children:"Calculators"}),n.jsx("a",{href:"/finance/",children:"Finance"}),n.jsx("a",{href:"/fitness/",children:"Health & Fitness"}),n.jsx("a",{href:"/tools/",children:"Everyday Tools"}),n.jsx("a",{href:"/calculators/",children:"All calculators"})]}),n.jsxs("div",{children:[n.jsx("h3",{children:"Bhishi"}),n.jsx("a",{href:"/bhishi/",children:"Bhishi home"}),n.jsx("a",{href:"/bhishi/#how-it-works",children:"How it works"})]}),n.jsxs("div",{children:[n.jsx("h3",{children:"NumNestHub"}),n.jsx("a",{href:"/about/",children:"About"}),n.jsx("a",{href:"/privacy/",children:"Privacy Policy"}),n.jsx("a",{href:"/terms/",children:"Terms of Use"}),n.jsx("a",{href:"/contact/",children:"Contact"})]})]})]}),n.jsxs("div",{className:"wrap footer-bottom",children:["© ",new Date().getFullYear()," NumNestHub. Bhishi is a record-keeping tool; it does not hold or move money."]})]})}function ge(t){const e=["th","st","nd","rd"],o=t%100;return e[(o-20)%10]||e[o]||e[0]}function B(t,e){const o=new Date(`${t.startDate}T00:00:00`),r=new Date(o.getFullYear(),o.getMonth(),Number(t.drawDay));return r<o&&r.setMonth(r.getMonth()+1),r.setMonth(r.getMonth()+e),r}const M=t=>t.toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"}),i={paper:"#f3f6f9",card:"#ffffff",ink:"#0f2233",ink2:"#44586b",muted:"#6f8293",teal:"#0b7f9c",tealDeep:"#0f2233",line:"#dde5ec",goldLt:"#e3f4f7",goldDk:"#0b6f7c"},Y="linear-gradient(135deg,#0ea5b7 0%,#2563eb 100%)",h="'Plus Jakarta Sans', 'Helvetica Neue', Helvetica, Arial, sans-serif",be=h,$="'JetBrains Mono', 'SFMono-Regular', Menlo, Consolas, 'Courier New', monospace",c=(t="")=>String(t).replace(/[&<>"']/g,e=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[e]),z=t=>`<p style="margin:0 0 10px;font-family:${$};font-size:11px;letter-spacing:2px;text-transform:uppercase;color:${i.teal};">${c(t)}</p>`,C=t=>`<h1 style="margin:0 0 14px;font-family:${be};font-size:28px;line-height:1.2;font-weight:800;letter-spacing:-0.5px;color:${i.ink};">${t}</h1>`,N=t=>`<p style="margin:0 0 16px;font-family:${h};font-size:15px;line-height:1.6;color:${i.ink2};">${t}</p>`,T=t=>`
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 22px;border:1px solid ${i.line};border-radius:12px;background:#f6f9fb;padding:0 16px;">
    ${t.map(([e,o],r)=>`
      <tr>
        <td style="padding:11px 0;${r?`border-top:1px solid ${i.line};`:""}font-family:${h};font-size:13px;color:${i.muted};">${c(e)}</td>
        <td align="right" style="padding:11px 0;${r?`border-top:1px solid ${i.line};`:""}font-family:${$};font-size:14px;font-weight:700;color:${i.ink};">${c(o)}</td>
      </tr>`).join("")}
  </table>`,E=(t,e)=>`
  <table role="presentation" cellpadding="0" cellspacing="0" style="margin:4px 0 22px;">
    <tr><td style="background:${i.teal};background-image:${Y};border-radius:999px;">
      <a href="${c(t)}" style="display:inline-block;padding:14px 28px;font-family:${h};font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;">${c(e)} &rarr;</a>
    </td></tr>
  </table>`,J=(t,e)=>`
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 20px;">
    <tr><td align="center" style="background:${i.goldLt};border:1px solid #bfe3e8;border-radius:14px;padding:18px 12px;">
      ${e?`<p style="margin:0 0 6px;font-family:${$};font-size:11px;letter-spacing:2px;text-transform:uppercase;color:${i.goldDk};">${c(e)}</p>`:""}
      <p style="margin:0;font-family:${$};font-size:30px;font-weight:700;letter-spacing:6px;color:${i.ink};">${c(t)}</p>
    </td></tr>
  </table>`,F=t=>`<p style="margin:0;font-family:${h};font-size:12px;line-height:1.6;color:${i.muted};">${t}</p>`;function L({preheader:t="",body:e}){return`<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;700;800&family=JetBrains+Mono:wght@700&display=swap" rel="stylesheet">
<title>BhishiPay</title></head>
<body style="margin:0;padding:0;background:${i.paper};">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;">${c(t)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${i.paper};">
  <tr><td align="center" style="padding:32px 14px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
      <tr><td style="padding:0 4px 16px;">
        <table role="presentation" cellpadding="0" cellspacing="0"><tr>
          <td style="width:32px;height:32px;border-radius:9px;background:${i.teal};background-image:${Y};text-align:center;font-family:${h};font-size:16px;font-weight:800;color:#ffffff;">&#8377;</td>
          <td style="padding-left:10px;font-family:${h};font-size:20px;font-weight:700;letter-spacing:-0.3px;color:${i.ink};">Bhishi<span style="font-weight:800;color:${i.teal};">Pay</span> <span style="font-size:13px;font-weight:500;color:${i.muted};">by NumNestHub</span></td>
        </tr></table>
      </td></tr>
      <tr><td style="background:${i.card};border:1px solid ${i.line};border-radius:16px;box-shadow:0 8px 24px -12px rgba(15,34,51,.18);padding:34px 32px 28px;">
        ${e}
      </td></tr>
      <tr><td style="padding:20px 6px 0;">
        ${F("BhishiPay · a ledger for savings circles. You get this email because a Bhishi admin added your address.")}
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`}const w=t=>`₹${Number(t).toLocaleString("en-IN")}`,H=(t,e,o)=>`${t}/dashboard/${e.id}?m=${o.token}`;function Oe(t,e,o){const r=H(t,e,o),s=[["Monthly contribution",w(e.amount)],["Members",String(e.members.length)],["Pot each month",w(e.amount*e.members.length)],["Draw date",`${e.drawDay}${ge(e.drawDay)} of every month`],["First draw",M(B(e,0))]];return{subject:`${e.adminName} added you to the Bhishi "${e.name}"`,text:`Hi ${o.name},

${e.adminName} has created the Bhishi "${e.name}" and added you.

`+s.map(([a,f])=>`${a}: ${f}`).join(`
`)+`

Open your Bhishi (you'll confirm with a code sent to this email):
${r}

Your Bhishi code: ${o.code}
(Or choose "Log in to an existing Bhishi" on the site and enter this code.)

– BhishiPay`,html:L({preheader:`${e.adminName} added you to ${e.name}. Your Bhishi code is inside.`,body:z("You’re in")+C(`${c(e.adminName)} added you to <em style="font-weight:400;color:#0b7f9c;">${c(e.name)}</em>`)+N(`Hi ${c(o.name)}, here is your circle at a glance.`)+T(s)+E(r,"Open my Bhishi")+N("The link asks for this email and sends you a one-time code, so only you can get in. Or log in on the site with your personal Bhishi code:")+J(o.code,"Your Bhishi code")+F("Keep this code private. It opens the group as you.")})}}function Se(t,e,o){const r=M(B(e,e.currentMonth||0)),s=H(t,e,o);return{subject:`Payment reminder – ${e.name}`,text:`Hi ${o.name},

The next draw of "${e.name}" is on ${r}.
Please pay your contribution of ${w(e.amount)}.

Open your group:
${s}

– BhishiPay`,html:L({preheader:`Please pay ${w(e.amount)} before the draw on ${r}.`,body:z("Payment reminder")+C(`${c(e.name)}`)+N(`Hi ${c(o.name)}, the next draw is coming up. Please have your contribution ready.`)+T([["Your contribution",w(e.amount)],["Next draw",r]])+E(s,"Open my Bhishi")})}}function we(t){return(t.draws?t.draws.map(o=>[Number(o.month_index),o.member_id]):Object.entries(t.winners||{}).map(([o,r])=>[Number(o),r])).sort((o,r)=>o[0]-r[0]).map(([o,r])=>({month:o,member:t.members.find(s=>s.id===r)})).filter(o=>o.member)}const je=(t,e)=>{const o=Math.max(2,Math.round(t/Math.max(e,1)*100));return`
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 6px;border-collapse:separate;">
    <tr>
      <td width="${o}%" style="height:12px;background:${i.teal};border-radius:999px 0 0 999px;font-size:0;line-height:0;">&nbsp;</td>
      <td width="${100-o}%" style="height:12px;background:${i.goldLt};border-radius:0 999px 999px 0;font-size:0;line-height:0;">&nbsp;</td>
    </tr>
  </table>`},I=t=>`<p style="margin:22px 0 8px;font-family:${$};font-size:11px;letter-spacing:2px;text-transform:uppercase;color:${i.muted};">${c(t)}</p>`;function De(t,e,o,r,s){const a=e.members.length,f=w(e.amount*a),m=H(t,e,s),p=o.id===s.id,u=we(e),x=new Set(u.map(d=>d.member.id)),y=e.members.filter(d=>!x.has(d.id)),l=y.length,g=a-l,R=u.find(d=>d.member.id===s.id),G=!R,O=l?M(B(e,g)):null,k=p?`The wheel picked you for Month ${r}. Your admin will arrange the payout of ${f}.`:R?`You already won in Month ${R.month+1}. Keep paying your share until the cycle ends.`:l?`You're still in. ${l} member${l>1?"s":""} left, so your chance next month is 1 in ${l}.`:"",K=u.map(d=>{const b=d.month===r-1,ee=d.member.id===s.id,S=b?i.goldLt:"transparent";return`
      <tr>
        <td style="padding:9px 10px;background:${S};border-top:1px solid ${i.line};font-family:${$};font-size:12px;color:${i.muted};white-space:nowrap;">M${d.month+1}</td>
        <td style="padding:9px 10px;background:${S};border-top:1px solid ${i.line};font-family:${h};font-size:12px;color:${i.muted};white-space:nowrap;">${c(M(B(e,d.month)))}</td>
        <td style="padding:9px 10px;background:${S};border-top:1px solid ${i.line};font-family:${h};font-size:14px;font-weight:${b?800:600};color:${i.ink};">${c(d.member.name)}${ee?` <span style="font-size:11px;font-weight:700;color:${i.teal};">(you)</span>`:""}${b?` <span style="font-size:11px;font-weight:700;color:${i.goldDk};">· this month</span>`:""}</td>
      </tr>`}).join(""),U=y.map(d=>{const b=d.id===s.id;return`<span style="display:inline-block;margin:0 6px 8px 0;padding:6px 12px;border-radius:999px;font-family:${h};font-size:13px;font-weight:600;${b?`background:${i.teal};color:#ffffff;`:`background:${i.goldLt};color:${i.tealDeep};border:1px solid #bfe3e8;`}">${c(d.name)}${b?" (you)":""}</span>`}).join(""),Q=`
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 6px;">
    <tr><td style="border-radius:16px;background:${i.teal};background-image:${Y};padding:22px 22px 20px;">
      <p style="margin:0 0 6px;font-family:${$};font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#d8f3f7;">Month ${r} of ${a} · winner</p>
      <p style="margin:0 0 10px;font-family:${h};font-size:28px;line-height:1.15;font-weight:800;color:#ffffff;">${p?"You! 🎉":`🏆 ${c(o.name)}`}</p>
      <span style="display:inline-block;padding:6px 14px;border-radius:999px;background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.35);font-family:${$};font-size:18px;font-weight:700;color:#ffffff;">${c(f)}</span>
    </td></tr>
  </table>`,V=`
    ${I("Where the circle stands")}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
      <td style="font-family:${h};font-size:14px;font-weight:700;color:${i.ink};">${g} of ${a} months done</td>
      <td align="right" style="font-family:${h};font-size:14px;font-weight:700;color:${l?i.teal:i.goldDk};">${l?`${l} left`:"Cycle complete"}</td>
    </tr></table>
    ${je(g,a)}
    ${O?`<p style="margin:2px 0 0;font-family:${h};font-size:12px;color:${i.muted};">Next draw: <b style="color:${i.ink};">${c(O)}</b></p>`:""}`,X=`
    ${I("Winners so far")}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${i.line};border-radius:12px;border-collapse:separate;overflow:hidden;">
      ${K}
    </table>`,Z=l?`
    ${I(`Still to win · ${l}`)}
    <div>${U}</div>`:"";return{subject:p?`🏆 You won Month ${r} of ${e.name}!`:`🏆 ${o.name} won Month ${r} of ${e.name} · ${l} left`,text:`Hi ${s.name},

${p?"You":o.name} won the Month ${r} draw of "${e.name}" (${f}).
`+(k?`${k}
`:"")+`
Progress: ${g} of ${a} months done${l?`, ${l} left. Next draw: ${O}`:". Cycle complete"}.

Winners so far:
`+u.map(d=>`  Month ${d.month+1} (${M(B(e,d.month))}): ${d.member.name}${d.member.id===s.id?" (you)":""}`).join(`
`)+`

`+(l?`Still to win:
  ${y.map(d=>d.name+(d.id===s.id?" (you)":"")).join(", ")}

`:"")+`Open your group:
${m}

– BhishiPay`,html:L({preheader:`${p?"You":o.name} won Month ${r} · ${f} · ${l?`${l} left`:"cycle complete"}`,body:z(`${e.name} · Month ${r} draw`)+Q+(k?N(`Hi ${c(s.name)}, ${c(k.charAt(0).toLowerCase()+k.slice(1))}`):"")+V+X+Z+'<div style="height:18px;"></div>'+E(m,G&&l?"See the wheel":"See the ledger")})}}function Ie(t){return{subject:`${t} is your BhishiPay login code`,text:`Your one-time BhishiPay login code is: ${t}

It expires in 10 minutes. If you didn't ask for it, ignore this email.

– BhishiPay`,html:L({preheader:`Your login code is ${t}. It expires in 10 minutes.`,body:z("Login code")+C("Here’s your code")+N("Enter it on BhishiPay to open your Bhishi.")+J(t)+F("It expires in 10 minutes and works once. If you didn’t ask for it, you can ignore this email.")})}}export{ze as A,ve as B,Be as C,Re as F,Me as G,$e as L,Ne as S,Pe as W,Le as a,Ie as b,_e as c,Oe as d,Se as e,De as f,B as g,M as h,n as j,H as m,ge as n};
