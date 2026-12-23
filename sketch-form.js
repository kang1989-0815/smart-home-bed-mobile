import { escapeField as esc } from './mobile-form.js?v=20261218-welcome-selected';
// Win Mobile Sketch Library 2.0.2 — 686px text Cell, design units / 2.
// Project implementation of the design symbol; not an official package API.
export function WmSketchReadOnlyCell(label,value){
 return `<div class="wm-sketch-readonly-cell" data-component="WmSketchCell" data-sketch-symbol="916682FF-A3AA-449C-B7A8-8BFBD24B2A5E" data-readonly="true"><dt>${esc(label)}</dt><dd>${esc(value??'—')}</dd></div>`;
}

export function WmSketchTagCell(label,value,{tone='info'}={}){
 const allowed=['info','success','warning','danger'];
 return `<div class="wm-sketch-readonly-cell" data-component="WmSketchCell" data-readonly="true"><dt>${esc(label)}</dt><dd><span class="wm-sketch-tag ${allowed.includes(tone)?tone:'info'}" data-component="WmTag">${esc(value)}</span></dd></div>`;
}
export function WmSketchTimeline(nodes){
 return `<ol class="wm-sketch-timeline" data-component="WmTimeline" aria-label="审核处理时间轴">${nodes.map((node,index)=>`<li class="wm-timeline-node ${index===nodes.length-1?'is-current':''}" data-sketch-symbol="${index===nodes.length-1?'D407B584-B71B-4CC9-B7F6-A0E814CA7A36':'4AAFF69B-5C8C-493F-897F-C82A43BDF1DA'}"><span class="wm-timeline-dot" aria-hidden="true"></span><div class="wm-timeline-copy"><strong>${esc(node.action)}</strong><p>${esc(node.by)} · <time>${esc(node.time)}</time></p>${node.reason?`<p class="wm-timeline-description">${esc(node.reason)}</p>`:''}</div></li>`).join('')}</ol>`;
}
