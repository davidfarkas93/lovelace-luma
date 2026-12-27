import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { entityIcon, entityName, entityState, runAction } from "../helpers";
import { HoldGesture } from "../hold-gesture";
import { lumaCardTitle, lumaTokens } from "../styles";
import type { HomeAssistant, LumaAction, LovelaceCard } from "../types";

export interface LumaControlGroupItem {
  entity:string; name?:string; icon?:string; color?:string; active_color?:string;
  active_states?:string[]; state_map?:Record<string,string>; tap_action?:LumaAction; hold_action?:LumaAction;
}
interface LumaControlGroupConfig { type:string; items:LumaControlGroupItem[]; columns?:number; mobile_columns?:number; compact?:boolean; heading?:string; heading_icon?:string; layout?:"stacked"; embedded?:boolean }

@customElement("luma-control-group-card")
export class LumaControlGroupCard extends LitElement implements LovelaceCard {
  @property({attribute:false}) hass?:HomeAssistant;
  @state() private config?:LumaControlGroupConfig;
  private press=new HoldGesture();
  static styles=[lumaTokens,css`
    :host([responsive-columns]) { container: luma-control-group / inline-size; }
    @container luma-control-group (max-width: 640px) { .controls { --effective-columns: var(--mobile-columns); } }
    @container luma-control-group (max-width: 800px) { .group.stacked .controls { --effective-columns: var(--mobile-columns); } }
    .group{display:grid;gap:6px;padding:6px;border:1px solid var(--luma-border);border-radius:var(--luma-radius-card);background:var(--luma-surface);box-shadow:0 10px 28px rgba(0,0,0,.04)}
    .controls { display:grid; grid-template-columns:repeat(var(--effective-columns, var(--columns)),minmax(0,1fr)); gap:6px; min-width:0; }
    .group.titled { gap:10px; padding:13px; }
    .group-heading { display:flex; align-items:center; gap:9px; min-height:32px; padding:2px 3px; }
    .group-heading h2 { ${lumaCardTitle} margin:0; }
    .group-heading ha-icon { color:var(--primary-color); --mdc-icon-size:19px; }
    button{display:grid;grid-template-columns:36px minmax(0,1fr);grid-template-areas:"icon name" "icon state";align-items:center;gap:2px 9px;min-width:0;min-height:58px;padding:9px;border:0;border-radius:15px;color:var(--primary-text-color);background:linear-gradient(145deg,color-mix(in srgb,var(--tone) var(--mix),var(--luma-surface)),color-mix(in srgb,var(--tone) 2%,var(--luma-surface)));font:inherit;text-align:left;transition:transform .16s ease,background .16s ease}
    button:hover{transform:translateY(-1px);background:linear-gradient(145deg,color-mix(in srgb,var(--tone) 13%,var(--luma-surface)),color-mix(in srgb,var(--tone) 3%,var(--luma-surface)))}
    .icon{grid-area:icon;display:grid;place-items:center;width:36px;height:36px;border-radius:12px;color:var(--tone);background:color-mix(in srgb,var(--tone) 14%,transparent)}.icon ha-icon{--mdc-icon-size:20px}.name{grid-area:name;align-self:end;min-width:0;font-size:12px;font-weight:680;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.state{grid-area:state;align-self:start;color:var(--luma-muted);font-size:10px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .group.compact button{grid-template-columns:18px minmax(0,1fr);grid-template-areas:"icon name";gap:6px;min-height:44px;padding:8px;border-radius:12px}
    .group.compact .icon{width:18px;height:18px;border-radius:0;background:none}.group.compact .icon ha-icon{--mdc-icon-size:18px}
    .group.compact .name{align-self:center;font-size:11px;line-height:1.25;white-space:normal;overflow-wrap:anywhere;text-overflow:clip}
    .group.stacked { align-content:start; }
    .group.stacked button {
      grid-template-columns:minmax(0,1fr); grid-template-areas:"icon" "name";
      place-items:center; align-content:center; gap:7px; min-height:64px;
      padding:8px 4px; background:color-mix(in srgb,var(--primary-text-color) 5%,var(--luma-surface)); text-align:center;
    }
    .group.stacked button:hover { transform:none; background:color-mix(in srgb,var(--primary-text-color) 9%,var(--luma-surface)); }
    .group.stacked .icon { width:auto; height:auto; background:none; }
    .group.stacked .icon ha-icon { --mdc-icon-size:19px; }
    .group.stacked .name { align-self:center; font-size:12px; white-space:normal; overflow-wrap:anywhere; }
    .group.embedded { padding:0; border:0; border-radius:0; box-shadow:none; background:none; }
  `];
  setConfig(config:LumaControlGroupConfig):void{if(!config?.items?.length)throw new Error("Luma control group requires items.");this.toggleAttribute("responsive-columns", config.mobile_columns !== undefined);this.config={columns:config.items.length,...config}}
  getCardSize():number{return 1}
  protected shouldUpdate(changed:PropertyValues<this>):boolean{if(!changed.has("hass"))return true;const old=changed.get("hass") as HomeAssistant|undefined;return !old||this.config!.items.some(i=>old.states[i.entity]!==this.hass?.states[i.entity])}
  disconnectedCallback(){this.press.cancel();super.disconnectedCallback()}
  private down(event:PointerEvent,item:LumaControlGroupItem){this.press.start(event,item.hold_action?()=>void runAction(this,this.hass!,item.hold_action,item.entity):undefined)}
  render() {
    const { hass, config } = this;
    if (!hass || !config) return nothing;
    const classes = ["group", config.compact ? "compact" : "", config.heading ? "titled" : "",
      config.layout === "stacked" ? "stacked" : "", config.embedded ? "embedded" : ""].filter(Boolean).join(" ");
    return html`<ha-card part="surface" class=${classes}>
      ${config.heading ? html`<header class="group-heading">
        ${config.heading_icon ? html`<ha-icon icon=${config.heading_icon} aria-hidden="true"></ha-icon>` : nothing}
        <h2>${config.heading}</h2>
      </header>` : nothing}
      <div class="controls" style=${`--columns:${config.columns};--mobile-columns:${config.mobile_columns ?? config.columns}`}>
        ${config.items.map(item => {
          const entity = hass.states[item.entity];
          const active = item.active_states?.includes(entity?.state);
          const tone = active ? item.active_color || "var(--warning-color)" : item.color || "var(--primary-color)";
          return html`<button type="button" class="interactive" style=${`--tone:${tone};--mix:${active ? "9%" : "3%"}`}
            @pointerdown=${(event: PointerEvent) => this.down(event, item)} @pointerleave=${() => this.press.cancel()}
            @click=${(event: MouseEvent) => { if (this.press.allowsClick(event)) void runAction(this, hass, item.tap_action, item.entity); }}>
            <span class="icon"><ha-icon icon=${item.icon || entityIcon(entity)} aria-hidden="true"></ha-icon></span>
            <span class="name">${item.name || entityName(entity, item.entity)}</span>
            ${config.compact || config.layout === "stacked" ? nothing : html`<span class="state">${entityState(hass, entity, item.state_map)}</span>`}
          </button>`;
        })}
      </div>
    </ha-card>`;
  }
}
