import {LitElement,css,html,nothing,type PropertyValues} from 'lit';
import {customElement,property,query,state} from 'lit/decorators.js';
import {lumaTokens} from '../styles';
import type {HomeAssistant,LovelaceCard} from '../types';

interface Item {card:Record<string,unknown>;span?:number;tablet_span?:number;mobile_span?:number;mobile_order?:number}
interface Config {type:string;items:Item[];columns?:number;tablet_columns?:number;mobile_columns?:number;gap?:number;mobile_gap?:number;bottom_padding?:number;match_row_height?:boolean}
type Child=HTMLElement&{hass?:HomeAssistant};
@customElement('luma-dashboard-grid-card')
export class LumaDashboardGridCard extends LitElement implements LovelaceCard {
 @property({attribute:false})hass?:HomeAssistant;
 @state()private config?:Config;
 @query('.grid')private container?:HTMLElement;
 private childCards:Child[]=[];private generation=0;
 static styles=[lumaTokens,css`
 :host{display:block;min-width:0;container-type:inline-size}.grid{display:grid;grid-template-columns:repeat(var(--columns),minmax(0,1fr));gap:var(--gap);align-items:stretch}
 .item{display:grid;min-width:0;grid-column:span var(--span)}.item>*{min-width:0;height:100%}
 .grid.match-row-height .item > *::part(surface){box-sizing:border-box;block-size:100%}
 .item:has(> [hidden]){display:none}
 @container(max-width:1023px){.grid{grid-template-columns:repeat(var(--tablet),minmax(0,1fr))}.item{grid-column:span var(--tablet-span)}}
 @container(max-width:599px){
   .grid{grid-template-columns:repeat(var(--mobile),minmax(0,1fr));gap:var(--mobile-gap,var(--gap))}
   .item{grid-column:span var(--mobile-span);order:var(--mobile-order,0)}
 }
 `];
 setConfig(c:Config){if(!Array.isArray(c?.items)||!c.items.length||c.items.some(i=>!i.card?.type))throw Error('Luma dashboard grid requires items with cards.');this.config={columns:4,tablet_columns:2,mobile_columns:1,...c};this.childCards=[]}
 getCardSize(){return 8}
 connectedCallback(){super.connectedCallback();if(this.config&&this.container)void this.mount()}
 protected updated(changed:PropertyValues<this>){if(changed.has('config' as never))void this.mount();if(changed.has('hass'))for(const child of this.childCards)child.hass=this.hass}
 private count(n:unknown,fallback:number){const v=Number(n);return Number.isFinite(v)?Math.max(1,Math.min(12,Math.floor(v))):fallback}
 private async mount(){if(!this.container||!this.config)return;const generation=++this.generation,helpers=await window.loadCardHelpers?.();if(!helpers||generation!==this.generation)return;const c=this.config,cols=this.count(c.columns,4),tablet=this.count(c.tablet_columns,2),mobile=this.count(c.mobile_columns,1);this.childCards=[];const nodes=c.items.map(item=>{const holder=document.createElement('div');holder.className='item';const span=this.count(item.span,1);holder.style.setProperty('--span',String(Math.min(cols,span)));holder.style.setProperty('--tablet-span',String(Math.min(tablet,this.count(item.tablet_span,Math.min(span,tablet)))));holder.style.setProperty('--mobile-span',String(Math.min(mobile,this.count(item.mobile_span,1))));if(Number.isFinite(item.mobile_order))holder.style.setProperty('--mobile-order',String(Math.floor(item.mobile_order!)));const card=helpers.createCardElement(item.card) as Child;card.hass=this.hass;this.childCards.push(card);holder.append(card);return holder});this.container.replaceChildren(...nodes)}
 disconnectedCallback(){++this.generation;super.disconnectedCallback()}
 render(){
  const config=this.config;
  if(!config)return nothing;
  const gap=config.gap == null ? 'var(--luma-dashboard-gap)' : `${Math.max(0,Math.min(64,Number(config.gap))||0)}px`;
  const mobileGap=config.mobile_gap!==undefined && Number.isFinite(config.mobile_gap)
    ? `${Math.max(0,Math.min(64,config.mobile_gap))}px` : gap;
  const bottomPadding=Math.max(0,Math.min(400,Number(config.bottom_padding??0))||0);
  return html`<div class=${config.match_row_height?"grid match-row-height":"grid"} style=${`
    --columns:${this.count(config.columns,4)};--tablet:${this.count(config.tablet_columns,2)};--mobile:${this.count(config.mobile_columns,1)};
    --gap:${gap};--mobile-gap:${mobileGap};padding-bottom:${bottomPadding}px
  `}><span></span></div>`;
 }
}
