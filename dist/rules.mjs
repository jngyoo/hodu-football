// Shared possession rules. Direction is -1 toward the far end, +1 toward home.
export const YARD = .4;
export function createPossession({team, direction, spotZ, goalZ, ownGoalZ}) {
  return {team, direction, goalZ, ownGoalZ, spotZ, playStartZ:spotZ,
    targetZ:nextTarget(spotZ, direction, goalZ), chances:4, outcome:null,
    gain:0, points:0, scoringTeam:null, history:[], playEnded:false};
}
function nextTarget(spot, direction, goal) {
  return direction < 0 ? Math.max(goal, spot - 10*YARD) : Math.min(goal, spot + 10*YARD);
}
export function resolvePlay(s, spotZ) {
  if (s.playEnded) return s.outcome;
  const before = {startZ:s.playStartZ, targetZ:s.targetZ, chances:s.chances};
  s.spotZ=spotZ; s.gain=(spotZ-s.playStartZ)*s.direction/YARD; s.playEnded=true;
  if ((spotZ-s.goalZ)*s.direction >= -1e-6) {
    s.outcome='touchdown'; s.points=6; s.scoringTeam=s.team;
  } else if ((spotZ-s.ownGoalZ)*s.direction <= 0) {
    s.outcome='safety'; s.points=2; s.scoringTeam=s.team==='hodu'?'opponent':'hodu';
  } else if ((spotZ-s.targetZ)*s.direction >= -1e-6) {
    s.outcome='first_down'; s.chances=4;
  } else {
    s.chances--; s.outcome=s.chances===0?'turnover':'continue';
  }
  s.history.push({...before, spotZ, gain:s.gain, outcome:s.outcome});
  return s.outcome;
}
export function renewTarget(s) {
  if(s.outcome==='first_down')s.targetZ=nextTarget(s.spotZ,s.direction,s.goalZ);
  return s.targetZ;
}
export function resumePossession(s) {
  if(!s.playEnded || !['continue','first_down'].includes(s.outcome))return false;
  renewTarget(s);s.playStartZ=s.spotZ;s.outcome=null;s.playEnded=false;return true;
}

// A turnover on downs starts the other team's series at the dead-ball spot.
export function possessionAfterTurnover(s) {
  if (!s.playEnded || s.outcome !== 'turnover') return null;
  return createPossession({
    team: s.team === 'hodu' ? 'opponent' : 'hodu', direction: -s.direction,
    spotZ: s.spotZ, goalZ: s.ownGoalZ, ownGoalZ: s.goalZ,
  });
}
