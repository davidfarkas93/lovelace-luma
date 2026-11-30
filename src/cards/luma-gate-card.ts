import { LitElement, css, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { runAction } from "../helpers";
import { localize, localized, localizedMap } from "../localize";
import { lumaTokens, lumaInteractionStyles, lumaSurfaceStyles, lumaStatusStyles } from "../styles";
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

@customElement("luma-gate-card")
export class LumaGateCard extends LitElement implements LovelaceCard {
  @property({attribute:false}) hass?:HomeAssistant;
  @state() private config?:Config;
  @state() private pending="";
  @state() private popoverOpen=false;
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
    ha-card.tile{background:color-mix(in srgb,var(--primary-text-color) 4%,var(--luma-surface));border:1px solid var(--luma-border);box-shadow:none;border-radius:var(--luma-radius-control)}
    .tile .summary{display:grid;grid-template-columns:minmax(0,1fr);grid-template-areas:"copy" "status";gap:4px;padding:12px;min-height:72px}.tile .copy{grid-area:copy}.tile .status{grid-area:status;justify-self:start;margin:0;font-size:var(--luma-text-xs)}.tile .hint,.tile .summary>.icon{display:none}.tile .title{overflow-wrap:anywhere;font-size:var(--luma-text-sm)}
    .scrim{position:fixed;inset:0;z-index:998;background:transparent;border:0;padding:0;cursor:default}.popover{position:fixed;z-index:999;display:grid;gap:13px;width:min(360px,calc(100vw - 24px));padding:15px;box-sizing:border-box;border:1px solid color-mix(in srgb,var(--tone) 22%,transparent);border-radius:22px;background:color-mix(in srgb,var(--luma-surface) 94%,transparent);box-shadow:0 24px 70px rgba(0,0,0,.22),0 4px 16px color-mix(in srgb,var(--tone) 10%,transparent);backdrop-filter:blur(22px) saturate(1.25);animation:appear .18s cubic-bezier(.2,.8,.2,1);transform-origin:top center}
    .popover-head{display:grid;grid-template-columns:38px minmax(0,1fr) 44px;align-items:center;gap:10px}.popover-head .icon{width:38px;height:38px;border-radius:13px}.popover-head .icon ha-icon{--mdc-icon-size:20px}.popover-title{font-size:var(--luma-text-md);font-weight:var(--luma-weight-title)}.popover-state{margin-top:2px;color:var(--tone);font-size:var(--luma-text-xs);font-weight:680}.close{display:grid;place-items:center;width:44px;height:44px;padding:0;border:0;border-radius:50%;color:var(--luma-muted);background:color-mix(in srgb,var(--primary-text-color) 5%,transparent);cursor:pointer}.close ha-icon{--mdc-icon-size:18px}
    .popover .actions{padding:5px}.popover .action{cursor:pointer}.popover .primary{min-height:44px;color:#fff;background:var(--tone)}.popover .primary.confirm{color:var(--primary-text-color);background:color-mix(in srgb,var(--warning-color) 24%,var(--luma-surface))}.popover .primary.confirm:hover{background:color-mix(in srgb,var(--warning-color) 32%,var(--luma-surface))}.popover .primary:hover{background:color-mix(in srgb,var(--tone) 86%,#000)}.popover .action:disabled{opacity:.42;pointer-events:none}.details{border:0;background:transparent;color:var(--luma-muted);font:inherit;font-size:11px;font-weight:650;cursor:pointer}
    .details{min-height:44px}.error{color:var(--error-color);font-size:var(--luma-text-sm)}
    @keyframes appear{from{opacity:0;transform:translateY(-5px) scale(.97)}to{opacity:1;transform:none}}
    @media(max-width:420px){ha-card{padding:13px}.summary{grid-template-columns:42px minmax(0,1fr) auto;gap:10px}.icon{width:42px;height:42px;border-radius:14px}.actions{gap:5px}.action{padding:0 10px;font-size:12px}.action ha-icon{--mdc-icon-size:17px}}
    @media(max-width:420px){.compact .summary{grid-template-columns:38px minmax(0,1fr);grid-template-areas:"gate-icon gate-copy" "gate-icon gate-status";gap:3px 10px;padding:13px}.compact .icon{grid-area:gate-icon;align-self:center;width:38px;height:38px;border-radius:13px}.compact .copy{grid-area:gate-copy}.compact .title{white-space:normal;line-height:1.15}.compact .hint{margin-top:2px}.compact .status{grid-area:gate-status;justify-self:start;margin:2px 0 0;padding:4px 0;font-size:11px}.popover{padding:13px}.popover .actions{display:grid;grid-template-columns:minmax(0,1fr) auto}.popover .action{padding:0 12px}}
    @media(max-width:420px){.compact.tile .summary{grid-template-columns:minmax(0,1fr);grid-template-areas:"copy" "status";gap:4px;padding:12px}.compact.tile .copy{grid-area:copy}.compact.tile .status{grid-area:status;padding:0}.compact.tile .hint{display:none}}
    .mobile-arrow{display:none}
    @media(max-width:599px){:host([mobile-home]) .compact.tile .summary{grid-template-columns:minmax(0,1fr) minmax(0,auto) 12px;grid-template-areas:"copy status arrow";min-height:44px;padding:7px;gap:4px}:host([mobile-home]) .tile .title{font-size:10px;overflow-wrap:anywhere;word-break:normal}:host([mobile-home]) .tile .status{font-size:9px;max-width:64px;min-width:0;overflow-wrap:anywhere;white-space:normal;line-height:1.2;text-align:right}:host([mobile-home]) .tile .mobile-arrow{display:block;grid-area:arrow;color:var(--luma-muted);--mdc-icon-size:13px}}
    @media(max-width:599px){:host([mobile-home]) .compact.tile .summary.status-long{grid-template-columns:minmax(0,1fr) 12px;grid-template-areas:"copy arrow" "status arrow"}:host([mobile-home]) .tile .status-long .status{max-width:none;text-align:left}}
    @media(prefers-reduced-motion:reduce){ha-card,.action,.popover{animation:none;transition:none}}
  `,lumaSurfaceStyles];

  setConfig(c:Config){if(!c?.entity)throw Error("entity required");this.toggleAttribute("mobile-home",Boolean((c as Config & {mobile_home?:boolean}).mobile_home));this.config=c}
  getCardSize(){return 2}

  disconnectedCallback(){super.disconnectedCallback();clearTimeout(this.timer);this.pending="";this.popoverOpen=false;this.detachPopoverListeners()}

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

  private async act(id:string,domain:string,service:string,target:string){
    if(this.busy)return;
    if(this.pending!==id){
      this.error="";
      this.pending=id;
      clearTimeout(this.timer);
      this.timer=window.setTimeout(()=>this.pending="",3200);
      return;
    }
    this.pending="";clearTimeout(this.timer);this.busy=true;
    try {await this.hass?.callService(domain,service,undefined,{entity_id:target});if(this.popoverOpen)this.closePopover();}
    catch {this.error=localized(this.hass,"Command failed. Try again.","A parancs sikertelen. Próbáld újra.");}
    finally {this.busy=false;}
  }


  render(){
    if(!this.hass||!this.config)return nothing;
    const c=this.config,e=this.hass.states[c.state_entity||c.entity],s=e?.state||"unavailable";
    const cover=(c.kind||"cover")==="cover";
    const open=["open","opening","on"].includes(s),moving=["opening","closing"].includes(s);
    const tone=(!e||["unknown","unavailable"].includes(s))?"var(--secondary-text-color)":moving?"var(--luma-state-active)":open?"var(--luma-state-warning)":["closed","off"].includes(s)?"var(--luma-state-success)":"var(--luma-state-neutral)";
    const icon=cover?(open?"mdi:gate-open":"mdi:gate"):(open?"mdi:garage-open":"mdi:garage");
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
    if(c.display==="popover"||c.display==="tile")return html`
      <ha-card class=${`compact ${c.display==="tile"?"tile":""}`} style=${`--tone:${tone}`}>
        <button class=${`summary ${unavailable?"status-long":""}`} aria-haspopup="dialog" aria-expanded=${this.popoverOpen} @click=${()=>this.toggleActionPopover()}>
          <span class="icon"><ha-icon icon=${icon}></ha-icon></span>
          <span class="copy"><span class="title">${c.name||localized(this.hass,"Gate","Kapu")}</span><span class="hint">${localize(this.hass,"tap_to_control")}</span></span>
          <span class="status"><span class="dot"></span>${localizedMap(this.hass,stateLabelsEn,stateLabelsHu,s)}</span>
          ${c.display==='tile'?html`<ha-icon class="mobile-arrow" icon="mdi:chevron-right" aria-hidden="true"></ha-icon>`:nothing}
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
