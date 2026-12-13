const $ = id => document.getElementById(id);
const canvas = $('canvas'), ctx = canvas.getContext('2d');
const load = src => Object.assign(new Image(), { src });
const runCat = load('img/run.png'), jumpCat = load('img/jump.png');
const rand = (a, b) => a + Math.random() * (b - a);
const keys = {};
let game = null, current = '', frame, last, pointerX = null;

function record(value, lowerIsBetter) {
  const key = 'zhupen-' + current;
  let best = 0;
  try { best = +localStorage.getItem(key) || 0; } catch (e) {}
  if (value && (!best || (lowerIsBetter ? value < best : value > best))) {
    best = value;
    try { localStorage.setItem(key, best); } catch (e) {}
  }
  return best;
}
const showScore = s => $('score').textContent = `Счёт: ${s} · Рекорд: ${Math.max(s, record())}`;
function text(str, x, y, size = 24) {
  ctx.fillStyle = '#171516';
  ctx.font = `bold ${size}px Nunito, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(str, x, y);
}
const sprite = (img, x, y, w, flip) => {
  const h = w * img.height / img.width || w;
  ctx.save();
  ctx.translate(x + w / 2, y);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(img, -w / 2, 0, w, h);
  ctx.restore();
};

// 1. Кото-бег
function runner() {
  let y = 0, v = 0, speed = 6, dist = 0, wait = 60, cacti = [];
  return {
    press() { if (y === 0) v = 14; },
    step(dt) {
      v -= .7 * dt; y = Math.max(0, y + v * dt);
      if (y === 0) v = 0;
      speed += .002 * dt; dist += dt / 6; wait -= dt;
      if (wait <= 0) { cacti.push({ x: 620, h: rand(40, 70) }); wait = rand(55, 100); }
      cacti.forEach(c => c.x -= speed * dt);
      cacti = cacti.filter(c => c.x > -40);
      ctx.fillStyle = '#555'; ctx.fillRect(0, 340, 600, 4);
      for (const c of cacti) {
        ctx.fillStyle = '#4f7d3a';
        ctx.fillRect(c.x, 340 - c.h, 18, c.h);
        ctx.fillRect(c.x - 10, 340 - c.h * .7, 38, 9);
      }
      const h = 100 * runCat.height / runCat.width || 80;
      sprite(runCat, 60, 344 - h - y, 100);
      showScore(Math.floor(dist));
      return cacti.some(c => c.x < 140 && c.x + 18 > 80 && y < c.h - 8);
    },
    score: () => Math.floor(dist)
  };
}

// 2. Кото-прыжок
function jumper() {
  let x = 260, y = 250, v = -12, score = 0, left = false;
  const plats = Array.from({ length: 7 }, (_, i) => ({ x: i ? rand(0, 510) : 255, y: 370 - i * 60 }));
  return {
    step(dt) {
      let dir = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
      if (pointerX !== null) dir = pointerX < 300 ? -1 : 1;
      if (dir) left = dir < 0;
      x = (x + dir * 6 * dt + 640) % 640;
      const foot = y + 75;
      v += .4 * dt; y += v * dt;
      if (v > 0) for (const p of plats)
        if (foot <= p.y && y + 75 >= p.y && x + 60 > p.x && x + 15 < p.x + 90) { v = -12; y = p.y - 75; }
      if (y < 160) {
        const d = 160 - y; y = 160; score += d / 10;
        for (const p of plats) {
          p.y += d;
          if (p.y > 400) { p.y -= 420; p.x = rand(0, 510); }
        }
      }
      ctx.fillStyle = '#93b154';
      for (const p of plats) { ctx.beginPath(); ctx.roundRect(p.x, p.y, 90, 16, 8); ctx.fill(); }
      sprite(jumpCat, x - 20, y, 80, left);
      showScore(Math.floor(score));
      return y > 400;
    },
    score: () => Math.floor(score)
  };
}

// 3. Рыбный дождь
function fishing() {
  let x = 260, lives = 3, score = 0, wait = 0, items = [];
  return {
    step(dt) {
      if (pointerX !== null) x = pointerX - 45;
      x += ((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0)) * 8 * dt;
      x = Math.max(0, Math.min(510, x));
      wait -= dt;
      if (wait <= 0) {
        items.push({ x: rand(30, 570), y: -20, bad: Math.random() < .3 });
        wait = Math.max(22, 55 - score);
      }
      for (const i of items) {
        i.y += (3 + score * .1) * dt;
        text(i.bad ? '🥒' : '🐟', i.x, i.y, 40);
        if (i.y > 310 && i.y < 370 && i.x > x && i.x < x + 90) {
          i.done = true;
          i.bad ? lives-- : score++;
        }
      }
      items = items.filter(i => !i.done && i.y < 440);
      sprite(jumpCat, x, 300, 90);
      text('❤'.repeat(Math.max(0, lives)), 60, 36);
      showScore(score);
      return lives <= 0;
    },
    score: () => score
  };
}

// 4. Найди пару (меньше ходов — лучше)
function memory() {
  const box = $('memory');
  const deck = [0, 1, 2, 3, 4, 7, 8, 9].flatMap(n => [n, n]);
  for (let i = deck.length - 1; i; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  let open = [], moves = 0, found = 0;
  const show = () => $('score').textContent =
    `${found === 8 ? 'Победа! ' : ''}Ходы: ${moves} · Рекорд: ${record() || '—'}`;
  box.replaceChildren(...deck.map(n => {
    const card = document.createElement('button');
    card.type = 'button';
    card.textContent = '🐾';
    card.setAttribute('aria-label', 'Закрытая карточка');
    card.onclick = () => {
      if (open.length === 2 || card.dataset.open) return;
      card.dataset.open = '1';
      card.innerHTML = `<img src="img/cat${n}.jpg" alt="Фото кота ${n + 1}">`;
      card.setAttribute('aria-label', `Фото кота ${n + 1}`);
      open.push({ card, n });
      if (open.length < 2) return;
      moves++;
      if (open[0].n === open[1].n) {
        open = [];
        if (++found === 8) record(moves, true);
      } else setTimeout(() => {
        open.forEach(o => {
          o.card.textContent = '🐾';
          o.card.setAttribute('aria-label', 'Закрытая карточка');
          delete o.card.dataset.open;
        });
        open = [];
      }, 800);
      show();
    };
    return card;
  }));
  show();
}

// Общий цикл и управление
const games = { run: [runner, 'Кото-бег'], jump: [jumper, 'Кото-прыжок'], fish: [fishing, 'Рыбный дождь'], memory: [memory, 'Найди пару'] };
let state = 'off'; // off | ready | play | over

function stop() { cancelAnimationFrame(frame); state = 'off'; pointerX = null; }
function start(name) {
  stop();
  current = name;
  $('stage').hidden = false;
  $('gameName').textContent = games[name][1];
  canvas.hidden = name === 'memory';
  $('memory').hidden = name !== 'memory';
  $('stage').scrollIntoView({ behavior: 'smooth' });
  if (name === 'memory') return memory();
  game = games[name][0]();
  state = 'ready';
  showScore(0);
  ctx.clearRect(0, 0, 600, 400);
  sprite(name === 'run' ? runCat : jumpCat, 250, 100, 100);
  text('Нажми или жми пробел, чтобы начать', 300, 270);
}
function loop(now) {
  const dt = Math.min((now - last) / 16.67, 2);
  last = now;
  ctx.clearRect(0, 0, 600, 400);
  if (game.step(dt)) {
    state = 'over';
    record(game.score());
    text('Мяу… игра окончена', 300, 180, 34);
    text('Нажми «Заново»', 300, 220);
    return;
  }
  frame = requestAnimationFrame(loop);
}
function action() {
  if (state === 'ready') {
    state = 'play';
    last = performance.now();
    frame = requestAnimationFrame(loop);
  }
  if (state === 'play') game.press?.();
}
const toCanvasX = e => (e.clientX - canvas.getBoundingClientRect().left) * 600 / canvas.clientWidth;

document.querySelectorAll('[data-game]').forEach(b => b.onclick = () => { b.blur(); start(b.dataset.game); });
$('restart').onclick = e => { e.target.blur(); start(current); };
$('close').onclick = () => { stop(); $('stage').hidden = true; };
canvas.onpointerdown = e => { pointerX = toCanvasX(e); action(); };
canvas.onpointermove = e => { if (current === 'fish' || pointerX !== null) pointerX = toCanvasX(e); };
addEventListener('pointerup', () => pointerX = null);
addEventListener('pointercancel', () => pointerX = null);
addEventListener('keydown', e => {
  if (state !== 'ready' && state !== 'play') return;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
    e.preventDefault();
    keys[e.code] = true;
    pointerX = null;
    action();
  }
});
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('hashchange', () => { stop(); $('stage').hidden = true; });
