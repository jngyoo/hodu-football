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
// Where the ball is placed after a play: a whole yard from where the play began, as a broadcast
// counts it. So the gain and the yards left always add up. Rounding never turns a play that came
// up short into a first down, a first down into a miss, or either into a score.
export function wholeYardSpot(s, z) {
  const yards = to => (to - s.playStartZ) * s.direction / YARD;
  const gain = yards(z), goal = yards(s.goalZ), own = yards(s.ownGoalZ), target = yards(s.targetZ), up = n => Math.ceil(n - 1e-6);
  if (gain >= goal - 1e-6 || gain <= own + 1e-6) return z;
  const reached = gain >= target - 1e-6;
  const low = reached ? up(target) : Math.floor(own + 1e-6) + 1, high = (reached ? up(goal) : up(target)) - 1;
  if (low > high) return z;
  const n = Math.max(low, Math.min(high, Math.round(gain)));
  return Math.abs(n - target) < 1e-6 ? s.targetZ : Math.round((s.playStartZ + s.direction * n * YARD) * 1e6) / 1e6;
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
