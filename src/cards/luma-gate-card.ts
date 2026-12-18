import { LitElement, css, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { runAction } from "../helpers";
import { localize, localized, localizedMap } from "../localize";
import { entityAvailable, finiteMeasurement } from "../presentation";
import { lumaCardTitle, lumaTokens, lumaInteractionStyles, lumaSurfaceStyles, lumaStatusStyles } from "../styles";
import "../components/luma-bottom-sheet";
import type { HomeAssistant, LovelaceCard } from "../types";

interface Config {
  type:string;
  entity:string;
  state_entity?:string;
  pedestrian_entity?:string;
  name?:string;
  kind?:"cover"|"switch";
  display?:"full"|"popover"|"tile";
}

const stateLabelsHu:Record<string,string>={
  open:"Nyitva",opening:"Nyílik",closed:"Zárva",closing:"Záródik",
  on:"Nyitva",off:"Zárva",unavailable:"Nem elérhető",unknown:"Ismeretlen",
};
const stateLabelsEn:Record<string,string>={open:"Open",opening:"Opening",closed:"Closed",closing:"Closing",on:"Open",off:"Closed",unavailable:"Unavailable",unknown:"Unknown"};

const coverCommands = {
  open: { feature: 1, service: "open_cover", icon: "mdi:gate-open" },
  close: { feature: 2, service: "close_cover", icon: "mdi:gate" },
  stop: { feature: 8, service: "stop_cover", icon: "mdi:stop" },
} as const;
type Direction = "open" | "close";
type GateCommand = Direction | "stop" | "walk";

@customElement("luma-gate-card")
export class LumaGateCard extends LitElement implements LovelaceCard {
  @property({attribute:false}) hass?:HomeAssistant;
  @state() private config?:Config;
  @state() private pending="";
  @state() private popoverOpen=false;
  @state() private sheetOpen = false;
  private timer?:number;
  @state() private busy=false;
  @state() private error="";
  private readonly onPopoverKey=(event:KeyboardEvent)=>{
    if(event.key==="Escape"){event.preventDefault();event.stopPropagation();this.closePopover();}
  };
  private readonly reposition=()=>this.positionPopover();

  static styles=[lumaTokens,lumaInteractionStyles,lumaStatusStyles,css`
    :host{display:block}ha-card{--tone:var(--secondary-text-color);display:grid;gap:13px;padding:15px}
    .summary{display:grid;grid-template-columns:46px minmax(0,1fr) auto;align-items:center;gap:12px;padding:0;border:0;color:inherit;background:transparent;font:inherit;text-align:left}
    .icon{display:grid;place-items:center;width:46px;height:46px;border-radius:15px;color:var(--tone);background:color-mix(in srgb,var(--tone) 15%,transparent)}
    .icon ha-icon{--mdc-icon-size:24px}.copy{display:block;min-width:0}.title{display:block;font-size:var(--luma-text-md);font-weight:var(--luma-weight-title)}.hint{display:block;margin-top:3px;color:var(--luma-muted);font-size:var(--luma-text-xs)}
    .actions{display:flex;gap:8px;padding:5px;border-radius:999px;background:color-mix(in srgb,var(--primary-text-color) 4.5%,transparent)}
    .action{display:inline-flex;flex:1;align-items:center;justify-content:center;gap:7px;min-width:0;min-height:44px;padding:0 14px;border:0;border-radius:999px;color:var(--primary-text-color);background:transparent;font:inherit;font-size:var(--luma-text-sm);font-weight:var(--luma-weight-strong);transition:transform .16s ease,background .16s ease,color .16s ease}
    .action ha-icon{--mdc-icon-size:18px}.action:hover{transform:translateY(-1px);background:color-mix(in srgb,var(--primary-text-color) 6%,transparent)}
    .action.primary{color:var(--tone);background:color-mix(in srgb,var(--tone) 13%,transparent)}.action.confirm{color:var(--warning-color);background:color-mix(in srgb,var(--warning-color) 16%,transparent)}
    ha-card.compact{display:block;padding:0;overflow:hidden;transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease}
    .compact .summary{width:100%;grid-template-columns:46px minmax(0,1fr) auto;padding:16px;box-sizing:border-box;cursor:pointer}.compact .hint{white-space:normal;overflow-wrap:anywhere}.compact .status{margin-left:3px}
    .gate-tile { display:grid; grid-template-columns:minmax(0,1fr) 44px; align-items:center; min-width:0; border-top:1px solid var(--luma-border); }
    .quick-control,.gate-details,.sheet-action { border:0; background:transparent; color:inherit; font:inherit; cursor:pointer; }
    .quick-control { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center; gap:4px; min-height:48px; min-width:0; padding:5px 6px; border-radius:var(--luma-radius-control); text-align:left; }
    .quick-control .title { font-size:var(--luma-text-sm); line-height:1.2; overflow-wrap:anywhere; }
    .quick-state { display:block; margin-top:3px; color:var(--tone); font-size:var(--luma-text-xs); line-height:1.25; }
    .quick-control ha-icon,.gate-details ha-icon { --mdc-icon-size:16px; color:var(--luma-muted); }
    .gate-details { display:grid; place-items:center; width:44px; min-height:44px; border-radius:var(--luma-radius-control); }
    .quick-control:hover:not(:disabled),.gate-details:hover,.sheet-action:hover:not(:disabled) { background:color-mix(in srgb,var(--primary-text-color) 6%,transparent); }
    .quick-control:disabled,.sheet-action:disabled { cursor:default; opacity:.65; }
    .quick-control.confirm,.sheet-action.confirm { background:color-mix(in srgb,var(--warning-color) 14%,transparent); }
    .confirm .quick-state,.confirm ha-icon { color:var(--warning-color); }
    .tile-error { grid-column:1/-1; margin:4px 6px; }
    .gate-sheet { display:grid; }
    .sheet-action { display:grid; grid-template-columns:24px minmax(0,1fr); align-items:center; gap:10px; min-height:48px; padding:8px 10px; border-bottom:1px solid var(--luma-border); text-align:left; }
    .sheet-action:last-child { border-bottom:0; }
    .sheet-action ha-icon { --mdc-icon-size:20px; }
    .sheet-action span { font-size:var(--luma-text-sm); font-weight:var(--luma-weight-strong); }
    .scrim{position:fixed;inset:0;z-index:998;background:transparent;border:0;padding:0;cursor:default}.popover{position:fixed;z-index:999;display:grid;gap:13px;width:min(360px,calc(100vw - 24px));padding:15px;box-sizing:border-box;border:1px solid color-mix(in srgb,var(--tone) 22%,transparent);border-radius:22px;background:color-mix(in srgb,var(--luma-surface) 94%,transparent);box-shadow:0 24px 70px rgba(0,0,0,.22),0 4px 16px color-mix(in srgb,var(--tone) 10%,transparent);backdrop-filter:blur(22px) saturate(1.25);animation:appear .18s cubic-bezier(.2,.8,.2,1);transform-origin:top center}
    .popover-head{display:grid;grid-template-columns:38px minmax(0,1fr) 44px;align-items:center;gap:10px}.popover-head .icon{width:38px;height:38px;border-radius:13px}.popover-head .icon ha-icon{--mdc-icon-size:20px}.popover-title{font-size:var(--luma-text-md);font-weight:var(--luma-weight-title)}.popover-state{margin-top:2px;color:var(--tone);font-size:var(--luma-text-xs);font-weight:680}.close{display:grid;place-items:center;width:44px;height:44px;padding:0;border:0;border-radius:50%;color:var(--luma-muted);background:color-mix(in srgb,var(--primary-text-color) 5%,transparent);cursor:pointer}.close ha-icon{--mdc-icon-size:18px}
    .popover .actions{padding:5px}.popover .action{cursor:pointer}.popover .primary{min-height:44px;color:#fff;background:var(--tone)}.popover .primary.confirm{color:var(--primary-text-color);background:color-mix(in srgb,var(--warning-color) 24%,var(--luma-surface))}.popover .primary.confirm:hover{background:color-mix(in srgb,var(--warning-color) 32%,var(--luma-surface))}.popover .primary:hover{background:color-mix(in srgb,var(--tone) 86%,#000)}.popover .action:disabled{opacity:.42;pointer-events:none}.details{border:0;background:transparent;color:var(--luma-muted);font:inherit;font-size:11px;font-weight:650;cursor:pointer}
    .details{min-height:44px}.error{color:var(--error-color);font-size:var(--luma-text-sm)}
    @keyframes appear{from{opacity:0;transform:translateY(-5px) scale(.97)}to{opacity:1;transform:none}}
    @media(max-width:420px){ha-card{padding:13px}.summary{grid-template-columns:42px minmax(0,1fr) auto;gap:10px}.icon{width:42px;height:42px;border-radius:14px}.actions{gap:5px}.action{padding:0 10px;font-size:12px}.action ha-icon{--mdc-icon-size:17px}}
    @media(max-width:420px){.compact .summary{grid-template-columns:38px minmax(0,1fr);grid-template-areas:"gate-icon gate-copy" "gate-icon gate-status";gap:3px 10px;padding:13px}.compact .icon{grid-area:gate-icon;align-self:center;width:38px;height:38px;border-radius:13px}.compact .copy{grid-area:gate-copy}.compact .title { white-space:normal; }
    .summary .title { ${lumaCardTitle} }.compact .hint{margin-top:2px}.compact .status{grid-area:gate-status;justify-self:start;margin:2px 0 0;padding:4px 0;font-size:11px}.popover{padding:13px}.popover .actions{display:grid;grid-template-columns:minmax(0,1fr) auto}.popover .action{padding:0 12px}}
    @media(prefers-reduced-motion:reduce){ha-card,.action,.popover{animation:none;transition:none}}
  `,lumaSurfaceStyles];

  setConfig(c:Config){if(!c?.entity)throw Error("entity required");this.setSheetOpen(false);this.config=c}
  getCardSize(){return 2}

  disconnectedCallback(){super.disconnectedCallback();this.setSheetOpen(false);this.popoverOpen=false;this.detachPopoverListeners()}

  private setSheetOpen(open: boolean) {
    this.sheetOpen = open;
    this.pending = "";
    this.error = "";
    clearTimeout(this.timer);
  }

  private toggleActionPopover(){
    if(this.popoverOpen){this.closePopover();return;}
    this.popoverOpen=true;this.error="";
    if(this.popoverOpen){
      window.addEventListener("resize",this.reposition);
      window.addEventListener("scroll",this.reposition,true);
      document.addEventListener("keydown",this.onPopoverKey);
      void this.updateComplete.then(()=>{this.positionPopover();this.renderRoot.querySelector<HTMLButtonElement>(".popover .close")?.focus();});
    }else this.detachPopoverListeners();
  }
  private closePopover(){this.popoverOpen=false;this.pending="";clearTimeout(this.timer);this.detachPopoverListeners();void this.updateComplete.then(()=>this.renderRoot.querySelector<HTMLButtonElement>(".compact .summary")?.focus());}
  private detachPopoverListeners(){document.removeEventListener("keydown",this.onPopoverKey);window.removeEventListener("resize",this.reposition);window.removeEventListener("scroll",this.reposition,true)}
  private positionPopover(){
    if(!this.popoverOpen)return;
    const anchor=this.renderRoot.querySelector<HTMLElement>("ha-card.compact"),popover=this.renderRoot.querySelector<HTMLElement>(".popover");
    if(!anchor||!popover)return;
    const rect=anchor.getBoundingClientRect(),gap=8,pad=12,width=Math.min(Math.max(rect.width,300),window.innerWidth-pad*2);
    const left=Math.min(Math.max(rect.left,pad),window.innerWidth-width-pad);
    const below=rect.bottom+gap,top=below+popover.offsetHeight<=window.innerHeight-pad?below:Math.max(pad,rect.top-popover.offsetHeight-gap);
    Object.assign(popover.style,{left:`${left}px`,top:`${top}px`,width:`${width}px`});
  }

  private async act(id:string,domain:string,service:string,target:string,confirm=true){
    if(this.busy)return;
    if(confirm && this.pending!==id){
      this.error="";
      this.pending=id;
      clearTimeout(this.timer);
      this.timer=window.setTimeout(()=>this.pending="",3200);
      return;
    }
    this.pending="";this.error="";clearTimeout(this.timer);this.busy=true;
    try {await this.hass?.callService(domain,service,undefined,{entity_id:target});if(this.popoverOpen)this.closePopover();}
    catch {this.error=localized(this.hass,"Command failed. Try again.","A parancs sikertelen. Próbáld újra.");}
    finally {this.busy=false;}
  }

  private get tileState() {
    const config = this.config!;
    const source = this.hass?.states[config.state_entity || config.entity];
    if (source?.state === "unavailable") return "unavailable";
    return entityAvailable(source) ? source.state : "unknown";
  }

  private get isCover() { return this.config?.kind !== "switch"; }

  private tileCommandAllowed(command: GateCommand): boolean {
    const config = this.config!;
    const target = this.hass?.states[config.entity];
    const state = this.tileState;
    if (!entityAvailable(target) || !["open", "closed", "opening", "closing", "on", "off"].includes(state)) return false;
    if (command === "walk") {
      const button = config.pedestrian_entity && this.hass?.states[config.pedestrian_entity];
      return !!button && button.state !== "unavailable" && button.attributes.restored !== true;
    }
    if (!this.isCover) return command === (["open", "opening", "on"].includes(state) ? "close" : "open");
    const features = finiteMeasurement(target.attributes.supported_features) ?? (coverCommands.open.feature | coverCommands.close.feature);
    if (!(features & coverCommands[command].feature)) return false;
    if (command === "stop") return state === "opening" || state === "closing";
    if (command === "close") return !["closed", "closing", "off"].includes(state);
    const position = finiteMeasurement(target.attributes.current_position);
    return state !== "opening" && (!["open", "on"].includes(state) || (position !== null && position < 100));
  }

  private tileConfirmation(command: GateCommand) {
    const config = this.config!;
    const state = this.hass?.states[config.state_entity || config.entity];
    return JSON.stringify([this.sheetOpen, config.entity, command, this.tileState, state?.last_changed]);
  }

  private activateTile(command: GateCommand, confirmation: string) {
    if (confirmation !== this.tileConfirmation(command) || !this.tileCommandAllowed(command)) return;
    const config = this.config!;
    if (command === "walk") return this.act(confirmation, "button", "press", config.pedestrian_entity!);
    if (!this.isCover) return this.act(confirmation, "switch", "toggle", config.entity);
    return this.act(confirmation, "cover", coverCommands[command].service, config.entity, command !== "stop");
  }

  private tileCommandLabel(command: GateCommand) {
    return command === "walk" ? localized(this.hass, "Pedestrian opening", "Gyalogos nyitás") : localize(this.hass, command);
  }

  private renderTile(name: string, icon: string, tone: string) {
    const config = this.config!;
    const state = this.tileState;
    const stateLabel = localizedMap(this.hass, stateLabelsEn, stateLabelsHu, state);
    const direction: Direction = ["open", "opening", "on"].includes(state) ? "close" : "open";
    const key = this.tileConfirmation(direction);
    const available = this.tileCommandAllowed(direction);
    const confirming = available && this.pending === key;
    const action = this.tileCommandLabel(direction);
    const sending = localized(this.hass, "Sending…", "Küldés…");
    const prompt = confirming ? `${action}?` : action;
    const details = `${name} · ${localize(this.hass, "details")}`;
    const commands: GateCommand[] = this.isCover ? ["open", "close", "stop"] : [direction];
    if (config.pedestrian_entity) commands.push("walk");
    const error = this.error ? html`<p class="error" role="alert">${this.error}</p>` : nothing;

    return html`
      <div class="gate-tile" style=${`--tone:${tone}`}>
        <button type="button" class=${`quick-control ${confirming ? "confirm" : ""}`}
          aria-label=${`${name} · ${stateLabel}${available ? ` · ${prompt}` : ""}`}
          title=${available ? prompt : stateLabel} ?disabled=${!available || this.busy}
          @click=${() => this.activateTile(direction, key)}>
          <span>
            <span class="title">${name}</span>
            <span class="quick-state">${this.busy && !this.sheetOpen ? sending : confirming ? prompt : stateLabel}</span>
          </span>
          <ha-icon aria-hidden="true" icon=${confirming ? "mdi:check" : coverCommands[direction].icon}></ha-icon>
        </button>
        <button type="button" class="gate-details" aria-label=${details} title=${details}
          aria-haspopup="dialog" aria-expanded=${this.sheetOpen} @click=${() => this.setSheetOpen(true)}>
          <ha-icon aria-hidden="true" icon="mdi:dots-horizontal"></ha-icon>
        </button>
        ${this.error && !this.sheetOpen ? html`<div class="tile-error">${error}</div>` : nothing}
      </div>
      <luma-bottom-sheet .open=${this.sheetOpen} .heading=${name} .subtitle=${stateLabel} .icon=${icon}
        .maxWidth=${460} .closeLabel=${localize(this.hass, "dismiss")} @sheet-dismiss=${() => this.setSheetOpen(false)}>
        <div class="gate-sheet">
          ${commands.map(command => {
            const key = this.tileConfirmation(command);
            const allowed = this.tileCommandAllowed(command);
            const confirming = allowed && this.pending === key;
            const label = this.tileCommandLabel(command);
            return html`<button type="button" class=${`sheet-action ${confirming ? "confirm" : ""}`} data-command=${command}
              ?disabled=${!allowed || this.busy} @click=${() => this.activateTile(command, key)}>
              <ha-icon aria-hidden="true" icon=${confirming ? "mdi:check" : command === "walk" ? "mdi:walk" : coverCommands[command].icon}></ha-icon>
              <span>${confirming ? `${label}?` : label}</span>
            </button>`;
          })}
          ${this.busy ? html`<p role="status">${sending}</p>` : nothing}
          ${this.sheetOpen ? error : nothing}
          <button type="button" class="sheet-action" @click=${() => {
            this.setSheetOpen(false);
            void runAction(this, this.hass!, { action: "more-info" }, config.state_entity || config.entity);
          }}>
            <ha-icon aria-hidden="true" icon="mdi:history"></ha-icon><span>${localize(this.hass, "history")}</span>
          </button>
        </div>
      </luma-bottom-sheet>`;
  }

  render(){
    if(!this.hass||!this.config)return nothing;
    const c=this.config,e=this.hass.states[c.state_entity||c.entity],s=e?.state||"unavailable";
    const cover=this.isCover;
    const open=["open","opening","on"].includes(s),moving=["opening","closing"].includes(s);
    const tone=(!e||["unknown","unavailable"].includes(s))?"var(--secondary-text-color)":moving?"var(--luma-state-active)":open?"var(--luma-state-warning)":["closed","off"].includes(s)?"var(--luma-state-success)":"var(--luma-state-neutral)";
    const icon=cover?(open?"mdi:gate-open":"mdi:gate"):(open?"mdi:garage-open":"mdi:garage");
    if (c.display === "tile") {
      const state = this.tileState;
      const tileTone = !["open", "opening", "closed", "closing", "on", "off"].includes(state) ? "var(--secondary-text-color)" : tone;
      return this.renderTile(c.name || localized(this.hass,"Gate","Kapu"), icon, tileTone);
    }
    const primary=moving
      ? {id:"stop",label:localize(this.hass,"stop"),icon:"mdi:stop",domain:"cover",service:"stop_cover"}
      : cover
        ? open
          ? {id:"close",label:localize(this.hass,"close"),icon:"mdi:gate",domain:"cover",service:"close_cover"}
          : {id:"open",label:localize(this.hass,"open"),icon:"mdi:gate-open",domain:"cover",service:"open_cover"}
        : {id:"toggle",label:open?localize(this.hass,"close"):localize(this.hass,"open"),icon:open?"mdi:garage":"mdi:garage-open",domain:"switch",service:"toggle"};
    const unavailable=!e||["unknown","unavailable"].includes(s);
    const button=(id:string,label:string,buttonIcon:string,domain:string,service:string,target=c.entity,primaryButton=false)=>{
      const confirming=this.pending===id;
      return html`<button class=${`action ${primaryButton?"primary":""} ${confirming?"confirm":""}`} ?disabled=${unavailable||this.busy} @click=${()=>this.act(id,domain,service,target)}><ha-icon icon=${confirming?"mdi:check":buttonIcon}></ha-icon><span>${this.busy?localized(this.hass,"Sending…","Küldés…"):confirming?localize(this.hass,"confirm"):label}</span></button>`;
    };
    if(c.display==="popover")return html`
      <ha-card class="compact" style=${`--tone:${tone}`}>
        <button class=${`summary ${unavailable?"status-long":""}`} aria-haspopup="dialog" aria-expanded=${this.popoverOpen} @click=${()=>this.toggleActionPopover()}>
          <span class="icon"><ha-icon icon=${icon}></ha-icon></span>
          <span class="copy"><span class="title">${c.name||localized(this.hass,"Gate","Kapu")}</span><span class="hint">${localize(this.hass,"tap_to_control")}</span></span>
          <span class="status"><span class="dot"></span>${localizedMap(this.hass,stateLabelsEn,stateLabelsHu,s)}</span>
        </button>
      </ha-card>
      ${this.popoverOpen?html`<button class="scrim" tabindex="-1" aria-label=${localize(this.hass,"dismiss")} @click=${()=>this.toggleActionPopover()}></button><section class="popover" style=${`--tone:${tone}`} role="dialog" aria-label=${`${c.name||localized(this.hass,"Gate","Kapu")} ${localized(this.hass,"controls","vezérlés")}`}>
        <div class="popover-head"><span class="icon"><ha-icon icon=${icon}></ha-icon></span><div><div class="popover-title">${c.name||localized(this.hass,"Gate","Kapu")}</div><div class="popover-state">${localizedMap(this.hass,stateLabelsEn,stateLabelsHu,s)}</div></div><button class="close" aria-label=${localize(this.hass,"dismiss")} @click=${()=>this.toggleActionPopover()}><ha-icon icon="mdi:close"></ha-icon></button></div>
        <div class="actions">${button(primary.id,primary.label,primary.icon,primary.domain,primary.service,c.entity,true)}${c.pedestrian_entity?button("walk",localize(this.hass,"pedestrian"),"mdi:walk","button","press",c.pedestrian_entity,false):nothing}</div>
        ${this.error?html`<div class="error" role="alert">${this.error}</div>`:nothing}
        <button class="details" @click=${()=>runAction(this,this.hass!,{action:"more-info"},c.state_entity||c.entity)}>${localize(this.hass,"history")}</button>
      </section>`:nothing}`;
    return html`<ha-card style=${`--tone:${tone}`}>
      <button class="summary" @click=${()=>runAction(this,this.hass!,{action:"more-info"},c.state_entity||c.entity)}>
        <span class="icon"><ha-icon icon=${icon}></ha-icon></span>
        <span class="copy"><span class="title">${c.name||localized(this.hass,"Gate","Kapu")}</span><span class="hint">${localize(this.hass,"tap_for_history")}</span></span>
        <span class="status"><span class="dot"></span>${localizedMap(this.hass,stateLabelsEn,stateLabelsHu,s)}</span>
      </button>
      ${this.error?html`<div class="error" role="alert">${this.error}</div>`:nothing}
      <div class="actions">
        ${button(primary.id,primary.label,primary.icon,primary.domain,primary.service,c.entity,true)}
        ${c.pedestrian_entity?button("walk",localize(this.hass,"pedestrian"),"mdi:walk","button","press",c.pedestrian_entity):nothing}
      </div>
    </ha-card>`;
  }
}
