import type { Meta, StoryObj } from '@storybook/web-components-vite';
import '../src/index';
import { renderCard } from '../storybook/render-card';

const meta:Meta={title:'Design review/Dashboard overview'};
export default meta;
type Story=StoryObj;
const states={
 'weather.home':{state:'cloudy',attributes:{temperature:12,temperature_unit:'°C'}},
 'sensor.temperature':{state:21.5,attributes:{unit_of_measurement:'°C'}},
 'sensor.humidity':{state:48,attributes:{unit_of_measurement:'%'}},
 'sensor.solar':{state:4.8,attributes:{unit_of_measurement:'kWh'}},
 'sensor.forecast':{state:6,attributes:{unit_of_measurement:'kWh'}},
 'light.living_room':{state:'on'},
 'cover.blind':{state:'closed'},
 'cover.garage':{state:'closed'},
 'sensor.mower':{state:'Docked'},
 'sensor.irrigation':{state:'Idle'},
 'vacuum.robot':{state:'docked'},
 'sensor.robot_battery':{state:100,attributes:{unit_of_measurement:'%'}},
 'calendar.family':{state:'off',attributes:{message:'Family gathering',start_time:'2026-12-03 10:00:00'}},
 'todo.shopping':{state:3},
};
export const Overview:Story={render:()=>renderCard('custom:luma-dashboard-grid-card',{
 columns:4,tablet_columns:2,mobile_columns:1,items:[
  {span:4,tablet_span:2,card:{type:'custom:luma-home-heading-card',weather_entity:'weather.home',name:'Alex'}},
  {span:2,tablet_span:2,card:{type:'custom:luma-home-hero-card',weather_entity:'weather.home',display:'summary'}},
  {card:{type:'custom:luma-comfort-card',display:'dashboard',temperature_entity:'sensor.temperature',humidity_entity:'sensor.humidity'}},
  {card:{type:'custom:luma-gate-group-card',name:'Access',gates:[{entity:'cover.garage',name:'Garage',kind:'cover'}]}},
  {span:4,tablet_span:2,card:{type:'custom:luma-room-strip-card',name:'Rooms',rooms:[{name:'Living room',icon:'mdi:sofa',temperature_entity:'sensor.temperature',humidity_entity:'sensor.humidity',light_entity:'light.living_room',cover_entity:'cover.blind'}]}},
  {card:{type:'custom:luma-metric-group-card',name:'Garden and cleaning',items:[{entity:'sensor.mower',name:'Mower',icon:'mdi:robot-mower'},{entity:'sensor.irrigation',name:'Irrigation',icon:'mdi:sprinkler'},{entity:'vacuum.robot',name:'Robot vacuum',icon:'mdi:robot-vacuum',secondary_entity:'sensor.robot_battery',secondary_prefix:'Battery: ',secondary_suffix:'%'}]}},
  {card:{type:'custom:luma-metric-card',name:'Solar today',display:'dashboard',entity:'sensor.solar',secondary_entity:'sensor.forecast',secondary_prefix:'Forecast: ',comparison_visual:true,icon:'mdi:solar-panel'}},
  {card:{type:'custom:luma-agenda-card',calendar_entities:['calendar.family'],todo_entity:'todo.shopping',calendar_card:{type:'entities',entities:['calendar.family']},todo_card:{type:'entities',entities:['todo.shopping']}}},
 ]},states,1200)};
