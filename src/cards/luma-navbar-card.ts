import { LitElement, css, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { ref } from "lit/directives/ref.js";
import { mediaAppName } from "../helpers";
import { mediaPlaceholder } from "../media-placeholder";
import { localized, localize } from "../localize";
import { navigateRoute, routeIsActive, type NavigationRoute } from "../navigation";
import { entityAvailable } from "../presentation";
import { lumaTokens } from "../styles";
import "../components/luma-bottom-sheet";
import "./luma-popup-card";
import type { HomeAssistant, LovelaceCard } from "../types";

interface MediaPopup{hash:string;name?:string;subtitle?:string;icon?:string;max_width?:number;cards:Record<string,unknown>[]}
interface MediaItem{entity:string;activity_entity?:string;name:string;popup:string|MediaPopup;artwork_entity?:string}
interface MenuGroup { name:string; icon?:string; items:NavigationRoute[] }
interface Menu { name?:string; hash?:string; groups:MenuGroup[] }
interface Config{type:string;routes:Record<string,unknown>[];menu?:Menu;media_players?:MediaItem[];app_names?:Record<string,string>}

@customElement("luma-navbar-card")
export class LumaNavbarCard extends LitElement implements LovelaceCard{
  @property({attribute:false})hass?:HomeAssistant;
  @state()private config?:Config;
  @state()private selectedMedia=0;
  @state()private path=window.location.pathname;
  @state()private menuOpen=false;
  @state()private mediaPickerOpen=false;
  private ownsMenuEntry=false;
  private locationChanged=()=>{
    this.path=window.location.pathname;
    this.menuOpen=Boolean(this.config?.menu&&window.location.hash===this.menuHash);
    if(!this.menuOpen)this.ownsMenuEntry=false;
  };
  private child?:HTMLElement&LovelaceCard;
  private mediaPopupConfigs=new WeakMap<HTMLElement,MediaPopup>();
  private dragStart?:{x:number;y:number};
  private suppressOpen=false;
  static styles=[lumaTokens,css`
    :host{display:block}.host{min-height:96px}
    .primary-space{min-height:110px}.primary-space.with-media{min-height:190px}
    .primary{position:fixed;z-index:100;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:0;width:min(480px,calc(100vw - 24px));padding:6px 3px;border:1px solid var(--luma-border);border-radius:var(--luma-radius-card);color:var(--primary-text-color);background:color-mix(in srgb,var(--luma-surface) 94%,transparent);box-shadow:var(--luma-shadow);backdrop-filter:blur(24px)}
    .primary a,.primary button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;min-width:0;min-height:64px;padding:4px 2px;border:0;border-radius:var(--luma-radius-control);color:var(--luma-muted);background:transparent;font:inherit;font-size:11px;font-weight:var(--luma-weight-strong);text-decoration:none;cursor:pointer}
    .primary .nav-icon{display:grid;place-items:center;width:58px;height:31px;border-radius:99px}
    .primary ha-icon{--mdc-icon-size:23px}
    .primary .active{color:var(--primary-color)}
    .primary .active .nav-icon{background:color-mix(in srgb,var(--primary-color) 18%,transparent)}
    .primary a:hover,.primary button:hover{background:color-mix(in srgb,var(--primary-color) 6%,transparent)}
    a:focus-visible,button:focus-visible,.media-dock:focus-visible{outline:2px solid var(--primary-color);outline-offset:-2px}
    .menu-groups{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px 20px;padding:2px 0 6px}
    .menu-group{min-width:0}.menu-group h3{display:flex;align-items:center;gap:8px;margin:0 0 10px;color:var(--luma-muted);font-size:12px;font-weight:var(--luma-weight-strong)}
    .menu-group h3 ha-icon{--mdc-icon-size:18px}
    .menu-items{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
    .menu-link{display:flex;align-items:center;gap:10px;min-height:64px;padding:10px;border:1px solid var(--luma-border);border-radius:var(--luma-radius-control);color:var(--primary-text-color);background:color-mix(in srgb,var(--primary-color) 3%,var(--luma-surface));text-decoration:none}
    .menu-link:hover,.menu-link[aria-current=page]{border-color:color-mix(in srgb,var(--primary-color) 30%,transparent);background:color-mix(in srgb,var(--primary-color) 10%,var(--luma-surface))}
    .menu-link .item-icon{display:grid;flex:0 0 34px;place-items:center;height:34px;border-radius:11px;color:var(--primary-color);background:color-mix(in srgb,var(--primary-color) 10%,transparent)}
    .menu-link ha-icon{--mdc-icon-size:20px}.menu-link .item-label{min-width:0;font-size:12px;font-weight:var(--luma-weight-strong);line-height:1.35;overflow-wrap:anywhere}
    @media(max-width:767px){.primary a,.primary button{min-height:62px;font-size:10px}.primary .nav-icon{width:52px;height:30px}}
    @media(max-width:599px){.menu-groups{grid-template-columns:minmax(0,1fr);gap:20px}.menu-link{min-height:58px}}
    .media-dock{position:fixed;z-index:101;left:100px;bottom:18px;box-sizing:border-box;display:grid;grid-template-columns:48px minmax(0,1fr) auto;grid-template-areas:"art title controls" "art meta controls";align-items:center;gap:2px 11px;width:min(360px,calc(100vw - 118px));min-height:66px;padding:9px 11px;overflow:hidden;border:1px solid color-mix(in srgb,#7c78d8 18%,transparent);border-radius:20px;color:var(--primary-text-color);background:linear-gradient(125deg,color-mix(in srgb,#7c78d8 11%,var(--card-background-color)),color-mix(in srgb,var(--card-background-color) 91%,transparent));box-shadow:0 16px 42px rgba(0,0,0,.16);backdrop-filter:blur(24px) saturate(145%);cursor:pointer;touch-action:pan-y;user-select:none;-webkit-tap-highlight-color:transparent}
    .media-dock.has-art{background:color-mix(in srgb,var(--card-background-color) 72%,transparent);border-color:color-mix(in srgb,#7c78d8 24%,transparent)}.backdrop{position:absolute;z-index:-2;inset:-24px;width:calc(100% + 48px);height:calc(100% + 48px);object-fit:cover;filter:blur(22px) saturate(1.45);opacity:.48;transform:scale(1.12)}.media-dock.has-art::after{content:"";position:absolute;z-index:-1;inset:0;background:linear-gradient(100deg,color-mix(in srgb,var(--card-background-color) 78%,transparent) 2%,color-mix(in srgb,var(--card-background-color) 46%,transparent) 58%,color-mix(in srgb,var(--card-background-color) 62%,transparent));box-shadow:inset 0 1px 0 color-mix(in srgb,#fff 12%,transparent)}
    .art{grid-area:art;display:grid;place-items:center;width:48px;height:48px;overflow:hidden;border-radius:14px;color:#7c78d8;background:color-mix(in srgb,#7c78d8 15%,transparent)}.art img{width:100%;height:100%;object-fit:cover}.art ha-icon{--mdc-icon-size:24px}.title{grid-area:title;align-self:end;min-width:0;overflow:hidden;font-size:13px;font-weight:720;text-overflow:ellipsis;white-space:nowrap}.meta{grid-area:meta;align-self:start;min-width:0;overflow:hidden;color:var(--secondary-text-color);font-size:10px;font-weight:560;text-overflow:ellipsis;white-space:nowrap}.controls{grid-area:controls;display:flex;align-items:center;gap:6px}.control{display:grid;place-items:center;width:34px;height:34px;padding:0;border:0;border-radius:50%;color:#7c78d8;background:color-mix(in srgb,#7c78d8 13%,transparent);cursor:pointer}.control ha-icon{--mdc-icon-size:18px}.pager{display:flex;align-items:center;gap:4px;height:24px;padding:0 6px;border:0;border-radius:999px;background:transparent;cursor:pointer}.dot{width:5px;height:5px;border-radius:999px;background:color-mix(in srgb,var(--secondary-text-color) 32%,transparent);transition:width .18s ease,background .18s ease}.dot.active{width:13px;background:#7c78d8}
    @media(max-width:767px){.host{min-height:190px}.media-dock{left:12px;right:12px;bottom:calc(108px + env(safe-area-inset-bottom));width:auto;min-height:62px;border-radius:18px}.art{width:44px;height:44px;border-radius:13px}.title{font-size:12px}}
    .media-dock.grouped-media{left:50%;right:auto;bottom:calc(108px + env(safe-area-inset-bottom));width:min(480px,calc(100vw - 24px));transform:translateX(-50%)}
    @media(max-width:767px){
      .primary-space,.host:not(.with-media){min-height:calc(110px + env(safe-area-inset-bottom))}
      .primary-space.with-media,.host.with-media{min-height:calc(150px + env(safe-area-inset-bottom))}
      .media-dock,.media-dock.grouped-media{bottom:calc(96px + env(safe-area-inset-bottom));min-height:46px;grid-template-columns:28px minmax(0,1fr) auto;gap:0 8px;padding:0 2px 0 8px;border-radius:14px}
      .art{width:28px;height:28px;border-radius:8px}.art ha-icon{--mdc-icon-size:18px}
      .title{font-size:12px;line-height:16px}.meta{font-size:10px;line-height:13px}
      .controls{gap:0}.control,.pager{box-sizing:border-box;width:44px;min-width:44px;height:44px;padding:0;justify-content:center;background:transparent}
    }
    .media-bubble{display:none}
    .media-choices{display:grid;gap:8px}.media-choice{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;padding:10px;border:0;border-radius:12px;color:var(--primary-text-color);background:color-mix(in srgb,var(--primary-text-color) 4%,transparent);text-align:left;font:inherit;cursor:pointer}.media-choice:hover{background:color-mix(in srgb,var(--primary-text-color) 8%,transparent)}.choice-copy{display:grid;gap:4px;flex:1;min-width:0}.choice-name{font-size:14px;font-weight:650}.choice-title{font-size:12px;color:var(--luma-muted);overflow-wrap:anywhere}.media-choice ha-icon{--mdc-icon-size:22px;color:var(--primary-color)}
    @media(max-width:767px){
      .primary{bottom:calc(6px + env(safe-area-inset-bottom))}
      :host([mobile-home]) .primary a,:host([mobile-home]) .primary button{min-height:50px;gap:2px;font-size:10px}:host([mobile-home]) .primary .nav-icon{height:25px;width:46px}:host([mobile-home]) .primary ha-icon{--mdc-icon-size:20px}
      .primary-space,.host:not(.with-media){min-height:calc(96px + env(safe-area-inset-bottom))}
      .primary-space.with-media,.host.with-media{min-height:calc(148px + env(safe-area-inset-bottom))}
      .media-dock,.media-dock.grouped-media{display:none}
      .media-bubble{position:fixed;z-index:101;display:grid;place-items:center;right:max(12px,calc((100vw - 480px)/2));bottom:calc(90px + env(safe-area-inset-bottom));width:48px;height:48px;padding:5px;border:1px solid var(--luma-border);border-radius:16px;background:var(--luma-surface);color:var(--luma-muted);box-shadow:var(--luma-shadow);cursor:pointer}
      .media-bubble.playing{color:var(--primary-color);background:color-mix(in srgb,var(--primary-color) 10%,var(--luma-surface));border-color:color-mix(in srgb,var(--primary-color) 22%,transparent)}
      .media-bubble img{width:100%;height:100%;object-fit:cover;border-radius:11px}.media-bubble ha-icon{--mdc-icon-size:24px}.media-count{position:absolute;top:-5px;right:-4px;display:grid;place-items:center;min-width:18px;height:18px;padding:0 4px;border:2px solid var(--luma-surface);border-radius:99px;background:var(--primary-color);color:var(--text-primary-color,#fff);font-size:10px;font-weight:650}.media-indicator{position:absolute;right:5px;bottom:5px;width:7px;height:7px;border:1px solid var(--luma-surface);border-radius:50%;background:var(--primary-color)}
    }
  `];
  setConfig(c:Config){
    if(!Array.isArray(c.routes)||!c.routes.length)throw new Error("Luma Navbar requires a non-empty routes list");
    if(c.menu){
      if(c.routes.length!==4||c.routes.some(route=>!route.url||!route.label))throw new Error("Grouped navigation requires four labelled primary routes.");
      if(!Array.isArray(c.menu.groups)||c.menu.groups.some(group=>!group.name||!Array.isArray(group.items)||group.items.some(item=>!item.url||!item.label)))throw new Error("Navigation menu groups require names and labelled item URLs.");
    }
    const popupHashes=new Set<string>();
    for(const item of c.media_players||[]){
      if(!item.popup)throw new Error("Media players require a popup hash or popup configuration.");
      if(typeof item.popup!=="string"){
        const popup=item.popup,hash=typeof popup.hash==="string"?popup.hash.replace(/^#/,""):"";
        if(!hash||!Array.isArray(popup.cards)||!popup.cards.length)throw new Error("Media popups require a hash and a non-empty cards list.");
        if(popupHashes.has(hash)||(c.menu&&hash===(c.menu.hash||"navigation").replace(/^#/,"")))throw new Error("Media popup hashes must be unique and distinct from the menu hash.");
        popupHashes.add(hash);
      }
    }
    this.toggleAttribute("mobile-home",Boolean((c as Config & {mobile_home?:boolean}).mobile_home));this.config=c;this.locationChanged();void this.mount();
  }
  connectedCallback(){super.connectedCallback();for(const name of ["hashchange","location-changed","popstate"])window.addEventListener(name,this.locationChanged);this.locationChanged()}
  disconnectedCallback(){for(const name of ["hashchange","location-changed","popstate"])window.removeEventListener(name,this.locationChanged);super.disconnectedCallback()}
  private get menuHash(){return "#"+(this.config?.menu?.hash||"navigation").replace(/^#/,"")}
  private openMenu(event:MouseEvent){navigateRoute(event,this.menuHash);this.ownsMenuEntry=true}
  private closeMenu(){
    if(this.ownsMenuEntry){this.ownsMenuEntry=false;history.back();return}
    history.replaceState(null,"",window.location.pathname+window.location.search);window.dispatchEvent(new Event("location-changed"));
  }
  private renderNavigation(hasMedia:boolean){
    if(!this.config?.menu)return html`<div class=${`host ${hasMedia?"with-media":""}`}></div>`;
    const menu=this.config.menu,routes=this.config.routes as unknown as NavigationRoute[];
    const menuActive=this.menuOpen||!routes.some(route=>routeIsActive(route,this.path));
    return html`<div class=${`primary-space ${hasMedia?"with-media":""}`}>
      <nav class="primary" aria-label=${localized(this.hass,"Main navigation","Fő navigáció")}>
        ${routes.map(route=>{const active=routeIsActive(route,this.path);return html`<a href=${route.url} class=${active?"active":""} aria-current=${active?"page":nothing} @click=${(event:MouseEvent)=>navigateRoute(event,route.url)}><span class="nav-icon"><ha-icon icon=${active?(route.icon_selected||route.icon||"mdi:circle-outline"):(route.icon||"mdi:circle-outline")}></ha-icon></span><span>${route.label}</span></a>`})}
        <button class=${menuActive?"active":""} aria-haspopup="dialog" aria-expanded=${this.menuOpen} @click=${this.openMenu}><span class="nav-icon"><ha-icon icon="mdi:view-grid-outline"></ha-icon></span><span>${menu.name||localized(this.hass,"Menu","Menü")}</span></button>
      </nav>
    </div>
    <luma-bottom-sheet .open=${this.menuOpen} .heading=${menu.name||localized(this.hass,"Menu","Menü")}
      .icon=${"mdi:view-grid-outline"} .maxWidth=${800} .closeLabel=${localize(this.hass,"dismiss")} @sheet-dismiss=${this.closeMenu}>
      <div class="menu-groups">${menu.groups.map(group=>html`<section class="menu-group"><h3>${group.icon?html`<ha-icon icon=${group.icon}></ha-icon>`:nothing}${group.name}</h3><div class="menu-items">
        ${group.items.map(route=>html`<a class="menu-link" href=${route.url} aria-current=${routeIsActive(route,this.path)?"page":nothing} @click=${(event:MouseEvent)=>navigateRoute(event,route.url,this.ownsMenuEntry)}><span class="item-icon"><ha-icon icon=${route.icon||"mdi:arrow-right"}></ha-icon></span><span class="item-label">${route.label}</span></a>`)}
      </div></section>`)}</div>
    </luma-bottom-sheet>`;
  }
  getCardSize(){return 1}
  protected updated(changed:Map<PropertyKey,unknown>){if(this.mediaPickerOpen&&this.activeMedia().length<2)this.mediaPickerOpen=false;if(changed.has("config")&&!this.config?.menu)void this.mount();if(this.child&&this.hass)this.child.hass=this.hass}
  private async mount(){if(!this.config||this.config.menu||!this.renderRoot.querySelector(".host"))return;const helpers=await window.loadCardHelpers?.();if(!helpers)return;const cfg={type:"custom:navbar-card",mobile:{show_labels:true},desktop:{show_labels:true,position:"left",min_width:768},routes:this.config.routes,styles:".navbar-card{z-index:100!important;background:color-mix(in srgb,var(--card-background-color) 88%,transparent)!important;backdrop-filter:blur(24px) saturate(150%);border:1px solid color-mix(in srgb,var(--primary-text-color) 9%,transparent);border-radius:20px;box-shadow:0 16px 45px rgba(0,0,0,.10);margin:12px 0 16px;overflow:hidden}"};this.child=helpers.createCardElement(cfg) as HTMLElement&LovelaceCard;if(this.hass)this.child.hass=this.hass;const host=this.renderRoot.querySelector(".host")!;host.replaceChildren(this.child)}
  private activeMedia(){if(!this.hass)return[];const active=["on","idle","playing","paused","buffering"];return(this.config?.media_players||[]).filter(item=>entityAvailable(this.hass!.states[item.activity_entity||item.entity])&&active.includes(this.hass!.states[item.activity_entity||item.entity]?.state))}
  private open(hash:string){if(window.location.hash===hash)window.dispatchEvent(new HashChangeEvent("hashchange"));else window.location.hash=hash}
  private openMedia(item:MediaItem){if(this.suppressOpen){this.suppressOpen=false;return}const hash=typeof item.popup==="string"?item.popup:item.popup.hash;this.open(hash.startsWith("#")?hash:"#"+hash)}
  private mediaKeydown(event:KeyboardEvent,item:MediaItem){if(event.target!==event.currentTarget||!["Enter"," "].includes(event.key))return;event.preventDefault();this.openMedia(item)}
  private renderMediaPopups(){
    return(this.config?.media_players||[]).map(item=>{
      if(typeof item.popup==="string")return nothing;
      const popup=item.popup;
      return html`<luma-popup-card .hass=${this.hass} ${ref(node=>{
        const card=node as (HTMLElement&LovelaceCard)|undefined;
        if(card&&this.mediaPopupConfigs.get(card)!==popup){
          card.setConfig({type:"custom:luma-popup-card",icon:"mdi:television",...popup,name:popup.name||item.name});
          this.mediaPopupConfigs.set(card,popup);
        }
      })}></luma-popup-card>`;
    });
  }
  private selectMedia(event:Event,index:number){event.stopPropagation();this.selectedMedia=index}
  private dragBegin(event:PointerEvent){if((event.target as Element)?.closest?.("button"))return;this.dragStart={x:event.clientX,y:event.clientY};(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)}
  private dragEnd(event:PointerEvent,count:number){
    if(!this.dragStart)return;
    const dx=event.clientX-this.dragStart.x,dy=event.clientY-this.dragStart.y;
    this.dragStart=undefined;
    if(count<2)return;
    if(Math.abs(dx)<38||Math.abs(dx)<=Math.abs(dy)*1.2)return;
    this.selectedMedia=(this.selectedMedia+(dx<0?1:-1)+count)%count;
    this.suppressOpen=true;
    window.setTimeout(()=>{this.suppressOpen=false},350);
    event.preventDefault();
  }
  private dragCancel(){this.dragStart=undefined}
  private playPause(event:Event,entity:string){event.stopPropagation();void this.hass?.callService("media_player","media_play_pause",undefined,{entity_id:entity})}
  private hasPlayback(entity:HomeAssistant["states"][string]|undefined){
    if(!entity||!["playing","paused","buffering"].includes(entity.state))return false;
    const attrs=entity.attributes;
    return Boolean(attrs.media_title||attrs.media_series_title||Number(attrs.media_duration)>0||Number(attrs.media_position)>0);
  }
  protected firstUpdated(){void this.mount()}
  render(){
    if(!this.config||!this.hass)return nothing;
    const active=this.activeMedia(),selected=active.length?this.selectedMedia%active.length:0,item=active[selected],entity=item?this.hass.states[item.entity]:undefined,attrs=entity?.attributes||{};
    const fallback=item?.artwork_entity?this.hass.states[item.artwork_entity]?.attributes||{}:{};
    const artwork=String(attrs.entity_picture_local||attrs.entity_picture||fallback.entity_picture_local||fallback.entity_picture||"");
    const title=String(attrs.media_title||mediaAppName(entity,this.config.app_names)||entity?.attributes.friendly_name||"Média");
    const hasPlayback=this.hasPlayback(entity);
    const state=hasPlayback?(entity?.state==="paused"?localized(this.hass,"Paused","Szüneteltetve"):localized(this.hass,"Playing","Lejátszás")):localized(this.hass,"On","Bekapcsolva");
    return html`${item?html`<button class=${`media-bubble ${entity?.state==='playing'?'playing':''}`} aria-haspopup="dialog" aria-label=${active.length>1?localized(this.hass,`${active.length} active players. Choose player`,`${active.length} aktív lejátszó. Lejátszó választása`):`${item.name}: ${title}. ${localized(this.hass,'Open remote','Távirányító megnyitása')}`} title=${`${item.name}: ${title}`} @click=${()=>active.length>1?this.mediaPickerOpen=true:this.openMedia(item)}><img src=${artwork||mediaPlaceholder} alt="">${active.length>1?html`<span class="media-count" aria-hidden="true">${active.length}</span>`:entity?.state==='playing'?html`<span class="media-indicator" aria-hidden="true"></span>`:nothing}</button>`:nothing}
    <luma-bottom-sheet .open=${this.mediaPickerOpen&&active.length>1} .heading=${localized(this.hass,'Active media','Aktív média')} icon="mdi:play-circle-outline" .maxWidth=${480} .closeLabel=${localize(this.hass,'dismiss')} @sheet-dismiss=${()=>this.mediaPickerOpen=false}><div class="media-choices">${active.map((player,index)=>html`<button class="media-choice" @click=${()=>{this.selectedMedia=index;this.mediaPickerOpen=false;this.openMedia(player)}}><ha-icon icon="mdi:television-play"></ha-icon><span class="choice-copy"><span class="choice-name">${player.name}</span><span class="choice-title">${String(this.hass!.states[player.entity]?.attributes.media_title||mediaAppName(this.hass!.states[player.entity],this.config!.app_names)||localized(this.hass,'Open remote','Távirányító megnyitása'))}</span></span><ha-icon icon="mdi:chevron-right"></ha-icon></button>`)}</div></luma-bottom-sheet>
    ${item?html`<div class=${`media-dock ${this.config.menu?"grouped-media":""} ${artwork?"has-art":""}`} role="button" tabindex="0" aria-label=${`${item.name}: ${title}. ${localized(this.hass,"Open remote","Távirányító megnyitása")}`} @pointerdown=${this.dragBegin} @pointerup=${(event:PointerEvent)=>this.dragEnd(event,active.length)} @pointercancel=${this.dragCancel} @keydown=${(event:KeyboardEvent)=>this.mediaKeydown(event,item)} @click=${()=>this.openMedia(item)}>${artwork?html`<img class="backdrop" src=${artwork} alt="" aria-hidden="true">`:nothing}<div class="art"><img src=${artwork||mediaPlaceholder} alt=""></div><div class="title">${title}</div><div class="meta">${item.name} · ${state}</div><div class="controls">${active.length>1?html`<button class="pager" title="Aktív lejátszó váltása" aria-label="Aktív lejátszó váltása, ${selected+1}/${active.length}" @click=${(event:Event)=>this.selectMedia(event,(selected+1)%active.length)}>${active.map((_,index)=>html`<span class=${`dot ${index===selected?"active":""}`}></span>`)}</button>`:nothing}${hasPlayback?html`<button class="control" title="Lejátszás vagy szünet" @click=${(event:Event)=>this.playPause(event,item.entity)}><ha-icon icon=${entity?.state==="playing"?"mdi:pause":"mdi:play"}></ha-icon></button>`:nothing}</div></div>`:nothing}${this.renderNavigation(Boolean(item))}${this.renderMediaPopups()}`
  }
}
