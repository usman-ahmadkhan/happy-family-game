/* Happy Family — Animated Home Hub Scene (Mama, Baba & 4 Kids) */
window.HomeScene = (() => {
  let canvas, ctx;
  let rafId = null;
  let running = false;
  let startTime = performance.now();
  let actors = [];
  let particles = [];
  let onInteractCallback = null;

  function init(canvasEl, onInteract) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    onInteractCallback = onInteract;
    setupActors();
    resize();
    window.addEventListener('resize', resize);
    canvas.addEventListener('pointerdown', handleTap);
  }

  function resize() {
    if (!canvas) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(300, Math.floor(rect.width * dpr));
    canvas.height = Math.max(200, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function setupActors() {
    const s = GameState.get();
    actors = [
      { id: 'baba', role: 'baba', xRatio: 0.22, targetX: 0.22, yRatio: 0.74, speed: 0.04, walk: 0, cheer: 0 },
      { id: 'mama', role: 'mama', xRatio: 0.78, targetX: 0.78, yRatio: 0.74, speed: 0.04, walk: 0, cheer: 0 },
      ...s.kids.map((k, idx) => ({
        id: k.id,
        kidIdx: idx,
        role: 'kid',
        xRatio: 0.2 + idx * 0.2,
        targetX: 0.2 + idx * 0.2,
        yRatio: 0.84 + (idx % 2) * 0.05,
        speed: 0.06 + idx * 0.008,
        walk: idx,
        cheer: 0
      }))
    ];
  }

  function handleTap(e) {
    const rect = canvas.getBoundingClientRect();
    const tx = e.clientX - rect.left;
    const ty = e.clientY - rect.top;
    const w = rect.width;
    const h = rect.height;

    let hit = null;
    for (let i = actors.length - 1; i >= 0; i--) {
      const a = actors[i];
      const ax = a.xRatio * w;
      const ay = a.yRatio * h;
      if (Math.hypot(tx - ax, ty - (ay - 30)) < 38) {
        hit = a;
        break;
      }
    }

    if (hit) {
      hit.cheer = 1.6;
      spawnHearts(hit.xRatio * w, hit.yRatio * h - 55, 6);
      SoundFX.heart();
      if (onInteractCallback) onInteractCallback(hit);
    } else {
      spawnHearts(tx, ty, 3);
      SoundFX.pop();
    }
  }

  function spawnHearts(x, y, count = 5) {
    const emojis = ['❤️', '✨', '💛', '😊'];
    for (let i = 0; i < count; i++) {
      particles.push({
        x: x + (Math.random() - 0.5) * 28,
        y: y + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 34,
        vy: -36 - Math.random() * 35,
        life: 1.0,
        emoji: emojis[Math.floor(Math.random() * emojis.length)]
      });
    }
  }

  function getBubble(actor, state) {
    if (actor.cheer > 0) return '❤️';
    if (actor.role === 'kid') {
      const kid = state.kids[actor.kidIdx];
      if (!kid) return '';
      if (kid.hunger < 45) return '🍔 Hungry!';
      if (kid.energy < 35) return '😴 Sleepy';
      if (kid.fun < 45) return '🦁 Zoo?';
      if (!state.today.school && state.phaseIdx === 0 && actor.kidIdx === 0) return '🎒 School!';
      if (!state.today.drive && state.phaseIdx >= 2 && actor.kidIdx === 2) return '🚗 Drive!';
    }
    return '';
  }

  let lastTs = performance.now();

  function loop(ts) {
    if (!running) return;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    const t = (ts - startTime) / 1000;

    const rect = canvas.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    const state = GameState.get();
    const phase = GameState.PHASES[state.phaseIdx] || GameState.PHASES[0];

    // Sky
    CartoonArt.drawSky(ctx, w, h, phase.id, t);

    // Rolling Green Hills & Front Yard
    const lawnY = h * 0.62;
    ctx.fillStyle = phase.id === 'night' ? '#14532d' : '#4ade80';
    ctx.beginPath();
    ctx.ellipse(w * 0.25, lawnY + 20, w * 0.55, 42, 0, 0, Math.PI * 2);
    ctx.ellipse(w * 0.8, lawnY + 24, w * 0.55, 44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = phase.id === 'night' ? '#166534' : '#86efac';
    ctx.fillRect(0, lawnY + 12, w, h - lawnY);

    // Cozy Garden Path
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.moveTo(w * 0.44, lawnY + 12);
    ctx.lineTo(w * 0.56, lawnY + 12);
    ctx.lineTo(w * 0.64, h);
    ctx.lineTo(w * 0.36, h);
    ctx.closePath();
    ctx.fill();

    // Trees & House
    CartoonArt.drawTree(ctx, w * 0.12, lawnY + 20, 0.82);
    CartoonArt.drawTree(ctx, w * 0.88, lawnY + 22, 0.78);
    CartoonArt.drawHouse(ctx, w * 0.5, lawnY + 22, Math.min(1, w / 390), phase.id === 'night');

    // Parked Family Car on the driveway side
    const car = GameState.getCurrentCar();
    ctx.save();
    ctx.translate(w * 0.84, lawnY + 46);
    ctx.scale(0.55, 0.55);
    ctx.rotate(-Math.PI / 2);
    CartoonArt.drawFamilyCar(ctx, 0, 0, car, 0);
    ctx.restore();

    // Update & Draw Actors sorted by Y
    actors.forEach((a) => {
      if (a.cheer > 0) a.cheer = Math.max(0, a.cheer - dt);
      if (Math.abs(a.targetX - a.xRatio) < 0.01) {
        if (Math.random() < 0.008) {
          a.targetX = 0.14 + Math.random() * 0.72;
        }
      } else {
        const dir = Math.sign(a.targetX - a.xRatio);
        a.xRatio += dir * a.speed * dt;
        a.walk += dt * 10;
      }
    });

    const sorted = [...actors].sort((a, b) => a.yRatio - b.yRatio);
    sorted.forEach((a) => {
      const ax = a.xRatio * w;
      const ay = a.yRatio * h;
      let shirt, hair, name, accessory = '', mood = 'happy';

      if (a.role === 'mama') {
        shirt = state.parents.mama.shirt;
        hair = state.parents.mama.hair;
        name = state.parents.mama.name;
        mood = a.cheer > 0 ? 'excited' : 'happy';
      } else if (a.role === 'baba') {
        shirt = state.parents.baba.shirt;
        hair = state.parents.baba.hair;
        name = state.parents.baba.name;
        mood = a.cheer > 0 ? 'excited' : 'happy';
      } else {
        const kid = state.kids[a.kidIdx];
        shirt = kid.shirt;
        hair = kid.hair;
        name = kid.name;
        accessory = kid.accessory;
        if (a.cheer > 0) mood = 'excited';
        else if (kid.hunger < 45) mood = 'hungry';
        else if (kid.energy < 35) mood = 'sleepy';
      }

      CartoonArt.drawCharacter(ctx, {
        x: ax,
        y: ay,
        scale: a.role === 'kid' ? 0.88 : 0.96,
        role: a.role,
        shirt,
        hair,
        accessory,
        mood,
        name,
        t,
        walkPhase: a.walk
      });

      const bubble = getBubble(a, state);
      if (bubble) {
        CartoonArt.drawThoughtBubble(ctx, ax, ay - (a.role === 'kid' ? 76 : 96), bubble);
      }
    });

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt * 1.1;
      if (p.life <= 0) {
        particles.splice(i, 1);
      } else {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.font = '18px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(p.emoji, p.x, p.y);
        ctx.restore();
      }
    }

    rafId = requestAnimationFrame(loop);
  }

  return {
    init,
    resize,
    start() {
      if (running) return;
      running = true;
      resize();
      lastTs = performance.now();
      rafId = requestAnimationFrame(loop);
    },
    stop() {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
    },
    celebrate() {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      actors.forEach((a) => { a.cheer = 1.5; });
      spawnHearts(rect.width * 0.5, rect.height * 0.55, 14);
    }
  };
})();
