import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import { customElement, property, query, state } from "lit/decorators.js";
import { localized } from "../localize";
import { runAction } from "../helpers";
import { lumaTokens, lumaSurfaceStyles, lumaInteractionStyles } from "../styles";
import type { HomeAssistant, LovelaceCard, LumaAction } from "../types";
import "./luma-room-card";

interface Config { type:string; name?:string; rooms:Record<string,unknown>[]; mobile_home?:boolean; tap_action?:LumaAction }
type Child = HTMLElement & LovelaceCard;

@customElement("luma-room-strip-card")
export class LumaRoomStripCard extends LitElement implements LovelaceCard {
  @property({attribute:false}) hass?:HomeAssistant;
  @state() private config?:Config;
  @query(".rooms") private container?:HTMLElement;
  private roomCards:Child[]=[];
  static styles=[lumaTokens,lumaInteractionStyles,lumaSurfaceStyles,css`
    :host{display:block;min-width:0;container-type:inline-size;container-name:room-strip}ha-card{overflow:hidden}.heading{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 18px;border-bottom:1px solid var(--luma-border)}
    .title{font-weight:750;font-size:var(--luma-text-sm)}.link{min-height:44px;padding:0 4px;border:0;background:transparent;color:var(--luma-muted);font:inherit;font-size:var(--luma-text-sm);cursor:pointer}
    .rooms{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}.rooms>*{min-width:0;border-inline-start:1px solid var(--luma-border)}.rooms>*:first-child{border-inline-start:0}
    @container(max-width:1023px){.rooms{grid-template-columns:repeat(2,minmax(0,1fr))}.rooms>*:nth-child(odd){border-inline-start:0}.rooms>*:nth-child(n+3){border-top:1px solid var(--luma-border)}}
    @container(max-width:420px){.rooms{grid-template-columns:1fr}.rooms>*{border-inline-start:0}.rooms>*:nth-child(n+2){border-top:1px solid var(--luma-border)}:host([mobile-home]) ha-card{background:transparent;border:0;box-shadow:none;overflow:visible}:host([mobile-home]) .heading{padding:4px 0 8px;border:0}:host([mobile-home]) .rooms{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}:host([mobile-home]) .rooms>*,:host([mobile-home]) .rooms>*:nth-child(n+2){border:0}}
  `];
  setConfig(config:Config){if(!Array.isArray(config?.rooms)||!config.rooms.length)throw new Error("Luma room strip requires rooms.");this.toggleAttribute("mobile-home",!!config.mobile_home);this.config=config;}
  getCardSize(){return 3}
  protected updated(changed:PropertyValues<this>){
    if(changed.has("config" as never)&&this.container&&this.config){
      this.roomCards=this.config.rooms.map(room=>{const el=document.createElement("luma-room-card") as Child;el.setConfig({type:"custom:luma-room-card",...room,display:"strip",mobile_home:!!this.config!.mobile_home});el.hass=this.hass;return el});
      this.container.replaceChildren(...this.roomCards);
    }
    if(changed.has("hass"))for(const child of this.roomCards)child.hass=this.hass;
  }
  render(){if(!this.config||!this.hass)return nothing;const action=this.config.tap_action;return html`<ha-card><div class="heading"><span class="title">${this.config.name||localized(this.hass,"Rooms","Szobák")}</span>${action&&action.action!=="none"?html`<button class="link" @click=${()=>runAction(this,this.hass!,action)}>${localized(this.hass,"All rooms","Összes szoba")} ›</button>`:nothing}</div><div class="rooms"></div></ha-card>`}
}
