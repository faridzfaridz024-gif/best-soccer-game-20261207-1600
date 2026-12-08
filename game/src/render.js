// Senja Cup — drawing: sunset stands, crowd, pitch, players, ball, scoreboard.
import { PITCH, GOAL, BALL_R, PLAYER_R, TEAMS, MATCH_SECONDS } from './config.js';
import { goalMouthY } from './world.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CROWD_COLORS = ['#ff5d8f', '#ffd23f', '#37e0a0', '#f2f2f2', '#ff9f43', '#7fb3ff', '#e26dff'];
const crowdDots = [];
{
  const rnd = mulberry32(20261208);
  for (let i = 0; i < 520; i++) {
    const top = rnd() < 0.5;
    crowdDots.push({
      x: 20 + rnd() * (PITCH.w - 40),
      y: top ? 8 + rnd() * 30 : PITCH.h - 38 + rnd() * 30,
      c: CROWD_COLORS[Math.floor(rnd() * CROWD_COLORS.length)],
      ph: rnd() * Math.PI * 2,
      s: 2.5 + rnd() * 2.5,
    });
  }
}

function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}

function drawPitch(ctx, t) {
  // Sunset stands.
  const sky = ctx.createLinearGradient(0, 0, 0, PITCH.h);
  sky.addColorStop(0, '#2b1150');
  sky.addColorStop(0.5, '#7a2d6d');
  sky.addColorStop(1, '#3d1454');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, PITCH.w, PITCH.h);

  // Crowd bands.
  for (const d of crowdDots) {
    const jump = Math.sin(t * 6 + d.ph) * 3;
    ctx.fillStyle = d.c;
    ctx.beginPath();
    ctx.arc(d.x, d.y + jump, d.s, 0, Math.PI * 2);
    ctx.fill();
  }

  // Grass with mowing stripes.
  const m = PITCH.margin;
  ctx.save();
  ctx.fillStyle = '#2e8b3a';
  ctx.fillRect(m, m, PITCH.w - 2 * m, PITCH.h - 2 * m);
  for (let i = 0; i < 8; i++) {
    if (i % 2 === 0) continue;
    ctx.fillStyle = '#359e45';
    ctx.fillRect(m + (i * (PITCH.w - 2 * m)) / 8, m, (PITCH.w - 2 * m) / 8, PITCH.h - 2 * m);
  }
  ctx.restore();

  // Line markings.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(m, m, PITCH.w - 2 * m, PITCH.h - 2 * m);
  ctx.beginPath();
  ctx.moveTo(PITCH.w / 2, m);
  ctx.lineTo(PITCH.w / 2, PITCH.h - m);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.w / 2, PITCH.h / 2, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.w / 2, PITCH.h / 2, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();
  // Penalty boxes.
  ctx.strokeRect(m, PITCH.h / 2 - 110, 110, 220);
  ctx.strokeRect(PITCH.w - m - 110, PITCH.h / 2 - 110, 110, 220);
  ctx.strokeRect(m, PITCH.h / 2 - 62, 48, 124);
  ctx.strokeRect(PITCH.w - m - 48, PITCH.h / 2 - 62, 48, 124);
  // Penalty spots and corner arcs.
  ctx.beginPath(); ctx.arc(m + 78, PITCH.h / 2, 4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(PITCH.w - m - 78, PITCH.h / 2, 4, 0, Math.PI * 2); ctx.fill();
  for (const [cx, cy, a0] of [[m, m, 0], [PITCH.w - m, m, Math.PI / 2], [PITCH.w - m, PITCH.h - m, Math.PI], [m, PITCH.h - m, -Math.PI / 2]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 18, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }

  // Goals with nets.
  const mouth = goalMouthY();
  for (const side of [0, 1]) {
    const gx = side === 0 ? m - GOAL.depth : PITCH.w - m;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(gx, mouth.top, GOAL.depth, GOAL.mouth);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 4;
    ctx.strokeRect(gx, mouth.top, GOAL.depth, GOAL.mouth);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    for (let y = mouth.top + 12; y < mouth.bottom; y += 12) {
      ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx + GOAL.depth, y); ctx.stroke();
    }
    for (let x = gx + 5; x < gx + GOAL.depth; x += 5) {
      ctx.beginPath(); ctx.moveTo(x, mouth.top); ctx.lineTo(x, mouth.bottom); ctx.stroke();
    }
  }
}

function drawPlayers(ctx, world, controlled) {
  for (const p of world.players) {
    const team = TEAMS[p.team];
    const isControlled = p === controlled;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(p.x + 2, p.y + PLAYER_R - 2, PLAYER_R, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Controlled ring.
    if (isControlled) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, PLAYER_R + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - PLAYER_R - 14);
      ctx.lineTo(p.x - 6, p.y - PLAYER_R - 22);
      ctx.lineTo(p.x + 6, p.y - PLAYER_R - 22);
      ctx.closePath();
      ctx.fill();
    }
    // Body.
    ctx.fillStyle = p.role === 'gk' ? team.gk : team.color;
    ctx.strokeStyle = team.dark;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Kit stripe + role letter.
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x - PLAYER_R + 4, p.y);
    ctx.lineTo(p.x + PLAYER_R - 4, p.y);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.role === 'gk' ? '1' : p.role.toUpperCase(), p.x, p.y - PLAYER_R - 8);
    // Stamina bar under the controlled player.
    if (isControlled) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(p.x - 18, p.y + PLAYER_R + 6, 36, 5);
      ctx.fillStyle = p.stamina > 30 ? '#37e0a0' : '#ff5d5d';
      ctx.fillRect(p.x - 18, p.y + PLAYER_R + 6, 36 * (p.stamina / 100), 5);
    }
  }
}

function drawBall(ctx, world, t) {
  const b = world.ball;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(b.x + 3, b.y + BALL_R - 1, BALL_R, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(b.x, b.y, BALL_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(b.x, b.y, 3, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    const a = t * 3 + (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.arc(b.x + Math.cos(a) * 6, b.y + Math.sin(a) * 6, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawScoreboard(ctx, world) {
  const w = 340;
  const h = 54;
  const x = (PITCH.w - w) / 2;
  const y = 6;
  ctx.fillStyle = 'rgba(10,6,24,0.82)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = TEAMS.senja.color;
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('SENJA', x + 62, y + 20);
  ctx.fillStyle = TEAMS.fajar.color;
  ctx.fillText('FAJAR', x + w - 62, y + 20);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(world.score.senja + '  -  ' + world.score.fajar, x + w / 2, y + 20);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 15px sans-serif';
  const phase = world.phase === 'fulltime' ? 'FULL TIME' : world.phase === 'goal' ? 'GOAL!' : fmtClock(world.time);
  ctx.fillText(phase, x + w / 2, y + 42);
}

function drawBanner(ctx, world) {
  if (!world.banner) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, world.phaseT * 3);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 64px sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.strokeText(world.banner, PITCH.w / 2, PITCH.h / 2 - 30);
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(world.banner, PITCH.w / 2, PITCH.h / 2 - 30);
  if (world.bannerSub) {
    ctx.font = 'bold 24px sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(world.bannerSub, PITCH.w / 2, PITCH.h / 2 + 24);
    ctx.fillStyle = '#fff';
    ctx.fillText(world.bannerSub, PITCH.w / 2, PITCH.h / 2 + 24);
  }
  ctx.restore();
}

function drawHints(ctx, world) {
  if (world.phase !== 'kickoff' && world.phase !== 'fulltime') return;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '15px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  const line = world.phase === 'fulltime'
    ? 'Press R or click to play again'
    : 'WASD / arrows move  •  SPACE shoot (hold to charge)  •  SHIFT sprint  •  CLICK or X pass';
  ctx.fillText(line, PITCH.w / 2, PITCH.h - 58);
}

function drawCharge(ctx, world) {
  if (!world.charge || world.charge <= 0.02) return;
  const w = 180;
  const h = 12;
  const x = (PITCH.w - w) / 2;
  const y = PITCH.h - 92;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  ctx.fillStyle = world.charge > 0.66 ? '#ff5d5d' : world.charge > 0.33 ? '#ffd23f' : '#37e0a0';
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 2, (w - 4) * world.charge, h - 4, 4);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SHOT POWER', PITCH.w / 2, y - 10);
}

export function render(ctx, world, controlled, t) {
  const jump = world.crowdJump > 0 ? world.crowdJump : 0;
  drawPitch(ctx, t + jump * 0.6);
  drawPlayers(ctx, world, controlled);
  drawBall(ctx, world, t);
  drawScoreboard(ctx, world);
  drawBanner(ctx, world);
  drawHints(ctx, world);
  drawCharge(ctx, world);
  if (world.phase === 'kickoff') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KICK OFF', PITCH.w / 2, 96);
  }
}
