import type { Meta, StoryObj } from "@storybook/web-components-vite";
import "../src/index";
import { renderCard } from "../storybook/render-card";
import type { EntityDefinition } from "../storybook/mock-hass";

interface Args { cardType: string; config: Record<string,unknown>; entities: Record<string,EntityDefinition>; width: number }
export default { title: "Patterns/Security", render: (a: Args) => renderCard(a.cardType,a.config,a.entities,a.width), args:{width:390} } satisfies Meta<Args>;
type Story = StoryObj<Args>;
const items = [
  {entity:"binary_sensor.door",name:"Bejárati ajtó",state_map:{on:"Nyitva",off:"Zárva"}},
  {entity:"binary_sensor.garage",name:"Garázskapu",state_map:{on:"Nyitva",off:"Zárva"}},
  {entity:"binary_sensor.hall",name:"Hosszú nevű helyiség érzékelője",state_map:{on:"Mozgás",off:"Nyugalomban"}},
];
const sensors = {cardType:"custom:luma-sensor-grid-card",config:{name:"Nyílászárók és érzékelők",surface:true,collapsible:true,language:"hu",items}};
export const SensorsClear: Story = {args:{...sensors,entities:{"binary_sensor.door":{state:"off"},"binary_sensor.garage":{state:"off"},"binary_sensor.hall":{state:"off"}}}};
export const SensorsAttention: Story = {args:{...sensors,entities:{"binary_sensor.door":{state:"on"},"binary_sensor.garage":{state:"unavailable"},"binary_sensor.hall":{state:"off"}}}};
export const SensorsMissing: Story = {args:{...sensors,entities:{}}};
export const AlarmDisarmed: Story = {args:{cardType:"custom:luma-alarm-card",config:{entity:"alarm_control_panel.home",name:"Otthoni riasztó",language:"hu"},entities:{"alarm_control_panel.home":{state:"disarmed"}}}};
export const AlarmUnavailable: Story = {args:{cardType:"custom:luma-alarm-card",config:{entity:"alarm_control_panel.home",language:"hu"},entities:{"alarm_control_panel.home":{state:"unavailable"}}}};
const event = (type:string,offset:number) => ({id:`${type}-${offset}`,type,timestamp:new Date(Date.now()-offset*1000).toISOString(),snapshot:"",url:`/mock-video/${type}-${offset}`});
export const GroupedEvents: Story = {args:{cardType:"custom:luma-timeline-card",config:{entity:"sensor.events",title:"Bejárat eseményei",language:"hu",group_seconds:30,initial_items:3},entities:{"sensor.events":{state:"7",attributes:{events:[event("smartDetectLine",60),event("motion",63),event("person",64),event("animal",120),event("motion",123),event("ring",240),event("motion",400)]}}}}};
export const EventsUnavailable: Story = {args:{cardType:"custom:luma-timeline-card",config:{entity:"sensor.events",language:"hu"},entities:{"sensor.events":{state:"unavailable",attributes:{events:[event("person",60)]}}}}};

export const LatestEvent: Story = {args:{...GroupedEvents.args,config:{...GroupedEvents.args!.config,title:"Legutóbbi esemény",subtitle:"Koppints a felvételhez",max_items:1,initial_items:1,show_group_details:false,show_count:false,history_path:"/security/front-door"}}};
export const LatestEventUnavailable: Story = {args:{...EventsUnavailable.args,config:{...EventsUnavailable.args!.config,show_group_details:false,show_count:false,history_path:"/security/front-door"}}};

const securityHeroConfig = {name:"Biztonság",chips_inline:true,chips:[{entity:"alarm_control_panel.home",name:"Riasztó",icon:"mdi:shield-outline",state_map:{disarmed:"Kikapcsolva",armed_away:"Élesítve",unavailable:"Nem elérhető"}}],language:"hu",icon:"mdi:shield-home-outline",state_map:{disarmed:"Riasztó kikapcsolva",armed_away:"Riasztó élesítve",triggered:"Riasztás!",unavailable:"A riasztó nem elérhető"},summary_groups:[{items:[{entity:"binary_sensor.door",name:"Bejárati ajtó"},{entity:"binary_sensor.gate",name:"Garázskapu"}],clear_label:"Nyílászárók zárva",active_label:"nyitva"},{items:[{entity:"binary_sensor.room",name:"Dolgozó érzékelője"}],show_active:false}]};
export const SecurityHeroClear: Story = {args:{cardType:"custom:luma-hero-card",width:900,config:securityHeroConfig,entities:{"alarm_control_panel.home":{state:"disarmed"},"binary_sensor.door":{state:"off"},"binary_sensor.gate":{state:"off"},"binary_sensor.room":{state:"off"}}}};
export const SecurityHeroAttention: Story = {args:{...SecurityHeroClear.args,entities:{"alarm_control_panel.home":{state:"armed_away"},"binary_sensor.door":{state:"off"},"binary_sensor.gate":{state:"on"},"binary_sensor.room":{state:"unavailable"}}}};
export const SecurityHeroUnavailable: Story = {args:{...SecurityHeroClear.args,entities:{"alarm_control_panel.home":{state:"unavailable"},"binary_sensor.door":{state:"unknown"}}}};

const monitorSources = [
  {name:"Bejárat",preview_entity:"camera.entry",timeline_entity:"sensor.entry_events",live_card:{type:"picture-entity",entity:"camera.entry",camera_view:"live"}},
  {name:"Garázs",preview_entity:"camera.garage",timeline_entity:"sensor.garage_events",live_card:{type:"picture-entity",entity:"camera.garage",camera_view:"live"}},
  {name:"Hátsó kert",preview_entity:"camera.garden",timeline_entity:"sensor.garden_events",live_card:{type:"picture-entity",entity:"camera.garden",camera_view:"live"}},
];

export const CameraMonitor: Story = {args:{
  cardType:"custom:luma-camera-monitor-card",width:1040,config:{cameras:monitorSources},
  entities:{
    "camera.entry":{state:"streaming"},"camera.garage":{state:"streaming"},"camera.garden":{state:"unavailable"},
    "sensor.entry_events":{state:"2",attributes:{events:[event("person",60),event("motion",230)]}},
    "sensor.garage_events":{state:"2",attributes:{events:[event("vehicle",125),event("motion",420)]}},
    "sensor.garden_events":{state:"unavailable"},
  },
}};
export const CameraMonitorMobile: Story = {args:{...CameraMonitor.args,width:390}};

const securityHeadingArgs = {
  cardType:"custom:luma-security-heading-card",
  config:{alarm_entity:"alarm_control_panel.home",doors:[{entity:"binary_sensor.door",name:"Bejárati ajtó"}],motion:[{entity:"binary_sensor.hall",name:"Folyosó"}]},
};
export const SecurityHeadingClear: Story = {args:{...securityHeadingArgs,entities:{
  "alarm_control_panel.home":{state:"disarmed"},
  "binary_sensor.door":{state:"off"},"binary_sensor.hall":{state:"off"},
}}};
export const SecurityHeadingAttention: Story = {args:{...securityHeadingArgs,entities:{
  "alarm_control_panel.home":{state:"armed_night"},
  "binary_sensor.door":{state:"on"},"binary_sensor.hall":{state:"on"},
}}};
export const SecurityHeadingMissing: Story = {args:{...securityHeadingArgs,entities:{
  "alarm_control_panel.home":{state:"unavailable"},
  "binary_sensor.door":{state:"unavailable"},"binary_sensor.hall":{state:"off"},
}}};

const dashboardDoors = [{entity:"binary_sensor.door",name:"Bejárati ajtó"},{entity:"binary_sensor.garage",name:"Garázskapu"}];
const dashboardMotion = ["Folyosó","Garázs","Nappali","Hálószoba","Gyerekszoba","Dolgozó","Fürdő"]
  .map((name,index) => ({entity:`binary_sensor.room_${index}`,name}));
const dashboardSensors = {doors:dashboardDoors,motion:dashboardMotion};
const calm = Object.fromEntries([...dashboardDoors,...dashboardMotion].map(({entity}) => [entity,{state:"off"}]));
export const SecurityDashboard: Story = {args:{
  cardType:"custom:luma-dashboard-grid-card",width:1040,
  config:{columns:12,tablet_columns:12,mobile_columns:12,gap:14,match_row_height:true,items:[
    {span:12,tablet_span:12,mobile_span:12,card:{type:securityHeadingArgs.cardType,alarm_entity:"alarm_control_panel.home",...dashboardSensors}},
    {span:12,tablet_span:12,mobile_span:12,card:{type:"custom:luma-camera-monitor-card",cameras:monitorSources}},
    {span:6,tablet_span:6,mobile_span:12,card:{type:"custom:luma-alarm-card",entity:"alarm_control_panel.home",name:"Riasztó",display:"security"}},
    {span:6,tablet_span:6,mobile_span:12,card:{type:"custom:luma-security-heading-card",display:"sensors",...dashboardSensors}},
  ]},
  entities:{...CameraMonitor.args!.entities,...calm,"alarm_control_panel.home":{state:"disarmed"}},
}};
export const SecurityDashboardMobile: Story = {args:{...SecurityDashboard.args,width:390}};
export const SecurityDashboardActivity: Story = {args:{...SecurityDashboard.args,entities:{
  ...SecurityDashboard.args!.entities,"binary_sensor.door":{state:"on"},"binary_sensor.room_0":{state:"on"},
}}};
export const SecurityDashboardUnavailable: Story = {args:{...SecurityDashboard.args,entities:{
  ...SecurityDashboard.args!.entities,"binary_sensor.room_0":{state:"unavailable"},
}}};
