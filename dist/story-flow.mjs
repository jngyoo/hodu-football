import {createLearning} from './learning.mjs';
export const STORY_KEY='hodu-story';
export const LEGACY_STORY_KEY='hodu-story-v18';
export const STORY_SCHEMA=1;
const lessons=['stopped_play','first_down','turnover_on_downs'];
const finite=(n,max=36000)=>typeof n==='number'&&Number.isFinite(n)&&n>=0?Math.min(n,max):0;
export function readHandoff(raw){
 try{const data=typeof raw==='string'?JSON.parse(raw):raw;if(!data||(data.schemaVersion!==undefined?data.schemaVersion!==STORY_SCHEMA:data.version!==18)||!['juke','team'].includes(data.stage))return null;
 const clean={schemaVersion:STORY_SCHEMA,stage:data.stage,learning:{seen:Object.fromEntries(lessons.filter(k=>data.learning?.seen?.[k]===true).map(k=>[k,true]))},introSeconds:finite(data.introSeconds)};
 // MI01: the jersey number chosen at Level 1 travels to every later chapter.
 if(['13','23','28'].includes(data.jersey))clean.jersey=data.jersey;
 if(data.stage==='team'&&['finish','tackle','timeout'].includes(data.juke?.outcome))clean.juke={outcome:data.juke.outcome,jukes:Math.floor(finite(data.juke.jukes,3)),bestCombo:Math.floor(finite(data.juke.bestCombo,3)),attempts:Math.max(1,Math.floor(finite(data.juke.attempts,1000))),seconds:finite(data.juke.seconds,45)};
 return clean;}catch{return null;}
}
// The team and dodging pages left the story; they stay as labs (team.html?lab=1, juke.html?lab=1).
// Rookie Training still leaves its lessons and jersey for them in this tab.
export function trainingHandoff(result,introSeconds=0,stage='team'){
 return readHandoff({schemaVersion:STORY_SCHEMA,stage,learning:{seen:result?.learning??{}},introSeconds,jersey:result?.jerseyConfirmed?result.jersey:undefined});
}
// Jersey number for a chapter page: the handoff's choice, or the default 13.
export const heroNumber=handoff=>readHandoff(handoff)?.jersey??'13';
export function storyHandoff(o){
 if(!o.connected||o.phase!=='team_departure')return null;
 return readHandoff({schemaVersion:STORY_SCHEMA,stage:'team',learning:o.learning,introSeconds:o.metrics.totalSeconds});
}
export function jukeHandoff(previous,m,attempts=1){
 if(m.phase!=='result'||!['finish','tackle','timeout'].includes(m.outcome)||m.wall-m.resultAt<.5)return null;
 const from=readHandoff(previous)??{schemaVersion:STORY_SCHEMA,learning:{seen:{}},introSeconds:0};
 return readHandoff({...from,stage:'team',juke:{outcome:m.outcome,jukes:m.jukes,bestCombo:m.bestCombo,attempts,seconds:m.time}});
}
export function readStory(raw){const learning=createLearning(),data=readHandoff(raw);if(data)Object.assign(learning.seen,data.learning.seen);return learning;}
// The small, whitelisted transfer also travels in a URL fragment. It never
// reaches the server and preserves progress if session storage is blocked.
export function handoffURL(raw,search=''){
 const data=readHandoff(raw);if(!data)return './';const params=new URLSearchParams(search),query=params.get('record')==='1'?'&record=1':'';
 return `./team.html?lab=1${query}#story=${encodeURIComponent(JSON.stringify(data))}`;
}
// Start a new visit to the opening, carrying only display and playtest settings.
export function storyStartURL(language, search = '', entry = './') {
 const current = new URLSearchParams(search), settings = new URLSearchParams({lang: language});
 if (current.get('record') === '1') settings.set('record', '1');
 const events = current.get('events');
 if (events === '0' || events === '1') settings.set('events', events);
 return entry + '?' + settings;
}
export function loadHandoff(readStorage,hash=''){
 const fromURL=readHandoff(new URLSearchParams(hash.replace(/^#/, '')).get('story'));if(fromURL)return fromURL;
 try{return readHandoff(readStorage(STORY_KEY))??readHandoff(readStorage(LEGACY_STORY_KEY));}catch{return null;}
}
