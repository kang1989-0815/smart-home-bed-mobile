import { escapeField as esc } from './mobile-form.js?v=20261218-welcome-selected';
// Win Sketch empty illustration exported into project assets.
export function WmSketchEmpty({title='暂无数据',description='',kind='data'}={}){
 const assets={data:'data-empty-female-transparent.png',search:'search.png',error:'network.png',patient:'patient.png'};
 return `<div class="wm-sketch-empty" data-component="WmEmpty" role="status"><img width="500" height="600" src="assets/win-empty/${assets[kind]||assets.data}" alt="" aria-hidden="true"><strong>${esc(title)}</strong>${description?`<p>${esc(description)}</p>`:''}</div>`;
}
