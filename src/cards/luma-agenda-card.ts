import {LitElement,css,html,nothing,type PropertyValues} from 'lit';
import {customElement,property,query,state} from 'lit/decorators.js';
import {localized} from '../localize';
import {entityAvailable,finiteMeasurement} from '../presentation';
import {lumaTokens,lumaSurfaceStyles,lumaInteractionStyles} from '../styles';
import type {HomeAssistant,LovelaceCard} from '../types';
import '../components/luma-bottom-sheet';

interface Config {type:string;name?:string;calendar_entities:string[];todo_entity:string;calendar_card:Record<string,unknown>;todo_card:Record<string,unknown>}
type Child=HTMLElement&{hass?:HomeAssistant};
@customElement('luma-agenda-card')
export class LumaAgendaCard extends LitElement implements LovelaceCard {
 @property({attribute:false}) hass?:HomeAssistant;
 @state() private config?:Config;
 @state() private tab:'calendar'|'todo'='calendar';
 @state() private open=false;
 @query('.detail') private detail?:HTMLElement;
 private child?:Child;
 private generation=0;
 private restoreFocus=false;
 static styles=[lumaTokens,lumaSurfaceStyles,lumaInteractionStyles,css`
 :host{display:block;height:100%;min-width:0}.card{box-sizing:border-box;height:100%;padding:18px 20px;display:flex;flex-direction:column;gap:9px}.heading{color:var(--luma-muted);font-size:var(--luma-text-xs);font-weight:750;letter-spacing:.08em;text-transform:uppercase}.tabs{display:flex;gap:6px;border-bottom:1px solid var(--luma-border)}.tab{flex:1;min-width:0;min-height:44px;border:0;border-radius:8px 8px 0 0;background:transparent;color:var(--luma-muted);font:inherit;font-size:11px;cursor:pointer}.tab.active{color:var(--primary-color);border-bottom:2px solid var(--primary-color);font-weight:650}.tab ha-icon{--mdc-icon-size:16px;vertical-align:middle;margin-right:5px}.preview{display:grid;gap:7px;align-content:start;flex:1;min-width:0}.event{display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px;align-items:center;font-size:12px}.date,.empty{color:var(--luma-muted);font-size:11px}.name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.more{align-self:flex-start;min-height:44px;border:0;padding:6px 0;background:transparent;color:var(--primary-color);font:inherit;font-size:11px;font-weight:650;cursor:pointer}.detail{display:grid;gap:12px;min-width:0}.loading{padding:16px;color:var(--luma-muted)}
 `];
 setConfig(c:Config){if(!c?.calendar_entities?.length||!c.todo_entity||!c.calendar_card?.type||!c.todo_card?.type)throw Error('Luma agenda requires calendar_entities, todo_entity and detail cards.');this.config=c;this.child=undefined;++this.generation}
 getCardSize(){return 3}
 protected updated(changed:PropertyValues<this>){if(changed.has('hass')&&this.child)this.child.hass=this.hass;if(changed.has('open' as never)&&this.open)void this.mount()}
 private async mount(){if(!this.config||!this.detail)return;const generation=++this.generation;try{const helpers=await window.loadCardHelpers?.();if(!helpers||generation!==this.generation||!this.open)return;const card=helpers.createCardElement(this.tab==='calendar'?this.config.calendar_card:this.config.todo_card) as Child;card.hass=this.hass;card.style.width='100%';this.child=card;this.detail.replaceChildren(card)}catch{if(generation===this.generation&&this.detail)this.detail.textContent=localized(this.hass,'Unable to load details','A részletek nem tölthetők be')}}
 private openDetails(){this.restoreFocus=true;this.open=true}
 private close(){this.open=false;++this.generation;this.child=undefined}
 render(){if(!this.config||!this.hass)return nothing;const c=this.config,h=this.hass,isTodo=this.tab==='todo',todo=h.states[c.todo_entity],available=entityAvailable(todo),count=available?finiteMeasurement(todo.state):null;
 const calendars=c.calendar_entities.map(id=>h.states[id]);const calendarIncomplete=calendars.some(e=>!entityAvailable(e));const events=calendars.filter(entityAvailable).map(e=>({title:String(e.attributes.message||''),start:String(e.attributes.start_time||'')})).filter(e=>e.title&&e.start).sort((a,b)=>a.start.localeCompare(b.start)).slice(0,2);
 const date=(value:string)=>{const parsed=new Date(value.slice(0,10)+'T12:00:00Z');return Number.isNaN(parsed.getTime())?value:new Intl.DateTimeFormat(h.locale?.language||undefined,{month:'short',day:'numeric',timeZone:'UTC'}).format(parsed)};
 return html`<ha-card class="card"><div class="heading">${c.name||localized(h,'Agenda','Napirend')}</div><div class="tabs" role="tablist" aria-label=${localized(h,'Agenda views','Napirend nézetei')}><button class=${!isTodo?'tab active':'tab'} role="tab" aria-selected=${!isTodo} @click=${()=>this.tab='calendar'}><ha-icon icon="mdi:calendar-month-outline"></ha-icon>${localized(h,'Calendar','Naptár')}</button><button class=${isTodo?'tab active':'tab'} role="tab" aria-selected=${isTodo} @click=${()=>this.tab='todo'}><ha-icon icon="mdi:cart-outline"></ha-icon>${localized(h,'Shopping list','Bevásárlólista')}</button></div><div class="preview">${isTodo?html`<span class="empty">${count===null?localized(h,'List unavailable','A lista nem érhető el'):count===0?localized(h,'No active items','Nincs aktív tétel'):localized(h,`${count} active items`,`${count} aktív tétel`)}</span>`:html`${events.map(event=>html`<div class="event"><span class="date">${date(event.start)}</span><span class="name" title=${event.title}>${event.title}</span></div>`)}${calendarIncomplete?html`<span class="empty">${localized(h,'Some calendar data is unavailable','Egyes naptáradatok nem érhetők el')}</span>`:!events.length?html`<span class="empty">${localized(h,'No upcoming events','Nincs közelgő esemény')}</span>`:nothing}`}</div><button class="more" @click=${()=>this.openDetails()}>${isTodo?localized(h,'Open shopping list','Bevásárlólista megnyitása'):localized(h,'Open calendar','Naptár megnyitása')} →</button></ha-card><luma-bottom-sheet .open=${this.open} .heading=${isTodo?localized(h,'Shopping list','Bevásárlólista'):localized(h,'Calendar','Naptár')} .icon=${isTodo?'mdi:cart-outline':'mdi:calendar-month-outline'} .maxWidth=${720} .closeLabel=${localized(h,'Close','Bezárás')} @sheet-dismiss=${()=>this.close()} @sheet-closed=${()=>{if(this.restoreFocus&&!this.open){this.restoreFocus=false;this.renderRoot.querySelector<HTMLButtonElement>(".more")?.focus({preventScroll:true})}}}><div class="detail"><div class="loading">${localized(h,'Loading…','Betöltés…')}</div></div></luma-bottom-sheet>`
 }
}
