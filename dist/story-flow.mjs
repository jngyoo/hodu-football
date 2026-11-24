import {createLearning} from './learning.mjs';
export const STORY_KEY='hodu-story-v18';
const lessons=['stopped_play','first_down','turnover_on_downs'];
const finite=(n,max=36000)=>typeof n==='number'&&Number.isFinite(n)&&n>=0?Math.min(n,max):0;
export function readHandoff(raw){
 try{const data=typeof raw==='string'?JSON.parse(raw):raw;if(!data||data.version!==18||!['juke','team'].includes(data.stage))return null;
 const clean={version:18,stage:data.stage,learning:{seen:Object.fromEntries(lessons.filter(k=>data.learning?.seen?.[k]===true).map(k=>[k,true]))},introSeconds:finite(data.introSeconds)};
 if(data.stage==='team'&&['finish','tackle','timeout'].includes(data.juke?.outcome))clean.juke={outcome:data.juke.outcome,jukes:Math.floor(finite(data.juke.jukes,3)),bestCombo:Math.floor(finite(data.juke.bestCombo,3)),attempts:Math.max(1,Math.floor(finite(data.juke.attempts,1000))),seconds:finite(data.juke.seconds,45)};
 return clean;}catch{return null;}
}
export function storyHandoff(o){
 if(!o.connected||o.phase!=='team_departure')return null;
 return readHandoff({version:18,stage:'juke',learning:o.learning,introSeconds:o.metrics.totalSeconds});
}
export function jukeHandoff(previous,m,attempts=1){
 if(m.phase!=='result'||!['finish','tackle','timeout'].includes(m.outcome)||m.wall-m.resultAt<.5)return null;
 const from=readHandoff(previous)??{version:18,learning:{seen:{}},introSeconds:0};
 return readHandoff({...from,stage:'team',juke:{outcome:m.outcome,jukes:m.jukes,bestCombo:m.bestCombo,attempts,seconds:m.time}});
}
export function readStory(raw){const learning=createLearning(),data=readHandoff(raw);if(data)Object.assign(learning.seen,data.learning.seen);return learning;}
// The small, whitelisted transfer also travels in a URL fragment. It never
// reaches the server and preserves progress if session storage is blocked.
export function handoffURL(raw,search=''){
 const data=readHandoff(raw);if(!data)return './';const params=new URLSearchParams(search),query=params.get('record')==='1'?'?record=1':'';
 return `./${data.stage==='juke'?'juke':'team'}.html${query}#story=${encodeURIComponent(JSON.stringify(data))}`;
}
export function loadHandoff(readStorage,hash=''){
 const fromURL=readHandoff(new URLSearchParams(hash.replace(/^#/, '')).get('story'));if(fromURL)return fromURL;
 try{return readHandoff(readStorage());}catch{return null;}
}
