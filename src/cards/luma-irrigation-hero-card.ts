import { LitElement, css, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { applianceDuration, applianceSeconds } from "../appliance";
import { entityName, runAction } from "../helpers";
import { localized } from "../localize";
import { lumaCardTitle, lumaSurfaceStyles, lumaTokens } from "../styles";
import { entityAvailable } from "../presentation";
import type { HomeAssistant, LovelaceCard } from "../types";

interface Schedule { name:string; enabled_entity:string; start_entity:string; day_entities:string[]; interval_mode_entity?:string; interval_entity?:string; anchor_entity?:string; automation_entity?:string }
interface Config {
  type:string; name?:string; controller_entity:string; rain_entity:string;
  suspended_entity:string; program_entity:string; active_program_entity?:string;
  progress_entity?:string; remaining_entity?:string; next_zone_entity?:string;
  message_entity?:string; display?:"schedule"; winter_entity?:string; zones:string[]; schedules?:Schedule[]; schedule_path?:string;
}

@customElement("luma-irrigation-hero-card")
export class LumaIrrigationHeroCard extends LitElement implements LovelaceCard {
  @property({attribute:false}) hass?:HomeAssistant;
  @state() private config?:Config;

  static styles=[lumaTokens,lumaSurfaceStyles,css`
    ha-card{position:relative;padding:24px;border:1px solid color-mix(in srgb,var(--tone) 24%,transparent);border-radius:var(--luma-radius-hero);background:linear-gradient(135deg,color-mix(in srgb,var(--tone) 13%,var(--luma-surface)),var(--luma-surface) 68%);box-shadow:var(--luma-shadow)}
    .top{display:flex;align-items:center;gap:15px}.icon{display:grid;place-items:center;width:58px;height:58px;flex:0 0 auto;border-radius:19px;color:var(--tone);background:color-mix(in srgb,var(--tone) 15%,transparent)}.icon ha-icon{--mdc-icon-size:30px}.copy{min-width:0}.name{font-size:26px;font-weight:760;letter-spacing:-.035em}.sub{margin-top:4px;color:var(--luma-muted);font-size:13px}
    .progress{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:7px 12px;margin-top:17px;padding:11px 13px;border-radius:16px;background:color-mix(in srgb,var(--tone) 7%,transparent)}.progress-copy{min-width:0;font-size:11px;font-weight:720;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.remaining{color:var(--tone);font-size:11px;font-weight:760}.track{grid-column:1/-1;height:9px;overflow:hidden;border-radius:999px;background:color-mix(in srgb,var(--primary-text-color) 8%,transparent)}.fill{height:100%;border-radius:inherit;background:linear-gradient(90deg,color-mix(in srgb,var(--tone) 72%,white),var(--tone));box-shadow:0 0 13px color-mix(in srgb,var(--tone) 35%,transparent);transition:width .6s ease}
    .chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:15px}.chip{display:inline-flex;align-items:center;padding:7px 11px;border-radius:999px;color:var(--tone);background:color-mix(in srgb,var(--tone) 11%,transparent);font-family:inherit;font-size:11px;line-height:1.2;font-weight:700}.next{gap:7px;border:0;cursor:pointer}.next ha-icon{--mdc-icon-size:15px}
    .schedule { box-sizing:border-box; height:100%; min-width:0; padding:18px 20px; border:1px solid var(--luma-border); border-radius:var(--luma-radius-card); }
    .schedule h2 { ${lumaCardTitle} display:flex; align-items:center; gap:9px; margin:0 0 15px; }
    .schedule h2 ha-icon { color:var(--primary-color); --mdc-icon-size:19px; }
    .schedule strong { display:block; font-size:clamp(18px,4cqi,23px); line-height:1.25; }
    .schedule p { color:var(--luma-muted); font-size:var(--luma-text-sm); line-height:1.45; margin:5px 0 12px; }
    .schedule .next { min-height:44px; margin-top:5px; border-radius:var(--luma-radius-control); padding:7px 10px; }
    @media(max-width:599px){ha-card{padding:18px}.name{font-size:22px}.icon{width:50px;height:50px;border-radius:16px}.progress{margin-top:14px}.chips{margin-top:12px}.next{flex:1 1 100%;justify-content:center}}
  `];

  setConfig(c:Config){if(!c?.controller_entity||!c.zones)throw Error("controller_entity and zones required");this.config={schedules:[],...c}}
  getCardSize(){return 3}

  // Treat the controller's wall clock as civil time so the browser's zone
  // cannot move a configured weekday or change the displayed start hour.
  private civilNow() {
    const clock = new Intl.DateTimeFormat("en-US", {
      year:"numeric", month:"numeric", day:"numeric", hour:"numeric", minute:"numeric", second:"numeric",
      hourCycle:"h23", timeZone:this.hass?.config?.time_zone,
    }).formatToParts(new Date());
    const parts = Object.fromEntries(clock.map(part => [part.type, Number(part.value)]));
    return new Date(Date.UTC(parts.year,parts.month-1,parts.day,parts.hour,parts.minute,parts.second));
  }

  private nextSchedule(){
    if(!this.hass||!this.config)return undefined;
    const now=this.civilNow(), currentDay=(now.getUTCDay()+6)%7, dayMs=86_400_000;
    const candidates:{name:string;date:Date}[]=[];
    const values=this.hass.states;
    for(const schedule of this.config.schedules||[]){
      const enabled=values[schedule.enabled_entity], clock=values[schedule.start_entity];
      if(!entityAvailable(enabled)||enabled.state!=="on"||!entityAvailable(clock))continue;
      if(schedule.automation_entity && values[schedule.automation_entity]?.state !== "on")continue;
      const match=/^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(clock.state);
      if(!match)continue;
      const hour=Number(match[1]),minute=Number(match[2]);
      if(hour>23||minute>59)continue;
      const first=new Date(now);
      first.setUTCHours(hour,minute,0,0);
      if(schedule.interval_mode_entity){
        const mode=values[schedule.interval_mode_entity];
        if(!entityAvailable(mode))continue;
        if(mode.state==="on"){
          const anchor=values[schedule.anchor_entity ?? ""], intervalEntity=values[schedule.interval_entity ?? ""];
          if(!entityAvailable(anchor)||!entityAvailable(intervalEntity)||!/^\d{4}-\d{2}-\d{2}$/.test(anchor.state))continue;
          const start=Date.parse(anchor.state+"T00:00:00Z"), interval=Number(intervalEntity.state);
          if(!Number.isFinite(start)||!Number.isSafeInteger(interval)||interval<1)continue;
          const earliest=first.getTime() <= now.getTime() ? first.getTime()+dayMs : first.getTime();
          const anchorAtHour=start+(hour*60+minute)*60_000;
          const cycles=Math.max(0,Math.ceil((earliest-anchorAtHour)/(interval*dayMs)));
          const next=anchorAtHour+cycles*interval*dayMs;
          if(Number.isFinite(new Date(next).getTime()))candidates.push({name:schedule.name,date:new Date(next)});
          continue;
        }
        if(mode.state!=="off")continue;
      }
      schedule.day_entities.forEach((id,index)=>{
        const day=values[id];
        if(!entityAvailable(day)||day.state!=="on")return;
        const offset=(index-currentDay+7)%7;
        const date=new Date(first.getTime()+offset*dayMs);
        if(date<=now)date.setUTCDate(date.getUTCDate()+7);
        candidates.push({name:schedule.name,date});
      });
    }
    return candidates.sort((a,b)=>a.date.getTime()-b.date.getTime())[0];
  }

  private scheduleLabel(item:{name:string;date:Date}){
    const today=this.civilNow(), start=today.setUTCHours(0,0,0,0);
    const day=Math.floor((item.date.getTime()-start)/86_400_000);
    const when=day===0?localized(this.hass,"today","ma"):day===1?localized(this.hass,"tomorrow","holnap"):item.date.toLocaleDateString(this.hass?.locale?.language||"en",{weekday:"short",timeZone:"UTC"});
    return `${when} ${item.date.toLocaleTimeString(this.hass?.locale?.language||"en",{hour:"2-digit",minute:"2-digit",hour12:false,timeZone:"UTC"})} · ${item.name}`;
  }

  private renderSchedule(c: Config, hass: HomeAssistant) {
    const winter = c.winter_entity ? hass.states[c.winter_entity] : undefined;
    const suspended = hass.states[c.suspended_entity];
    const controller = hass.states[c.controller_entity];
    const canCheck = (!c.winter_entity || (entityAvailable(winter) && winter.state === "off"))
      && entityAvailable(controller) && controller.state === "on"
      && entityAvailable(suspended) && suspended.state === "off";
    const next = canCheck ? this.nextSchedule() : undefined;
    const inWinter = entityAvailable(winter) && winter.state === "on";
    const saved = inWinter ? (c.schedules ?? []).filter(schedule => {
      const enabled = hass.states[schedule.enabled_entity];
      return entityAvailable(enabled) && enabled.state === "on";
    }).map(schedule => schedule.name) : [];
    const label = next ? this.scheduleLabel(next)
      : inWinter ? saved.length ? localized(hass, "Saved programs", "Mentett programok") : localized(hass, "Schedule paused", "Ütemezés szünetel")
      : suspended?.state === "on" ? localized(hass, "Schedule paused", "Ütemezés szünetel")
      : canCheck ? localized(hass, "No scheduled run", "Nincs ütemezett futás")
      : localized(hass, "Schedule unavailable", "Az ütemezés nem ellenőrizhető");
    return html`<ha-card class="schedule" part="surface" style="--tone:var(--primary-color)">
      <h2><ha-icon icon="mdi:calendar-clock" aria-hidden="true"></ha-icon>${inWinter ? localized(hass, "Schedule", "Ütemezés") : c.name || localized(hass, "Schedule", "Ütemezés")}</h2>
      <strong>${label}</strong>
      ${inWinter && saved.length ? html`<p>${saved.join(" · ")}</p>` : next ? html`<p>${localized(hass, "Weather conditions may change the next run.", "Az időjárás még módosíthatja a következő futást.")}</p>` : nothing}
      ${c.schedule_path ? html`<button class="chip next" type="button" @click=${() => void runAction(this, hass, {action:"navigate",navigation_path:c.schedule_path!})}>
        ${localized(hass, "Open schedules", "Ütemezések")} <ha-icon icon="mdi:chevron-right" aria-hidden="true"></ha-icon>
      </button>` : nothing}
    </ha-card>`;
  }

  render(){
    if(!this.hass||!this.config)return nothing;
    if(this.config.display === "schedule") return this.renderSchedule(this.config, this.hass);
    const s=this.hass.states,c=this.config,online=s[c.controller_entity]?.state==="on",rain=s[c.rain_entity]?.state==="on",paused=s[c.suspended_entity]?.state==="on",message=c.message_entity&&s[c.message_entity]?.state==="on",active=c.zones.filter(x=>s[x]?.state==="on"),state=s[c.program_entity]?.state||"Nincs adat",program=c.active_program_entity?s[c.active_program_entity]?.state||"Nincs":"Nincs",programActive=!['','nincs','none','unknown','unavailable'].includes(program.toLocaleLowerCase()),running=active.length>0||programActive,progress=Math.max(0,Math.min(100,Number(c.progress_entity?s[c.progress_entity]?.state:NaN))),remaining=applianceSeconds(c.remaining_entity?s[c.remaining_entity]:undefined),nextZone=c.next_zone_entity?s[c.next_zone_entity]?.state:"",next=this.nextSchedule();
    const bad=!online||message,tone=bad?"var(--error-color)":paused||rain?"var(--warning-color)":running?"var(--success-color)":"var(--primary-color)",icon=!online?"mdi:lan-disconnect":running?"mdi:sprinkler":paused?"mdi:pause-circle-outline":rain?"mdi:weather-rainy":"mdi:sprinkler-variant";
    const activeName=active.length===1?entityName(s[active[0]],active[0]).replace(/^irrigation-controller\s*/i,""):active.length?localized(this.hass,`${active.length} active zones`,`${active.length} aktív zóna`):"",runLabel=programActive?[program,activeName||nextZone].filter(x=>x&&!['Nincs','-1'].includes(x)).join(" · "):activeName||state,subtitle=!online?localized(this.hass,"Controller unavailable","A vezérlő nem elérhető"):running?runLabel:paused?localized(this.hass,"Automatic start suspended","Az automatikus indítás felfüggesztve"):rain?localized(this.hass,"Paused due to rain","Eső miatti tiltás"):state;
    return html`<ha-card style=${`--tone:${tone}`}><div class="top"><span class="icon"><ha-icon icon=${icon}></ha-icon></span><span class="copy"><div class="name">${c.name||localized(this.hass,"Irrigation center","Öntözési központ")}</div><div class="sub">${subtitle}</div></span></div>${running&&Number.isFinite(progress)?html`<div class="progress"><span class="progress-copy">${runLabel||localized(this.hass,"Irrigation in progress","Öntözés folyamatban")}</span><span class="remaining">${remaining!=null&&remaining>0?`${applianceDuration(remaining,this.hass)} ${localized(this.hass,"left","hátra")}`:`${Math.round(progress)}%`}</span><div class="track"><div class="fill" style=${`width:${progress}%`}></div></div></div>`:nothing}<div class="chips"><span class="chip">${online?localized(this.hass,"Controller online","Vezérlő online"):"Offline"}</span><span class="chip">${rain?localized(this.hass,"Rain detected","Eső érzékelve"):localized(this.hass,"Dry","Száraz")}</span>${running?html`<span class="chip">${programActive?program:localized(this.hass,`${active.length} zones running`,`${active.length} zóna fut`)}</span>`:nothing}${paused?html`<span class="chip">${localized(this.hass,"Suspended","Felfüggesztve")}</span>`:nothing}${next?html`<button class="chip next" @click=${()=>runAction(this,this.hass!,{action:"navigate",navigation_path:c.schedule_path!})}><ha-icon icon="mdi:calendar-clock"></ha-icon>${localized(this.hass,"Next","Következő")}: ${this.scheduleLabel(next)}</button>`:html`<span class="chip">${localized(this.hass,"No scheduled run","Nincs ütemezett futás")}</span>`}</div></ha-card>`;
  }
}
