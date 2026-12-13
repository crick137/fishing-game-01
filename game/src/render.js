// Sunset Pier — every pixel the game draws: sky that ages through the day,
// water, pier, angler, rod and line, fish, HUD, catch log, shop and screens.

import { VIEW_W, VIEW_H, WATER_Y, PIER_Y, DAY_LENGTH, clamp, lerp, money } from './config.js';
import { shopItems, shopLevel, shopPrice, dayWorth } from './shop.js';

function skyColors(p) {
  // p: 0 = morning, 0.5 = noon, 1 = sunset.
  const stops = [
    [0.0, ['#ffe3b3', '#aee2ff', '#7ec8f7']],
    [0.45, ['#cfeeff', '#7ec8f7', '#4aa8e8']],
    [0.8, ['#ffd9a0', '#f7a072', '#e07856']],
    [1.0, ['#ffb37a', '#e07856', '#8d4a6b']],
  ];
  for (let i = 0; i < stops.length - 1; i++) {
    const [p0, c0] = stops[i];
    const [p1, c1] = stops[i + 1];
    if (p >= p0 && p <= p1) {
      const t = (p - p0) / (p1 - p0);
      return c0.map((c, j) => mixColor(c, c1[j], t));
    }
  }
  return stops[stops.length - 1][1];
}

function mixColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const out = pa.map((v, i) => Math.round(lerp(v, pb[i], t)).toString(16).padStart(2, '0'));
  return '#' + out.join('');
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function render(ctx, state) {
  const p = clamp(state.elapsed / DAY_LENGTH, 0, 1);
  drawSky(ctx, state, p);
  drawHills(ctx, state, p);
  drawWater(ctx, state, p);
  drawFishLayer(ctx, state);
  drawPier(ctx, state);
  drawAnglerAndRod(ctx, state);
  drawParticles(ctx, state);
  drawHud(ctx, state, p);
  drawLogPanel(ctx, state);
  if (state.banner) drawBanner(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state);
  if (state.phase === 'shop') drawShop(ctx, state);
  if (state.phase === 'dayend') drawDayEnd(ctx, state);
  if (state.hint) drawHint(ctx, state);
}

function drawSky(ctx, state, p) {
  const [top, mid, bot] = skyColors(p);
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, top);
  g.addColorStop(0.55, mid);
  g.addColorStop(1, bot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, WATER_Y + 2);
  // Sun arcs from left to right and sinks as the day ends.
  const sx = lerp(180, VIEW_W - 180, p);
  const sy = lerp(120, 210, p * p);
  const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 120);
  glow.addColorStop(0, 'rgba(255, 236, 170, 0.95)');
  glow.addColorStop(0.35, 'rgba(255, 214, 120, 0.55)');
  glow.addColorStop(1, 'rgba(255, 214, 120, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - 130, sy - 130, 260, 260);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(sx, sy, 34, 0, Math.PI * 2);
  ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const c of state.clouds) {
    const cx = ((c.x + state.time * c.speed) % (VIEW_W + 320)) - 160;
    cloud(ctx, cx, c.y, c.s);
  }
}

function cloud(ctx, x, y, s) {
  ctx.beginPath();
  ctx.arc(x, y, 22 * s, 0, Math.PI * 2);
  ctx.arc(x + 24 * s, y - 8 * s, 18 * s, 0, Math.PI * 2);
  ctx.arc(x + 48 * s, y, 20 * s, 0, Math.PI * 2);
  ctx.arc(x + 24 * s, y + 8 * s, 18 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawHills(ctx, state, p) {
  ctx.fillStyle = p > 0.75 ? '#6b4a63' : '#5b8a72';
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.quadraticCurveTo(220, WATER_Y - 66, 480, WATER_Y - 18);
  ctx.quadraticCurveTo(760, WATER_Y - 78, 1020, WATER_Y - 22);
  ctx.quadraticCurveTo(1160, WATER_Y - 44, VIEW_W, WATER_Y - 10);
  ctx.lineTo(VIEW_W, WATER_Y + 2);
  ctx.lineTo(0, WATER_Y + 2);
  ctx.fill();
  // A few pine silhouettes on the far bank.
  ctx.fillStyle = p > 0.75 ? '#54384e' : '#3f6b52';
  for (const t of state.trees) {
    ctx.beginPath();
    ctx.moveTo(t.x, t.y - 34);
    ctx.lineTo(t.x - 12, t.y + 2);
    ctx.lineTo(t.x + 12, t.y + 2);
    ctx.closePath();
    ctx.fill();
  }
}

function drawWater(ctx, state, p) {
  const deep = p > 0.75 ? '#274b63' : '#1f6f8b';
  const shallow = p > 0.75 ? '#4a7d8f' : '#3aa7a3';
  const g = ctx.createLinearGradient(0, WATER_Y, 0, VIEW_H);
  g.addColorStop(0, shallow);
  g.addColorStop(0.35, '#2b7d8c');
  g.addColorStop(1, deep);
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, VIEW_W, VIEW_H - WATER_Y);
  // Sun glitter on the surface.
  ctx.fillStyle = 'rgba(255, 240, 180, 0.35)';
  for (let i = 0; i < 26; i++) {
    const x = ((i * 173 + state.time * 22) % (VIEW_W + 80)) - 40;
    const y = WATER_Y + 6 + ((i * 37) % 26);
    ctx.fillRect(x, y, 26 - (i % 5) * 3, 2);
  }
  // Rolling wave lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 4; row++) {
    const y = WATER_Y + 14 + row * 10;
    ctx.beginPath();
    for (let x = 0; x <= VIEW_W; x += 16) {
      const yy = y + Math.sin(x * 0.02 + state.time * 1.6 + row * 1.7) * 3;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // God rays under water.
  ctx.fillStyle = 'rgba(255, 244, 190, 0.07)';
  for (let i = 0; i < 5; i++) {
    const x = 180 + i * 230 + Math.sin(state.time * 0.3 + i) * 18;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y);
    ctx.lineTo(x + 60, WATER_Y);
    ctx.lineTo(x + 130, VIEW_H);
    ctx.lineTo(x + 30, VIEW_H);
    ctx.closePath();
    ctx.fill();
  }
}

function drawFishLayer(ctx, state) {
  const showAll = state.shop.sonar || state.phase === 'title';
  for (const fish of state.fishes) {
    if (fish.mode === 'hooked') continue; // drawn at the line's end instead
    const depth = clamp((fish.y - WATER_Y) / (VIEW_H - WATER_Y), 0, 1);
    const alpha = showAll ? 0.95 : lerp(0.35, 0.9, depth);
    drawFish(ctx, fish, alpha, state.time);
  }
  // The hooked fish hangs on the line, half out of the water when close.
  const cast = state.cast;
  if (cast && cast.state === 'hooked' && cast.fish) {
    const f = cast.fish;
    const fx = cast.x;
    const fy = cast.y + 18 + Math.sin(state.time * 9) * 6;
    const ghost = { ...f, x: fx, y: fy, dir: f.dir };
    drawFish(ctx, ghost, 1, state.time);
  }
}

export function drawFish(ctx, fish, alpha, t) {
  const s = fish.size;
  const tail = Math.sin(t * 7 + fish.wobble) * 0.35;
  ctx.save();
  ctx.translate(fish.x, fish.y);
  ctx.scale(fish.dir, 1);
  ctx.globalAlpha = alpha;
  // Tail.
  ctx.fillStyle = fish.species.fin;
  ctx.beginPath();
  ctx.moveTo(-s * 0.8, 0);
  ctx.lineTo(-s * 1.35, -s * 0.45 - tail * s * 0.4);
  ctx.lineTo(-s * 1.35, s * 0.45 + tail * s * 0.4);
  ctx.closePath();
  ctx.fill();
  // Body.
  ctx.fillStyle = fish.species.body;
  ctx.beginPath();
  ctx.ellipse(0, 0, s, s * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();
  // Belly.
  ctx.fillStyle = fish.species.belly;
  ctx.beginPath();
  ctx.ellipse(s * 0.1, s * 0.2, s * 0.62, s * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();
  // Dorsal fin.
  ctx.fillStyle = fish.species.fin;
  ctx.beginPath();
  ctx.moveTo(-s * 0.25, -s * 0.45);
  ctx.quadraticCurveTo(0, -s * 0.95, s * 0.35, -s * 0.4);
  ctx.closePath();
  ctx.fill();
  // Stripes for perch, whiskers for catfish, spots for koi.
  if (fish.species.id === 'perch') {
    ctx.strokeStyle = 'rgba(90,60,10,0.55)';
    ctx.lineWidth = 3;
    for (const ox of [-0.3, 0.05, 0.4]) {
      ctx.beginPath();
      ctx.moveTo(s * ox, -s * 0.42);
      ctx.lineTo(s * ox, s * 0.42);
      ctx.stroke();
    }
  }
  if (fish.species.id === 'catfish') {
    ctx.strokeStyle = '#dee2e6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(s * 0.85, -s * 0.1);
    ctx.quadraticCurveTo(s * 1.3, -s * 0.35, s * 1.45, -s * 0.15);
    ctx.moveTo(s * 0.85, s * 0.1);
    ctx.quadraticCurveTo(s * 1.3, s * 0.35, s * 1.45, s * 0.15);
    ctx.stroke();
  }
  if (fish.species.id === 'koi') {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(-s * 0.2, -s * 0.12, s * 0.14, 0, Math.PI * 2);
    ctx.arc(s * 0.3, s * 0.1, s * 0.11, 0, Math.PI * 2);
    ctx.fill();
  }
  // Eye.
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(s * 0.62, -s * 0.12, s * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(s * 0.65, -s * 0.15, s * 0.035, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPier(ctx, state) {
  // Wooden pier from the left bank, where the angler stands.
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(0, PIER_Y, 330, 14);
  ctx.fillStyle = '#a9743f';
  for (let x = 6; x < 330; x += 42) ctx.fillRect(x, PIER_Y, 34, 14);
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 2;
  for (let x = 6; x < 330; x += 42) ctx.strokeRect(x + 0.5, PIER_Y + 0.5, 34, 13);
  // Posts going into the water.
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(24, PIER_Y + 12, 12, 60);
  ctx.fillRect(290, PIER_Y + 12, 12, 60);
  // A bucket and a tackle box on the pier.
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(252, PIER_Y - 22, 26, 22);
  ctx.fillStyle = '#7f8c8d';
  ctx.fillRect(210, PIER_Y - 14, 30, 14);
}

function drawAnglerAndRod(ctx, state) {
  const ax = state.anglerX;
  const ay = PIER_Y;
  const cast = state.cast;
  // Rod tip: points at the bobber when a line is out, else rests up-right.
  let tipX = ax + 66;
  let tipY = ay - 96;
  if (cast && (cast.state === 'waiting' || cast.state === 'bite' || cast.state === 'hooked')) {
    tipX = ax + 52;
    tipY = ay - 88;
  }
  // Angler: boots, legs, body, head with hat, arms to the rod.
  ctx.fillStyle = '#2c3e50';
  ctx.fillRect(ax - 14, ay - 26, 12, 26);
  ctx.fillRect(ax + 2, ay - 26, 12, 26);
  ctx.fillStyle = '#e67e22';
  roundRect(ctx, ax - 17, ay - 62, 34, 38, 8);
  ctx.fill();
  ctx.fillStyle = '#f1c27d';
  ctx.beginPath();
  ctx.arc(ax, ay - 74, 13, 0, Math.PI * 2);
  ctx.fill();
  // Hat.
  ctx.fillStyle = '#7d5a2e';
  ctx.beginPath();
  ctx.arc(ax, ay - 82, 12, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(ax - 18, ay - 84, 36, 4);
  // Arms reaching to the rod grip.
  ctx.strokeStyle = '#e67e22';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax + 6, ay - 52);
  ctx.lineTo(ax + 34, ay - 66);
  ctx.moveTo(ax + 6, ay - 48);
  ctx.lineTo(ax + 30, ay - 58);
  ctx.stroke();
  // Rod.
  const gripX = ax + 32;
  const gripY = ay - 62;
  ctx.strokeStyle = '#5d4037';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(gripX, gripY);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();
  // The line: from rod tip to the bobber / fish.
  if (cast && cast.state !== 'flying' && cast.state !== 'done') {
    const bx = cast.x;
    const by = cast.y;
    const sag = cast.state === 'waiting' ? 14 : 4;
    ctx.strokeStyle = 'rgba(240,240,240,0.9)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.quadraticCurveTo((tipX + bx) / 2, Math.min(tipY, by) - sag + 30, bx, by);
    ctx.stroke();
    drawBobber(ctx, state, bx, by);
    if (cast.state === 'bite') {
      // Ripples + a big "!" while the fish bites.
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 2;
      for (const r of [10, 18, 26]) {
        ctx.beginPath();
        ctx.arc(bx, WATER_Y + 2, r + Math.sin(state.time * 8) * 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffdd00';
      ctx.font = 'bold 34px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', bx, by - 34);
    }
  }
  if (cast && cast.state === 'flying') {
    // The bobber arcs through the air.
    ctx.strokeStyle = 'rgba(240,240,240,0.9)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.quadraticCurveTo((tipX + cast.x) / 2, Math.min(tipY, cast.y) - 60, cast.x, cast.y);
    ctx.stroke();
    drawBobber(ctx, state, cast.x, cast.y);
  }
}

function drawBobber(ctx, state, x, y) {
  const dip = state.cast && state.cast.state === 'bite' ? 6 : Math.sin(state.time * 2.2) * 2;
  ctx.fillStyle = '#e74c3c';
  ctx.beginPath();
  ctx.arc(x, y + dip, 7, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#fdfdfd';
  ctx.beginPath();
  ctx.arc(x, y + dip, 7, 0, Math.PI);
  ctx.fill();
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, y + dip - 10);
  ctx.lineTo(x, y + dip + 7);
  ctx.stroke();
}

function drawParticles(ctx, state) {
  for (const pt of state.particles) {
    ctx.globalAlpha = clamp(pt.life / pt.max, 0, 1);
    ctx.fillStyle = '#bfe8ff';
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, state, p) {
  // Top bar.
  ctx.fillStyle = 'rgba(20, 40, 60, 0.55)';
  roundRect(ctx, 12, 12, 560, 52, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 21px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`🪙 ${money(state.coins)}`, 28, 46);
  ctx.fillText(`🎣 ${state.catchCount} caught`, 170, 46);
  ctx.fillText(`⚖️ ${state.totalWeight.toFixed(1)} kg`, 330, 46);
  ctx.fillText(`💰 Day: ${money(dayWorth(state))}`, 450, 46);
  // Day clock: sun position + remaining time.
  ctx.fillStyle = 'rgba(20, 40, 60, 0.55)';
  roundRect(ctx, VIEW_W - 252, 12, 240, 52, 12);
  ctx.fill();
  const remain = Math.max(0, DAY_LENGTH - state.elapsed);
  const mm = Math.floor(remain / 60);
  const ss = Math.floor(remain % 60).toString().padStart(2, '0');
  ctx.fillStyle = remain < 30 ? '#ffb37a' : '#fff';
  ctx.font = 'bold 21px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`☀ ${mm}:${ss} left`, VIEW_W - 28, 46);
  // Tension meter while a fish fights.
  const cast = state.cast;
  if (cast && cast.state === 'hooked') {
    const w = 420;
    const x = (VIEW_W - w) / 2;
    const y = VIEW_H - 96;
    ctx.fillStyle = 'rgba(20, 40, 60, 0.6)';
    roundRect(ctx, x - 12, y - 12, w + 24, 58, 12);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOLD mouse / SPACE to reel — ease off before the line snaps!', VIEW_W / 2, y + 6);
    // Green zone, then red; marker shows tension.
    ctx.fillStyle = '#27ae60';
    ctx.fillRect(x, y + 16, w * 0.6, 12);
    ctx.fillStyle = '#f39c12';
    ctx.fillRect(x + w * 0.6, y + 16, w * 0.25, 12);
    ctx.fillStyle = '#e74c3c';
    ctx.fillRect(x + w * 0.85, y + 16, w * 0.15, 12);
    const tx = x + clamp(cast.tension, 0, 1) * w;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(tx, y + 12);
    ctx.lineTo(tx - 7, y + 2);
    ctx.lineTo(tx + 7, y + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '14px sans-serif';
    ctx.fillText(`Fish ${Math.max(0, cast.distance).toFixed(0)}m out`, VIEW_W / 2, y + 44);
  }
  // Buttons: shop, sound, restart (also clickable).
  drawButton(ctx, state, VIEW_W - 132, 76, 120, 36, '🛒 Shop (B)', 'shopBtn');
  drawButton(ctx, state, VIEW_W - 132, 120, 120, 36, state.sfx.muted ? '🔇 Muted' : '🔊 Sound', 'soundBtn');
}

function drawButton(ctx, state, x, y, w, h, label, id) {
  const hover = state.hoverBtn === id;
  ctx.fillStyle = hover ? 'rgba(255, 220, 130, 0.95)' : 'rgba(20, 40, 60, 0.65)';
  roundRect(ctx, x, y, w, h, 9);
  ctx.fill();
  ctx.fillStyle = hover ? '#222' : '#fff';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + 23);
  state.buttons[id] = { x, y, w, h };
}

function drawLogPanel(ctx, state) {
  const x = VIEW_W - 262;
  const y = 168;
  const w = 250;
  const rows = Math.max(state.catches.length, 1);
  const h = 34 + rows * 24 + 30;
  ctx.fillStyle = 'rgba(20, 40, 60, 0.6)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText("📋 Today's catch log", x + 14, y + 24);
  ctx.fillStyle = '#fff';
  ctx.font = '14px sans-serif';
  if (state.catches.length === 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText('Nothing yet — cast a line!', x + 14, y + 52);
  } else {
    state.catches.forEach((c, i) => {
      ctx.fillStyle = '#fff';
      ctx.fillText(`${c.name} ${c.kg.toFixed(1)}kg`, x + 14, y + 52 + i * 24);
      ctx.textAlign = 'right';
      ctx.fillText(money(c.value), x + w - 14, y + 52 + i * 24);
      ctx.textAlign = 'left';
    });
  }
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(`Day's worth: ${money(dayWorth(state))}`, x + 14, y + h - 12);
}

function drawBanner(ctx, state) {
  const b = state.banner;
  const age = state.time - b.at;
  const alpha = age > 2.2 ? clamp((3 - age) / 0.8, 0, 1) : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(20, 40, 60, 0.75)';
  roundRect(ctx, VIEW_W / 2 - 260, 150, 520, 92, 14);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(b.title, VIEW_W / 2, 190);
  ctx.fillStyle = '#fff';
  ctx.font = '19px sans-serif';
  ctx.fillText(b.sub, VIEW_W / 2, 222);
  ctx.restore();
}

function drawHint(ctx, state) {
  // While a fish fights, the tension meter already carries the instruction.
  if (state.cast && state.cast.state === 'hooked') return;
  ctx.fillStyle = 'rgba(20, 40, 60, 0.65)';
  const w = 560;
  roundRect(ctx, (VIEW_W - w) / 2, VIEW_H - 52, w, 34, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.hint, VIEW_W / 2, VIEW_H - 30);
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10, 25, 40, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🎣 Sunset Pier', VIEW_W / 2, 210);
  ctx.font = '24px sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('A day of fishing — cast, hook, reel, and sell the catch.', VIEW_W / 2, 258);
  ctx.fillStyle = '#fff';
  ctx.font = '18px sans-serif';
  ctx.fillText('Click the water (or press SPACE) to cast  •  Click / SPACE again to hook when the bobber dips', VIEW_W / 2, 330);
  ctx.fillText('HOLD mouse / SPACE to reel — ease off before the line snaps  •  ← → move along the pier', VIEW_W / 2, 360);
  ctx.fillText('B opens the tackle shop  •  The day ends at sunset — your log shows what the day was worth', VIEW_W / 2, 390);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('Click anywhere to start fishing', VIEW_W / 2, 470);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('Six species swim below — the Golden Koi is worth a fortune.', VIEW_W / 2, 510);
}

function drawShop(ctx, state) {
  ctx.fillStyle = 'rgba(10, 25, 40, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 640;
  const h = 420;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  ctx.fillStyle = '#fdf6e3';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.fillStyle = '#2c3e50';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🛒 Tackle Shop', x + 28, y + 44);
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Your coins: ${money(state.coins)}`, x + w - 28, y + 44);
  ctx.textAlign = 'left';
  let rowY = y + 78;
  shopItems().forEach((item, i) => {
    const level = shopLevel(state, item);
    const maxed = level >= item.max;
    const price = maxed ? 0 : shopPrice(item, level);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.04)' : 'rgba(0,0,0,0)';
    ctx.fillRect(x + 16, rowY - 22, w - 32, 52);
    ctx.fillStyle = '#2c3e50';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(item.name, x + 28, rowY);
    ctx.font = '15px sans-serif';
    ctx.fillStyle = '#555';
    ctx.fillText(item.blurb, x + 28, rowY + 20);
    // Level pips.
    for (let l = 0; l < item.max; l++) {
      ctx.fillStyle = l < level ? '#e67e22' : '#d5d8dc';
      ctx.beginPath();
      ctx.arc(x + w - 190 + l * 18, rowY - 4, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    // Buy button.
    const bx = x + w - 130;
    const by = rowY - 20;
    const id = 'buy_' + item.id;
    const hover = state.hoverBtn === id;
    ctx.fillStyle = maxed ? '#95a5a6' : hover ? '#f39c12' : '#e67e22';
    roundRect(ctx, bx, by, 104, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(maxed ? 'MAXED' : `Buy ${money(price)}`, bx + 52, by + 22);
    ctx.textAlign = 'left';
    state.buttons[id] = { x: bx, y: by, w: 104, h: 34 };
    rowY += 56;
  });
  ctx.fillStyle = '#2c3e50';
  ctx.font = '15px sans-serif';
  ctx.fillText("Press B or click outside the shop to close. Coins come from the fish you catch.", x + 28, y + h - 18);
  state.buttons.shopClose = { x, y, w, h, panel: true };
}

function drawDayEnd(ctx, state) {
  ctx.fillStyle = 'rgba(10, 25, 40, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 560;
  const h = 380;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  ctx.fillStyle = '#fdf6e3';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.fillStyle = '#2c3e50';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌅 The sun has set', VIEW_W / 2, y + 56);
  ctx.font = '20px sans-serif';
  ctx.fillText(`You caught ${state.catchCount} fish weighing ${state.totalWeight.toFixed(1)} kg.`, VIEW_W / 2, y + 100);
  ctx.font = 'bold 30px sans-serif';
  ctx.fillStyle = '#b7791f';
  ctx.fillText(`The day was worth ${money(dayWorth(state))}!`, VIEW_W / 2, y + 152);
  ctx.fillStyle = '#2c3e50';
  ctx.font = '17px sans-serif';
  const best = state.catches.slice().sort((a, b) => b.value - a.value)[0];
  if (best) ctx.fillText(`Best catch: ${best.name}, ${best.kg.toFixed(1)} kg — ${money(best.value)}`, VIEW_W / 2, y + 196);
  ctx.fillText('Press R to fish another day.', VIEW_W / 2, y + 250);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#e67e22';
  ctx.fillText('▶ Fish again (R)', VIEW_W / 2, y + 300);
}
