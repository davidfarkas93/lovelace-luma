import {LitElement,css,html,nothing,type PropertyValues} from 'lit';
import {customElement,property,query,state} from 'lit/decorators.js';
import {localized} from '../localize';
import {lumaTokens,lumaSurfaceStyles} from '../styles';
import type {HomeAssistant,LovelaceCard} from '../types';
import './luma-gate-card';
interface Gate {entity:string;state_entity?:string;name?:string;kind?:'switch'|'cover';pedestrian_entity?:string}
interface Config {type:string;name?:string;gates:Gate[];mobile_home?:boolean}
type Child=HTMLElement&LovelaceCard;
@customElement('luma-gate-group-card')
export class LumaGateGroupCard extends LitElement implements LovelaceCard {
 @property({attribute:false})hass?:HomeAssistant;
 @state()private config?:Config;
 @query('.gates')private container?:HTMLElement;
 private gateCards:Child[]=[];
 static styles=[lumaTokens,lumaSurfaceStyles,css`
 :host{display:block;min-width:0;height:100%;container-type:inline-size;container-name:gate-group}ha-card{box-sizing:border-box;height:100%;padding:18px;display:grid;align-content:start;gap:14px}
 .heading{display:flex;justify-content:space-between;align-items:center;gap:8px}.name{font-size:var(--luma-text-sm);font-weight:750}.status{font-size:var(--luma-text-xs);font-weight:650;color:var(--tone);padding:5px 9px;border-radius:99px;background:color-mix(in srgb,var(--tone) 12%,transparent)}
 .gates{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.gates>*{min-width:0}
 @media(max-width:420px){ha-card{padding:14px}}
 @container(max-width:240px){:host([mobile-home]) ha-card{padding:12px;gap:8px}:host([mobile-home]) .heading{flex-wrap:wrap;gap:4px}:host([mobile-home]) .status{padding:3px 6px}:host([mobile-home]) .gates{grid-template-columns:minmax(0,1fr);gap:6px}}
 .mobile-icon,.mobile-status{display:none}
 @container(max-width:240px){:host([mobile-home]) ha-card{align-content:start;gap:6px}:host([mobile-home]) .heading{min-height:36px;justify-content:flex-start;gap:6px}:host([mobile-home]) .heading>.status{display:none}:host([mobile-home]) .mobile-icon{display:inline-flex;color:var(--primary-color);--mdc-icon-size:16px}:host([mobile-home]) .mobile-status{display:flex;align-items:center;gap:5px;font-size:10px;font-weight:700;color:var(--tone)}:host([mobile-home]) .mobile-status:before{content:'';width:6px;height:6px;border-radius:50%;background:currentColor;flex:none}:host([mobile-home]) .gates{margin-top:3px}}
 @container(max-width:240px){:host([mobile-home]) .heading .mobile-status{margin-left:auto;font-size:9px;line-height:1.2;text-align:right}:host([mobile-home]) .gates{margin-top:0}}
 `];
 setConfig(config:Config){if(!Array.isArray(config?.gates)||!config.gates.length||config.gates.some(g=>!g.entity))throw Error('Luma gate group requires gates with entities.');this.toggleAttribute("mobile-home",!!config.mobile_home);this.config=config}
 getCardSize(){return 2}
 protected updated(changed:PropertyValues<this>){if(changed.has('config' as never)&&this.container&&this.config){this.gateCards=this.config.gates.map(g=>{const el=document.createElement('luma-gate-card') as Child;el.setConfig({type:'custom:luma-gate-card',...g,display:'tile',mobile_home:!!this.config!.mobile_home});el.hass=this.hass;return el});this.container.replaceChildren(...this.gateCards)}if(changed.has('hass'))for(const child of this.gateCards)child.hass=this.hass}
 render(){if(!this.config||!this.hass)return nothing;const states=this.config.gates.map(g=>this.hass!.states[g.state_entity||g.entity]?.state);const missing=states.some(s=>!s||['unknown','unavailable'].includes(s));const active=states.some(s=>['on','open','opening','closing'].includes(s));const other=states.some(s=>s&&!['on','open','opening','closing','off','closed','unknown','unavailable'].includes(s));const tone=active?'var(--warning-color)':missing||other?'var(--secondary-text-color)':'var(--success-color)';const label=active&&(missing||other)?localized(this.hass,'Attention · incomplete','Ellenőrizd · hiányos adat'):active?localized(this.hass,'Attention','Ellenőrizd'):missing||other?localized(this.hass,'Incomplete','Nincs teljes adat'):localized(this.hass,'Closed','Zárva');return html`<ha-card><div class="heading"><ha-icon class="mobile-icon" icon="mdi:gate" aria-hidden="true"></ha-icon><span class="name">${this.config.name||localized(this.hass,'Access','Bejutás')}</span><span class="status" style=${`--tone:${tone}`}>${label}</span>${active||missing||other?html`<span class="mobile-status" style=${`--tone:${tone}`}>${label}</span>`:nothing}</div><div class="gates"></div></ha-card>`}
}
