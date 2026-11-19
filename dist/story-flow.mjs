import {createLearning} from './learning.mjs';
export const STORY_KEY='hodu-story-v18';
const lessons=['stopped_play','first_down','turnover_on_downs'];
export function storyHandoff(o){
 if(!o.connected||o.phase!=='team_departure')return null;
 return {version:18,stage:'team',learning:{seen:Object.fromEntries(lessons.filter(k=>o.learning.seen[k]===true).map(k=>[k,true]))},introSeconds:o.metrics.totalSeconds};
}
export function readStory(raw){
 const learning=createLearning();
 try{const data=JSON.parse(raw);if(data.version!==18||data.stage!=='team')return learning;
 for(const k of lessons)if(data.learning?.seen?.[k]===true)learning.seen[k]=true;
 }catch{}return learning;
}
