import {LitElement,css,html,nothing,type PropertyValues} from 'lit';
import {customElement,property,query,state} from 'lit/decorators.js';
import {lumaTokens,lumaSurfaceStyles} from '../styles';
import type {HomeAssistant,LovelaceCard} from '../types';
import './luma-metric-card';
interface Config {type:string;name:string;items:Record<string,unknown>[];density?:'compact'}
type Child=HTMLElement&LovelaceCard;
@customElement('luma-metric-group-card')
export class LumaMetricGroupCard extends LitElement implements LovelaceCard {
 @property({attribute:false})hass?:HomeAssistant;@state()private config?:Config;@query('.items')private container?:HTMLElement;private metricCards:Child[]=[];
 static styles=[lumaTokens,lumaSurfaceStyles,css`
  :host{display:block;min-width:0;height:100%}
  ha-card{box-sizing:border-box;height:100%;padding:18px 20px}
  .heading{font-size:var(--luma-text-xs);font-weight:750;letter-spacing:.08em;text-transform:uppercase;color:var(--luma-muted);margin-bottom:12px}
  .items>*{display:block}
  .items>*+*{border-top:1px solid var(--luma-border)}
  .compact{padding:16px 18px}
  .compact .heading{margin-bottom:5px}
  .compact .items>*::part(surface){box-sizing:border-box;min-height:44px;padding-block:5px}
 `];
 setConfig(c:Config){if(!c?.name||!Array.isArray(c.items)||!c.items.length||c.items.some(i=>!i.entity))throw Error('Luma metric group requires a name and metric items.');this.config=c}
 getCardSize(){return 2}
 protected updated(changed:PropertyValues<this>){if(changed.has('config' as never)&&this.container&&this.config){this.metricCards=this.config.items.map(item=>{const el=document.createElement('luma-metric-card') as Child;el.setConfig({...item,type:'custom:luma-metric-card',display:'line'});el.hass=this.hass;return el});this.container.replaceChildren(...this.metricCards)}if(changed.has('hass'))for(const card of this.metricCards)card.hass=this.hass}
 render(){return !this.config||!this.hass?nothing:html`<ha-card part="surface" class=${this.config.density==='compact'?'compact':''}><div class="heading">${this.config.name}</div><div class="items"></div></ha-card>`}
}
