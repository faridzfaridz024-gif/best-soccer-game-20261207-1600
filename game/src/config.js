// Senja Cup — tunable constants: pitch, teams, physics and match rules.
export const PITCH = { w: 960, h: 600, margin: 46 };
export const GOAL = { depth: 16, mouth: 150 };
export const BALL_R = 9;
export const PLAYER_R = 15;
export const MATCH_SECONDS = 120;
export const TEAMS = {
  senja: { name: 'SENJA', short: 'SEN', color: '#ff7a1a', dark: '#b34d00', gk: '#ffd23f', attack: 1 },
  fajar: { name: 'FAJAR', short: 'FAJ', color: '#2b6cff', dark: '#1748b5', gk: '#37e0a0', attack: -1 },
};
export const SPEEDS = { walk: 178, sprint: 268, ai: 168, gk: 152, ball: 1 };
export const STAMINA = { max: 100, drain: 34, regen: 17 };
export const SHOT = { power: 640, min: 250, charge: 420 };
export const PASS = { power: 430 };
export const TACKLE_TIME = 0.35;
export const CROWD = { rows: 2, cols: 46, top: 8, bottom: 8 };
