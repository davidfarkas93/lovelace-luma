import { LitElement, css, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { runAction } from "../helpers";
import { isHungarian, localized } from "../localize";
import { animatedWeather, homeWeatherMotionStyles } from "../home-weather-motion";
import { entityAvailable } from "../presentation";
import { lumaTokens } from "../styles";
import { precipitationOutlook, weatherNumber, weatherVisual, type WeatherForecast } from "../weather";
import { renderWeatherChart } from "../weather-overview-chart";
import { weatherOverviewStyles } from "../weather-overview-styles";
import type { HomeAssistant, LovelaceCard, LumaAction } from "../types";

interface Config { type:string; weather_entity:string; temperature_entity?:string; humidity_entity?:string; name?:string; back_path?:string; sunrise_entity?:string; sunset_entity?:string; animate_weather?:boolean;
  display?: "overview"; radar_action?: LumaAction; details_action?: LumaAction;
}

@customElement("luma-weather-hero-card")
export class LumaWeatherHeroCard extends LitElement implements LovelaceCard {
  @property({attribute:false}) private _hass?:HomeAssistant;
  @state() private config?:Config;
  @state() private daily:WeatherForecast[]=[];
  @state() private hourly:WeatherForecast[]=[];
  @state() private chartMetric: "temperature" | "rain" = "temperature";
  @state() private selectedHour = 0;
  private fetched="";
  private forecastRequest = 0;
  private forecastFetchedAt = 0;
  set hass(value:HomeAssistant|undefined) { this._hass=value; this.requestUpdate(); void this.loadForecast(); }
  get hass() { return this._hass; }
  static styles=[lumaTokens,homeWeatherMotionStyles,css`
    :host { display:block; min-width:0; container-type:inline-size; }
    ha-card { display:grid; grid-template-columns:auto minmax(0,1fr) auto; grid-template-areas:"back copy weather" "outlook outlook outlook" "chips chips chips"; align-items:center; gap:18px; padding:24px; border:1px solid var(--luma-border); border-radius:var(--luma-radius-hero); background:radial-gradient(circle at 95% 0,color-mix(in srgb,var(--tone) 10%,transparent),transparent 40%),var(--luma-surface); box-shadow:var(--luma-shadow); }
    .back { grid-area:back; display:grid; place-items:center; width:48px; height:48px; border:0; border-radius:var(--luma-radius-control); color:var(--primary-text-color); background:color-mix(in srgb,var(--primary-text-color) 5%,transparent); cursor:pointer; }.back ha-icon { --mdc-icon-size:24px; }
    .copy { grid-area:copy; min-width:0; }.name { font-size:24px; font-weight:var(--luma-weight-title); }.condition { margin-top:4px; font-size:14px; color:var(--luma-muted); }
    .weather { grid-area:weather; display:flex; align-items:center; gap:12px; }.weather ha-icon { --mdc-icon-size:48px; color:var(--tone); }.temperature { font-size:38px; font-weight:760; letter-spacing:-.04em; }.unit { color:var(--luma-muted); font-size:18px; }
    .weather .home-sky { width:clamp(103px,22cqi,230px); }
    @container(max-width:420px) { .weather .home-sky { width:104px; } }
    .daily-range { margin-top:3px; color:var(--luma-muted); font-size:12px; font-variant-numeric:tabular-nums; }
    .outlook { grid-area:outlook; display:grid; grid-template-columns:1fr; gap:10px; }.insight { min-width:0; display:flex; align-items:flex-start; gap:10px; padding:13px; border-radius:var(--luma-radius-control); background:color-mix(in srgb,var(--primary-text-color) 3%,transparent); }.insight ha-icon { flex:none; --mdc-icon-size:22px; color:var(--insight-tone,var(--luma-muted)); }.insight b { display:block; font-size:14px; line-height:1.45; font-weight:700; }.insight small { display:block; margin-top:3px; color:var(--luma-muted); font-size:11px; line-height:1.5; }
    .chips { grid-area:chips; display:flex; flex-wrap:wrap; gap:7px 16px; padding-top:12px; border-top:1px solid var(--luma-border); }.chip { display:inline-flex; align-items:center; gap:5px; color:var(--luma-muted); font-size:11px; }.chip ha-icon { --mdc-icon-size:15px; }
    @media(max-width:599px) { ha-card { grid-template-columns:40px minmax(0,1fr); grid-template-areas:"back copy" "weather weather" "outlook outlook" "chips chips"; padding:18px; gap:14px; }.back { width:40px; height:40px; }.name { font-size:22px; }.weather { padding-left:2px; }.outlook { grid-template-columns:1fr; gap:7px; }.insight { padding:10px 12px; }.insight b { font-size:13px; }.temperature { font-size:36px; } }
  `,weatherOverviewStyles];
  setConfig(config:Config) { if(!config?.weather_entity) throw Error("weather_entity required"); this.config=config; this.fetched=""; this.daily=[]; this.hourly=[];
    this.selectedHour=0; this.forecastRequest++; void this.loadForecast(); }
  getCardSize() { return 4; }
  private async forecast(type:"daily"|"hourly") {
    if(!this.hass||!this.config) return [];
    try {
      const result=await this.hass.callWS?.<Record<string,unknown>>({type:"call_service",domain:"weather",service:"get_forecasts",service_data:{type},target:{entity_id:this.config.weather_entity},return_response:true});
      const response=(result?.response||result) as Record<string,unknown>;
      return (((response?.[this.config.weather_entity]||{}) as Record<string,unknown>).forecast||[]) as WeatherForecast[];
    } catch { return []; }
  }
  private async loadForecast() {
    if(!this.hass||!this.config) return;
    const overview = this.config.display === "overview";
    const now = Date.now();
    if (this.fetched === this.config.weather_entity && (!overview || now - this.forecastFetchedAt < 15 * 60_000)) return;
    this.fetched=this.config.weather_entity;
    this.forecastFetchedAt = now;
    const request = ++this.forecastRequest;
    const [daily,hourly]=await Promise.all([overview ? [] : this.forecast("daily"),this.forecast("hourly")]);
    if (request !== this.forecastRequest) return;
    this.daily=daily; this.hourly=hourly.slice(0,overview ? 24 : 12);
  }
  private renderOverview(config:Config, hass:HomeAssistant) {
    const entity = hass.states[config.weather_entity];
    const available = entityAvailable(entity);
    const attrs = available ? entity.attributes : {};
    const visual = weatherVisual(available ? entity.state : undefined,isHungarian(hass));
    const format = new Intl.NumberFormat(hass.locale?.language || "en",{maximumFractionDigits:1});
    const unit = String(attrs.temperature_unit || "°C");
    const measured = (id: string | undefined, attribute: string) =>
      weatherNumber(id ? hass.states[id]?.state : undefined) ?? weatherNumber(attrs[attribute]);
    const temperature = measured(config.temperature_entity,"temperature");
    const feels = measured(undefined,"apparent_temperature");
    const humidity = measured(config.humidity_entity,"humidity");
    const wind = measured(undefined,"wind_speed");
    const sunset = Date.parse(config.sunset_entity ? hass.states[config.sunset_entity]?.state || "" : "");
    const time = new Intl.DateTimeFormat(hass.locale?.language || "en",{hour:"2-digit",minute:"2-digit"});
    const entries = this.hourly;
    const outlook = precipitationOutlook(entries);
    const first = Date.parse(outlook.first?.datetime || "");
    const rainText = outlook.kind === "dry"
      ? localized(hass,"Precipitation unlikely","Csapadék nem valószínű")
      : outlook.kind === "unknown"
        ? localized(hass,"Precipitation outlook unavailable","Nincs csapadék-előrejelzés")
        : localized(hass,"Precipitation possible","Csapadék lehetséges");
    const stat = (icon:string,label:string,value:string) =>
      html`<span><ha-icon icon=${icon} aria-hidden="true"></ha-icon>${label} <strong>${value}</strong></span>`;
    const action = (icon:string,label:string,configAction:LumaAction | undefined) => configAction
      ? html`<button type="button" class="quiet-action interactive" aria-haspopup="dialog" @click=${() => runAction(this,hass,configAction,config.weather_entity)}><ha-icon icon=${icon} aria-hidden="true"></ha-icon>${label}</button>`
      : nothing;
    return html`
      <header class="overview-heading">
        <h1>${config.name || localized(hass,"Weather","Időjárás")}</h1>
        ${action("mdi:radar",localized(hass,"Radar","Radar"),config.radar_action)}
      </header>
      <ha-card class="weather-overview" style=${`--tone:${visual.tone}`}>
        <div class="overview-now">
          <div>
            <div class="overview-temperature">${temperature == null ? "—" : format.format(temperature)}<small>${unit}</small></div>
            <div class="overview-condition">${visual.label}</div>
            ${feels == null ? nothing : html`<div class="overview-feels">${localized(hass,"Feels like","Hőérzet")} ${format.format(feels)} ${unit}</div>`}
          </div>
          <div class="overview-sky" aria-hidden="true">${config.animate_weather && available ? animatedWeather(entity.state) : html`<ha-icon icon=${visual.icon}></ha-icon>`}</div>
        </div>
        <div class="overview-stats">
          ${wind == null ? nothing : stat("mdi:weather-windy",localized(hass,"Wind","Szél"),`${format.format(wind)} ${attrs.wind_speed_unit || "km/h"}`)}
          ${humidity == null ? nothing : stat("mdi:water-percent",localized(hass,"Humidity","Pára"),`${format.format(humidity)}%`)}
          ${!Number.isFinite(sunset) ? nothing : stat("mdi:weather-sunset-down",localized(hass,"Sunset","Napnyugta"),time.format(sunset))}
          ${action("mdi:gauge",localized(hass,"Observations","Mért adatok"),config.details_action)}
        </div>
        <section class="overview-hourly" aria-labelledby="hourly-overview-title">
          <header class="chart-heading">
            <h2 id="hourly-overview-title">${localized(hass,"Next 24 hours","Következő 24 óra")}</h2>
            <div class="chart-controls" role="group" aria-label=${localized(hass,"Forecast chart","Órás diagram")}>
              <button type="button" class="interactive" aria-pressed=${this.chartMetric === "temperature"} @click=${() => this.chartMetric="temperature"}>${localized(hass,"Temperature","Hőmérséklet")}</button>
              <button type="button" class="interactive" aria-pressed=${this.chartMetric === "rain"} @click=${() => this.chartMetric="rain"}>${localized(hass,"Precipitation","Csapadék")}</button>
            </div>
          </header>
          <p class="forecast-outlook"><ha-icon icon="mdi:water-outline" aria-hidden="true"></ha-icon>${rainText}${Number.isFinite(first) ? ` · ${time.format(first)}` : ""}${outlook.first && outlook.peak != null ? ` · ${format.format(outlook.peak)}%` : ""}</p>
          ${renderWeatherChart(hass,entries,this.chartMetric === "rain",this.selectedHour,unit,index => this.selectedHour=index)}
        </section>
      </ha-card>`;
  }

  render() {
    if(!this.hass||!this.config) return nothing;
    if (this.config.display === "overview") return this.renderOverview(this.config,this.hass);
    const c=this.config, entity=this.hass.states[c.weather_entity], available=entity && !["unknown","unavailable"].includes(entity.state);
    const sky=c.animate_weather && entityAvailable(entity) ? animatedWeather(entity.state) : nothing;
    const a=available ? entity.attributes : {}, visual=weatherVisual(available?entity.state:undefined,isHungarian(this.hass));
    const num=(id:string|undefined,attr:string) => weatherNumber(id?this.hass!.states[id]?.state:undefined) ?? weatherNumber(a[attr]);
    const temp=num(c.temperature_entity,"temperature"), humidity=num(c.humidity_entity,"humidity");
    const lang=this.hass.locale?.language||"en", unit=String(a.temperature_unit||"°C");
    const outlook=precipitationOutlook(available?this.hourly:[]);
    const first=outlook.first?.datetime?new Date(outlook.first.datetime):undefined;
    const rainWhen=first&&Number.isFinite(first.getTime())?new Intl.DateTimeFormat(lang,{hour:"2-digit",minute:"2-digit"}).format(first):undefined;
    const todayKey=new Date().toLocaleDateString("sv-SE");
    const today=available?this.daily.find(day=>day.datetime&&new Date(day.datetime).toLocaleDateString("sv-SE")===todayKey):undefined;
    const todayLow=weatherNumber(today?.templow), todayHigh=weatherNumber(today?.temperature);
    const format=(value:number)=>new Intl.NumberFormat(lang,{maximumFractionDigits:0}).format(value);
    const rainTitle=outlook.kind==="dry"?localized(this.hass,"Precipitation unlikely","Csapadék nem valószínű"):outlook.kind==="unknown"?localized(this.hass,"Precipitation data unavailable","Nincs teljes csapadékadat"):outlook.kind==="likely"?localized(this.hass,"Precipitation likely","Valószínű csapadék"):localized(this.hass,"Precipitation possible","Csapadék lehetséges");
    const insight=(icon:string,title:string,detail:string,tone:string)=>html`<div class="insight" style=${`--insight-tone:${tone}`}><ha-icon icon=${icon}></ha-icon><span><b>${title}</b><small>${detail}</small></span></div>`;
    const chip=(icon:string,value:string)=>html`<span class="chip"><ha-icon icon=${icon}></ha-icon>${value}</span>`;
    return html`<ha-card style=${`--tone:${visual.tone}`}>
      <button class="back interactive" aria-label=${localized(this.hass,"Back","Vissza")} @click=${()=>c.back_path&&runAction(this,this.hass!,{action:"navigate",navigation_path:c.back_path})}><ha-icon icon=${c.back_path?"mdi:arrow-left":visual.icon}></ha-icon></button>
      <div class="copy"><div class="name">${c.name||localized(this.hass,"Weather","Időjárás")}</div><div class="condition">${localized(this.hass,"Now","Most")} · ${visual.label}</div></div>
      <div class="weather">${sky===nothing?html`<ha-icon icon=${visual.icon} aria-hidden="true"></ha-icon>`:sky}<span><span class="temperature">${temp==null?"—":new Intl.NumberFormat(lang,{maximumFractionDigits:1}).format(temp)}<span class="unit"> ${unit}</span></span>${todayLow!=null&&todayHigh!=null?html`<div class="daily-range">${localized(this.hass,"Today","Ma")} · ${localized(this.hass,"min","min.")} ${format(todayLow)}° · ${localized(this.hass,"max","max.")} ${format(todayHigh)}°</div>`:nothing}</span></div>
      <div class="outlook">
        ${insight(outlook.kind==="dry"?"mdi:weather-partly-cloudy":outlook.kind==="unknown"?"mdi:help-circle-outline":"mdi:weather-rainy",rainTitle,`${localized(this.hass,"Next 12 hours","Következő 12 óra")}${rainWhen?` · ${localized(this.hass,"from","ettől:")} ${rainWhen}`:""}${outlook.peak!=null?` · ${localized(this.hass,"up to","legfeljebb")} ${outlook.peak}%`:""}`,outlook.first?"#3184bf":"var(--luma-muted)")}
      </div>
      <div class="chips">${humidity!=null?chip("mdi:water-percent",`${localized(this.hass,"Humidity","Páratartalom")} ${Math.round(humidity)}%`):nothing}${weatherNumber(a.wind_speed)!=null?chip("mdi:weather-windy",`${localized(this.hass,"Wind","Szél")} ${a.wind_speed} ${a.wind_speed_unit||"km/h"}`):nothing}${weatherNumber(a.apparent_temperature)!=null?chip("mdi:thermometer-lines",`${localized(this.hass,"Feels like","Hőérzet")} ${a.apparent_temperature}°`):nothing}${weatherNumber(a.pressure)!=null?chip("mdi:gauge",`${a.pressure} ${a.pressure_unit||"hPa"}`):nothing}</div>
    </ha-card>`;
  }
}
