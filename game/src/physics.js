// Senja Cup — ball physics: dribble, friction, walls, goals, tackles, shots, passes.
import { PITCH, GOAL, BALL_R, PLAYER_R, SHOT, PASS, TACKLE_TIME } from './config.js';
import { goalMouthY } from './world.js';

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function shootBall(world, player, power) {
  const goalX = player.team === 'senja' ? PITCH.w - PITCH.margin : PITCH.margin;
  const mouth = goalMouthY();
  const spread = (player.y - PITCH.h / 2) * 0.25;
  const ty = clamp(PITCH.h / 2 + spread + (Math.random() - 0.5) * 40, mouth.top + 12, mouth.bottom - 12);
  const dx = goalX - world.ball.x;
  const dy = ty - world.ball.y;
  const d = Math.hypot(dx, dy) || 1;
  const speed = SHOT.min + power * (SHOT.power - SHOT.min);
  world.ball.vx = (dx / d) * speed;
  world.ball.vy = (dy / d) * speed;
  world.ball.owner = null;
  world.ball.lastTouch = player.team;
  player.kickCooldown = 0.45;
}

export function passBall(world, player, tx, ty) {
  const dx = tx - world.ball.x;
  const dy = ty - world.ball.y;
  const d = Math.hypot(dx, dy) || 1;
  world.ball.vx = (dx / d) * PASS.power;
  world.ball.vy = (dy / d) * PASS.power;
  world.ball.owner = null;
  world.ball.lastTouch = player.team;
  player.kickCooldown = 0.3;
}

export function stepPhysics(world, dt, events) {
  const ball = world.ball;
  if (ball.owner) {
    // Dribble: the ball rides at the carrier's feet, slightly ahead.
    const o = ball.owner;
    ball.x = o.x + o.facing * (PLAYER_R + 4);
    ball.y = o.y + Math.sin(world.shotClock * 9) * 2;
    ball.vx = 0;
    ball.vy = 0;
    // Tackle: an opponent glued to the carrier steals after a short press.
    for (const p of world.players) {
      if (p.team === o.team || p === o) continue;
      const d = Math.hypot(p.x - o.x, p.y - o.y);
      if (d < PLAYER_R * 2 + 4) {
        p.tackleT += dt;
        if (p.tackleT >= TACKLE_TIME && o.kickCooldown <= 0) {
          ball.owner = p;
          ball.lastTouch = p.team;
          o.kickCooldown = 0.6;
          p.tackleT = 0;
          events.push({ type: 'tackle', team: p.team });
        }
      } else {
        p.tackleT = 0;
      }
    }
    return;
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const damp = Math.pow(0.35, dt);
  ball.vx *= damp;
  ball.vy *= damp;
  if (Math.hypot(ball.vx, ball.vy) < 6) { ball.vx = 0; ball.vy = 0; }

  const mouth = goalMouthY();
  const inMouth = ball.y > mouth.top && ball.y < mouth.bottom;
  // Left and right lines: a goal when the ball crosses inside the mouth.
  if (ball.x - BALL_R < PITCH.margin) {
    if (inMouth && ball.vx < 0) {
      events.push({ type: 'goal', team: 'fajar' });
      return;
    }
    ball.x = PITCH.margin + BALL_R;
    ball.vx = Math.abs(ball.vx) * 0.6;
  }
  if (ball.x + BALL_R > PITCH.w - PITCH.margin) {
    if (inMouth && ball.vx > 0) {
      events.push({ type: 'goal', team: 'senja' });
      return;
    }
    ball.x = PITCH.w - PITCH.margin - BALL_R;
    ball.vx = -Math.abs(ball.vx) * 0.6;
  }
  if (ball.y - BALL_R < PITCH.margin) {
    ball.y = PITCH.margin + BALL_R;
    ball.vy = Math.abs(ball.vy) * 0.6;
  }
  if (ball.y + BALL_R > PITCH.h - PITCH.margin) {
    ball.y = PITCH.h - PITCH.margin - BALL_R;
    ball.vy = -Math.abs(ball.vy) * 0.6;
  }

  // Pickup: a slow ball near a player is trapped and dribbled.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed < 260) {
    let best = null;
    let bestD = Infinity;
    for (const p of world.players) {
      if (p.kickCooldown > 0) continue;
      const d = Math.hypot(p.x - ball.x, p.y - ball.y);
      if (d < PLAYER_R + BALL_R + 6 && d < bestD) { best = p; bestD = d; }
    }
    if (best) {
      ball.owner = best;
      ball.lastTouch = best.team;
    }
  }
}

export function clampPlayer(p) {
  p.x = clamp(p.x, PITCH.margin + 10, PITCH.w - PITCH.margin - 10);
  p.y = clamp(p.y, PITCH.margin + 10, PITCH.h - PITCH.margin - 10);
}
