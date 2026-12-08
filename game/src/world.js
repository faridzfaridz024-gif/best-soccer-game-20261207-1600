// Senja Cup — match state: players, ball, score, clock and phases.
import { PITCH, GOAL, TEAMS, MATCH_SECONDS, STAMINA } from './config.js';

export function makePlayer(team, role, x, y) {
  return {
    team, role, x, y, vx: 0, vy: 0,
    stamina: STAMINA.max,
    home: { x, y },
    facing: TEAMS[team].attack,
    tackleT: 0,
    kickCooldown: 0,
  };
}

export function formation(teamKey) {
  const dir = TEAMS[teamKey].attack;
  const m = PITCH.margin;
  const cx = PITCH.w / 2;
  const cy = PITCH.h / 2;
  const gx = dir > 0 ? m + 30 : PITCH.w - m - 30;
  const d1 = dir > 0 ? m + 165 : PITCH.w - m - 165;
  const f1 = dir > 0 ? m + 315 : PITCH.w - m - 315;
  return [
    makePlayer(teamKey, 'gk', gx, cy),
    makePlayer(teamKey, 'df', d1, cy - 115),
    makePlayer(teamKey, 'df', d1, cy + 115),
    makePlayer(teamKey, 'fw', f1, cy - 72),
    makePlayer(teamKey, 'fw', f1, cy + 72),
  ];
}

export function createWorld() {
  const players = [...formation('senja'), ...formation('fajar')];
  return {
    time: MATCH_SECONDS,
    phase: 'kickoff', // kickoff | play | goal | fulltime
    phaseT: 0,
    score: { senja: 0, fajar: 0 },
    players,
    ball: { x: PITCH.w / 2, y: PITCH.h / 2, vx: 0, vy: 0, owner: null, lastTouch: 'senja' },
    banner: null,
    crowdJump: 0,
    winner: null,
    shotClock: 0,
  };
}

export function resetKickoff(world, concedingTeam) {
  const fresh = createWorld();
  fresh.score = { ...world.score };
  fresh.time = world.time;
  fresh.phase = 'kickoff';
  fresh.phaseT = 0;
  // The team that conceded kicks off from the centre.
  const kicker = fresh.players.find((p) => p.team === concedingTeam && p.role === 'fw');
  if (kicker) {
    kicker.x = PITCH.w / 2 - 26 * TEAMS[concedingTeam].attack;
    kicker.y = PITCH.h / 2;
    fresh.ball.owner = kicker;
  }
  return fresh;
}

export function goalMouthY() {
  return { top: PITCH.h / 2 - GOAL.mouth / 2, bottom: PITCH.h / 2 + GOAL.mouth / 2 };
}

export function teamOf(player) {
  return TEAMS[player.team];
}
