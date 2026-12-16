// Mockup v3: public map screens after sections 18 and 18.11 of the spec, with the design review of v2 applied.
const fs = require('fs');
const path = require('path');
const G = require('./geo.js');
const LM = require('./lm.js');
const L3 = require('./l3.js');
const LAYOUT = require('./labels.js');
const OUT = __dirname;
const { f1, esc } = G;

const CSS = `
@font-face{font-family:"Noto Sans";src:url(fonts/NotoSans-latin-var.woff2) format("woff2");font-weight:100 900;font-style:normal;font-display:block}
:root{color-scheme:light;
--bg:#F6F1E7;--surface:#FFFDF8;--ink:#1A1A1A;--ink-2:#4A463F;--ink-3:#6B655B;--rule:#D9CFBC;--rule-2:#ECE5D7;--base-line:#CFC6B4;
--water:#B4C7CD;--park:#E6E4D2;--independent:#1F5E8C;--chain:#A86400;--unknown:#7A7468;--hatch:#8F877A;--notice-bg:#F2E6C8;--quote-rule:#B9AE98;
--heat-1:#E6E1D6;--heat-2:#CDC5B6;--heat-3:#A9A08F;--heat-4:#7F776A;--heat-5:#544E45;
--font-ui:"Inter","Liberation Sans",Arial,sans-serif;--font-map:"Noto Sans","Inter",sans-serif;}
*{box-sizing:border-box;margin:0;padding:0}
html,body{height:100%}
body{font-family:var(--font-ui);font-size:13px;line-height:18px;color:var(--ink);background:var(--bg);font-feature-settings:"tnum" 1,"lnum" 1;
font-variant-numeric:tabular-nums lining-nums;-webkit-font-smoothing:antialiased;overflow:hidden;letter-spacing:-0.003em}
a{color:var(--ink);text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:1px;cursor:pointer}
b{font-weight:600}
.one{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.app{display:grid;grid-template-rows:56px 1fr;grid-template-columns:minmax(0,1fr);height:100vh;overflow:hidden}
.hdr{display:flex;align-items:center;gap:5px;padding:0 8px 0 16px;overflow:hidden;min-width:0;background:var(--surface);border-bottom:1px solid var(--rule);white-space:nowrap;height:56px}
.logo{display:flex;align-items:center;gap:8px;text-decoration:none;flex:none}
.mark{display:inline-flex;align-items:center;font-size:19px;font-weight:700;letter-spacing:-.03em}
.ze{font-size:11.5px;color:var(--ink-3);font-weight:500;margin-left:-5px;padding-right:8px;border-right:1px solid var(--rule);line-height:20px}
.ttl{font-size:13.5px;flex:none;font-weight:600;letter-spacing:-.01em;text-decoration:none;margin-right:2px}
.glabel{font-size:11px;line-height:16px;font-weight:500;letter-spacing:.06em;text-transform:uppercase;color:var(--ink-3)}
.hgrp{display:flex;align-items:center;gap:3px;flex:none}
.hdr .chip{padding:0 6px;gap:3px;font-size:12px;height:28px}
.hdr .chip .ct{font-size:11.5px}
.hdr .chip.xmore{border-color:transparent;padding:0 3px}
.hdr .hl{font-size:12px;margin-right:2px}
.hdr .dd{padding:0 6px 0 8px;font-size:12px;gap:4px}
.hdr .seg span{padding:0 8px;font-size:12px}
.hdr .tlink{font-size:12px}
.hl{font-size:13px;line-height:16px;color:var(--ink-2);margin-right:3px;white-space:nowrap}
.chip{display:inline-flex;align-items:center;gap:5px;height:28px;padding:0 9px;border:1px solid var(--rule);border-radius:4px;background:var(--surface);font-size:13px;font-weight:500;color:var(--ink);white-space:nowrap}
.chip.on{border-color:var(--ink)}
.chip .ct{color:var(--ink-3);font-weight:400}
.chip.off{color:var(--ink-3);border-style:dashed;background:transparent}
.chip.xmore{color:var(--ink-2);background:transparent;flex:none}
.seg{display:inline-flex;border:1px solid var(--ink);border-radius:4px;overflow:hidden;height:28px;flex:none}
.seg span{display:flex;align-items:center;padding:0 10px;font-size:13px;font-weight:500;border-left:1px solid var(--ink);background:var(--surface);white-space:nowrap}
.seg span:first-child{border-left:0}
.seg span.on{background:var(--ink);color:var(--surface)}
.seg.sm{height:24px}.seg.sm span{font-size:12px;padding:0 8px}
.btn{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 12px;border-radius:4px;font-size:13px;font-weight:500;white-space:nowrap;color:var(--ink)}
.btn.pri{background:var(--ink);color:var(--surface)}
.btn.sec{border:1px solid var(--ink);background:var(--surface)}
.btn.sm{height:28px;padding:0 10px}
.btn.dis{border-color:var(--rule);color:#A39B8D;background:var(--surface)}
.ibtn{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:4px;flex:none}
.tlink{color:var(--ink);text-decoration:underline;text-underline-offset:3px;font-size:13px;font-weight:500}
.dd{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 8px 0 10px;border:1px solid var(--rule);border-radius:4px;background:var(--surface);font-size:13px;font-weight:500;white-space:nowrap}
.body{display:grid;grid-template-columns:320px minmax(0,1fr);min-height:0;min-width:0}
.body.folded{grid-template-columns:64px minmax(0,1fr)}
.panel{background:var(--surface);border-right:1px solid var(--rule);overflow:hidden;padding:22px 20px 24px}
.panel h1{font-size:22px;line-height:28px;font-weight:500;letter-spacing:-.015em}
.noads{margin-top:8px;font-size:14px;line-height:20px;color:var(--ink-2)}
.noads b{font-weight:600;color:var(--ink)}
.sub{margin-top:8px;font-size:13px;line-height:19px;color:var(--ink-2)}
.made{margin-top:6px;font-size:12px;line-height:16px;color:var(--ink-3)}
.found{margin-top:18px}
.found .glabel{display:block;margin-bottom:4px}
.find{display:grid;grid-template-columns:1fr 14px;gap:8px;align-items:start;padding:9px 0;border-top:1px solid var(--rule-2);text-decoration:none;font-size:13px;line-height:18px;color:var(--ink-2)}
.find b{color:var(--ink);font-weight:600}
.find .ar{color:var(--ink-3);margin-top:2px}
.sect{margin-top:18px}
.sh{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}
.blk{margin-top:14px}
.blk .bt{font-size:13px;font-weight:600;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center}
.blk .bt i{font-style:normal;font-weight:400;color:var(--ink-3);font-size:12px}
.srow{display:flex;gap:6px}
.search{flex:1;display:flex;align-items:center;gap:8px;height:36px;border:1px solid var(--rule);border-radius:4px;padding:0 10px;font-size:14px;line-height:20px;color:var(--ink-3);background:var(--surface);white-space:nowrap;overflow:hidden}
.chips{display:flex;flex-wrap:wrap;gap:6px}
.meta{font-size:12px;line-height:16px;color:var(--ink-3);margin-top:6px}
.cb{display:flex;gap:8px;align-items:center;margin-top:8px;font-size:13px;color:var(--ink-2)}
.box{flex:none;width:14px;height:14px;border:1px solid var(--ink);border-radius:2px;display:flex;align-items:center;justify-content:center;background:var(--surface)}
.box.on{background:var(--ink)}
.box.dis{border-color:#B9B0A0;background:var(--rule-2)}
.more{margin-top:16px;display:flex;align-items:center;justify-content:space-between;border-top:1px solid var(--rule);border-bottom:1px solid var(--rule);padding:10px 0;font-size:13px;font-weight:600}
.more i{font-style:normal;font-weight:400;color:var(--ink-3);font-size:12px;display:block;line-height:16px;margin-top:2px}
.foot{font-size:12px;line-height:16px;color:var(--ink-3)}
.rail{background:var(--surface);border-right:1px solid var(--rule);display:flex;flex-direction:column;align-items:center;padding:10px 0;gap:4px}
.ri{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;width:56px;padding:8px 0 6px;border-radius:6px;font-size:11px;line-height:13px;color:var(--ink-2);font-weight:500}
.ri em{position:absolute;top:4px;right:9px;min-width:16px;height:16px;border-radius:8px;background:var(--ink);color:var(--surface);font-style:normal;font-size:10.5px;line-height:16px;text-align:center;font-weight:600}
.main{position:relative;min-width:0;display:grid;grid-template-rows:56px 44px 1fr;grid-template-columns:minmax(0,1fr)}
.sentence{display:flex;flex-direction:column;justify-content:center;gap:2px;padding:0 16px;overflow:hidden;background:var(--bg);border-bottom:1px solid var(--rule);white-space:nowrap}
.sentence .l{font-size:13px;line-height:18px;color:var(--ink-2);display:flex;align-items:center;gap:4px}
.sentence .l b{font-weight:600;color:var(--ink)}
.sentence .r{font-size:12px;line-height:16px;color:var(--ink-3)}
.sentence .r a{color:var(--ink-2)}
.start{display:flex;align-items:center;gap:8px;padding:0 12px 0 16px;background:var(--surface);border-bottom:1px solid var(--rule);white-space:nowrap;overflow:hidden}
.start .lb{font-size:13px;font-weight:600;margin-right:2px}
.start .noads-r{margin-left:auto;font-size:12px;line-height:16px;color:var(--ink-2)}
.start .noads-r b{color:var(--ink)}
.lmbtn{display:inline-flex;align-items:center;gap:7px;height:30px;padding:0 11px 0 8px;border:1px solid var(--rule);border-radius:4px;background:var(--surface);font-size:13px;font-weight:500;flex:none}
.lmbtn.on{border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink)}
.lmbtn .ct{color:var(--ink-3);font-weight:400}
.map{position:relative;overflow:hidden;background:#EFE9DC}
.map>svg{position:absolute;left:0;top:0}
.card{background:var(--surface);border:1px solid var(--rule);border-radius:8px;box-shadow:0 1px 2px rgba(0,0,0,.08)}
.ov{position:absolute}
.ctrl{display:flex;flex-direction:column;border:1px solid var(--rule);border-radius:8px;background:var(--surface);overflow:hidden;box-shadow:0 1px 2px rgba(0,0,0,.08)}
.ctrl .ibtn{border-bottom:1px solid var(--rule);border-radius:0;font-size:18px;font-weight:400;color:var(--ink)}
.ctrl .ibtn:last-child{border-bottom:0}
.attr{font-size:11px;line-height:14px;color:var(--ink-3);text-align:right;background:rgba(246,241,231,.88);padding:3px 6px;border-radius:4px}
.legend{padding:10px 14px 9px}
.lrow{display:flex;align-items:center;gap:7px;font-size:12px;line-height:16px;color:var(--ink-2);margin-top:5px;white-space:nowrap}
.lrow:first-child{margin-top:0}
.lrow svg{flex:none}
.lrow b{font-weight:600;color:var(--ink)}
.lrow .sp{margin-left:10px}
.lrow .fl{margin-left:auto;font-weight:500;color:var(--ink)}
.lt{display:flex;justify-content:space-between;align-items:baseline;font-size:12px;line-height:16px;font-weight:600;margin-top:9px}
.lcap{font-size:12px;line-height:16px;color:var(--ink-3)}
.drawer{position:absolute;top:0;right:0;bottom:0;width:480px;background:var(--surface);border-left:1px solid var(--rule);box-shadow:0 1px 2px rgba(0,0,0,.08);overflow:hidden;display:flex;flex-direction:column}
.dh{padding:11px 20px 9px;border-bottom:1px solid var(--rule)}
.dh h2{font-size:20px;line-height:26px;font-weight:500;letter-spacing:-.01em;display:flex;align-items:center;gap:10px}
.dh .acts{margin-left:auto;display:flex;gap:2px;align-items:center}
.svc{font-size:12px;line-height:16px;color:var(--ink-3)}
.svc b{color:var(--ink-2);font-weight:600}
.summary{font-size:15px;line-height:22px}
.summary b{font-weight:600}
.gapl{font-size:12.5px;line-height:18px;color:var(--ink-2);display:flex;align-items:center;gap:6px}
.gapl b{color:var(--ink)}
.gap{margin-top:10px;border:1px solid var(--rule);border-radius:6px;padding:9px 12px 10px;display:flex;flex-direction:column;gap:8px;align-items:flex-start;font-size:13px;line-height:18px;color:var(--ink-2)}
.tabs{display:flex;gap:11px;padding:0 20px;border-bottom:1px solid var(--rule);flex:none;overflow:hidden}
.tabs span{padding:10px 0 9px;font-size:13px;font-weight:500;color:var(--ink-3);border-bottom:2px solid transparent;white-space:nowrap;flex:none}
.tabs span.on{color:var(--ink);border-color:var(--ink)}
.tabs span i{font-style:normal;color:var(--ink-3);font-weight:400;margin-left:4px}
.dbody{flex:1;overflow:hidden;padding:12px 20px 20px}
table{border-collapse:collapse;width:100%}
th{font-size:12px;line-height:16px;font-weight:500;color:var(--ink-3);text-align:left;padding:6px 6px;border-bottom:1px solid var(--rule);white-space:nowrap}
td{font-size:13px;line-height:18px;height:32px;padding:0 6px;border-bottom:1px solid var(--rule-2);white-space:nowrap}
.num{text-align:right}
th.num{text-align:right}
tr.hl td{background:#F3EDE1}
.mbar{display:inline-block;width:40px;height:4px;background:var(--rule);vertical-align:middle;margin-left:8px;position:relative}
.mbar i{position:absolute;left:0;top:0;bottom:0;background:var(--ink)}
.tag{font-size:11px;color:var(--ink-3);margin-left:6px}
.subh{font-size:13px;line-height:18px;font-weight:600;margin:20px 0 8px;display:flex;justify-content:space-between;align-items:baseline}
.subh i{font-style:normal;font-weight:400;font-size:12px;color:var(--ink-3)}
.quote{border-left:2px solid var(--quote-rule);padding-left:12px;margin-top:6px}
.quote p{font-size:14px;line-height:21px}
.notice{background:var(--notice-bg);padding:9px 12px;border-radius:4px;font-size:13px;line-height:18px;margin-top:16px}
.toc{display:flex;gap:12px;font-size:12px;line-height:16px;color:var(--ink-2);margin-top:10px;white-space:nowrap}
.toc span{color:var(--ink-2)}
.toc a{font-weight:600}
.fold{display:flex;justify-content:space-between;align-items:center;border:1px solid var(--rule);border-radius:6px;padding:9px 12px;font-size:13px;color:var(--ink-2)}
.fold b{color:var(--ink);font-weight:600}
.tip{position:absolute;padding:10px 12px;width:248px;font-size:12px;line-height:16px;color:var(--ink-2)}
.tip b{font-size:13px;color:var(--ink)}
.badge{display:inline-flex;align-items:center;gap:6px;margin-top:6px;padding:2px 7px;border:1px solid var(--rule);border-radius:4px;font-size:12px;color:var(--ink);background:var(--bg)}
.pop{width:356px;padding:12px 16px 14px}
.pop .ph{display:flex;align-items:center;justify-content:space-between;margin-bottom:2px}
.pop .ph b{font-size:14px}
.pop .gl{display:block;margin:12px 0 4px}
.prow{display:flex;align-items:center;gap:8px;font-size:13px;line-height:18px;color:var(--ink);margin-top:7px;white-space:nowrap}
.prow .note{margin-left:auto;font-size:11.5px;color:var(--ink-3)}
.prow.dim{color:#9A9284}
.psub{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:6px 0 2px 22px;font-size:12px;color:var(--ink-2);white-space:nowrap}
.pgrid{display:grid;grid-template-columns:1fr 1fr;column-gap:10px}
.blabel{font-family:var(--font-map);font-size:10.5px;font-weight:500;letter-spacing:.08em;fill:#6B655B;paint-order:stroke;stroke:#F6F1E7;stroke-width:4px;stroke-linejoin:round}
.llabel{font-family:var(--font-map);font-size:12px;font-weight:500;fill:#1A1A1A;paint-order:stroke;stroke:#F6F1E7;stroke-width:4px;stroke-linejoin:round}
.llabel.start{font-size:12.5px;font-weight:650}
.sellabel{font-family:var(--font-map);font-size:14px;font-weight:600;fill:#1A1A1A;paint-order:stroke;stroke:#F6F1E7;stroke-width:4.5px;stroke-linejoin:round}
.slabel{font-family:var(--font-map);fill:#8F877A;paint-order:stroke;stroke:#F6F1E7;stroke-width:3px;stroke-linejoin:round}
.wlabel{font-family:var(--font-map);font-size:11px;fill:#5F7C85;letter-spacing:.06em}
.rlabel{font-family:var(--font-map);font-size:11px;font-weight:500;fill:#4A463F;paint-order:stroke;stroke:#F6F1E7;stroke-width:4px;stroke-linejoin:round}
.pl{font-family:var(--font-map);font-size:11px;fill:#3D3A34;paint-order:stroke;stroke:#F6F1E7;stroke-width:4px;stroke-linejoin:round}
.pl.top{font-weight:500;fill:#1A1A1A}
.pq{font-family:var(--font-map)}
`;

const IC = {
  close: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="#1A1A1A" stroke-width="1.5"/></svg>',
  chev: '<svg width="12" height="12" viewBox="0 0 16 16" style="flex:none"><path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>',
  chevU: '<svg width="12" height="12" viewBox="0 0 16 16" style="flex:none"><path d="M4 10l4-4 4 4" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>',
  back: '<svg width="12" height="12" viewBox="0 0 16 16"><path d="M10 4L6 8l4 4" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>',
  search: '<svg width="16" height="16" viewBox="0 0 16 16" style="flex:none"><circle cx="7" cy="7" r="4.5" stroke="#6B655B" stroke-width="1.5" fill="none"/><path d="M10.5 10.5l3.5 3.5" stroke="#6B655B" stroke-width="1.5"/></svg>',
  searchK: '<svg width="20" height="20" viewBox="0 0 16 16"><circle cx="7" cy="7" r="4.5" stroke="#1A1A1A" stroke-width="1.4" fill="none"/><path d="M10.5 10.5l3.5 3.5" stroke="#1A1A1A" stroke-width="1.4"/></svg>',
  sliders: '<svg width="20" height="20" viewBox="0 0 16 16"><path d="M2 4.5h12M2 11.5h12" stroke="#1A1A1A" stroke-width="1.3"/><circle cx="5.5" cy="4.5" r="1.8" fill="#FFFDF8" stroke="#1A1A1A" stroke-width="1.3"/><circle cx="10.5" cy="11.5" r="1.8" fill="#FFFDF8" stroke="#1A1A1A" stroke-width="1.3"/></svg>',
  expand: '<svg width="20" height="20" viewBox="0 0 16 16"><path d="M4 4l4 4-4 4M8.5 4l4 4-4 4" stroke="#1A1A1A" stroke-width="1.3" fill="none"/></svg>',
  info: '<svg width="14" height="14" viewBox="0 0 16 16" style="vertical-align:-2px;flex:none"><circle cx="8" cy="8" r="6.2" stroke="#6B655B" stroke-width="1.3" fill="none"/><path d="M8 7v4.2M8 4.6v.8" stroke="#6B655B" stroke-width="1.5"/></svg>',
  ext: '<svg width="12" height="12" viewBox="0 0 16 16"><path d="M9 3h4v4M13 3L7 9M11 9.5V13H3V5h3.5" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>',
  check: '<svg width="11" height="11" viewBox="0 0 16 16" style="flex:none"><path d="M3 8.5l3.2 3L13 4.5" stroke="#1A1A1A" stroke-width="2" fill="none"/></svg>',
  checkW: '<svg width="10" height="10" viewBox="0 0 16 16"><path d="M3 8.5l3.2 3L13 4.5" stroke="#FFFDF8" stroke-width="2.4" fill="none"/></svg>',
  near: '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="4.2" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M8 1v3M8 12v3M1 8h3M12 8h3" stroke="currentColor" stroke-width="1.5"/></svg>',
  nearK: '<svg width="20" height="20" viewBox="0 0 16 16"><circle cx="8" cy="8" r="4.2" stroke="#1A1A1A" stroke-width="1.3" fill="none"/><path d="M8 1v3M8 12v3M1 8h3M12 8h3" stroke="#1A1A1A" stroke-width="1.3"/></svg>',
  dots: '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="3.5" cy="8" r="1.3" fill="#1A1A1A"/><circle cx="8" cy="8" r="1.3" fill="#1A1A1A"/><circle cx="12.5" cy="8" r="1.3" fill="#1A1A1A"/></svg>',
  hood: '<svg width="24" height="24" viewBox="0 0 24 24" style="flex:none"><path d="M3.5 8.5L9 4l8.5 1.5L21 11l-3 7.5-8 1.5-6.5-4.5z" fill="#4A413A" fill-opacity=".08" stroke="#4A413A" stroke-width="2" stroke-linejoin="round"/></svg>',
};
const chip = (t, on, ct, cls = '') => `<span class="chip${on ? ' on' : ''}${cls ? ' ' + cls : ''}" aria-pressed="${on ? 'true' : 'false'}">${on ? IC.check : ''}${t}${ct != null ? ` <span class="ct">${ct}</span>` : ''}</span>`;
const seg = (items, on, cls = '') => `<span class="seg ${cls}">${items.map((t, i) => `<span class="${i === on ? 'on' : ''}">${t}</span>`).join('')}</span>`;
const sv = (w, h, inner) => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="flex:none">${inner}</svg>`;
const plq = (o, s = 22) => sv(s, s, G.plaque(s / 2, s / 2, Object.assign({ cls: 'x' }, o)));
const grpIcon = (n = 5) => sv(24, 24, G.groupPlaque(12, 12, n, false, '', 'x', 0.82));
const dot = (t, d = 10, approx = false) => sv(d + 8, d + 8, G.placeMark((d + 8) / 2, (d + 8) / 2, t, d, { approx }).replace(/class="[^"]*"/, ''));
const box = (on, dis) => `<span class="box${on ? ' on' : ''}${dis ? ' dis' : ''}">${on ? IC.checkW : ''}</span>`;

function page(title, w, body, extraCss = '') {
  return `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=${w},initial-scale=1"><meta name="color-scheme" content="only light"><title>${title}</title><style>${CSS}${extraCss}</style></head><body>${body}<script>document.fonts.load('600 12px "Noto Sans"').then(function(){return document.fonts.ready;}).then(function(){${LAYOUT}});</script></body></html>`;
}

// ---------------- numbers ----------------
const NUM = {
  all: { langs: ['3,000', '600', '600'], cats: ['1,000', '500', '500', '400', '300', '200', '100'] },
  soho: { langs: ['186', '44', '38'], cats: ['52', '38', '30', '18', '26', '16', '6'] }, // 52+38+30+18+26+16+6 = 186
};
const START_HERE = [['Leicester Square', 'square', 31], ["King's Cross St Pancras", 'station', 29], ['Fulham Broadway', 'station', 34]];
const short = n => G.SHORT[n] || n;

// ---------------- shared chrome ----------------
// Header at three widths. 1440: everything but `Suggest a question` (in ⋯). 1280: German folds into `+ more languages`,
// `Request data` joins ⋯. 1024: languages and models become dropdowns, `Compare` and `How we count` join ⋯.
function header({ w = 1440, nums = NUM.all } = {}) {
  const [en, fr, de] = nums.langs;
  const logo = `<div class="logo"><span class="mark">08</span><span class="ze">zeroeight</span></div>`;
  if (w <= 1024) return `<header class="hdr">
  <div class="logo"><span class="mark">08</span></div><a class="ttl">London Through AI Eyes</a>
  ${seg(['Map', 'List'], 0)}
  <div class="hgrp"><span class="hl">AI was asked in</span><span class="dd">English ${en} <span style="color:var(--ink-3);font-weight:400">· 2 more</span> ${IC.chev}</span></div>
  <div class="hgrp"><span class="hl">Model</span><span class="dd">ChatGPT and Claude ${IC.chev}</span></div>
  <div style="margin-left:auto;display:flex;align-items:center;gap:6px;flex:none">
    <span class="btn sec sm" style="padding:0 8px 0 10px">Share ${IC.chev}</span>
    <span class="ibtn" style="width:28px" title="Compare · How we count · Request data · Suggest a question">${IC.dots}</span></div></header>`;
  const logoW = w <= 1280 ? `<div class="logo"><span class="mark">08</span></div>` : logo;
  const langs = w <= 1280
    ? `${chip('English', true, en)}${chip('French', false, fr)}<span class="chip xmore">+ more languages (1) ${IC.chev}</span>`
    : `${chip('English', true, en)}${chip('French', false, fr)}${chip('German', false, de)}<span class="chip xmore">+ more languages ${IC.chev}</span>`;
  return `<header class="hdr">
  ${logoW}<a class="ttl">London Through AI Eyes</a>
  ${seg(['Map', 'List'], 0)}
  <div class="hgrp" style="margin-left:2px"><span class="hl">AI was asked in</span>${langs}</div>
  <div class="hgrp" style="margin-left:2px"><span class="hl">Model</span>${chip('ChatGPT', true)}${chip('Claude', true)}</div>
  <span class="dd">Compare ${IC.chev}</span>
  <div style="margin-left:auto;display:flex;align-items:center;gap:8px;flex:none;padding-left:4px">
    <a class="tlink">How we count</a>${w > 1280 ? '<a class="tlink">Request data</a>' : ''}
    <span class="btn sec sm" style="padding:0 7px 0 9px">Share ${IC.chev}</span>
    <span class="ibtn" style="width:24px" title="${w > 1280 ? 'Suggest a question' : 'Request data · Suggest a question'}">${IC.dots}</span>
  </div>
</header>`;
}
// Summary block above the map: line 1 = what is counted, line 2 = where we asked (18.4 text; two lines, see notes)
function sentence({ soho = false } = {}) {
  const l1 = soho
    ? `All questions · <b>English</b> · ChatGPT and Claude · web search on · last 30 days (19 Oct–17 Nov 2026) · <b>186 answers</b> name a place in <b>Soho</b> ${IC.chev}<span style="margin-left:2px">· <a style="color:var(--ink-2)">Reset filters</a></span>`
    : `All questions · <b>English</b> · ChatGPT and Claude · web search on · last 30 days (19 Oct–17 Nov 2026) · <b>3,000 answers</b> ${IC.chev}`;
  const l2 = soho
    ? `Soho places named near 41 of 120 landmarks we asked at · <a>latest 17 Nov: Leicester Square, Oxford Circus, Soho Square +9 more →</a>`
    : `Asked at 120 of 632 landmarks · 12 more shown from earlier (not counted) · <a>latest 17 Nov: Fulham Broadway, Richmond, Wimbledon +50 more →</a>`;
  return `<div class="sentence"><div class="l one">${l1}</div><div class="r one">${l2}</div></div>`;
}
function startRow(sel = null, noads = false) {
  return `<div class="start"><span class="lb">Start here</span>
   ${START_HERE.map(([n, k, pl]) => `<span class="lmbtn${sel === n ? ' on' : ''}">${plq({ kind: k, size: 14 }, 18)}${esc(short(n))} <span class="ct">· ${pl} places</span></span>`).join('')}
   <a class="tlink" style="margin-left:6px;font-size:12px">How it works</a>
   <span class="ibtn" style="width:28px;height:28px" aria-label="Hide Start here">${IC.close}</span>
   ${noads ? '<span class="noads-r one"><b>No ads, no paid placements.</b> Nobody can pay to appear here or to rank higher.</span>' : ''}</div>`;
}
const HOODS = ['Covent Garden', 'Soho', 'Bloomsbury', 'South Bank', 'Fulham', "King's Cross"];
function leftPanel({ nums = NUM.all } = {}) {
  const c = nums.cats;
  return `<aside class="panel">
  <h1>Which places does AI recommend in London?</h1>
  <p class="noads"><b>No ads, no paid placements.</b> Nobody can pay to appear here or to rank higher.</p>
  <p class="sub">We asked ChatGPT and Claude where to eat, drink and go near 120 London stations and landmarks. Pick one to see every place they named.</p>
  <p class="made">Made by zeroeight</p>
  <div class="found"><span class="glabel">What we found</span>
    <a class="find"><span><b>Leicester Square.</b> French and English answers share only 2 of their top 5 places.</span><span class="ar">→</span></a>
    <a class="find"><span><b>Covent Garden.</b> In 3 of 48 answers AI suggested a place that has closed.</span><span class="ar">→</span></a>
    <a class="find" style="border-bottom:1px solid var(--rule-2)"><span><b>Fulham Broadway.</b> One bakery came up in 19 of 84 answers in the last 7 days.</span><span class="ar">→</span></a>
    <div class="meta" style="margin-top:6px">Picked by zeroeight from the data · 17 Nov 2026</div>
  </div>
  <div class="sect"><div class="sh"><span class="glabel">Filters</span></div>
    <div class="srow"><div class="search">${IC.search}Station, postcode or business</div></div>
    <div style="display:flex;align-items:flex-start;gap:10px;margin-top:8px"><span class="btn sec sm" style="flex:none">${IC.near}Near me</span><p class="meta" style="margin-top:0">Own a café, shop or salon? Search its name to see if AI mentions it.</p></div>
    <div class="blk"><div class="bt">Period <span class="dd" style="height:26px;font-weight:500">Up to 17 Nov 2026 ${IC.chev}</span></div>
      <div style="display:flex;gap:6px;align-items:center">${seg(['1 day', '7 days', '30 days'], 2)}</div>
      <div class="meta">Asked on 24 days · 19 Oct–17 Nov 2026 · 1 to 8 times per landmark</div>
      <div class="cb"><span class="box on">${IC.checkW}</span><span>Show landmarks asked earlier</span></div>
    </div>
    <div class="blk"><div class="bt">Category <i>numbers = answers</i></div>
      <div class="chips">${chip('Coffee', false, c[0])}${chip('Restaurants', false, c[1])}${chip('Vegan', false, c[2])}${chip('See &amp; go', false, c[3])}${chip('Bars', false, c[4])}${chip('Nightlife', false, c[5])}${chip('What to eat', false, c[6])}${chip('Halal', false, null, 'off')}</div>
    </div>
    <div class="blk"><div class="bt">Neighbourhood</div>
      <div class="chips">${HOODS.map(h => chip(esc(h), false)).join('')}<span class="chip xmore">+24 more</span></div>
    </div>
    <div class="more"><div>More filters<i>Questions · Landmark types and lines · Boroughs · Place type</i></div>${IC.chev}</div>
  </div>
  <p class="foot" style="margin-top:16px">zeroeight helps independent businesses get found by AI. Our clients are asked the same questions as everyone else and get no better place on this map.</p>
  <p class="foot" style="margin-top:8px">Not affiliated with or endorsed by OpenAI, Anthropic or any other AI company.</p>
</aside>`;
}
// While a drawer is open the panel folds to a 64 px rail; the no-ads line moves to the Start here row.
function rail(filters = 0) {
  return `<aside class="rail">
   <span class="ri">${IC.searchK}Search</span>
   <span class="ri">${IC.sliders}Filters${filters ? `<em>${filters}</em>` : ''}</span>
   <span class="ri">${IC.nearK}Near me</span>
   <span class="ri" style="margin-top:auto">${IC.expand}Open<br>panel</span>
  </aside>`;
}

function attribution(right = 12) {
  return `<div class="ov" data-ovl="attribution" style="right:${right}px;bottom:8px"><div class="attr">Contains OS data © Crown copyright and database right 2026 · Contains ONS data · Powered by TfL Open Data</div></div>`;
}
function scaleBar(px, label, right = 14, bottom = 34) {
  return `<div class="ov" data-ovl="scale" style="right:${right}px;bottom:${bottom}px;display:flex;align-items:flex-end;gap:10px;background:rgba(246,241,231,.75);padding:3px 5px;border-radius:4px">
   <div style="text-align:center;font-size:11px;line-height:13px;color:var(--ink-3)">${sv(px + 2, 7, `<path d="M1 1v5h${px}V1" stroke="#4A463F" fill="none"/>`)}<div>${label}</div></div>
   <div style="text-align:center;font-size:11px;line-height:13px;font-weight:600;color:var(--ink-2)">${sv(10, 12, '<path d="M5 0l4.5 12-4.5-3.5L.5 12z" fill="#4A463F"/>')}<div>N</div></div></div>`;
}
function mapCtrls(right = 12, wholeOn = true) {
  return `<div class="ov" data-ovl="controls" style="right:${right}px;top:12px;display:flex;flex-direction:column;gap:8px;align-items:flex-end">
    <div class="ctrl"><span class="ibtn" aria-label="Zoom in">+</span><span class="ibtn" aria-label="Zoom out">−</span></div>
    <span class="btn sec sm${wholeOn ? '' : ' dis'}" style="box-shadow:0 1px 2px rgba(0,0,0,.08)"${wholeOn ? '' : ' aria-disabled="true" title="The whole of London is already shown"'}>Whole London</span></div>`;
}
function displayBtn(open = false) { return `<span class="btn sec" style="height:32px;box-shadow:0 1px 2px rgba(0,0,0,.08);flex:none${open ? ';background:var(--ink);color:var(--surface)' : ''}">Display ${open ? IC.chevU : IC.chev}</span>`; }

const HEAT = ['#E6E1D6', '#CDC5B6', '#A9A08F', '#7F776A', '#544E45'];
const hatchSw = (id, w = 22) => sv(w, 12, `<defs>${G.hatchDef(id, 5)}</defs><rect x="0.5" y="0.5" width="${w - 1}" height="11" fill="url(#${id})" stroke="#CFC6B4" stroke-width="0.5"/>`);
const heatSw = () => sv(5 * 13, 12, HEAT.map((c, i) => `<rect x="${i * 13}" y="0.5" width="12" height="11" fill="${c}"${i === 0 ? ' stroke="#CFC6B4" stroke-width="0.5"' : ''}/>`).join(''));
// L1 legend: compact, about 100 px. The exact cell definition and the ticks live in `Full legend`.
function legendL1(id) {
  return `<div class="card legend">
   <div class="lrow">${plq({ num: 14, size: 16 }, 20)}<span><b>Landmark we asked at</b> · number = places AI named the last time we asked</span></div>
   <div class="lrow">${grpIcon(5)}<span style="margin-left:-3px">Group of landmarks</span>${plq({ num: 9, size: 16, earlier: true }, 20)}<span>Asked earlier</span>${sv(12, 12, '<circle cx="6" cy="6" r="1.6" fill="#C4BAA8"/>')}<span style="margin-left:-3px">Not asked yet</span></div>
   <div class="lrow">${heatSw()}<span><b>Where AI points:</b> darker = more AI answers point here</span></div>
   <div class="lrow">${hatchSw(id)}<span>Fewer than 24 nearby answers or 12 mentions</span><a class="fl">Full legend ${IC.chev}</a></div>
  </div>`;
}

// ---------------- Screen 1: desktop first visit ----------------
const L1_START = [['Leicester Square', 'right'], ["King's Cross St Pancras", 'right'], ['Fulham Broadway', 'left']];
const L1_OUTER = ['Stratford', 'Wimbledon', 'East Croydon', 'Harrow-on-the-Hill', 'Enfield Town'];
function cityDesktop(idp) {
  return G.cityMap({ w: 1120, h: 1700, lonC: -0.09, latC: 51.49, k: 1650, cx: 664, cy: 356, idp, start: L1_START, outer: L1_OUTER, R: 28, bounds: [6, 6, 1114, 740] });
}
function screen1() {
  const m = cityDesktop('c1');
  const body = `<div class="app">${header()}<div class="body">${leftPanel()}
   <div class="main">${sentence()}${startRow()}
    <div class="map" data-maphost>${m.svg}
      ${mapCtrls(12, false)}
      <div class="ov" data-ovl="legend" style="left:16px;bottom:12px;display:flex;flex-direction:column;align-items:flex-start;gap:8px">${displayBtn()}${legendL1('lgh1')}</div>
      ${scaleBar(Math.round(5 * 1650 / 111.2), '5 km')}
      ${attribution()}
    </div></div></div></div>`;
  fs.writeFileSync(path.join(OUT, 'desktop-first-visit.html'), page('London Through AI Eyes', 1440, body));
  return m;
}

// ---------------- Screen 1b: desktop, Display open ----------------
function displayPopover() {
  const row = (on, t, note = '', dim = false) => `<div class="prow${dim ? ' dim' : ''}">${box(on, dim)}<span>${t}</span>${note ? `<span class="note">${note}</span>` : ''}</div>`;
  return `<div class="card pop">
    <div class="ph"><b>Display</b><span class="ibtn" style="width:24px;height:24px">${IC.close}</span></div>
    <div class="svc">Changes only the look of the map. Numbers stay the same.</div>
    <span class="glabel gl">On the map</span>
    ${row(true, 'Landmarks')}
    <div class="psub"><span>Plaque number</span>${seg(['Last time asked', 'Whole period'], 0, 'sm')}</div>
    ${row(true, 'Where AI points')}
    <div class="psub"><span>Cells show</span>${seg(['Share of nearby answers', 'Mentions'], 0, 'sm')}</div>
    ${row(false, 'Coverage', 'strip under each plaque')}
    ${row(true, 'Places AI named', 'from zoom 12', true)}
    ${row(true, 'Lines to places', 'when a landmark is open', true)}
    ${row(true, 'Walking distance', 'when a landmark is open', true)}
    <span class="glabel gl">Base map</span>
    <div class="pgrid">${row(true, 'Streets')}${row(true, 'Tube &amp; rail')}${row(true, 'Neighbourhood outlines')}${row(true, 'Boroughs')}</div>
    <span class="glabel gl">When a landmark is open</span>
    <div class="psub" style="margin-left:0"><span>Places per landmark</span>${seg(['Top 3', '5', '10', 'All'], 1, 'sm')}</div>
    <div class="psub" style="margin-left:0"><span>Colour dots by</span><span class="dd" style="height:24px;font-size:12px">Independent or chain ${IC.chev}</span></div>
    <div class="psub" style="margin-left:0"><span>Distance from</span><span class="dd" style="height:24px;font-size:12px">Centre of the landmark ${IC.chev}</span></div>
  </div>`;
}
function screen1b() {
  const m = cityDesktop('c6');
  const body = `<div class="app">${header()}<div class="body">${leftPanel()}
   <div class="main">${sentence()}${startRow()}
    <div class="map" data-maphost>${m.svg}
      ${mapCtrls(12, false)}
      <div class="ov" data-ovl="legend" style="left:16px;bottom:12px;display:flex;flex-direction:column;align-items:flex-start;gap:8px">${displayPopover()}${displayBtn(true)}${legendL1('lgh6')}</div>
      ${scaleBar(Math.round(5 * 1650 / 111.2), '5 km')}
      ${attribution()}
    </div></div></div></div>`;
  fs.writeFileSync(path.join(OUT, 'desktop-display.html'), page('Display · London Through AI Eyes', 1440, body));
  return m;
}

// ---------------- Screen 2: landmark ----------------
const MAPW = 1376, VW = 896, VH = 744, KZ = 46000; // landmark and place maps at about z15.3 (fitBounds z15-17); Soho at z15 (maxZoom 15)
function legendL3() {
  const sizes = [6, 9, 13, 18];
  return `<div class="card legend" style="padding:7px 12px"><div class="lrow">
   ${dot('i', 9)}<span style="margin-left:-4px">Independent</span>${dot('c', 9)}<span style="margin-left:-4px">Chain</span>${dot('n', 9)}<span style="margin-left:-4px">Not sure</span><span style="color:var(--rule)">·</span>
   ${sizes.map((d, i) => sv(d + 4, 20, G.placeMark(d / 2 + 2, 10, 'i', d).replace(/class="[^"]*"/, '')) + `<span class="tn" style="margin-left:-3px">${['1', '2–4', '5–12', '13+'][i]}</span>`).join('')}<span>of 48</span>
   <a class="fl" style="margin-left:10px">Full legend ${IC.chevU}</a></div></div>`;
}
function landmarkDrawer() {
  const P = LM.PLACES;
  const S = LM.STATS;
  const rows = P.map(p => {
    const dist = p.prec === 'none' ? '<span style="color:var(--ink-3)">–</span>' : p.prec === 'inferred' ? `<span style="color:var(--ink-3)">≈ ${LM.fmtDist(p.km)}</span>` : p.prec === 'approx' ? `≈ ${LM.fmtDist(p.km)}` : LM.fmtDist(p.km);
    const tag = p.prec === 'inferred' ? '<div class="tag" style="margin:-2px 0 3px 22px;line-height:13px">nearest branch</div>' : p.prec === 'none' ? '<div class="tag" style="margin:-2px 0 3px 22px;line-height:13px">not on the map</div>' : '';
    return `<tr class="${p.name === 'Field Kitchen' ? 'hl' : ''}"><td class="num tn" style="color:var(--ink-3);padding-left:0">${p.n}</td><td style="overflow:hidden;text-overflow:ellipsis"><span style="display:inline-flex;align-items:center;gap:4px">${dot(p.type, 8, p.prec === 'approx' || p.prec === 'inferred')}${esc(p.name)}</span>${tag}</td>
      <td class="num tn">${p.named}<span class="mbar"><i style="width:${(p.named / 48 * 40).toFixed(1)}px"></i></span></td><td class="num tn">${p.first3}</td><td class="num tn">${dist}</td></tr>`;
  }).join('');
  const within = LM.IN_PERIOD.filter(l => l.name !== 'Leicester Square' && LM.km(LM.LS, l.ll) <= 0.5).length;
  const near = ['Trafalgar Square', 'Piccadilly Circus'].map(n => `${n} ${LM.fmtDist(LM.km(LM.LS, LM.byName(n).ll))}`).join(' · ') + ` · <a style="font-size:12px;color:var(--ink-2)">+${within - 2} within 500 m</a>`;
  return `<div class="drawer" data-ovl="drawer">
   <div class="dh" id="dh">
     <h2>${plq({ kind: 'square', size: 18 }, 24)}Leicester Square<span class="acts"><span class="ibtn" aria-label="Close">${IC.close}</span></span></h2>
     <div class="svc one" style="margin-top:1px">Square · West End · 48 answers · <b>14</b> places the last time we asked (17 Nov)</div>
     <p class="summary one" style="margin-top:4px">AI named <b>${S.places}</b> places: <b>${S.ind}</b> independent, <b>${S.chain}</b> chains, <b>${S.ns}</b> not sure.</p>
     <div class="gapl one" style="margin-top:4px"><span>French and English share <b>2 of top 5</b></span>${IC.info}<span style="color:var(--ink-3)">·</span><a style="font-weight:500">Compare English and French →</a></div>
     <p class="svc one" style="margin-top:4px">Nearby: ${near}</p>
   </div>
   <div class="tabs" id="tabs"><span class="on">Places <i class="tn">31</i></span><span>Missing here <i class="tn">6</i></span><span>Questions <i class="tn">6</i></span><span>Answers <i class="tn">48</i></span><span>Sources <i class="tn">12</i></span></div>
   <div class="dbody">
     <p class="svc" style="margin:0 0 8px">Half of the ${S.exact} places with an exact address are within ${LM.fmtDist(S.median)} · ${S.far} are over 1.5&nbsp;km away</p>
     <div style="display:flex;align-items:center;gap:8px;margin:0 0 6px">
       <span class="meta" style="margin:0">Split by</span>${seg(['None', 'Model', 'Language'], 0, 'sm')}
       <a style="margin-left:auto;font-size:12px;font-weight:500">Expand table</a>
     </div>
     <p class="meta" style="margin:4px 0 2px">Counts include all 6 questions. Pick a category to compare like with like.</p>
     <table style="table-layout:fixed"><colgroup><col style="width:24px"><col><col style="width:104px"><col style="width:58px"><col style="width:66px"></colgroup><thead><tr><th class="num" style="padding-left:0">#</th><th>Place</th><th class="num">Named (of 48) ↓</th><th class="num">First 3</th><th class="num">Distance</th></tr></thead><tbody>${rows}</tbody></table>
     <p class="foot" style="margin-top:8px">31 places · 240 mentions in 48 answers · Distances from the centre of the square, straight line.</p>
     <p class="foot" style="margin-top:8px"><a>What this map can't tell you</a></p>
   </div>
  </div>`;
}
// arrows to places beyond the map edge; the pill slides along the edge until it covers no marker
function edgeArrows(m, places, vw, vh, cx, cy, avoid = []) {
  const R = [12, 12, vw - 12, vh - 12];
  // plaques keep a margin for their labels
  const marks = m.dots.map(o => [o.x - o.r - 2, o.y - o.r - 2, o.x + o.r + 2, o.y + o.r + 2]).concat(m.plaques.map(q => [q.x - 30, q.y - 22, q.x + 30, q.y + 22])).concat(avoid);
  const items = places.filter(p => p.ll).map(p => { const [x, y] = m.P(p.ll); return { p, x, y }; }).filter(o => o.x < 0 || o.x > vw || o.y < 0 || o.y > vh);
  const byEdge = {};
  items.forEach(o => {
    const dx = o.x - cx, dy = o.y - cy;
    const ts = [dx > 0 ? (R[2] - cx) / dx : dx < 0 ? (R[0] - cx) / dx : 1e9, dy > 0 ? (R[3] - cy) / dy : dy < 0 ? (R[1] - cy) / dy : 1e9];
    const t = Math.min(...ts); const edge = ts[0] < ts[1] ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'bottom' : 'top');
    (byEdge[edge] = byEdge[edge] || []).push({ ...o, ax: cx + dx * t, ay: cy + dy * t, ang: Math.atan2(dy, dx) * 180 / Math.PI });
  });
  return Object.entries(byEdge).map(([edge, arr]) => {
    let ax = arr.reduce((s, a) => s + a.ax, 0) / arr.length, ay = arr.reduce((s, a) => s + a.ay, 0) / arr.length; const ang = arr.reduce((s, a) => s + a.ang, 0) / arr.length;
    const label = arr.length === 1 ? `${esc(arr[0].p.name)}, ${LM.fmtDist(arr[0].p.km)}` : `${arr.length} places, ${Math.min(...arr.map(a => a.p.km)).toFixed(1)}–${LM.fmtDist(Math.max(...arr.map(a => a.p.km)))}`;
    const pw = label.length * 6.3 + 34, ph = 24;
    const boxAt = (x, y) => edge === 'right' ? [vw - 12 - pw, y - ph / 2, vw - 12, y + ph / 2] : edge === 'left' ? [12, y - ph / 2, 12 + pw, y + ph / 2] : edge === 'top' ? [x - pw / 2, 8, x + pw / 2, 8 + ph] : [x - pw / 2, vh - 8 - ph, x + pw / 2, vh - 8];
    const vert = edge === 'right' || edge === 'left';
    let best = null;
    for (let s = 0; s <= 240 && !best; s += 6) for (const sg of [1, -1]) { const x = vert ? ax : ax + sg * s, y = vert ? ay + sg * s : ay; const b = boxAt(x, y); if (b[0] < 8 || b[1] < 8 || b[2] > vw - 8 || b[3] > vh - 8) continue; if (!marks.some(mk => G.ovl(b, mk, 2))) { best = [x, y]; break; } }
    if (best) { ax = best[0]; ay = best[1]; }
    const b = boxAt(ax, ay);
    const st = `left:${b[0].toFixed(0)}px;top:${b[1].toFixed(0)}px;width:${pw.toFixed(0)}px;justify-content:${edge === 'right' ? 'flex-end' : 'flex-start'};${edge === 'right' ? 'flex-direction:row-reverse' : ''}`;
    return `<div class="ov" data-ovl="arrow" style="${st};display:flex;align-items:center;gap:4px">
      ${sv(14, 14, `<g transform="rotate(${ang.toFixed(0)} 7 7)"><path d="M1 7h10M7 3l4 4-4 4" stroke="#1A1A1A" stroke-width="1.5" fill="none"/></g>`)}<span style="font-size:11.5px;line-height:15px;background:rgba(255,253,248,.95);border:1px solid var(--rule);padding:2px 6px;border-radius:4px;white-space:nowrap">${label}</span></div>`;
  }).join('');
}
const CTRL_BOX = [VW - 12 - 132, 8, VW - 8, 130];
function screen2() {
  const cx = 470, cy = 352;
  const m = L3.detailMap({ mode: 'landmark', w: MAPW, h: 1900, vw: VW, vh: 1500, k: KZ, center: LM.LS, cx, cy, idp: 'l2', hover: 'Field Kitchen' });
  const fk = m.dots.find(o => o.p.name === 'Field Kitchen'); const fx = fk.x, fy = fk.y;
  const pts = m.dots.map(o => [o.x, o.y, o.p.n <= 5 ? 3 : 1]).concat(m.plaques.map(q => [q.x, q.y, 3]));
  const cands = [[-266, 18], [-266, 60], [-266, 80], [16, 18], [16, 70], [16, -150], [-266, -150], [-124, 24], [-124, -158]]; // near the hovered dot
  const score = ([dx, dy]) => { const x0 = fx + dx - 8, y0 = fy + dy - 8, x1 = fx + dx + 256, y1 = fy + dy + 138; if (x0 < 0 || x1 > VW - 8 || y0 < 10 || y1 > VH - 100 || G.ovl([x0, y0, x1, y1], CTRL_BOX, 0)) return 1e9; return pts.filter(([x, y, wt]) => x > x0 && x < x1 && y > y0 && y < y1).reduce((a, p) => a + (p[2] || 1), 0) + Math.abs(dy) / 200; };
  const best = cands.slice().sort((a, b) => score(a) - score(b))[0];
  const tip = `<div class="ov card tip" data-ovl="tooltip" style="left:${(fx + best[0]).toFixed(0)}px;top:${(fy + best[1]).toFixed(0)}px">
     <b>Field Kitchen</b><br><span class="badge">${dot('c', 8, true)}Chain · 12 UK locations ${IC.info}</span>
     <div style="margin-top:6px">Named in <b class="tn" style="font-size:12px">10 of 48</b> answers. AI didn't say which branch, so we show the nearest one, ≈ 100&nbsp;m away.</div></div>`;
  const body = `<div class="app">${header()}<div class="body folded">${rail()}
   <div class="main">${sentence()}${startRow('Leicester Square', true)}
    <div class="map" data-maphost>${m.svg}
      ${edgeArrows(m, LM.PLACES, VW, VH, cx, cy, [CTRL_BOX])}
      ${mapCtrls(492)}
      ${tip}
      <div class="ov" data-ovl="legend" style="left:16px;bottom:12px;display:flex;flex-direction:column;align-items:flex-start;gap:8px"><div style="display:flex;gap:8px;align-items:center">${displayBtn()}<span class="card" style="padding:6px 10px;font-size:12px;line-height:16px">Not on the map: <b class="tn">1 place</b> · <a>See list</a></span></div>${legendL3()}</div>
      ${scaleBar(Math.round(0.2 * KZ / 111.2), '200 m', 494)}
      <div class="ov" data-ovl="attribution" style="right:492px;bottom:8px"><div class="attr">© Crown copyright 2026 OS · ONS · TfL</div></div>
      ${landmarkDrawer()}
    </div></div></div></div>`;
  fs.writeFileSync(path.join(OUT, 'desktop-landmark.html'), page('Leicester Square · London Through AI Eyes', 1440, body));
  return m;
}

// ---------------- Screen 3: place card ----------------
const FROM = [['Leicester Square', 19, 48, ''], ['Seven Dials', 13, 36, ''], ['Covent Garden', 14, 46, '46 answers: 2 failed'], ['Tottenham Court Road', 6, 36, ''], ['Royal Opera House', 4, 36, ''], ['Lyceum Theatre', 2, 36, '']];
function placeDrawer() {
  const kova = LM.PLACES[0];
  const fromRows = FROM.map(([n, a, of, note]) => { const l = LM.byName(n); return `<tr><td style="height:30px"><span style="display:inline-flex;align-items:center;gap:7px">${plq({ kind: l.type, size: 13 }, 17)}${esc(n)}</span></td><td class="num tn">${a} of ${of}${note ? ' ' + IC.info : ''}<span class="mbar"><i style="width:${(a / of * 40).toFixed(1)}px"></i></span></td><td class="num tn" style="color:var(--ink-3)">${LM.fmtDist(LM.km(l.ll, kova.ll))}</td></tr>`; }).join('');
  return `<div class="drawer" data-ovl="drawer">
   <div class="dh" style="padding-bottom:10px">
     <div style="font-size:12px;color:var(--ink-2);display:flex;align-items:center;gap:4px;margin-bottom:4px">${IC.back}<a style="font-size:12px">Leicester Square</a></div>
     <h2>Kova Coffee<span class="acts"><span class="ibtn" aria-label="Close">${IC.close}</span></span></h2>
     <div class="svc" style="margin-top:2px">27 Neal Street · Seven Dials · Covent Garden · Coffee</div>
     <div class="svc" style="margin-top:1px;display:flex;align-items:center;gap:2px">${dot('i', 8)}Independent · exact address</div>
     <div class="toc"><span>Summary</span><span>What AI said</span><span>Why</span><span>Questions</span><span>Sources</span><a style="margin-left:auto">Is this your business? ↓</a></div>
   </div>
   <div class="dbody" style="padding-top:14px">
     <p class="summary">Named in <b class="tn">15 of 16 answers</b> to coffee questions at Leicester Square</p>
     <p class="svc tn" style="margin-top:3px">19 of 48 across all 6 questions · English · asked on 4 days, last 17 Nov ${IC.info}</p>

     <div class="subh" style="margin-top:18px">What AI said</div>
     <div class="svc" style="display:flex;align-items:center;gap:4px">From ChatGPT's English answer · 17 Nov 2026 ·<a style="font-size:12px;color:var(--ink-2)">Other answers (18)</a>${IC.chev}</div>
     <div class="svc" style="margin-top:2px">ChatGPT · GPT-5.1 · web search on</div>
     <div class="quote"><p>“<b style="font-weight:600">Kova Coffee</b> on Neal Street is about five minutes’ walk from Leicester Square. It roasts its own beans and has a quieter room at the back.”</p></div>
     <div class="svc" style="margin-top:5px">2nd of 5 places in this answer · <a style="font-size:12px">Read full answer</a> · <a style="font-size:12px">See all 19 answers</a></div>
     <div class="notice">AI answers can be wrong or out of date. Check opening hours, halal or vegan status and allergens with the venue before you go.</div>

     <div class="subh">Why AI named it</div>
     <p style="font-size:13px;line-height:19px;color:var(--ink-2)">The answer itself gives two reasons: <b style="color:var(--ink);font-weight:500">roasts its own beans</b> and <b style="color:var(--ink);font-weight:500">a quieter room at the back</b>. Sources cited in this answer: timeout.com · google.com/maps.</p>
     <div style="margin-top:10px"><span class="btn sec sm">Show AI's explanation (saved 17 Nov)</span></div>
     <p class="svc" style="margin-top:5px">Written by Claude Haiku 4.5 when we asked it why. It may not be the real reason.</p>

     <div class="subh">Where it is named from <i>sorted by share of answers</i></div>
     <table><tbody>${fromRows}</tbody></table>

     <div class="subh">Questions × models</div>
     <div class="fold"><span>Named for <b>3 of 6</b> questions · ChatGPT <b class="tn">11 of 24</b> · Claude <b class="tn">8 of 24</b></span>${IC.chev}</div>

     <div class="subh">Websites AI cited next to this place</div>
     <table><tbody>${[['google.com/maps', 'Listings', 9], ['timeout.com', 'Media', 6], ['Kova Coffee website', 'Own site', 4], ['instagram.com', 'Social', 2]].map(([a, b, c]) => `<tr><td style="height:30px">${a}</td><td style="color:var(--ink-3)">${b}</td><td class="num tn">${c} answers</td></tr>`).join('')}</tbody></table>

     <div id="biz" style="margin-top:22px;border-top:1px solid var(--rule);padding-top:14px">
       <div style="font-size:13px;font-weight:600">Is this your business?</div>
       <div style="display:flex;align-items:center;gap:14px;margin-top:9px"><span class="btn pri">Get a free AI check ${IC.ext}</span><a style="font-weight:500">Correct or remove this listing</a></div>
       <p class="svc" style="margin-top:8px">We reply to corrections within 5 working days and hide a quote within 24 hours of a complaint. A correction never depends on buying anything from zeroeight.</p>
     </div>
     <p class="foot" style="margin-top:14px"><a>What this map can't tell you</a></p>
   </div>
  </div>`;
}
function screen3() {
  const kova = LM.PLACES[0];
  const m = L3.detailMap({ mode: 'place', w: MAPW, h: 1900, vw: VW, vh: 1500, k: KZ, center: kova.ll, cx: 470, cy: 340, idp: 'l3', from: { place: kova.ll, landmarks: FROM.map(f => [f[0], f[1], f[2]]) } });
  const body = `<div class="app">${header()}<div class="body folded">${rail()}
   <div class="main">${sentence()}${startRow(null, true)}
    <div class="map" data-maphost>${m.svg}
      ${mapCtrls(492)}
      <div class="ov" data-ovl="legend" style="left:16px;bottom:12px;display:flex;flex-direction:column;gap:8px;align-items:flex-start">${displayBtn()}
        <div class="card legend" style="padding:7px 12px"><div class="lrow"><b>Named from 6 landmarks</b>
        <span class="sp">${sv(22, 12, '<line x1="1" y1="6" x2="21" y2="6" stroke="#1A1A1A" stroke-opacity=".75" stroke-width="3.5"/>')}</span><span>thicker = more of that landmark's answers</span>
        <a class="fl" style="margin-left:14px">Full legend ${IC.chevU}</a></div></div></div>
      ${scaleBar(Math.round(0.2 * KZ / 111.2), '200 m', 494)}
      <div class="ov" data-ovl="attribution" style="right:492px;bottom:8px"><div class="attr">© Crown copyright 2026 OS · ONS · TfL</div></div>
      ${placeDrawer()}
    </div></div></div></div>`;
  fs.writeFileSync(path.join(OUT, 'desktop-place-card.html'), page('Kova Coffee · London Through AI Eyes', 1440, body));
  return m;
}

// ---------------- Screen 5: neighbourhood (Soho) ----------------
// Neighbourhood is a filter (it is in the left panel): every count above the map and in the panel is recounted
// to the answers that name a place in Soho. 186 = Coffee 52 + Restaurants 38 + Vegan 30 + See & go 18 + Bars 26 + Nightlife 16 + What to eat 6.
function hoodDrawer() {
  const top = [['Lantern Bar', 'i', 41, 7, ''], ['Mildreds Soho', 'i', 37, 6, ''], ['Bar Italia', 'i', 29, 8, ''], ['Bao Soho', 'i', 26, 5, ''], ['Seoul Kitchen', 'i', 22, 5, 'nearby']];
  const inside = ['Soho Square', 'Prince Edward Theatre', 'London Palladium', 'Oxford Circus', 'Tottenham Court Road'];
  return `<div class="drawer" data-ovl="drawer">
   <div class="dh">
     <h2>${IC.hood}Soho<span class="acts"><span class="ibtn" aria-label="Close">${IC.close}</span></span></h2>
     <div class="svc" style="margin-top:2px">Neighbourhood · City of Westminster · 186 answers name a place here · 5 landmarks we asked at inside</div>
     <p style="font-size:14px;line-height:20px;color:var(--ink-2);margin-top:8px">Small restaurants, old cafés and late bars between Oxford Street and Shaftesbury Avenue.</p>
     <p class="summary" style="margin-top:8px">AI named <b>20</b> places in Soho: <b>16</b> independent, <b>3</b> chains, <b>1</b> not sure.</p>
     <div class="gapl one" style="margin-top:6px"><span>ChatGPT named <b>16</b> of them, Claude <b>13</b>, both <b>9</b></span><span style="color:var(--ink-3)">·</span><a style="font-weight:500">Compare models →</a></div>
   </div>
   <div class="dbody">
     <div class="subh" style="margin-top:2px">Top 5 places <i>English · last 30 days</i></div>
     <table><thead><tr><th class="num" style="padding-left:0">#</th><th>Place</th><th class="num">Answers</th><th class="num">From landmarks</th></tr></thead><tbody>
     ${top.map(([n, t, a, l, tag], i) => `<tr><td class="num tn" style="color:var(--ink-3);width:24px;padding-left:0">${i + 1}</td><td><span style="display:inline-flex;align-items:center;gap:4px">${dot(t, 8)}${esc(n)}</span>${tag ? `<span class="tag">${tag}</span>` : ''}</td><td class="num tn">${a}</td><td class="num tn">${l}</td></tr>`).join('')}
     </tbody></table>
     <p class="svc" style="margin-top:6px"><a style="font-size:12px">See all 20 places</a> · nearby = just outside the line, but tied to Soho by zeroeight</p>

     <div class="subh">What ChatGPT and Claude say about Soho</div>
     <div class="svc">ChatGPT · GPT-5.1 · web search on · 17 Nov 2026 · English · asked at Soho Square</div>
     <div class="quote"><p>“Soho is full of small independent places. <b style="font-weight:600">Lantern Bar</b> on Old Compton Street is a good start for cocktails before a show.”</p></div>
     <div class="svc" style="margin-top:12px">Claude · Claude Sonnet 4.5 · web search on · 17 Nov 2026 · English · asked at Oxford Circus</div>
     <div class="quote"><p>“For a sit-down vegetarian meal, <b style="font-weight:600">Mildreds</b> on Lexington Street is a reliable choice in Soho.”</p></div>

     <div class="subh">Streets AI names most</div>
     <p style="font-size:13px;line-height:19px;color:var(--ink-2)" class="tn">Old Compton St 63 · Dean St 48 · Frith St 37 · Greek St 29 · Wardour St 26 <span style="color:var(--ink-3)">mentions</span></p>

     <div class="subh">Landmarks we asked at inside Soho</div>
     <div class="chips">${inside.map(n => `<span class="lmbtn" style="height:28px">${plq({ kind: LM.byName(n).type, size: 13 }, 17)}${esc(n)}</span>`).join('')}</div>
     <p class="svc" style="margin-top:16px">Neighbourhood boundaries are approximate, drawn by zeroeight. Map data © Crown copyright 2026 OS.</p>
   </div>
  </div>`;
}
function screen5() {
  const c = [-0.1352, 51.5133];
  const m = L3.detailMap({ mode: 'hood', w: MAPW, h: 1900, vw: VW, vh: 1500, center: c, cx: 450, cy: 330, idp: 'h5' });
  const sizes = [6, 9, 13, 18];
  const body = `<div class="app">${header({ nums: NUM.soho })}<div class="body folded">${rail(1)}
   <div class="main">${sentence({ soho: true })}${startRow(null, true)}
    <div class="map" data-maphost>${m.svg}
      ${mapCtrls(492)}
      <div class="ov" data-ovl="legend" style="left:16px;bottom:12px;display:flex;flex-direction:column;gap:8px;align-items:flex-start">${displayBtn()}
        <div class="card legend" style="padding:7px 12px">
          <div class="lrow">${sv(26, 14, '<path d="M2 9L7 2.5l9 0.5L24 6l-2 6-10 1z" fill="#4A413A" fill-opacity=".06" stroke="#4A413A" stroke-width="2" stroke-linejoin="round"/>')}<span><b>Soho</b> · neighbourhood boundaries are approximate, drawn by zeroeight</span></div>
          <div class="lrow">${sizes.map((d, i) => sv(d + 4, 20, G.placeMark(d / 2 + 2, 10, 'i', d).replace(/class="[^"]*"/, '')) + `<span class="tn" style="margin-left:-3px">${['1', '2–9', '10–24', '25+'][i]}</span>`).join('')}<span>answers · faded = outside Soho</span>
          <a class="fl" style="margin-left:14px">Full legend ${IC.chevU}</a></div>
        </div></div>
      ${scaleBar(Math.round(0.2 * 37400 / 111.2), '200 m', 494)}
      <div class="ov" data-ovl="attribution" style="right:492px;bottom:8px"><div class="attr">© Crown copyright 2026 OS · ONS · TfL</div></div>
      ${hoodDrawer()}
    </div></div></div></div>`;
  fs.writeFileSync(path.join(OUT, 'desktop-neighbourhood.html'), page('Soho · London Through AI Eyes', 1440, body));
  return m;
}

// ---------------- Screen 4: phone ----------------
const PH = { W: 390, top: 136, sheet: 172 };
PH.MH = 844 - PH.top - PH.sheet + 12;
const PH_CSS = `
  body{overflow:hidden;width:390px}
  .ph{height:100vh;display:flex;flex-direction:column;background:var(--bg);position:relative}
  .phh{height:48px;flex:none;display:flex;align-items:center;gap:8px;padding:0 8px 0 16px;background:var(--surface);border-bottom:1px solid var(--rule)}
  .phh .mark{font-size:17px}.phh .ze{font-size:11.5px;margin-left:-3px}
  .phh .ttl{font-size:13.5px}
  .psr{height:48px;flex:none;display:flex;gap:8px;align-items:center;padding:0 12px 0 16px;background:var(--surface)}
  .psr .search{height:44px;font-size:16px;line-height:20px}
  .pcr{height:40px;flex:none;display:flex;gap:6px;align-items:flex-start;padding:0 0 0 16px;overflow:hidden;background:var(--surface);border-bottom:1px solid var(--rule)}
  .pcr .chip{height:32px;font-size:15px;padding:0 11px;flex:none}
  .pmap{position:relative;height:${PH.MH}px;flex:none;overflow:hidden;background:#EFE9DC}
  .pmap>svg{position:absolute;left:0;top:0}
  .sheet{height:${PH.sheet}px;flex:none;background:var(--surface);border-top:1px solid var(--rule);border-radius:12px 12px 0 0;box-shadow:0 -1px 2px rgba(0,0,0,.08);margin-top:-12px;position:relative;padding:0 0 0 16px}
  .handle{width:36px;height:4px;border-radius:2px;background:#BDB3A0;margin:8px auto 8px}
  .srow2{position:relative;display:flex;gap:8px;overflow:hidden;margin-top:6px}
  .srow2 .lmbtn{height:44px;font-size:15px;flex:none;padding:0 14px 0 10px}
  .fade{position:absolute;right:0;top:0;width:56px;height:44px;background:linear-gradient(90deg,rgba(255,253,248,0),#FFFDF8 70%);display:flex;align-items:center;justify-content:flex-end;padding-right:12px;color:var(--ink-2)}
  .fv{left:16px;right:16px;top:12px;padding:12px 14px 12px}
  .fv h1{font-size:20px;line-height:26px;font-weight:500;letter-spacing:-.015em}
  .dim{position:absolute;inset:0;background:rgba(26,26,26,.32)}
  .bigsheet{position:absolute;left:0;right:0;bottom:0;background:var(--surface);border-radius:12px 12px 0 0;box-shadow:0 -1px 3px rgba(0,0,0,.12);padding:0 16px 20px}
  .bigsheet .glabel{display:block;margin:14px 0 6px}
  .bigsheet .lrow{font-size:13px;line-height:18px;margin-top:8px;white-space:normal}
  .bigsheet .prow{font-size:15px;line-height:20px;margin-top:10px}
  .bigsheet .psub{margin:8px 0 4px 0;font-size:13px}
  .bigsheet .seg.sm{height:32px}.bigsheet .seg.sm span{font-size:13px;padding:0 9px}
  .bigsheet .box{width:18px;height:18px}
`;
function phoneMap(idp) {
  return G.cityMap({ w: PH.W, h: PH.MH, lonC: -0.09, latC: 51.49, k: 712, cx: 199, cy: 314, phone: true, boroughLabels: false, idp, start: [['Leicester Square', 'left'], ["King's Cross St Pancras", 'left'], ['Fulham Broadway', 'left']], outer: ['Enfield Town', 'Romford', 'Orpington'], R: 28, bounds: [4, 152, 386, PH.MH - 78] });
}
function phoneChrome(m, overlays, sheet) {
  return `<div class="ph">
   <div class="phh"><div class="logo" style="gap:8px"><span class="mark">08</span><span class="ze">zeroeight</span></div><a class="ttl">London Through AI Eyes</a>
     <span style="margin-left:auto;display:flex;gap:2px"><span class="btn" style="height:44px;padding:0 8px;font-size:14px">Share</span><span class="btn" style="height:44px;padding:0 8px;font-size:14px">About</span></span></div>
   <div class="psr"><div class="search">${IC.search}Station, postcode or business</div><span class="btn sec" style="width:44px;height:44px;padding:0;justify-content:center;flex:none" aria-label="Near me">${IC.near}</span></div>
   <div class="pcr"><span class="chip" style="border-color:var(--ink)">Filters</span>${chip('Coffee', false, '1,000')}${chip('Restaurants', false, '500')}${chip('Vegan', false, '500')}</div>
   <div class="pmap" data-maphost>${m.svg}${overlays}</div>
   ${sheet}</div>`;
}
// one-line summary (full text in its popover); Map | List moves to the bottom row so the summary is never covered
const phoneSentence = `<div class="ov" data-ovl="sentence" style="left:16px;top:120px;font-size:12px;line-height:16px;color:var(--ink-2);background:rgba(255,253,248,.94);border:1px solid var(--rule);border-radius:4px;padding:5px 8px;white-space:nowrap;display:flex;align-items:center;gap:3px">English · 2 models · 30 days · <b style="color:var(--ink)">3,000 answers</b> ${IC.chev}</div>
     <div class="ov" data-ovl="mode" style="right:16px;bottom:30px">${seg(['Map', 'List'], 0).replace('class="seg ', 'style="height:40px" class="seg ')}</div>`;
const phoneAttr = `<div class="ov" data-ovl="attribution" style="right:8px;bottom:14px;font-size:10px;line-height:12px;color:var(--ink-3);background:rgba(246,241,231,.88);padding:2px 4px;border-radius:3px">© Crown copyright 2026 · OS · ONS · TfL</div>`;
function phoneSheet() {
  return `<div class="sheet"><div class="handle"></div>
     <div style="display:flex;justify-content:space-between;align-items:baseline;padding-right:16px"><b style="font-size:15px;font-weight:600">Start here</b><a style="font-size:13px;font-weight:500">How it works</a></div>
     <div class="srow2">${START_HERE.map(([n, k, pl]) => `<span class="lmbtn">${plq({ kind: k, size: 16 }, 20)}${esc(short(n))} <span class="ct">· ${pl} places</span></span>`).join('')}<span class="fade">${IC.chevR || '›'}</span></div>
     <p style="font-size:12px;line-height:16px;margin-top:9px;color:var(--ink-2);padding-right:16px"><b style="color:var(--ink)">No ads, no paid placements.</b> Nobody can pay to appear here or to rank higher.</p>
     <p style="font-size:13px;line-height:18px;margin-top:6px;color:var(--ink-2)">Own a business? <a style="font-weight:500">Get a free AI check →</a></p>
   </div>`;
}
IC.chevR = '<svg width="14" height="14" viewBox="0 0 16 16"><path d="M6 4l4 4-4 4" stroke="#1A1A1A" stroke-width="1.6" fill="none"/></svg>';
function screen4() {
  const m = phoneMap('p');
  const overlays = `<div class="ov card fv" data-ovl="intro"><h1>Which places does AI recommend in London?</h1>
       <p style="font-size:13px;line-height:18px;color:var(--ink);margin-top:6px;font-weight:500">Asked at 120 stations and landmarks · pick one</p></div>
     ${phoneSentence}
     <div class="ov" data-ovl="legendbtn" style="left:16px;bottom:30px"><span class="btn sec" style="height:40px;font-size:14px;background:var(--surface)">Legend &amp; display</span></div>
     ${phoneAttr}`;
  fs.writeFileSync(path.join(OUT, 'phone-first-visit.html'), page('London Through AI Eyes', 390, phoneChrome(m, overlays, phoneSheet()), PH_CSS));
  return m;
}
// Phone: `Legend & display` sheet (the phone's only way to Display)
function screen4b() {
  const m = phoneMap('q');
  const tog = (on, t) => `<div class="prow">${box(on)}<span>${t}</span></div>`;
  const sheet = `<div class="dim"></div><div class="bigsheet" data-ovl="sheet">
    <div class="handle"></div>
    <div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:17px;font-weight:600">Legend &amp; display</b><span class="ibtn" style="width:44px;height:44px;margin-right:-10px">${IC.close}</span></div>
    <span class="glabel">Legend</span>
    <div class="lrow">${plq({ num: 14, size: 16 }, 20)}<span><b>Landmark we asked at</b> · number = places AI named the last time we asked</span></div>
    <div class="lrow">${grpIcon(5)}<span>Group of landmarks · tap to zoom in</span></div>
    <div class="lrow">${plq({ num: 9, size: 16, earlier: true }, 20)}<span>Asked earlier</span>${sv(12, 12, '<circle cx="6" cy="6" r="1.6" fill="#C4BAA8"/>')}<span>Not asked yet</span></div>
    <div class="lrow">${heatSw()}<span><b>Where AI points:</b> darker = more AI answers point here</span></div>
    <div class="lrow">${hatchSw('phh')}<span>Fewer than 24 nearby answers or 12 mentions</span></div>
    <p class="svc" style="margin-top:6px">Share of nearby answers that name a place in the cell: 1 in 20 · 1 in 10 · 1 in 5 · 1 in 3. Each cell about 2.4 km across.</p>
    <span class="glabel">Display</span>
    <div class="psub"><span>Plaque number</span>${seg(['Last time asked', 'Whole period'], 0, 'sm')}</div>
    <div class="psub"><span>Cells show</span>${seg(['Share of nearby answers', 'Mentions'], 0, 'sm')}</div>
    <div class="pgrid">${tog(true, 'Landmarks')}${tog(true, 'Where AI points')}${tog(true, 'Tube &amp; rail')}${tog(true, 'Boroughs')}${tog(true, 'Streets')}${tog(false, 'Coverage')}</div>
    <div class="prow">${box(true)}<span>Neighbourhood outlines</span></div>
  </div>`;
  const overlays = `${phoneSentence}<div class="ov" style="left:16px;bottom:30px"><span class="btn sec" style="height:40px;font-size:14px;background:var(--surface)">Legend &amp; display</span></div>${phoneAttr}`;
  const html = phoneChrome(m, overlays, phoneSheet()).replace(/<\/div>$/, sheet + '</div>');
  fs.writeFileSync(path.join(OUT, 'phone-legend-display.html'), page('Legend & display · London Through AI Eyes', 390, html, PH_CSS));
}

// ---------------- Header at 1440 / 1280 / 1024 ----------------
function screenHeaders() {
  const blk = (w, note) => `<div style="margin:0 0 6px;font-size:12px;color:var(--ink-3)"><b style="color:var(--ink)">${w} px</b> · ${note}</div><div style="width:${w}px;border:1px solid var(--rule);margin-bottom:22px" data-hw="${w}">${header({ w })}</div>`;
  const body = `<div style="padding:20px 20px 0;background:var(--bg);height:100vh;overflow:hidden">
   ${blk(1440, 'everything except <code>Suggest a question</code>, which is in ⋯')}
   ${blk(1280, 'the logo keeps only 08; German folds into <code>+ more languages (1)</code>; <code>Request data</code> joins ⋯')}
   ${blk(1024, 'the logo keeps only 08; languages and models become dropdowns; <code>Compare</code>, <code>How we count</code> and <code>Request data</code> join ⋯; the left panel opens as an overlay')}
  </div>`;
  fs.writeFileSync(path.join(OUT, 'desktop-header-widths.html'), page('Header widths · London Through AI Eyes', 1480, body, 'body{overflow:hidden}'));
}

const s1 = screen1();
screen1b();
const s2 = screen2();
const s3 = screen3();
const s4 = screen4();
screen4b();
const s5 = screen5();
screenHeaders();
console.log('L1 desktop: quiet', s1.quiet, 'cells', s1.cells, JSON.stringify(s1.tally), 'groups', JSON.stringify(s1.groups), 'in groups', s1.inGroups, 'singles', s1.singles, 'sum', s1.inGroups + s1.singles, 'earlier shown', s1.earlierShown, 'hidden', s1.earlierHidden);
console.log('L1 phone: groups', JSON.stringify(s4.groups), 'in groups', s4.inGroups, 'singles', s4.singles, 'sum', s4.inGroups + s4.singles, 'earlier shown', s4.earlierShown, 'hidden', s4.earlierHidden);
console.log('L3 landmark: visible places', s2.vis, 'dots moved off plaques', s2.movedDots, '| place map moved', s3.movedDots, '| soho moved', s5.movedDots);
