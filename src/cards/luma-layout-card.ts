import{LitElement,css,html,nothing,type PropertyValues}from"lit";
import{customElement,property,query,state}from"lit/decorators.js";
import{lumaSurfaceStyles,lumaTokens}from"../styles";
import type{HomeAssistant,LovelaceCard}from"../types";
interface Config{type:string;cards:Record<string,unknown>[];columns?:number;desktop_template?:string;tablet_columns?:number;mobile_columns?:number;gap?:number;max_width?:number;surface?:boolean}
type Child=HTMLElement&{hass?:HomeAssistant};
@customElement("luma-layout-card")export class LumaLayoutCard extends LitElement implements LovelaceCard{
 @property({attribute:false})hass?:HomeAssistant;@state()private config?:Config;@query(".grid")private grid?:HTMLElement;private childCards:Child[]=[];private token=0;
 static styles=[lumaTokens,lumaSurfaceStyles,css`
  :host { display: block; min-width: 0; }
  .grid {
    display: grid;
    grid-template-columns: var(--desktop-template, repeat(var(--desktop), minmax(0, 1fr)));
    align-items: start;
    gap: var(--gap);
    min-width: 0;
  }
  .grid:not(:has(>:not(luma-history-card))) { grid-auto-rows: 1fr; }
  .grid > * { min-width: 0; max-width: 100%; }
  .grid > luma-room-card, .grid > luma-metric-card, .grid > luma-control-card, .grid > luma-history-card { align-self: stretch; }
  .grid, .surface { max-width: var(--layout-max-width, none); margin-inline: auto; }
  .surface { --tone: var(--primary-text-color); box-sizing: border-box; padding: 12px; }
  @media (max-width: 1023px) {
    .grid { grid-template-columns: repeat(var(--tablet), minmax(0, 1fr)); }
  }
  @media (max-width: 599px) {
    .grid { grid-template-columns: repeat(var(--mobile), minmax(0, 1fr)); }
    .surface { padding: 8px; }
  }
 `];
 setConfig(c:Config){if(!c?.cards?.length)throw Error("cards required");if(c.max_width!==undefined&&(!Number.isFinite(c.max_width)||c.max_width<=0))throw Error("max_width must be a positive number of pixels");this.config={columns:2,tablet_columns:1,mobile_columns:1,gap:12,...c};this.childCards=[]}
 getCardSize(){return 4}
 protected updated(changed:PropertyValues<this>){if(changed.has("config" as never))void this.mount();if(changed.has("hass"))for(const child of this.childCards)child.hass=this.hass}
 private async mount(){if(!this.config||!this.grid)return;const token=++this.token,helpers=await window.loadCardHelpers?.();if(!helpers||token!==this.token)return;this.childCards=this.config.cards.map(c=>helpers.createCardElement(c)as Child);for(const child of this.childCards)child.hass=this.hass;this.grid.replaceChildren(...this.childCards)}
 render() {
  if (!this.config) return nothing;
  const { columns, desktop_template, tablet_columns, mobile_columns, gap, max_width, surface } = this.config;
  const width = max_width === undefined ? "none" : `${max_width}px`;
  const style = `--desktop:${columns};--desktop-template:${desktop_template || "repeat(var(--desktop),minmax(0,1fr))"};--tablet:${tablet_columns};--mobile:${mobile_columns};--gap:${gap}px`;
  return surface
    ? html`<ha-card class="surface" part="surface" style=${`--layout-max-width:${width}`}><div class="grid" style=${style}><span></span></div></ha-card>`
    : html`<div class="grid" style=${`${style};--layout-max-width:${width}`}><span></span></div>`;
 }
}
