import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { entityAreaName, entityIcon, entityName, entityState, mediaAppName, runAction } from "../helpers";
import { localize, localized } from "../localize";
import { entityAvailable, missingLabel, presentedState } from "../presentation";
import { HoldGesture } from "../hold-gesture";
import { lumaCardTitle, lumaHoverStyles, lumaTokens } from "../styles";
import type { HassEntity, HomeAssistant, LumaAction, LovelaceCard } from "../types";

interface Config { type:string; entity:string; state_entity?:string; name?:string; subtitle?:string; subtitle_entity?:string; subtitle_state_map?:Record<string,string>; icon?:string; color?:string; active_color?:string; active_states?:string[]; state_map?:Record<string,string>; action_label?:string; display_as?:"light"|"media_player"|"switch"; artwork?:boolean; artwork_entity?:string; embedded_details?:boolean; compact?:boolean; variant?:"row"|"link"; wrap_value?:boolean; wrap_subtitle?:boolean; off_action?:LumaAction; tap_action?:LumaAction; hold_action?:LumaAction }

@customElement("luma-control-card")
export class LumaControlCard extends LitElement implements LovelaceCard {
  @property({attribute:false}) hass?:HomeAssistant;
  @state() private config?:Config;
  @state() private pending=false;
  @state() private quickBusy = false;
  @state() private quickFailed = false;
  private press = new HoldGesture();
  private confirmTimer?:number;
  static styles=[lumaTokens,lumaHoverStyles,css`
    :host{display:grid;min-width:0}
    .card{align-content:center;position:relative;isolation:isolate;display:grid;grid-template-columns:46px minmax(0,1fr) auto;grid-template-areas:"icon name value" "icon subtitle action";align-items:center;gap:3px 12px;padding:16px;overflow:hidden;border:1px solid color-mix(in srgb,var(--tone) var(--border-mix),transparent);border-radius:var(--luma-radius-card);background:linear-gradient(145deg,color-mix(in srgb,var(--tone) var(--mix),var(--luma-surface)),color-mix(in srgb,var(--tone) 2%,var(--luma-surface)) 72%);box-shadow:0 13px 34px color-mix(in srgb,var(--tone) var(--shadow-mix),transparent);transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease}
    .art-backdrop{position:absolute;z-index:-2;inset:-24px;width:calc(100% + 48px);height:calc(100% + 48px);object-fit:cover;filter:blur(22px) saturate(1.12);opacity:.16;transform:scale(1.06);pointer-events:none}.card.has-art::after{content:"";position:absolute;z-index:-1;inset:0;background:linear-gradient(90deg,color-mix(in srgb,var(--luma-surface) 90%,transparent),color-mix(in srgb,var(--luma-surface) 70%,transparent));pointer-events:none}
    .card.interactive:hover{transform:translateY(-2px);border-color:color-mix(in srgb,var(--tone) 28%,transparent);box-shadow:0 17px 40px color-mix(in srgb,var(--tone) 14%,transparent)}
    .icon{grid-area:icon;display:grid;place-items:center;width:46px;height:46px;border-radius:15px;color:var(--tone);background:color-mix(in srgb,var(--tone) var(--icon-mix),transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--tone) 8%,transparent)}
    .icon ha-icon{--mdc-icon-size:23px}.icon.artwork{overflow:hidden;background:transparent}.icon.artwork img{width:100%;height:100%;object-fit:cover}.name{grid-area:name;align-self:end;min-width:0;font-size:var(--luma-text-md);font-weight:var(--luma-weight-strong);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.subtitle{grid-area:subtitle;align-self:start;min-width:0;color:var(--luma-muted);font-size:var(--luma-text-xs);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.card.wrap-subtitle .subtitle{line-height:1.35;white-space:normal;overflow-wrap:anywhere}
    .value{grid-area:value;display:inline-flex;align-items:center;justify-content:center;justify-self:end;min-width:38px;padding:5px 9px;border-radius:999px;color:var(--value-color);background:color-mix(in srgb,var(--tone) var(--pill-mix),transparent);font-size:11px;font-weight:680;line-height:1;white-space:nowrap}.action{grid-area:action;justify-self:end;color:var(--tone);font-size:10px;font-weight:650;white-space:nowrap}
    .card.wrap-value{grid-template-columns:46px minmax(0,1fr);grid-template-areas:"icon name" "icon subtitle" "value value"}.card.wrap-value .value{justify-self:stretch;margin-top:9px;padding:8px 11px;border-radius:13px;line-height:1.35;white-space:normal;overflow-wrap:anywhere;text-align:left}.card.wrap-value .action{display:none}
    .card.light,.card.compact{grid-template-columns:40px minmax(0,1fr);grid-template-areas:"icon name" "icon subtitle";gap:2px 10px;padding:13px}.card.light.with-details,.card.compact.with-details{grid-template-columns:40px minmax(0,1fr) 34px;grid-template-areas:"icon name details" "icon subtitle details"}.card.light .icon,.card.compact .icon{width:40px;height:40px;border-radius:13px}.card.light .icon ha-icon,.card.compact .icon ha-icon{--mdc-icon-size:20px}.card.light .name,.card.compact .name{white-space:normal;line-height:1.15}.card.light .value,.card.light .action,.card.compact .value,.card.compact .action{display:none}.details{display:none;grid-area:details;place-items:center;width:34px;height:34px;padding:0;border:0;border-radius:50%;color:var(--luma-muted);background:color-mix(in srgb,var(--primary-text-color) 6%,transparent);cursor:pointer;transition:color .16s ease,background .16s ease,transform .16s ease}.card.light.with-details .details,.card.compact.with-details .details{display:grid}.details:hover{color:var(--tone);background:color-mix(in srgb,var(--tone) 12%,transparent);transform:translateY(-1px)}.details ha-icon{--mdc-icon-size:17px}
    .card.media_player:not(.compact){min-height:66px;grid-template-columns:58px minmax(0,1fr) auto;padding:13px 15px}.card.media_player:not(.compact) .icon{width:58px;height:58px;border-radius:16px}.card.media_player:not(.compact) .icon ha-icon{--mdc-icon-size:27px}
    @media(max-width:599px){.card{grid-template-columns:42px minmax(0,1fr) auto;grid-template-areas:"icon name value" "icon subtitle value";padding:13px}.card.wrap-value{grid-template-columns:42px minmax(0,1fr);grid-template-areas:"icon name" "icon subtitle" "value value"}.icon{width:42px;height:42px;border-radius:14px}.action{display:none}}
    .idle-action { display:grid; justify-items:end; min-width:0; }
    .idle-button {
      display:inline-flex; align-items:center; min-height:44px; padding:0; border:0;
      background:transparent; color:var(--primary-text-color); font:inherit; cursor:pointer;
    }
    .idle-button:disabled { opacity:.55; cursor:default; }
    .idle-face {
      display:inline-flex; align-items:center; gap:5px; min-height:30px; padding:4px 8px;
      border-radius:8px; background:color-mix(in srgb,var(--primary-color) 13%,var(--luma-surface));
      font-size:var(--luma-text-sm); font-weight:var(--luma-weight-strong); white-space:nowrap;
    }
    .idle-face ha-icon { color:var(--primary-color); --mdc-icon-size:16px; }
    .idle-button:hover:not(:disabled) .idle-face { background:color-mix(in srgb,var(--primary-color) 21%,var(--luma-surface)); }
    .row {
      display: grid; grid-template-columns: minmax(0, 1fr) 48px; align-items: center;
      min-height: 45px; gap: 0 6px; border-bottom: 1px solid var(--luma-border);
    }
    :host(:last-child) .row { border-bottom-color: transparent; }
    .row button {
      display: flex; align-items: center; min-height: 44px; min-width: 0;
      color: inherit; background: transparent; border: 0; border-radius: 10px; font: inherit;
    }
    .row button:not(:disabled) { cursor: pointer; }
    .row-switch:not(:disabled):hover { background: var(--luma-hover-surface, var(--luma-border)); }
    .row button:focus-visible { outline: 2px solid var(--primary-color); outline-offset: -2px; }
    .row button:disabled { opacity: .55; }
    .row-details { gap: 9px; --luma-hover-padding-block: 6px; --luma-hover-padding-inline: 8px; text-align: left; }
    .row-details .icon { width: 30px; height: 30px; border-radius: 10px; flex: none; }
    .row-details .icon ha-icon { --mdc-icon-size: 17px; }
    .row-copy { display: grid; gap: 3px; min-width: 0; }
    .row-name { font-size: 13px; font-weight: var(--luma-weight-strong); overflow-wrap: anywhere; }
    .row-note { color: var(--luma-muted); font-size: var(--luma-text-xs); }
    .row-switch { justify-content: center; padding: 0; }
    .row-switch.confirming { color:var(--tone); }
    .row-track {
      display: flex; align-items: center; width: 32px; height: 18px; padding: 3px;
      border-radius: 999px; background: color-mix(in srgb, var(--primary-text-color) 12%, transparent);
    }
    .row-track::before { content: ""; width: 12px; height: 12px; border-radius: 50%; background: var(--luma-muted); }
    .row-switch[aria-checked="true"] .row-track { justify-content: flex-end; background: color-mix(in srgb, var(--tone) 25%, transparent); }
    .row-switch[aria-checked="true"] .row-track::before { background: var(--tone); }
    .row-error { grid-column: 1 / -1; margin: 0 4px 5px; font-size: var(--luma-text-sm); color: var(--error-color); }
    .row.link { grid-template-columns: minmax(0, 1fr); }
    .row .row-link { width:100%; min-height:48px; }
    .row-chevron { margin-inline-start:auto; color:var(--luma-muted); flex:none; --mdc-icon-size:16px; }
    .card .name { ${lumaCardTitle} }
  `];
  setConfig(config:Config){if(!config?.entity)throw Error("Luma control requires entity.");clearTimeout(this.confirmTimer);this.pending=false;this.quickBusy=false;this.quickFailed=false;this.config={active_states:[],...config}}
  getCardSize(){return 2}
  protected shouldUpdate(changed:PropertyValues<this>){if(!changed.has("hass"))return true;const old=changed.get("hass") as HomeAssistant|undefined;const entity=this.config?.entity||"",stateEntity=this.config?.state_entity||entity,subtitleEntity=this.config?.subtitle_entity||"",artwork=this.config?.artwork_entity||"";return !old||old.states[entity]!==this.hass?.states[entity]||old.states[stateEntity]!==this.hass?.states[stateEntity]||(subtitleEntity!==""&&old.states[subtitleEntity]!==this.hass?.states[subtitleEntity])||(artwork!==""&&old.states[artwork]!==this.hass?.states[artwork])}
  disconnectedCallback(){this.press.cancel();clearTimeout(this.confirmTimer);this.pending=false;super.disconnectedCallback()}
  private startHold(event:PointerEvent){
    const domain=this.config?.display_as||this.config?.entity.split(".")[0];
    const action=this.config?.hold_action||(domain==="light"?{action:"more-info"} as const:undefined);
    this.press.start(event,action?()=>void runAction(this,this.hass!,action,this.config?.entity):undefined);
  }
  private moreInfo(event:Event){event.stopPropagation();this.press.cancel();void runAction(this,this.hass!,{action:"more-info"},this.config?.entity)}
  private waitForConfirmation(action?: LumaAction): boolean {
    if (!action || !("confirmation" in action) || !action.confirmation) return false;
    if (this.pending) {
      this.pending = false;
      clearTimeout(this.confirmTimer);
      return false;
    }
    this.pending = true;
    clearTimeout(this.confirmTimer);
    this.confirmTimer = window.setTimeout(() => this.pending = false, 3500);
    return true;
  }

  private activate() {
    const action = this.config?.tap_action;
    if (this.waitForConfirmation(action)) return;
    void runAction(this, this.hass!, action, this.config?.entity);
  }

  private async performQuickAction(action: LumaAction): Promise<void> {
    const { config, hass } = this;
    if (!config || !hass || this.quickBusy) return;
    const entity = hass.states[config.entity];
    if (!entityAvailable(entity) || !["on", "off"].includes(entity.state)) return;
    if (action === config.off_action && entity.state !== "off") return;
    if (this.waitForConfirmation(action)) return;
    this.quickBusy = true;
    this.quickFailed = false;
    try {
      await runAction(this, hass, action, config.entity);
    } catch {
      if (this.config === config) this.quickFailed = true;
    } finally {
      if (this.config === config) this.quickBusy = false;
    }
  }

  private renderIdleAction(entity: HassEntity, action: LumaAction) {
    const hass = this.hass!;
    const name = this.config?.name || entityName(entity, entity.entity_id);
    const label = localized(hass, `Turn on ${name}`, `${name} bekapcsolása`);
    return html`<div class="idle-action">
      <button type="button" class="idle-button interactive"
        aria-label=${this.pending ? localize(hass, "confirm") : label}
        ?disabled=${this.quickBusy} @click=${() => this.performQuickAction(action)}>
        <span class="idle-face"><ha-icon icon=${this.pending ? "mdi:check" : "mdi:power"} aria-hidden="true"></ha-icon>
          ${this.pending ? localize(hass, "confirm") : name}
        </span>
      </button>
      ${this.quickFailed ? html`<p class="row-error" role="status">${localized(hass, "The command failed", "A parancs nem sikerült")}</p>` : nothing}
    </div>`;
  }

  private renderRow(entity: HassEntity | undefined, vars: string) {
    const { config, hass } = this;
    if (!config || !hass) return nothing;
    const available = entityAvailable(entity);
    const binary = available && ["on", "off"].includes(entity.state);
    const name = config.name || entityName(entity, config.entity);
    const status = available ? presentedState(hass, entity, config.state_map) : missingLabel(hass, entity);
    return html`<div class="row" style=${vars}>
      <button type="button" class="row-details hover-surface" ?disabled=${!entity} @click=${(event: Event) => this.moreInfo(event)}>
        <span class="icon" aria-hidden="true"><ha-icon icon=${config.icon || entityIcon(entity)}></ha-icon></span>
        <span class="row-copy"><span class="row-name">${name}</span>
          ${!binary || config.subtitle ? html`<span class="row-note">${binary ? config.subtitle : status}</span>` : nothing}
        </span>
      </button>
      <button type="button" class=${`row-switch ${this.pending ? "confirming" : ""}`} role=${binary && !this.pending ? "switch" : nothing}
        aria-label=${this.pending ? `${name} · ${localize(hass, "confirm")}` : binary ? name : `${name} · ${status}`}
        aria-checked=${binary && !this.pending ? String(entity.state === "on") : nothing} ?disabled=${!binary || this.quickBusy}
        @click=${() => this.performQuickAction(config.tap_action?.action === "toggle" ? config.tap_action : {action:"toggle"})}>
        ${this.pending ? html`<ha-icon icon="mdi:check" aria-hidden="true"></ha-icon>` : html`<span class="row-track" aria-hidden="true"></span>`}
      </button>
      ${this.quickFailed ? html`<p class="row-error" role="status">${localized(hass, "The command failed", "A parancs nem sikerült")}</p>` : nothing}
    </div>`;
  }

  private renderLink(entity: HassEntity | undefined, vars: string, subtitle: string) {
    const config = this.config!;
    const status = entityAvailable(entity) ? subtitle : missingLabel(this.hass, entity);
    return html`<div class="row link" style=${vars}>
      <button type="button" class="row-details row-link hover-surface"
        @pointerdown=${this.startHold} @pointerleave=${() => this.press.cancel()}
        @click=${(event: MouseEvent) => { if (this.press.allowsClick(event)) this.activate(); }}>
        <span class="icon" aria-hidden="true"><ha-icon icon=${config.icon || entityIcon(entity)}></ha-icon></span>
        <span class="row-copy"><span class="row-name">${this.pending ? localize(this.hass, "confirm") : config.name || entityName(entity, config.entity)}</span>
          <span class="row-note">${status}</span></span>
        <ha-icon class="row-chevron" icon="mdi:chevron-right" aria-hidden="true"></ha-icon>
      </button>
    </div>`;
  }

  render(){
    if(!this.hass||!this.config)return nothing;
    const e=this.hass.states[this.config.state_entity||this.config.entity],domain=this.config.display_as||this.config.entity.split(".")[0];
    const defaults=["light","fan","switch"].includes(domain)?["on"]:domain==="media_player"?["on","playing","paused","buffering"]:[];
    const states=this.config.active_states?.length?this.config.active_states:defaults,active=states.includes(e?.state);
    const activeTone=domain==="light"?"var(--warning-color)":domain==="media_player"?"#7c78d8":"var(--primary-color)";
    const tone=active?(this.config.active_color||activeTone):(this.config.color||"var(--secondary-text-color)");
    const media=String(e?.attributes?.media_title||mediaAppName(e)||"");
    const fallbackArtwork=this.config.artwork_entity?this.hass.states[this.config.artwork_entity]?.attributes:{};
    const artwork=domain==="media_player"&&active&&this.config.artwork!==false?String(e?.attributes?.entity_picture_local||e?.attributes?.entity_picture||fallbackArtwork?.entity_picture_local||fallbackArtwork?.entity_picture||""):"";
    const area=domain==="light"?entityAreaName(this.hass,this.config.entity):undefined;
    const subtitleSource=this.config.subtitle_entity?this.hass.states[this.config.subtitle_entity]:undefined;
    const subtitle=subtitleSource?entityState(this.hass,subtitleSource,this.config.subtitle_state_map):this.config.subtitle||(domain==="light"?(area||localized(this.hass,"Not assigned to an area","Nincs helyiséghez rendelve")):domain==="media_player"&&active&&media?media:domain==="media_player"&&this.config.compact?presentedState(this.hass,e,this.config.state_map):entityName(e,localized(this.hass,"State","Állapot")));
    const vars=`--tone:${tone};--mix:${active?"13%":"1.5%"};--border-mix:${active?"22%":"7%"};--icon-mix:${active?"21%":"6%"};--pill-mix:${active?"16%":"5%"};--shadow-mix:${active?"12%":"2%"};--value-color:${active?tone:"var(--luma-muted)"}`;
    const controlEntity = this.hass.states[this.config.entity];
    if (this.config.variant === "row") return this.renderRow(controlEntity, vars);
    if (this.config.variant === "link") return this.renderLink(e, vars, this.config.subtitle ||
      (domain === "media_player" && active && media ? media : presentedState(this.hass, e, this.config.state_map)));
    if (this.config.off_action && entityAvailable(controlEntity) && controlEntity.state === "off") {
      return this.renderIdleAction(controlEntity, this.config.off_action);
    }
    const actionLabel=this.config.action_label??(this.config.tap_action?.action==="toggle"?"":localized(this.hass,"Details →","Részletek →"));
    return html`<ha-card part="surface" class=${`card ${domain} ${this.config.compact?"compact":""} ${this.config.wrap_value?"wrap-value":""} ${this.config.wrap_subtitle?"wrap-subtitle":""} ${this.config.embedded_details?"with-details":""} ${artwork?"has-art":""} ${this.config.tap_action?"interactive":""}`} style=${vars} role=${this.config.tap_action?"button":"presentation"} tabindex=${this.config.tap_action?"0":"-1"} @pointerdown=${(event:PointerEvent)=>this.startHold(event)} @pointerleave=${()=>this.press.cancel()} @click=${(event:MouseEvent)=>{if(this.press.allowsClick(event))this.activate()}}>${artwork?html`<img class="art-backdrop" src=${artwork} alt="" aria-hidden="true">`:nothing}<div class=${`icon ${artwork?"artwork":""}`}>${artwork?html`<img src=${artwork} alt="">`:html`<ha-icon icon=${this.pending?"mdi:check":this.config.icon||entityIcon(e)}></ha-icon>`}</div><div class="name">${this.pending?localize(this.hass,"confirm"):this.config.name||entityName(e,this.config.entity)}</div><div class="subtitle">${this.pending?(this.config.tap_action&&"confirmation" in this.config.tap_action?this.config.tap_action.confirmation?.text||localize(this.hass,"tap_to_execute"):localize(this.hass,"tap_to_execute")):subtitle}</div><div class="value">${entityState(this.hass,e,this.config.state_map)}</div>${actionLabel?html`<div class="action">${this.pending?`${localize(this.hass,"confirm")} →`:actionLabel}</div>`:nothing}${this.config.embedded_details?html`<button class="details" title=${localize(this.hass,"details")} @pointerdown=${(event:Event)=>event.stopPropagation()} @click=${(event:Event)=>this.moreInfo(event)}><ha-icon icon="mdi:tune-variant"></ha-icon></button>`:nothing}</ha-card>`;
  }
}
