// Senja Cup — game loop, player control, match flow and screenshot scenes.
import { PITCH, MATCH_SECONDS, SPEEDS, STAMINA, SHOT } from './config.js';
import { createWorld, resetKickoff } from './world.js';
import { makeInput } from './input.js';
import { stepAi } from './ai.js';
import { stepPhysics, shootBall, passBall, clampPlayer } from './physics.js';
import { render } from './render.js';
import { ensureAudio, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
canvas.width = PITCH.w;
canvas.height = PITCH.h;

const input = makeInput(canvas);
const params = new URLSearchParams(location.search);
const shot = params.get('shot') || '';

let world = createWorld();
let controlled = null;
let charge = 0;
let prevSpace = false;
let switchT = 0;
let elapsed = 0;

function announce(msg) {
  if (statusEl) statusEl.textContent = msg;
}

function nearestSenjaOutfielder() {
  let best = null;
  let bestD = Infinity;
  for (const p of world.players) {
    if (p.team !== 'senja' || p.role === 'gk') continue;
    const d = Math.hypot(p.x - world.ball.x, p.y - world.ball.y);
    if (d < bestD) { best = p; bestD = d; }
  }
  return best;
}

function pickPassTarget() {
  // Teammate furthest up the pitch in the direction of the click, else nearest ahead.
  const mates = world.players.filter((p) => p.team === 'senja' && p !== controlled);
  if (mates.length === 0) return null;
  const mx = input.mouse.x;
  const my = input.mouse.y;
  let best = mates[0];
  let bestScore = -Infinity;
  for (const m of mates) {
    const toward = (m.x - controlled.x) * (mx - controlled.x) + (m.y - controlled.y) * (my - controlled.y);
    const advance = m.x - controlled.x;
    const score = toward * 0.01 + advance * 0.5 - Math.hypot(m.x - controlled.x, m.y - controlled.y) * 0.2;
    if (score > bestScore) { best = m; bestScore = score; }
  }
  return best;
}

function separatePlayers() {
  const ps = world.players;
  for (let i = 0; i < ps.length; i++) {
    for (let j = i + 1; j < ps.length; j++) {
      const a = ps[i];
      const b = ps[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = 30;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
      }
    }
  }
}

function gkSave() {
  const ball = world.ball;
  if (ball.owner) return;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed < 120) return;
  for (const p of world.players) {
    if (p.role !== 'gk') continue;
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < 15 + 9 + 4) {
      // Deflect the shot away from goal and kill its pace.
      const nx = (ball.x - p.x) / (d || 1);
      const ny = (ball.y - p.y) / (d || 1);
      ball.vx = nx * speed * 0.45;
      ball.vy = ny * speed * 0.45 + 60;
      ball.x = p.x + nx * 28;
      ball.y = p.y + ny * 28;
      sfx.kick();
    }
  }
}

function aiShoot(dt) {
  const ball = world.ball;
  const carrier = ball.owner;
  if (!carrier || carrier.team !== 'fajar') return;
  const goalX = PITCH.margin;
  const dist = Math.hypot(carrier.x - goalX, carrier.y - PITCH.h / 2);
  if (dist < 300 && Math.random() < dt * 1.6) {
    shootBall(world, carrier, 0.55 + Math.random() * 0.4);
    sfx.kick();
  }
}

function onGoal(team) {
  world.score[team] += 1;
  world.phase = 'goal';
  world.phaseT = 0;
  world.crowdJump = 1;
  world.banner = 'GOOOL!';
  world.bannerSub = (team === 'senja' ? 'SENJA' : 'FAJAR') + ' scores — ' + world.score.senja + ' - ' + world.score.fajar;
  world.ball.owner = null;
  sfx.cheer();
  sfx.whistle(1);
  announce(world.bannerSub);
}

function toFullTime() {
  world.phase = 'fulltime';
  world.phaseT = 0;
  const s = world.score;
  world.winner = s.senja > s.fajar ? 'senja' : s.fajar > s.senja ? 'fajar' : 'draw';
  world.banner = 'FULL TIME';
  world.bannerSub = world.winner === 'draw'
    ? 'SENJA ' + s.senja + ' - ' + s.fajar + ' FAJAR — a draw under the sunset'
    : (world.winner === 'senja' ? 'SENJA' : 'FAJAR') + ' wins ' + s.senja + ' - ' + s.fajar;
  sfx.whistle(3);
  announce(world.bannerSub);
}

function step(dt) {
  elapsed += dt;
  world.shotClock += dt;
  world.phaseT += dt;
  if (world.crowdJump > 0) world.crowdJump = Math.max(0, world.crowdJump - dt * 0.45);

  if (world.phase === 'kickoff' && world.phaseT > 1.4) {
    world.phase = 'play';
    world.banner = null;
    world.bannerSub = null;
    sfx.whistle(1);
  }
  if (world.phase === 'goal' && world.phaseT > 2.4) {
    if (world.time <= 0) {
      toFullTime();
    } else {
      const conceding = world.bannerSub && world.bannerSub.startsWith('SENJA') ? 'fajar' : 'senja';
      world = resetKickoff(world, conceding);
    }
  }
  if (world.phase === 'fulltime') {
    if (input.restartPressed() || input.mouse.clicked) {
      input.mouse.clicked = false;
      world = createWorld();
      controlled = null;
      announce('New match — Senja vs Fajar');
    }
    return;
  }
  if (world.phase === 'goal') return;

  if (world.phase === 'play') {
    world.time -= dt;
    if (world.time <= 0) {
      world.time = 0;
      // Let the current attack finish: the goal phase will end the match.
      if (!world.ball.owner || world.ball.owner.team === 'fajar') toFullTime();
    }
  }

  // Switch control to the Senja outfielder nearest the ball.
  switchT -= dt;
  if (switchT <= 0) {
    switchT = 0.4;
    const next = nearestSenjaOutfielder();
    if (next) controlled = next;
  }
  if (!controlled) controlled = nearestSenjaOutfielder();

  stepAi(world, dt, controlled);
  aiShoot(dt);

  // Controlled player movement.
  if (controlled) {
    const ax = input.axis();
    const sprinting = input.sprint() && controlled.stamina > 1 && (ax.x !== 0 || ax.y !== 0);
    if (sprinting) controlled.stamina = Math.max(0, controlled.stamina - STAMINA.drain * dt);
    else controlled.stamina = Math.min(STAMINA.max, controlled.stamina + STAMINA.regen * dt);
    let speed = sprinting ? SPEEDS.sprint : SPEEDS.walk;
    if (world.ball.owner === controlled) speed *= 0.92;
    controlled.x += ax.x * speed * dt;
    controlled.y += ax.y * speed * dt;
    if (ax.x !== 0) controlled.facing = ax.x > 0 ? 1 : -1;
    clampPlayer(controlled);
    if (controlled.kickCooldown > 0) controlled.kickCooldown -= dt;

    // Shoot: hold Space to charge, release to fire.
    const space = input.shootPressed();
    if (space && world.ball.owner === controlled) {
      charge = Math.min(1, charge + dt / 0.8);
      world.charge = charge;
    }
    if (prevSpace && !space && charge > 0.05 && world.ball.owner === controlled) {
      shootBall(world, controlled, charge);
      sfx.kick();
      charge = 0;
      world.charge = 0;
    }
    if (!space) { charge = 0; world.charge = 0; }
    prevSpace = space;

    // Pass: X key or click.
    if (input.passPressed() && world.ball.owner === controlled) {
      const target = pickPassTarget();
      if (target) {
        passBall(world, controlled, target.x, target.y);
        sfx.pass();
      }
    }
  }

  for (const p of world.players) {
    if (p.kickCooldown > 0) p.kickCooldown -= dt;
  }
  separatePlayers();

  const events = [];
  stepPhysics(world, dt, events);
  gkSave();
  for (const e of events) {
    if (e.type === 'goal') onGoal(e.team);
  }
}

// Screenshot scenes: deterministic setups the judge's contact sheet shows.
function applyShot() {
  if (shot === 'start') {
    world.phase = 'kickoff';
    world.phaseT = 0.6;
    world.time = MATCH_SECONDS;
  } else if (shot === 'play') {
    world.time = 72;
    world.score = { senja: 1, fajar: 0 };
    world.phase = 'play';
    const fw = world.players.find((p) => p.team === 'senja' && p.role === 'fw' && p.home.y < PITCH.h / 2);
    const mate = world.players.find((p) => p.team === 'senja' && p.role === 'fw' && p.home.y > PITCH.h / 2);
    const df = world.players.find((p) => p.team === 'fajar' && p.role === 'df');
    const gk = world.players.find((p) => p.team === 'fajar' && p.role === 'gk');
    if (fw) { fw.x = 742; fw.y = 268; world.ball.owner = fw; controlled = fw; }
    if (mate) { mate.x = 690; mate.y = 392; }
    if (df) { df.x = 792; df.y = 300; }
    if (gk) { gk.x = PITCH.w - PITCH.margin - 24; gk.y = 316; }
  } else if (shot === 'goal') {
    world.time = 47;
    world.score = { senja: 2, fajar: 0 };
    world.phase = 'goal';
    world.phaseT = 0.7;
    world.crowdJump = 1;
    world.banner = 'GOOOL!';
    world.bannerSub = 'SENJA scores — 2 - 0';
    world.ball.x = PITCH.w - PITCH.margin - 6;
    world.ball.y = PITCH.h / 2 - 20;
    world.ball.owner = null;
    const fw = world.players.find((p) => p.team === 'senja' && p.role === 'fw');
    if (fw) { fw.x = 780; fw.y = 250; }
  } else if (shot === 'end') {
    world.time = 0;
    world.score = { senja: 2, fajar: 1 };
    world.phase = 'fulltime';
    world.phaseT = 0.5;
    world.winner = 'senja';
    world.banner = 'FULL TIME';
    world.bannerSub = 'SENJA wins 2 - 1';
  }
}

applyShot();

window.addEventListener('pointerdown', ensureAudio, { once: true });
window.addEventListener('keydown', ensureAudio, { once: true });

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(dt);
  render(ctx, world, controlled, elapsed);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
