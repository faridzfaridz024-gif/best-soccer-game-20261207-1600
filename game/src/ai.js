// Senja Cup — simple team AI: chase, support, defend and goalkeeping.
import { PITCH, TEAMS, SPEEDS } from './config.js';

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) { p.vx = 0; p.vy = 0; return; }
  p.vx = (dx / d) * speed;
  p.vy = (dy / d) * speed;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.facing = dx >= 0 ? 1 : -1;
}

function nearestOpponentBallCarrier(world, team) {
  return world.ball.owner && world.ball.owner.team !== team ? world.ball.owner : null;
}

export function stepAi(world, dt, controlled) {
  const ball = world.ball;
  for (const p of world.players) {
    if (p === controlled) continue;
    if (p.kickCooldown > 0) p.kickCooldown -= dt;
    const team = TEAMS[p.team];
    const ownGoalX = team.attack > 0 ? PITCH.margin : PITCH.w - PITCH.margin;
    const oppGoalX = team.attack > 0 ? PITCH.w - PITCH.margin : PITCH.margin;
    const gy = PITCH.h / 2;

    if (p.role === 'gk') {
      // Track the ball's height, stay on the goal line, step out when it is close.
      const tx = ownGoalX + (team.attack > 0 ? 26 : -26);
      const ty = clamp(ball.y, gy - 62, gy + 62);
      const close = Math.abs(ball.x - ownGoalX) < 260;
      moveToward(p, tx, close ? ball.y : ty, SPEEDS.gk, dt);
      continue;
    }

    const hasBall = ball.owner === p;
    const carrier = nearestOpponentBallCarrier(world, p.team);
    if (hasBall) {
      // Dribble toward the opponent goal, drift wide to open a shooting lane.
      const tx = oppGoalX + (team.attack > 0 ? -40 : 40);
      const ty = gy + (p.home.y > gy ? -46 : 46);
      moveToward(p, tx, ty, SPEEDS.ai, dt);
    } else if (carrier) {
      // Two nearest outfielders press the carrier, the rest fall back to shape.
      const mates = world.players.filter((q) => q.team === p.team && q.role !== 'gk' && q !== controlled);
      const sorted = [...mates].sort((a, b) =>
        Math.hypot(a.x - carrier.x, a.y - carrier.y) - Math.hypot(b.x - carrier.x, b.y - carrier.y));
      if (sorted[0] === p || sorted[1] === p) {
        moveToward(p, carrier.x, carrier.y, SPEEDS.ai + 12, dt);
      } else {
        const sx = clamp(p.home.x + (ball.x - PITCH.w / 2) * 0.35, PITCH.margin + 20, PITCH.w - PITCH.margin - 20);
        const sy = clamp(p.home.y + (ball.y - PITCH.h / 2) * 0.3, PITCH.margin + 20, PITCH.h - PITCH.margin - 20);
        moveToward(p, sx, sy, SPEEDS.ai * 0.8, dt);
      }
    } else {
      // Our team has the ball: spread out, push up the pitch.
      const push = team.attack * 60;
      const sx = clamp(p.home.x + push + (ball.x - PITCH.w / 2) * 0.25, PITCH.margin + 20, PITCH.w - PITCH.margin - 20);
      const sy = clamp(p.home.y + (ball.y - PITCH.h / 2) * 0.25, PITCH.margin + 20, PITCH.h - PITCH.margin - 20);
      moveToward(p, sx, sy, SPEEDS.ai * 0.85, dt);
    }
    p.x = clamp(p.x, PITCH.margin + 12, PITCH.w - PITCH.margin - 12);
    p.y = clamp(p.y, PITCH.margin + 12, PITCH.h - PITCH.margin - 12);
  }
}
