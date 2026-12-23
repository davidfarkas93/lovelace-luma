import type { Meta, StoryObj } from "@storybook/web-components-vite";
import "../src/index";
import { renderCard } from "../storybook/render-card";
import type { AttentionPolicy } from "../src/attention";
import type { EntityDefinition } from "../storybook/mock-hass";

const policy:AttentionPolicy={version:1,revision:"Demo policy",acknowledgements_entity:"input_text.ack",rules:[
  {id:"host-alerts",entity_pattern:"sensor.*_alerts",platform:"komodo",state_not:["","0","none","unknown","unavailable"],message:"{count} host alert",aggregate:true,scope:"homelab"},
  {id:"rack",entity:"sensor.rack_temperature",above:42,message:"Rack temperature high",scope:"homelab"},
  {id:"cooling",entity:"binary_sensor.fan_failure",state:"on",for_minutes:5,message:"Cooling fault",tone:"error",dismissible:false,scope:"homelab"},
  {id:"certificate-warning",entity_pattern:"sensor.*_certificate_days",below:21,message:"Certificate expires soon",scope:"homelab"},
  {id:"certificate-critical",entity_pattern:"sensor.*_certificate_days",below:7,message:"Certificate expires critically soon",tone:"error",scope:"homelab"},
],problems:{enabled:true},updates:{enabled:true,groups:[{id:"firmware",name:"Firmware updates",platforms:["shelly","esphome"]},{id:"software",name:"Software updates",platforms:["hacs","komodo"]}]},ignored:{"update.retired":"Retired duplicate"}};
window.lumaAttentionPolicies={...window.lumaAttentionPolicies,demo:policy};
window.lumaAttentionPolicies["demo-notifications"]={version:1,revision:"Native notification demo",rules:[],adapters:{notifications:true}};
window.lumaAttentionPolicies["demo-host-alerts"]={...policy,rules:[{...policy.rules[0],message:"{name}: {value}",aggregate:false,state_labels:{ServerDisk:"Disk space is running low"},context:[
 {label:"Filesystem",value:"Docker image (/var/lib/docker)",states:["ServerDisk"]},
 {label:"Disk usage",entity_pattern:"sensor.*_disk_usage",states:["ServerDisk"],decimals:1},
 {label:"Free space",entity_pattern:"sensor.*_disk_free",states:["ServerDisk"]},
 {label:"Capacity",entity_pattern:"sensor.*_disk_total",states:["ServerDisk"]},
]}]};
window.dispatchEvent(new Event("luma-attention-policy-changed"));
const entities:Record<string,EntityDefinition>={
 "input_text.ack":{state:"",attributes:{max:255}},
 "sensor.host_alerts":{state:"ServerMem",platform:"komodo"},
 "sensor.rack_temperature":{state:44,attributes:{unit_of_measurement:"°C"}},
 "sensor.backup_certificate_days":{state:"unknown",attributes:{friendly_name:"Backup certificate"}},
 "sensor.photos_certificate_days":{state:"unknown",attributes:{friendly_name:"Photos certificate"}},
 "binary_sensor.fan_failure":{state:"off",attributes:{device_class:"problem"}},
 "binary_sensor.boiler_fault":{state:"on",attributes:{device_class:"problem",friendly_name:"Boiler fault"}},
 "update.new_shelly":{state:"on",platform:"shelly",attributes:{installed_version:"1.0",latest_version:"1.1",friendly_name:"New Shelly firmware"}},
 "update.new_vendor":{state:"on",platform:"future_vendor",attributes:{latest_version:"2.0",friendly_name:"New vendor firmware"}},
 "update.esphome":{state:"unavailable",platform:"esphome",attributes:{friendly_name:"BLE proxy"}},
 "update.retired":{state:"unavailable",attributes:{restored:true}},
};
interface Args{config:Record<string,unknown>;entities:Record<string,EntityDefinition>;width:number}
const meta:Meta<Args>={title:"Attention/Shared policy",args:{config:{policy:"demo",mode:"diagnostics"},entities,width:1050},render:args=>renderCard("custom:luma-attention-card",args.config,args.entities,args.width),parameters:{controls:{disable:true}}};
export default meta;
type Story=StoryObj<Args>;
export const Coverage:Story={};
export const Mobile:Story={args:{width:358}};
export const Updates:Story={args:{config:{policy:"demo",mode:"updates"}}};
const homelabUpdates: AttentionPolicy = {
  version: 1,
  revision: "Homelab preview",
  rules: [],
  updates: {
    enabled: true,
    groups: [
      { id: "firmware", name: "Firmware", platforms: ["esphome"] },
      { id: "software", name: "Szoftver", platforms: ["hacs", "komodo"] },
    ],
  },
};
window.lumaAttentionPolicies["demo-homelab-updates"] = homelabUpdates;
const updateFixture = (friendly_name: string, platform = "komodo", state = "on"): EntityDefinition => ({
  state, platform, attributes: { friendly_name, installed_version: "2.14.0", latest_version: "2.15.1", supported_features: 1 },
});
const busyUpdates: Record<string, EntityDefinition> = {
  "update.backup": updateFixture("Átjáró a biztonsági mentésekhez és a távoli tárolóhoz", "esphome"),
  "update.gateway": updateFixture("Adatgyűjtő átjáró", "esphome"),
  "update.media_indexer": { state: "on", platform: "komodo", attributes: {
    friendly_name: "Médiaindexelő", installed_version: "4.6.1", latest_version: "4.7.0", in_progress: 42, supported_features: 1,
  } },
  "update.history": updateFixture("Naplózási szolgáltatás", "komodo", "unavailable"),
  "update.media": updateFixture("Médiakiszolgáló", "komodo", "unavailable"),
  "update.metrics": updateFixture("Mérési adatok tárolója", "komodo", "unavailable"),
  ...Object.fromEntries(Array.from({ length: 60 }, (_, index) =>
    [`update.worker_${index}`, updateFixture(`Háttérszolgáltatás ${index + 1}`)])),
};
const homelabConfig = { policy: "demo-homelab-updates", mode: "updates" };
const homelabStory = (args: Args, type = "custom:luma-attention-card") => html`
    <style>
      .homelab-updates-preview {
        color-scheme:dark; color:#e7edf4; --primary-text-color:#e7edf4; --secondary-text-color:#a6b5c5;
        --primary-background-color:#0d141d; --ha-card-background:#162431; --card-background-color:#162431;
        --primary-color:#5bb7ff; --info-color:#81c7ff; --success-color:#72c6a9; --warning-color:#e7ba6c;
        --error-color:#f19496; background:var(--primary-background-color); box-sizing:border-box;
        min-height:100vh; display:grid; justify-items:center; align-content:start; padding:24px 16px;
      }
      .homelab-updates-preview luma-story-host { width:min(100%,var(--preview-width,1050px)); }
      .homelab-updates-preview luma-story-host::part(stage) { padding:0; border:0; box-shadow:none; }
    </style>
    <div class="homelab-updates-preview">${renderCard(type, args.config, args.entities, args.width)}</div>`;
export const HomelabUpdates: Story = {
  args: { config: homelabConfig, entities: busyUpdates },
  globals: { locale: "hu" },
  parameters: { layout: "fullscreen" },
  render: args => homelabStory(args),
};
export const HomelabUpdatesMobile: Story = {
  ...HomelabUpdates,
  args: { ...HomelabUpdates.args, width: 358 },
};
export const UpdatesMissingData: Story = {
  ...HomelabUpdates,
  args: { config: homelabConfig, entities: { "update.history": busyUpdates["update.history"] } },
};
const monitoringPolicyName = "demo-homelab-monitoring";
const monitoringRules: AttentionPolicy["rules"] = [
  {id:"cooling", entity:"binary_sensor.demo_cooling", state:"on", tone:"error", dismissible:false, message:"Az egyik rackventilátor fordulatszáma a határérték alá esett."},
  {id:"backup", entity:"binary_sensor.demo_backup", state:"on", message:"A tegnap esti mentés hibával zárult."},
  {id:"sync", entity:"binary_sensor.demo_sync", state:"on", message:"A távoli tároló szinkronizálása szünetel."},
  {id:"index", entity:"binary_sensor.demo_index", state:"on", message:"A médiafájlok indexelése elmaradt."},
  {id:"certificates", entity_pattern:"sensor.*_validity", below:14, message:"Hamarosan lejár a tanúsítvány."},
];
window.lumaAttentionPolicies[monitoringPolicyName] = {
  ...homelabUpdates,
  rules: monitoringRules.map(rule => ({...rule, scope:"homelab"})),
  ignored: { "sensor.retired_validity": "Kivezetett próbakörnyezet" },
};
const monitoringEntities: Record<string, EntityDefinition> = {
  "binary_sensor.demo_cooling": { state:"on", attributes:{ friendly_name:"Rack hűtés" } },
  "binary_sensor.demo_backup": { state:"on", attributes:{ friendly_name:"Éjszakai mentés" } },
  "binary_sensor.demo_sync": { state:"on", attributes:{ friendly_name:"Távoli tároló szinkronizálása" } },
  "binary_sensor.demo_index": { state:"on", attributes:{ friendly_name:"Médiatár indexelése" } },
  "sensor.archive_validity": { state:"unavailable", attributes:{ friendly_name:"Archívum tanúsítványa" } },
  "sensor.retired_validity": { state:90, attributes:{ friendly_name:"Korábbi próbakörnyezet" } },
  "sensor.demo_disk_usage": { state:42, attributes:{ unit_of_measurement:"%" } },
  "sensor.demo_load": { state:18, attributes:{ unit_of_measurement:"%" } },
  "sensor.demo_ups": { state:98, attributes:{ unit_of_measurement:"%" } },
  "sensor.demo_intake": { state:19.1 },
  "sensor.demo_exhaust": { state:31.3 },
  "sensor.demo_delta": { state:12.2 },
  "sensor.demo_fan": { state:468 },
  "sensor.demo_fan_2": { state:372 },
  "sensor.demo_pwm": { state:24 },
  "update.backup": busyUpdates["update.backup"],
  "update.gateway": busyUpdates["update.gateway"],
  "update.history": busyUpdates["update.history"],
  "update.media": busyUpdates["update.media"],
  "update.metrics": busyUpdates["update.metrics"],
  ...Object.fromEntries(Array.from({ length: 60 }, (_, index) => [
    `sensor.demo_${index}_validity`, { state:90, attributes:{friendly_name:`Tesztforrás ${index + 1}`} },
  ])),
};
const monitoringConfig = { policy:monitoringPolicyName, scope:"homelab", mode:"monitoring", title:"Rendszerjelzések" };
const overviewGrid = {
  columns:12, tablet_columns:12, mobile_columns:12, gap:12,
  items: [
    { span:12, mobile_span:12, card:{ type:"custom:luma-heading-card", display:"page", heading:"Homelab" } },
    { span:12, mobile_span:12, card:{ type:"custom:luma-heading-card", heading:"Rendszerállapot", icon:"mdi:shield-check-outline" } },
    ...[["sensor.demo_disk_usage","Cache tárhely","mdi:database-outline"],["sensor.demo_load","Terhelés","mdi:server"],["sensor.demo_ups","Szünetmentes táp","mdi:battery-high"]].map(([entity,name,icon]) =>
      ({span:4, mobile_span:4, card:{type:"custom:luma-metric-card",display:"compact",entity,name,icon}})),
    { span:12, mobile_span:12, card:{ type:"custom:luma-attention-card", ...monitoringConfig } },
  ],
};
export const HomelabMonitoring: Story = {
  ...HomelabUpdates,
  args: { config:overviewGrid, entities:monitoringEntities },
  render: args => homelabStory(args, "custom:luma-dashboard-grid-card"),
};
export const HomelabMonitoringMobile: Story = {
  ...HomelabMonitoring,
  args: { ...HomelabMonitoring.args, width:358 },
};
export const HomelabOperations: Story = {
  ...HomelabMonitoring,
  args: { entities:monitoringEntities, config:{...overviewGrid, items:[
    {span:12, mobile_span:12, card:{type:"custom:luma-heading-card",display:"page",heading:"Üzemeltetés"}},
    {span:12, mobile_span:12, card:{type:"custom:luma-attention-card",policy:monitoringPolicyName,mode:"updates"}},
    {span:12, mobile_span:12, card:{type:"custom:luma-rack-cooling-card",intake_entity:"sensor.demo_intake",exhaust_entity:"sensor.demo_exhaust",
      delta_entity:"sensor.demo_delta",rpm_entity:"sensor.demo_fan",rpm_2_entity:"sensor.demo_fan_2",pwm_entity:"sensor.demo_pwm"}},
  ]}},
};
export const HomelabCoverageLink: Story = {
  ...HomelabUpdates,
  args:{entities:monitoringEntities,config:{
    hash:"#attention-coverage", name:"Jelzések és források", icon:"mdi:bell-cog-outline", max_width:760,
    cards:[{type:"custom:luma-attention-card", policy:monitoringPolicyName, mode:"monitoring", embedded:true}],
  }},
  render:args=>homelabStory(args, "custom:luma-popup-card"),
};
export const Incidents:Story={args:{config:{policy:"demo",mode:"incidents"}}};
export const MissingPolicy:Story={args:{config:{policy:"not-registered",mode:"diagnostics"}}};
export const NativeNotification:Story={args:{config:{policy:"demo-notifications",mode:"incidents"},entities:{},width:620}};
export const HostAlert:Story={args:{config:{policy:"demo-host-alerts",mode:"incidents"},entities:{
 "sensor.host_alerts":{state:"ServerDisk",platform:"komodo",device:"Tower",attributes:{friendly_name:"Tower"}},
 "sensor.host_disk_usage":{state:83.9,device:"Tower",attributes:{unit_of_measurement:"%"}},
 "sensor.host_disk_free":{state:4.83,device:"Tower",attributes:{unit_of_measurement:"GB"}},
 "sensor.host_disk_total":{state:30,device:"Tower",attributes:{unit_of_measurement:"GB"}},
},width:620}};
export const Embedded:Story={args:{config:{policy:"demo",mode:"diagnostics",embedded:true},width:620}};
export const LongLabels:Story={args:{width:358,entities:{...entities,
 "sensor.host_alerts":{...entities["sensor.host_alerts"],attributes:{friendly_name:"Hálózati tároló és háttérszolgáltatások riasztásai"}},
 "sensor.backup_certificate_days":{...entities["sensor.backup_certificate_days"],attributes:{friendly_name:"Biztonsági mentések tanúsítványának hátralévő érvényessége"}},
}}};
export const Clear:Story={args:{config:{policy:"demo",mode:"updates"},entities:Object.fromEntries(Object.entries(entities).map(([id,value])=>[id,id.startsWith("update.")?{...value,state:"off",attributes:{...value.attributes,restored:false}}:value]))}};
export const DataGapsOnly:Story={args:{entities:{...entities,
 "sensor.host_alerts":{...entities["sensor.host_alerts"],state:""},
 "sensor.rack_temperature":{...entities["sensor.rack_temperature"],state:20},
 "binary_sensor.boiler_fault":{...entities["binary_sensor.boiler_fault"],state:"off"},
 "update.new_shelly":{...entities["update.new_shelly"],state:"off"},
 "update.new_vendor":{...entities["update.new_vendor"],state:"off"},
}}};
export const HomeSummary:Story={render:()=>renderCard("custom:luma-home-hero-card",{weather_entity:"weather.demo",attention_policy:"demo",acknowledgements_entity:"input_text.ack"},{...entities,"weather.demo":{state:"sunny",attributes:{temperature:21,temperature_unit:"°C"}}},1050)};
export const HomeNativeNotification:Story={render:()=>renderCard("custom:luma-home-hero-card",{weather_entity:"weather.demo",attention_policy:"demo-notifications"},{"weather.demo":{state:"sunny",attributes:{temperature:21,temperature_unit:"°C"}}},620)};
export const HomelabSummary:Story={render:()=>renderCard("custom:luma-homelab-hero-card",{attention_policy:"demo",attention_scope:"homelab"},entities,1050)};

// Replays the audit's failure modes with generic, non-operational entities.
import { html } from "lit";
import { ref } from "lit/directives/ref.js";
import { createMockHass } from "../storybook/mock-hass";
import type { LovelaceCard } from "../src/types";
window.lumaAttentionPolicies["demo-review"]={version:1,revision:"Notification review",acknowledgements_entity:"input_text.ack",ignore_labels:["monitoring_ignore"],rules:[
 {id:"plants",entity:"input_boolean.plants_due",state:"on",message:"Check indoor plants",category:"household",notification_ids:["plants-due"],completion:{label:"Watered",confirmation:"Record watering now and clear the reminder channels?",action:{action:"perform-action",perform_action:"input_button.press",target:{entity_id:"input_button.plants_watered"}}}},
 {id:"certificate",entity:"sensor.ignored_certificate",below:7,message:"Certificate expires soon"},
],updates:{enabled:true,groups:[{id:"applications",name:"Application updates",platforms:["marketplace"]},{id:"host",name:"Host updates",platforms:["virtualization"]}]},adapters:{notifications:true,repairs:true,integrations:true}};
const reviewEntities:Record<string,EntityDefinition>={
 "input_text.ack":{state:"",attributes:{max:255}},
 "input_boolean.plants_due":{state:"on",attributes:{friendly_name:"Indoor plants"}},
 "input_button.plants_watered":{state:"unknown"},
 "sensor.ignored_certificate":{state:"unknown",labels:["monitoring_ignore"]},
 "weather.demo":{state:"sunny",attributes:{temperature:21,temperature_unit:"°C"}},
 "update.weather":{state:"on",platform:"marketplace",attributes:{friendly_name:"Weather integration",installed_version:"1.4.1",latest_version:"2.0.0",supported_features:23}},
 "update.camera":{state:"on",platform:"marketplace",attributes:{friendly_name:"Camera card",installed_version:"8.1.0",latest_version:"8.2.0",supported_features:23}},
 "update.host":{state:"on",platform:"virtualization",attributes:{friendly_name:"Virtualization host",supported_features:16,installed_version:"9.2.26",latest_version:"9.2.26-p0-d3",release_summary:"3 system packages available: 0 virtualization packages and 3 other packages. Review packages on the host."}},
};
const reviewScenario=(options:{hero?:boolean;registry?:"loading"|"error";repairs?:"loading"|"error";task?:boolean}={})=>{
 const calls:unknown[]=[];
 const hass=createMockHass({...reviewEntities,"input_boolean.plants_due":{...reviewEntities["input_boolean.plants_due"],state:options.task?"on":"off"}},call=>calls.push(call));
 const original=hass.callWS!;
 hass.callWS=async(message)=>{
   if(message.type==="config/entity_registry/list" && options.registry){if(options.registry==="error")throw Error("Denied");return await new Promise(()=>{});}
   if(message.type==="repairs/list_issues"){
     if(options.repairs==="error")throw Error("Denied");if(options.repairs==="loading")return await new Promise(()=>{});
     return {issues:[{domain:"storage",issue_id:"stats-stalled",translation_key:"stats_stalled",translation_placeholders:{server:"Storage server"}}]} as never;
   }
   if(message.type==="frontend/get_translations")return {resources:{"component.storage.issues.stats_stalled.title":"Container statistics stopped on {server}","component.storage.issues.stats_stalled.description":"No CPU or memory statistics have arrived for five minutes. Container operation is not affected. Check the statistics service."}} as never;
   if(message.type==="persistent_notification/get")return (options.task ? [{notification_id:"plants-due",title:"Indoor plants need checking",message:"The season and indoor temperature suggest checking soil moisture. Water only if needed."}] : []) as never;
   return original(message);
 };
 if(options.registry)hass.entities={};
 return html`<div style="width:1050px;max-width:calc(100vw - 48px)">${options.hero ? html`<luma-home-hero-card .hass=${hass} ${ref(node=>{const card=node as HTMLElement & LovelaceCard;if(card)card.setConfig({type:"custom:luma-home-hero-card",weather_entity:"weather.demo",attention_policy:"demo-review"});})}></luma-home-hero-card>` : html`<luma-attention-card .hass=${hass} .open=${true} ${ref(node=>{const card=node as HTMLElement & LovelaceCard;if(card)card.setConfig({type:"custom:luma-attention-card",policy:"demo-review",mode:"diagnostics",panel:true,title:"Notifications"});})}></luma-attention-card>`}</div>`;
};
export const ReviewFlow:Story={render:()=>reviewScenario({hero:true})};
export const HouseholdTask:Story={render:()=>reviewScenario({task:true})};
export const RegistryLoading:Story={render:()=>reviewScenario({registry:"loading"})};
export const RegistryFailed:Story={render:()=>reviewScenario({registry:"error"})};
export const RepairsLoading:Story={render:()=>reviewScenario({repairs:"loading"})};
export const RepairsFailed:Story={render:()=>reviewScenario({repairs:"error"})};

import { attentionSnapshot, type AttentionEntry } from "../src/attention";
import { refreshAttentionBackend } from "../src/attention-runtime";
const backendScenario=(failed=false,handling?:{failure?:boolean;conflict?:boolean;readonly?:boolean;lostResponse?:boolean;snoozedOnly?:boolean;readHistory?:boolean})=>{
 const backendPolicy=window.lumaAttentionPolicies!["demo-review"];
 window.lumaAttentionPolicies!["demo-backend"]={version:1,revision:"Backend binding",rules:[],backend:{policy_id:"demo"},acknowledgements_entity:"input_text.ack"};
 const hass=createMockHass({...reviewEntities,...(handling?.snoozedOnly?{"alarm_control_panel.demo":{state:"disarmed"},"light.demo":{state:"on"}}:{})});
 const original=hass.callWS!;
 const metadata:Record<string,NonNullable<AttentionEntry['handling']>>={},history:Record<string,Array<Record<string,unknown>>>={};
 const calls:unknown[]=[],committed=new Set<string>();let sequence=1,lost=false,cleared=false;
 Object.assign(window,{lumaHandlingCalls:calls});
 Object.assign(window,{lumaHandlingClear:async()=>{cleared=true;await refreshAttentionBackend(hass,'demo-backend',true);}});
 hass.callWS=async(command)=>{
  if(command.type==='home_insights/record_handling'){
   calls.push(command);
   const request=command as unknown as {request_id:string;operation:string;targets:Array<{episode_id:string;expected_revision:number}>;note?:string;until?:number};
   if(handling?.failure)throw Error('Storage unavailable');
   if(handling?.conflict)throw Error('Revision changed');
   if(!committed.has(request.request_id)){
    for(const target of request.targets){
     const state=metadata[target.episode_id]||{revision:0,snooze_override:false};
     if(state.revision!==target.expected_revision)throw Error('Revision changed');
     const updated={...state,revision:state.revision+1};
     if(request.operation==='seen'){updated.seen_at=Date.now()/1000;updated.seen_by='Household member';}
     if(request.operation==='claimed_fixed')updated.claimed_fixed_at=Date.now()/1000;
     if(['snooze','unsnooze'].includes(request.operation)){updated.snooze_override=true;updated.snoozed_until=request.until||null;}
     metadata[target.episode_id]=updated;
     (history[target.episode_id]||=[]).unshift({seq:++sequence,observed:Date.now()/1000,type:'attention_handling_recorded',operation:request.operation,actor_name:'Household member',note:request.note||'',until:request.until});
    }
    committed.add(request.request_id);
    if(handling?.lostResponse&&!lost){lost=true;throw Error('Response lost after commit');}
   }
   return {ok:true} as never;
  }
  if(command.type==='home_insights/episode'){
   const id=String(command.episode_id);return {episode_id:id,events:history[id]||[{seq:1,observed:Date.now()/1000-300,type:'attention_first_observed'}],has_more:false} as never;
  }
  if(command.type==='home_insights/attention'){
   if(failed)throw Error('Observer unavailable');
   const external={registry:hass.entities||{},notifications:[{notification_id:'plants-due',title:'Indoor plants',message:'Watering is due'}],readiness:{registry:'ready' as const,notifications:'ready' as const,repairs:'ready' as const,integrations:'ready' as const},repairs:{issues:[]},integrations:[]};
   const rows=attentionSnapshot(hass,backendPolicy,external,Date.now()).filter(row=>(!cleared||row.kind!=='update')&&(!handling?.snoozedOnly||row.source==='update.weather')).map(row=>{
    if(!handling||!['active','installing','event'].includes(row.status))return row;
    const episode=`episode:${row.id}`,state=metadata[episode]||(handling?.snoozedOnly?{revision:1,snooze_override:true,snoozed_until:Date.now()/1000+86400}:{revision:0,snooze_override:false});metadata[episode]=state;
    if(handling?.readHistory&&!state.seen_at){state.seen_at=Date.now()/1000-120;state.seen_by='Household member';state.revision=1;history[episode]=[{seq:1,observed:state.seen_at,type:'attention_handling_recorded',operation:'seen',actor_name:'Household member'}];}
    return {...row,episodeId:episode,canHandle:!handling.readonly,handling:state};
   });
   return {schema_version:1,policy_id:'demo',policy_hash:'storybook',policy_revision:backendPolicy.revision,generated_at:Date.now(),policy:backendPolicy,rows} as never;
  }
  return original(command);
 };
 return html`<div style="width:1050px;max-width:calc(100vw - 48px)"><luma-home-hero-card .hass=${hass} ${ref(node=>{const card=node as HTMLElement & LovelaceCard;if(card)card.setConfig({type:'custom:luma-home-hero-card',weather_entity:'weather.demo',attention_policy:'demo-backend',...(handling?.snoozedOnly?{alarm_entity:'alarm_control_panel.demo'}:{})})})}></luma-home-hero-card></div>`;
};
export const BackendObserver:Story={render:()=>backendScenario()};
export const BackendUnavailable:Story={render:()=>backendScenario(true)};
export const BackendHandling:Story={render:()=>backendScenario(false,{})};
export const HandlingFailure:Story={render:()=>backendScenario(false,{failure:true})};
export const HandlingConflict:Story={render:()=>backendScenario(false,{conflict:true})};
export const HandlingReadonly:Story={render:()=>backendScenario(false,{readonly:true})};
export const HandlingLostResponse:Story={render:()=>backendScenario(false,{lostResponse:true})};

export const SnoozedOnly:Story={render:()=>backendScenario(false,{snoozedOnly:true})};

export const HandlingReadHistory:Story={render:()=>backendScenario(false,{readHistory:true})};
