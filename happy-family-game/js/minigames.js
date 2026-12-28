/* Happy Family — 5 Playable 2D Cartoon Mini-Games */
window.MiniGames = (() => {
  let canvas, ctx;
  let controlsEl, titleEl, subEl, scoreEl, bannerEl;
  let rafId = null;
  let activeGame = null;
  let onFinishCb = null;
  let lastTs = 0;
  let startTime = 0;
  let bannerTimeout = null;

  function init(els) {
    canvas = els.canvas;
    ctx = canvas.getContext('2d');
    controlsEl = els.controls;
    titleEl = els.title;
    subEl = els.subtitle;
    scoreEl = els.score;
    bannerEl = els.banner;

    window.addEventListener('resize', resize);
    window.addEventListener('keydown', handleKeyDown);
    canvas.addEventListener('pointerdown', handleCanvasTap);
  }

  function resize() {
    if (!canvas || !canvas.parentElement) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(rect.width * dpr);
    canvas.height = Math.floor(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function showBanner(text, ms = 1600) {
    if (!bannerEl) return;
    bannerEl.textContent = text;
    bannerEl.classList.remove('hidden');
    clearTimeout(bannerTimeout);
    bannerTimeout = setTimeout(() => bannerEl.classList.add('hidden'), ms);
  }

  function setScore(text) {
    if (scoreEl) scoreEl.textContent = text;
  }

  function stop() {
    SoundFX.stopRadio();
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    activeGame = null;
  }

  function start(type, onFinish) {
    stop();
    onFinishCb = onFinish;
    startTime = performance.now();
    lastTs = startTime;
    setTimeout(resize, 10);

    if (type === 'kitchen') activeGame = createKitchenGame();
    else if (type === 'school') activeGame = createSchoolGame();
    else if (type === 'zoo') activeGame = createZooGame();
    else if (type === 'drive') activeGame = createDriveGame();
    else if (type === 'bedtime') activeGame = createBedtimeGame();

    if (activeGame) {
      titleEl.textContent = activeGame.title;
      subEl.textContent = activeGame.subtitle;
      activeGame.setupControls();
      rafId = requestAnimationFrame(loop);
    }
  }

  function loop(ts) {
    if (!activeGame) return;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    const t = (ts - startTime) / 1000;
    const rect = canvas.getBoundingClientRect();
    if (rect.width > 10 && rect.height > 10) {
      activeGame.update(dt, t, rect.width, rect.height);
      activeGame.draw(ctx, rect.width, rect.height, t);
    }
    rafId = requestAnimationFrame(loop);
  }

  function handleKeyDown(e) {
    if (!activeGame || !activeGame.onKey) return;
    activeGame.onKey(e.key);
  }

  function handleCanvasTap(e) {
    if (!activeGame || !activeGame.onTap) return;
    const rect = canvas.getBoundingClientRect();
    activeGame.onTap(e.clientX - rect.left, e.clientY - rect.top, rect.width, rect.height);
  }

  function finishWithReward(summary) {
    stop();
    if (onFinishCb) onFinishCb(summary);
  }

  /* =====================================================================
     MINI-GAME 1: 🍽️ KITCHEN & FEEDING THE 4 KIDS
     ===================================================================== */
  function createKitchenGame() {
    const state = GameState.get();
    const foods = GameState.getUnlockedFoods();
    let served = 0;
    const goal = 8;
    let combo = 0;
    let coinsEarned = 0;
    let flyingDish = null;
    let particles = [];
    let completed = false;

    const orders = state.kids.map(() => foods[Math.floor(Math.random() * foods.length)]);
    const eatTimers = [0, 0, 0, 0];

    function pickNewOrder(i) {
      orders[i] = foods[Math.floor(Math.random() * foods.length)];
    }

    function serveFood(food) {
      // Find first kid craving this food (or any hungry kid if bonus)
      let targetIdx = orders.findIndex((o, idx) => o.id === food.id && eatTimers[idx] <= 0);
      if (targetIdx === -1) {
        combo = 0;
        SoundFX.oops();
        showBanner('Check the food bubbles above the kids! 🍽️', 1200);
        return;
      }

      combo += 1;
      served += 1;
      const bonus = 8 + Math.min(12, combo * 2);
      coinsEarned += bonus;
      eatTimers[targetIdx] = 1.4;
      SoundFX.chomp();

      const kid = state.kids[targetIdx];
      kid.hunger = GameState.clamp(kid.hunger + food.hunger);
      kid.fun = GameState.clamp(kid.fun + food.fun);
      GameState.save();

      flyingDish = { emoji: food.emoji, idx: targetIdx, progress: 0 };
      for (let p = 0; p < 6; p++) {
        particles.push({
          xRatio: 0.14 + targetIdx * 0.24,
          yRatio: 0.56,
          vx: (Math.random() - 0.5) * 60,
          vy: -40 - Math.random() * 40,
          life: 1,
          text: p === 0 ? `+${bonus}🪙` : '😋'
        });
      }

      setScore(`🍽️ ${served}/${goal}`);
      showBanner(`${kid.name} loved the ${food.name}! ${combo > 1 ? combo + 'x Combo!' : ''}`, 1200);

      setTimeout(() => {
        pickNewOrder(targetIdx);
      }, 950);

      if (served >= goal) {
        setTimeout(() => completeKitchen(), 900);
      }
    }

    function completeKitchen() {
      if (completed) return;
      completed = true;
      const s = GameState.get();
      const totalCoins = Math.max(20, coinsEarned + 20);
      const hearts = 8 + Math.min(8, served);
      s.coins += totalCoins;
      s.hearts += hearts;
      s.today.fed = true;
      s.today.mealsServed += served;
      s.stats.totalMeals += served;
      GameState.updateAllKids(22, 10, 4);
      GameState.save();
      SoundFX.fanfare();
      finishWithReward({
        icon: '🍽️',
        title: 'Yummy Family Meal!',
        message: `${s.parents.mama.name} & ${s.parents.baba.name} served ${served} delicious dishes to all 4 kids!`,
        coins: totalCoins,
        hearts
      });
    }

    return {
      title: '🍽️ Family Kitchen',
      subtitle: 'Tap the food each kid is asking for!',
      setupControls() {
        setScore(`🍽️ 0/${goal}`);
        controlsEl.innerHTML = `
          <div class="food-grid">
            ${foods.map((f) => `
              <button class="food-btn" data-fid="${f.id}">
                <span class="f-em">${f.emoji}</span>
                <span class="f-nm">${f.name}</span>
              </button>
            `).join('')}
          </div>
          <button id="btn-kitchen-done" class="btn-cartoon btn-mint btn-sm">✅ Finish Meal &amp; Collect Coins</button>
        `;
        controlsEl.querySelectorAll('.food-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            const f = foods.find((x) => x.id === btn.dataset.fid);
            if (f) serveFood(f);
          });
        });
        document.getElementById('btn-kitchen-done').addEventListener('click', completeKitchen);
      },
      update(dt) {
        eatTimers.forEach((v, i) => {
          if (v > 0) eatTimers[i] = Math.max(0, v - dt);
        });
        if (flyingDish) {
          flyingDish.progress += dt * 3.2;
          if (flyingDish.progress >= 1) flyingDish = null;
        }
        for (let i = particles.length - 1; i >= 0; i--) {
          particles[i].life -= dt * 1.1;
          if (particles[i].life <= 0) particles.splice(i, 1);
        }
      },
      draw(ctx, w, h, t) {
        // Warm cartoon kitchen walls
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(0, 0, w, h);

        // Kitchen tile backsplash
        ctx.fillStyle = '#fde68a';
        for (let r = 0; r < 4; r++) {
          for (let c = 0; c < 10; c++) {
            if ((r + c) % 2 === 0) ctx.fillRect(c * (w / 10), r * 26, w / 10, 26);
          }
        }

        // Sunny kitchen window
        ctx.fillStyle = '#7dd3fc';
        ctx.strokeStyle = '#2d1e2f';
        ctx.lineWidth = 3;
        CartoonArt.roundRect(ctx, w * 0.5 - 46, 16, 92, 62, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(w * 0.5 + 22, 34, 12, 0, Math.PI * 2);
        ctx.fill();

        // Mama & Baba cooking behind counter!
        CartoonArt.drawCharacter(ctx, {
          x: w * 0.24, y: h * 0.44, scale: 0.95, role: 'mama',
          shirt: state.parents.mama.shirt, hair: state.parents.mama.hair,
          name: state.parents.mama.name, t, mood: 'happy'
        });
        CartoonArt.drawCharacter(ctx, {
          x: w * 0.76, y: h * 0.44, scale: 0.95, role: 'baba',
          shirt: state.parents.baba.shirt, hair: state.parents.baba.hair,
          name: state.parents.baba.name, t, mood: 'happy'
        });

        // Counter bar
        ctx.fillStyle = '#fb923c';
        ctx.strokeStyle = '#2d1e2f';
        ctx.lineWidth = 3;
        ctx.fillRect(0, h * 0.44, w, 18);
        ctx.strokeRect(0, h * 0.44, w, 18);

        // Floor
        ctx.fillStyle = '#ffedd5';
        ctx.fillRect(0, h * 0.44 + 18, w, h);

        // Dining Table & 4 Kids seated happily
        const kidY = h * 0.84;
        state.kids.forEach((kid, idx) => {
          const kx = w * (0.14 + idx * 0.24);
          const eating = eatTimers[idx] > 0;
          CartoonArt.drawCharacter(ctx, {
            x: kx, y: kidY, scale: 0.86, role: 'kid',
            shirt: kid.shirt, hair: kid.hair, accessory: kid.accessory,
            name: kid.name, t, mood: eating ? 'eating' : 'happy'
          });
          // Craving bubble
          const bubbleText = eating ? '😋 Yum!' : `${orders[idx].emoji}`;
          CartoonArt.drawThoughtBubble(ctx, kx, kidY - 78, bubbleText);
        });

        // Wooden dining table front
        ctx.fillStyle = '#d97706';
        ctx.strokeStyle = '#2d1e2f';
        ctx.lineWidth = 3;
        CartoonArt.roundRect(ctx, 12, kidY - 12, w - 24, 24, 10);
        ctx.fill();
        ctx.stroke();

        // Plates on table
        state.kids.forEach((_, idx) => {
          const px = w * (0.14 + idx * 0.24);
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.ellipse(px, kidY - 3, 18, 6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });

        // Flying dish animation
        if (flyingDish) {
          const tx = w * (0.14 + flyingDish.idx * 0.24);
          const x = w * 0.5 + (tx - w * 0.5) * flyingDish.progress;
          const y = h * 0.42 + (kidY - 10 - h * 0.42) * flyingDish.progress - Math.sin(flyingDish.progress * Math.PI) * 55;
          ctx.font = '32px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(flyingDish.emoji, x, y);
        }

        // Floating reward particles
        particles.forEach((p) => {
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.font = 'bold 16px Nunito, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#b45309';
          ctx.fillText(p.text, p.xRatio * w + p.vx * (1 - p.life), p.yRatio * h + p.vy * (1 - p.life));
          ctx.restore();
        });
      }
    };
  }

  /* =====================================================================
     MINI-GAME 2: 🎒 TAKE KIDS TO SCHOOL (3-Lane Driving Run)
     ===================================================================== */
  function createSchoolGame() {
    const state = GameState.get();
    const car = GameState.getCurrentCar();
    const goalDist = 600;
    let dist = 0;
    let lane = 1; // 0, 1, 2
    let carXRatio = 0.5;
    let score = 0;
    let speed = 220 * car.speedBonus;
    let items = [];
    let spawnTimer = 0.5;
    let finished = false;
    let shake = 0;

    const laneX = [0.24, 0.5, 0.76];

    function moveLane(delta) {
      if (finished) return;
      lane = Math.max(0, Math.min(2, lane + delta));
      SoundFX.pop();
    }

    function completeSchool() {
      if (finished) return;
      finished = true;
      SoundFX.bell();
      const s = GameState.get();
      const coins = Math.round((35 + score) * GameState.getCarMultiplier());
      const hearts = 12;
      s.coins += coins;
      s.hearts += hearts;
      s.today.school = true;
      s.today.schoolTrips += 1;
      s.stats.totalSchool += 1;
      GameState.updateAllKids(-8, 12, -10);
      GameState.advanceTime(1);
      GameState.addMemory('🏫', `Dropped all 4 kids safely at school!`, '#fef08a');
      GameState.save();

      setTimeout(() => {
        finishWithReward({
          icon: '🏫',
          title: 'Arrived at School!',
          message: `Ding-dong! ${s.kids.map(k => k.name).join(', ')} made it to school on time with ${score} Homework Stars!`,
          coins,
          hearts
        });
      }, 950);
    }

    return {
      title: '🎒 School Drop-Off',
      subtitle: 'Steer to collect ⭐ & 🍱 and reach School!',
      setupControls() {
        setScore('⭐ 0');
        controlsEl.innerHTML = `
          <div class="drive-pad">
            <button id="btn-left" class="btn-cartoon btn-ocean steer-btn">⬅️</button>
            <button id="btn-horn" class="btn-cartoon btn-secondary btn-md">📯 Beep!</button>
            <button id="btn-right" class="btn-cartoon btn-ocean steer-btn">➡️</button>
          </div>
        `;
        document.getElementById('btn-left').addEventListener('pointerdown', () => moveLane(-1));
        document.getElementById('btn-right').addEventListener('pointerdown', () => moveLane(1));
        document.getElementById('btn-horn').addEventListener('click', () => {
          SoundFX.horn();
          showBanner('Beep-beep! Kids are waving! 👋', 1000);
        });
      },
      onKey(key) {
        if (key === 'ArrowLeft' || key === 'a') moveLane(-1);
        if (key === 'ArrowRight' || key === 'd') moveLane(1);
      },
      onTap(tx, ty, w) {
        if (tx < w * 0.45) moveLane(-1);
        else if (tx > w * 0.55) moveLane(1);
      },
      update(dt, t, w, h) {
        if (finished) return;
        if (shake > 0) shake = Math.max(0, shake - dt * 4);

        const targetX = laneX[lane];
        carXRatio += (targetX - carXRatio) * Math.min(1, dt * 12);
        dist += dt * 78;

        spawnTimer -= dt;
        if (spawnTimer <= 0 && dist < goalDist - 90) {
          spawnTimer = 0.65 + Math.random() * 0.35;
          const r = Math.random();
          const kind = r < 0.42 ? 'star' : r < 0.66 ? 'lunch' : r < 0.85 ? 'cone' : 'puddle';
          items.push({
            lane: Math.floor(Math.random() * 3),
            y: -30,
            kind,
            emoji: kind === 'star' ? '⭐' : kind === 'lunch' ? '🍱' : kind === 'cone' ? '🚧' : '💧'
          });
        }

        const carY = h * 0.78;
        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          it.y += speed * dt;
          const ix = laneX[it.lane] * w;
          const cx = carXRatio * w;
          if (Math.abs(it.y - carY) < 42 && Math.abs(ix - cx) < 38) {
            if (it.kind === 'star' || it.kind === 'lunch') {
              score += it.kind === 'lunch' ? 15 : 10;
              SoundFX.coin();
              setScore(`⭐ ${score}`);
            } else {
              shake = 1;
              SoundFX.oops();
              showBanner('Bump! Watch the road, Baba! 😅', 900);
            }
            items.splice(i, 1);
          } else if (it.y > h + 40) {
            items.splice(i, 1);
          }
        }

        if (dist >= goalDist) {
          completeSchool();
        }
      },
      draw(ctx, w, h, t) {
        ctx.save();
        if (shake > 0) {
          ctx.translate((Math.random() - 0.5) * 8 * shake, (Math.random() - 0.5) * 6 * shake);
        }

        // Grass shoulders
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(0, 0, w, h);

        // Neighborhood Road
        const roadW = w * 0.78;
        const roadX = (w - roadW) / 2;
        ctx.fillStyle = '#475569';
        ctx.fillRect(roadX, 0, roadW, h);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(roadX, 0, 5, h);
        ctx.fillRect(roadX + roadW - 5, 0, 5, h);

        // Animated lane dividers
        ctx.fillStyle = '#ffffff';
        const dashOffset = (dist * 4) % 52;
        [roadX + roadW / 3, roadX + (roadW * 2) / 3].forEach((lx) => {
          for (let y = -52 + dashOffset; y < h; y += 52) {
            ctx.fillRect(lx - 2.5, y, 5, 28);
          }
        });

        // Passing roadside trees & houses
        const treeOff = (dist * 3.2) % 120;
        for (let y = -100 + treeOff; y < h + 60; y += 120) {
          CartoonArt.drawTree(ctx, roadX * 0.45, y, 0.52);
          CartoonArt.drawTree(ctx, w - roadX * 0.45, y + 40, 0.52);
        }

        // School Gate appearing near finish!
        if (dist > goalDist - 140) {
          const sy = Math.min(h * 0.28, (dist - (goalDist - 140)) * 2.2 - 80);
          ctx.fillStyle = '#fef08a';
          ctx.strokeStyle = '#2d1e2f';
          ctx.lineWidth = 3;
          CartoonArt.roundRect(ctx, roadX - 10, sy - 50, roadW + 20, 56, 12);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#b45309';
          ctx.font = 'bold 18px Nunito, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('🏫 SUNNY PRIMARY SCHOOL 🏫', w * 0.5, sy - 16);
        }

        // Collectibles & obstacles
        ctx.font = '32px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        items.forEach((it) => {
          ctx.fillText(it.emoji, laneX[it.lane] * w, it.y);
        });

        // Family Car
        CartoonArt.drawFamilyCar(ctx, carXRatio * w, h * 0.78, car, t);

        // Progress Bar at top
        const pct = Math.min(1, dist / goalDist);
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.strokeStyle = '#2d1e2f';
        ctx.lineWidth = 2.5;
        CartoonArt.roundRect(ctx, 16, 12, w - 32, 22, 11);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#22c55e';
        CartoonArt.roundRect(ctx, 18, 14, Math.max(12, (w - 36) * pct), 18, 9);
        ctx.fill();
        ctx.fillStyle = '#1e293b';
        ctx.font = 'bold 11px Nunito, sans-serif';
        ctx.fillText(`🚗 ${Math.round(pct * 100)}% to School 🏫`, w * 0.5, 23);

        ctx.restore();
      }
    };
  }

  /* =====================================================================
     MINI-GAME 3: 🦁 FAMILY ZOO ADVENTURE
     ===================================================================== */
  function createZooGame() {
    const state = GameState.get();
    const animals = GameState.ZOO_ANIMALS;
    let currentIdx = 0;
    let fedSet = new Set();
    let coinsEarned = 0;
    let excitedTimer = 0;
    let flashTimer = 0;
    let treatAnim = null;
    let quoteText = '';
    let quoteTimer = 0;
    let completed = false;

    function selectAnimal(idx) {
      currentIdx = idx;
      excitedTimer = 0.5;
      SoundFX.pop();
      updateTabs();
    }

    function updateTabs() {
      controlsEl.querySelectorAll('.zoo-tab').forEach((b, i) => {
        b.classList.toggle('active', i === currentIdx);
      });
      const a = animals[currentIdx];
      const feedBtn = document.getElementById('btn-zoo-feed');
      if (feedBtn) feedBtn.textContent = `${a.treat} Feed ${a.treatName}`;
    }

    function feedAnimal() {
      const a = animals[currentIdx];
      treatAnim = { emoji: a.treat, progress: 0 };
      excitedTimer = 2.0;
      quoteText = a.quote;
      quoteTimer = 2.1;
      SoundFX.animal(a.id);

      const firstTime = !fedSet.has(a.id);
      fedSet.add(a.id);
      coinsEarned += firstTime ? 18 : 6;
      setScore(`🦁 ${fedSet.size}/${animals.length}`);
      showBanner(`${a.name} loved the ${a.treatName}! +${firstTime ? 18 : 6}🪙`, 1300);
    }

    function takeSelfie() {
      const a = animals[currentIdx];
      flashTimer = 0.45;
      SoundFX.shutter();
      coinsEarned += 10;
      GameState.addMemory(a.emoji, `Family Zoo selfie with ${a.name}!`, a.bg);
      showBanner(`📸 Saved selfie with ${a.name} to Album!`, 1500);
    }

    function finishZoo() {
      if (completed) return;
      completed = true;
      const s = GameState.get();
      const totalCoins = Math.max(25, coinsEarned + (fedSet.size === animals.length ? 30 : 0));
      const hearts = 12 + fedSet.size * 2;
      s.coins += totalCoins;
      s.hearts += hearts;
      s.today.zoo = true;
      s.today.zooVisits += 1;
      s.stats.totalZoo += 1;
      GameState.updateAllKids(-6, 34, -12);
      GameState.advanceTime(1);
      GameState.save();
      SoundFX.fanfare();
      finishWithReward({
        icon: '🦁',
        title: 'Wonderful Zoo Visit!',
        message: `All 4 kids fed ${fedSet.size}/${animals.length} cute animals and took family photos!`,
        coins: totalCoins,
        hearts
      });
    }

    return {
      title: '🦁 Sunny Family Zoo',
      subtitle: 'Visit all 6 animals, feed treats & snap selfies!',
      setupControls() {
        setScore(`🦁 0/${animals.length}`);
        controlsEl.innerHTML = `
          <div class="zoo-tabs">
            ${animals.map((a, i) => `<button class="zoo-tab ${i === 0 ? 'active' : ''}" data-idx="${i}">${a.emoji}</button>`).join('')}
          </div>
          <div class="zoo-actions">
            <button id="btn-zoo-feed" class="btn-cartoon btn-secondary btn-sm">🥩 Feed Meat</button>
            <button id="btn-zoo-photo" class="btn-cartoon btn-ocean btn-sm">📸 Selfie</button>
            <button id="btn-zoo-done" class="btn-cartoon btn-mint btn-sm">✅ Finish</button>
          </div>
        `;
        controlsEl.querySelectorAll('.zoo-tab').forEach((btn) => {
          btn.addEventListener('click', () => selectAnimal(Number(btn.dataset.idx)));
        });
        document.getElementById('btn-zoo-feed').addEventListener('click', feedAnimal);
        document.getElementById('btn-zoo-photo').addEventListener('click', takeSelfie);
        document.getElementById('btn-zoo-done').addEventListener('click', finishZoo);
        updateTabs();
      },
      onTap() {
        feedAnimal();
      },
      update(dt) {
        if (excitedTimer > 0) excitedTimer = Math.max(0, excitedTimer - dt);
        if (flashTimer > 0) flashTimer = Math.max(0, flashTimer - dt);
        if (quoteTimer > 0) quoteTimer = Math.max(0, quoteTimer - dt);
        if (treatAnim) {
          treatAnim.progress += dt * 2.6;
          if (treatAnim.progress >= 1) treatAnim = null;
        }
      },
      draw(ctx, w, h, t) {
        const a = animals[currentIdx];

        // Habitat Sky & Backdrop
        ctx.fillStyle = a.bg;
        ctx.fillRect(0, 0, w, h);

        // Sun & clouds
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(w - 42, 38, 20, 0, Math.PI * 2);
        ctx.fill();
        CartoonArt.drawCloud(ctx, 26, 36, 0.7);

        // Habitat Ground
        ctx.fillStyle = a.id === 'penguin' ? '#bae6fd' : a.id === 'lion' ? '#fcd34d' : '#86efac';
        ctx.fillRect(0, h * 0.44, w, h * 0.24);

        // Enclosure Signboard
        ctx.fillStyle = '#fffbeb';
        ctx.strokeStyle = '#7c2d12';
        ctx.lineWidth = 3;
        CartoonArt.roundRect(ctx, w * 0.5 - 92, 12, 184, 32, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#7c2d12';
        ctx.font = 'bold 14px Nunito, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${a.emoji} ${a.name}`, w * 0.5, 28);

        // Animated Zoo Animal!
        CartoonArt.drawZooAnimal(ctx, a.id, w * 0.5, h * 0.48, t, excitedTimer);

        if (quoteTimer > 0) {
          CartoonArt.drawThoughtBubble(ctx, w * 0.5, h * 0.24, quoteText);
        }

        // Wooden Zoo Fence
        ctx.fillStyle = '#b45309';
        ctx.strokeStyle = '#2d1e2f';
        ctx.lineWidth = 2.5;
        const fenceY = h * 0.63;
        ctx.fillRect(0, fenceY, w, 8);
        ctx.fillRect(0, fenceY + 18, w, 8);
        for (let fx = 14; fx < w; fx += 44) {
          ctx.fillRect(fx, fenceY - 8, 10, 44);
          ctx.strokeRect(fx, fenceY - 8, 10, 44);
        }

        // Zoo walkway
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(0, fenceY + 34, w, h);

        // Mama, Baba & all 4 kids cheering in front of enclosure!
        const mood = excitedTimer > 0 ? 'excited' : 'happy';
        CartoonArt.drawCharacter(ctx, {
          x: w * 0.12, y: h * 0.9, scale: 0.82, role: 'baba',
          shirt: state.parents.baba.shirt, hair: state.parents.baba.hair, name: state.parents.baba.name, t, mood
        });
        CartoonArt.drawCharacter(ctx, {
          x: w * 0.88, y: h * 0.9, scale: 0.82, role: 'mama',
          shirt: state.parents.mama.shirt, hair: state.parents.mama.hair, name: state.parents.mama.name, t, mood
        });
        state.kids.forEach((kid, i) => {
          CartoonArt.drawCharacter(ctx, {
            x: w * (0.28 + i * 0.145), y: h * 0.92, scale: 0.72, role: 'kid',
            shirt: kid.shirt, hair: kid.hair, accessory: kid.accessory, name: kid.name, t, mood
          });
        });

        // Tossed treat arc
        if (treatAnim) {
          const p = treatAnim.progress;
          const x = w * 0.5;
          const y = h * 0.82 + (h * 0.42 - h * 0.82) * p - Math.sin(p * Math.PI) * 60;
          ctx.font = '32px sans-serif';
          ctx.fillText(treatAnim.emoji, x, y);
        }

        // Camera flash
        if (flashTimer > 0) {
          ctx.fillStyle = `rgba(255,255,255,${flashTimer * 2})`;
          ctx.fillRect(0, 0, w, h);
        }
      }
    };
  }

  /* =====================================================================
     MINI-GAME 4: 🚗 SCENIC LONG DRIVE ROAD TRIP
     ===================================================================== */
  function createDriveGame() {
    const car = GameState.getCurrentCar();
    const laneX = [0.24, 0.5, 0.76];
    let lane = 1;
    let carXRatio = 0.5;
    let dist = 0; // meters
    let coinsCollected = 0;
    let snacksCollected = 0;
    let fuel = 100;
    let speed = 235 * car.speedBonus;
    let items = [];
    let spawnTimer = 0.5;
    let radioOn = false;
    let pitStopTimer = 0;
    let shake = 0;
    let photosTaken = 0;
    let completed = false;

    const biomes = [
      { name: '🌳 Green Countryside', side: '#4ade80', tree: '🌳', min: 0 },
      { name: '🏔️ Mountain Highway', side: '#86efac', tree: '🌲', min: 400 },
      { name: '🏖️ Sunny Beach Coast', side: '#fde68a', tree: '🌴', min: 800 },
      { name: '🌅 Sunset Cruise', side: '#fdba74', tree: '🌴', min: 1200 }
    ];

    function getBiome() {
      for (let i = biomes.length - 1; i >= 0; i--) {
        if (dist >= biomes[i].min) return biomes[i];
      }
      return biomes[0];
    }

    function moveLane(delta) {
      if (pitStopTimer > 0) return;
      lane = Math.max(0, Math.min(2, lane + delta));
      SoundFX.pop();
    }

    function finishDrive() {
      if (completed) return;
      completed = true;
      SoundFX.stopRadio();
      const s = GameState.get();
      const km = Math.max(0.2, +(dist / 1000).toFixed(1));
      const bonus = Math.round((25 + coinsCollected + Math.floor(dist / 35)) * GameState.getCarMultiplier());
      const hearts = 10 + Math.min(12, Math.floor(dist / 160));
      s.coins += bonus;
      s.hearts += hearts;
      s.today.drive = true;
      s.today.driveBest = Math.max(s.today.driveBest, Math.round(dist));
      s.stats.totalDriveKm = +(s.stats.totalDriveKm + km).toFixed(1);
      GameState.updateAllKids(snacksCollected * 4 - 4, 32, -8);
      GameState.advanceTime(1);
      GameState.addMemory('🚗', `Long drive (${Math.round(dist)}m) through ${getBiome().name}!`, '#dbeafe');
      GameState.save();
      SoundFX.fanfare();
      finishWithReward({
        icon: '🚗',
        title: 'Awesome Long Drive!',
        message: `Mama, Baba & all 4 kids cruised ${Math.round(dist)}m, shared ${snacksCollected} road snacks & snapped ${photosTaken} scenic views!`,
        coins: bonus,
        hearts
      });
    }

    return {
      title: '🚗 Family Long Drive',
      subtitle: 'Collect 🪙 🍿 ⛽ 📸 & enjoy scenic highways!',
      setupControls() {
        setScore('0m • ⛽100%');
        controlsEl.innerHTML = `
          <div class="drive-pad">
            <button id="btn-d-left" class="btn-cartoon btn-ocean steer-btn">⬅️</button>
            <div style="display:flex;flex-direction:column;gap:5px;">
              <button id="btn-d-radio" class="btn-cartoon btn-secondary btn-xs">🎵 Radio: Off</button>
              <button id="btn-d-pit" class="btn-cartoon btn-white btn-xs">🍦 Pit Stop</button>
              <button id="btn-d-done" class="btn-cartoon btn-mint btn-xs">🏁 Finish</button>
            </div>
            <button id="btn-d-right" class="btn-cartoon btn-ocean steer-btn">➡️</button>
          </div>
        `;
        document.getElementById('btn-d-left').addEventListener('pointerdown', () => moveLane(-1));
        document.getElementById('btn-d-right').addEventListener('pointerdown', () => moveLane(1));
        document.getElementById('btn-d-radio').addEventListener('click', (e) => {
          radioOn = !radioOn;
          e.target.textContent = radioOn ? '🎵 Radio: ON!' : '🎵 Radio: Off';
          if (radioOn) {
            SoundFX.startRadio();
            showBanner('🎶 Family sing-along time! 🎶', 1300);
          } else {
            SoundFX.stopRadio();
          }
        });
        document.getElementById('btn-d-pit').addEventListener('click', () => {
          pitStopTimer = 2.0;
          fuel = 100;
          snacksCollected += 1;
          SoundFX.heart();
          showBanner('🍦 Roadside Chai & Ice Cream Pit Stop! Fuel Full! ⛽', 1900);
        });
        document.getElementById('btn-d-done').addEventListener('click', finishDrive);
      },
      onKey(key) {
        if (key === 'ArrowLeft' || key === 'a') moveLane(-1);
        if (key === 'ArrowRight' || key === 'd') moveLane(1);
      },
      onTap(tx, ty, w) {
        if (tx < w * 0.45) moveLane(-1);
        else if (tx > w * 0.55) moveLane(1);
      },
      update(dt, t, w, h) {
        if (pitStopTimer > 0) {
          pitStopTimer = Math.max(0, pitStopTimer - dt);
          setScore(`${Math.round(dist)}m • ⛽${Math.round(fuel)}%`);
          return;
        }
        if (shake > 0) shake = Math.max(0, shake - dt * 4);

        carXRatio += (laneX[lane] - carXRatio) * Math.min(1, dt * 12);
        dist += dt * 85;
        fuel = Math.max(0, fuel - dt * 3.8);
        setScore(`${Math.round(dist)}m • ⛽${Math.round(fuel)}%`);

        if (fuel <= 0) {
          showBanner('⛽ Out of fuel! Pulling into home safely!', 1200);
          finishDrive();
          return;
        }

        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnTimer = 0.55 + Math.random() * 0.35;
          const r = Math.random();
          let kind = 'coin', emoji = '🪙';
          if (r < 0.36) { kind = 'coin'; emoji = '🪙'; }
          else if (r < 0.56) { kind = 'snack'; emoji = '🍿'; }
          else if (r < 0.72) { kind = 'fuel'; emoji = '⛽'; }
          else if (r < 0.80) { kind = 'camera'; emoji = '📸'; }
          else { kind = 'rock'; emoji = '🪨'; }
          items.push({ lane: Math.floor(Math.random() * 3), y: -30, kind, emoji });
        }

        const carY = h * 0.78;
        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          it.y += speed * dt;
          if (Math.abs(it.y - carY) < 42 && Math.abs(laneX[it.lane] * w - carXRatio * w) < 38) {
            if (it.kind === 'coin') {
              coinsCollected += 6;
              SoundFX.coin();
            } else if (it.kind === 'snack') {
              snacksCollected += 1;
              SoundFX.chomp();
              showBanner('🍿 Kids love road snacks! Happy +10', 900);
            } else if (it.kind === 'fuel') {
              fuel = Math.min(100, fuel + 32);
              SoundFX.heart();
              showBanner('⛽ Fuel tank refilled!', 900);
            } else if (it.kind === 'camera') {
              photosTaken += 1;
              coinsCollected += 12;
              SoundFX.shutter();
              GameState.addMemory('🌄', `Scenic view on our ${getBiome().name} drive!`, '#fde68a');
              showBanner('📸 Beautiful family road trip photo!', 1200);
            } else {
              shake = 1;
              fuel = Math.max(0, fuel - 8);
              SoundFX.oops();
              showBanner('Bump! Careful on the highway! 🪨', 900);
            }
            items.splice(i, 1);
          } else if (it.y > h + 40) {
            items.splice(i, 1);
          }
        }
      },
      draw(ctx, w, h, t) {
        const biome = getBiome();
        ctx.save();
        if (shake > 0) ctx.translate((Math.random() - 0.5) * 8 * shake, 0);

        // Scenic side terrain
        ctx.fillStyle = biome.side;
        ctx.fillRect(0, 0, w, h);

        // Highway
        const roadW = w * 0.76;
        const roadX = (w - roadW) / 2;
        ctx.fillStyle = '#334155';
        ctx.fillRect(roadX, 0, roadW, h);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(roadX, 0, 5, h);
        ctx.fillRect(roadX + roadW - 5, 0, 5, h);

        // Lane dashes
        ctx.fillStyle = '#fff';
        const dashOff = (dist * 4.5) % 54;
        [roadX + roadW / 3, roadX + (roadW * 2) / 3].forEach((lx) => {
          for (let y = -54 + dashOff; y < h; y += 54) ctx.fillRect(lx - 2.5, y, 5, 28);
        });

        // Passing scenery emojis
        ctx.font = '28px sans-serif';
        ctx.textAlign = 'center';
        const scenOff = (dist * 3.5) % 110;
        for (let y = -90 + scenOff; y < h + 50; y += 110) {
          ctx.fillText(biome.tree, roadX * 0.48, y);
          ctx.fillText(biome.tree, w - roadX * 0.48, y + 48);
        }

        // Biome Pill at top
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.strokeStyle = '#2d1e2f';
        ctx.lineWidth = 2.5;
        CartoonArt.roundRect(ctx, w * 0.5 - 102, 10, 204, 26, 13);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#1e293b';
        ctx.font = 'bold 12px Nunito, sans-serif';
        ctx.textBaseline = 'middle';
        ctx.fillText(biome.name, w * 0.5, 23);

        // Items
        ctx.font = '30px sans-serif';
        items.forEach((it) => ctx.fillText(it.emoji, laneX[it.lane] * w, it.y));

        // Family Car
        CartoonArt.drawFamilyCar(ctx, carXRatio * w, h * 0.78, car, t);

        if (pitStopTimer > 0) {
          ctx.fillStyle = 'rgba(255, 251, 235, 0.9)';
          CartoonArt.roundRect(ctx, w * 0.14, h * 0.36, w * 0.72, 74, 18);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#92400e';
          ctx.font = 'bold 16px Nunito, sans-serif';
          ctx.fillText('🍦 Cozy Pit Stop! ☕', w * 0.5, h * 0.36 + 26);
          ctx.font = 'bold 12px Nunito, sans-serif';
          ctx.fillText('Ice cream for kids & chai for Mama & Baba!', w * 0.5, h * 0.36 + 50);
        }

        ctx.restore();
      }
    };
  }

  /* =====================================================================
     MINI-GAME 5: 🌙 BEDTIME TUCK-IN & NEXT DAY
     ===================================================================== */
  function createBedtimeGame() {
    const state = GameState.get();
    const tucked = [false, false, false, false];
    let lampOff = false;
    let completed = false;

    function tuckKid(idx) {
      if (tucked[idx]) return;
      tucked[idx] = true;
      SoundFX.pop();
      const count = tucked.filter(Boolean).length;
      setScore(`🌙 ${count}/4`);
      if (count === 4) {
        lampOff = true;
        SoundFX.lullaby();
        showBanner('Sweet dreams, little ones! 🌙✨', 2000);
      }
    }

    function finishNight() {
      if (completed) return;
      completed = true;
      const s = GameState.get();
      const missionsDone = [s.today.fed, s.today.school, s.today.zoo, s.today.drive].filter(Boolean).length;
      const bonusCoins = 20 + missionsDone * 15;
      const bonusHearts = 6 + missionsDone * 4;
      s.coins += bonusCoins;
      s.hearts += bonusHearts;
      const finishedDay = s.day;
      GameState.startNewDay();
      SoundFX.fanfare();
      finishWithReward({
        icon: '☀️',
        title: `Good Morning! Day ${finishedDay + 1}`,
        message: `Day ${finishedDay} complete (${missionsDone}/4 family goals done)! All 4 kids slept soundly and woke up full of energy!`,
        coins: bonusCoins,
        hearts: bonusHearts
      });
    }

    return {
      title: '🌙 Cozy Bedtime',
      subtitle: 'Tap each kid to tuck them into bed!',
      setupControls() {
        setScore('🌙 0/4');
        controlsEl.innerHTML = `
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <button id="btn-tuck-all" class="btn-cartoon btn-secondary btn-md">🛏️ Tuck All In</button>
            <button id="btn-lullaby" class="btn-cartoon btn-ocean btn-md">🎵 Lullaby</button>
          </div>
          <button id="btn-next-day" class="btn-cartoon btn-mint btn-md">☀️ Sleep &amp; Wake Up Tomorrow</button>
        `;
        document.getElementById('btn-tuck-all').addEventListener('click', () => {
          [0, 1, 2, 3].forEach(tuckKid);
        });
        document.getElementById('btn-lullaby').addEventListener('click', () => {
          SoundFX.lullaby();
          showBanner('🎶 Mama & Baba sing a sweet lullaby 🎶', 1800);
        });
        document.getElementById('btn-next-day').addEventListener('click', finishNight);
      },
      onTap(tx, ty, w) {
        const idx = Math.min(3, Math.max(0, Math.floor((tx / w) * 4)));
        tuckKid(idx);
      },
      update() {},
      draw(ctx, w, h, t) {
        // Bedroom wall (dims when lampOff!)
        ctx.fillStyle = lampOff ? '#1e1b4b' : '#312e81';
        ctx.fillRect(0, 0, w, h);

        // Starry bedroom window
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 3;
        CartoonArt.roundRect(ctx, w * 0.5 - 52, 18, 104, 68, 12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(w * 0.5 + 20, 42, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(w * 0.5 + 26, 39, 11, 0, Math.PI * 2);
        ctx.fill();

        // Mama & Baba watching warmly
        CartoonArt.drawCharacter(ctx, {
          x: w * 0.25, y: h * 0.48, scale: 0.9, role: 'mama',
          shirt: state.parents.mama.shirt, hair: state.parents.mama.hair, name: state.parents.mama.name, t
        });
        CartoonArt.drawCharacter(ctx, {
          x: w * 0.75, y: h * 0.48, scale: 0.9, role: 'baba',
          shirt: state.parents.baba.shirt, hair: state.parents.baba.hair, name: state.parents.baba.name, t
        });

        // Floor rug
        ctx.fillStyle = '#4c1d95';
        ctx.fillRect(0, h * 0.52, w, h);

        // 4 Kids' Beds
        const blanketColors = ['#ef4444', '#facc15', '#22c55e', '#c084fc'];
        state.kids.forEach((kid, i) => {
          const bx = w * (0.13 + i * 0.245);
          const by = h * 0.84;

          // Bed headboard & mattress
          ctx.fillStyle = '#92400e';
          ctx.strokeStyle = '#1e1b4b';
          ctx.lineWidth = 2.5;
          CartoonArt.roundRect(ctx, bx - 30, by - 58, 60, 64, 10);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#f8fafc';
          CartoonArt.roundRect(ctx, bx - 25, by - 46, 50, 46, 8);
          ctx.fill();

          // Kid in bed
          CartoonArt.drawCharacter(ctx, {
            x: bx, y: by - 6, scale: 0.72, role: 'kid',
            shirt: kid.shirt, hair: kid.hair, accessory: kid.accessory,
            name: kid.name, t, mood: tucked[i] ? 'sleepy' : 'happy'
          });

          // Cozy blanket when tucked in!
          if (tucked[i]) {
            ctx.fillStyle = blanketColors[i];
            CartoonArt.roundRect(ctx, bx - 26, by - 26, 52, 32, 8);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = 'bold 14px Nunito, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('Zzz', bx + 12, by - 64 - Math.sin(t * 2 + i) * 6);
          } else {
            CartoonArt.drawThoughtBubble(ctx, bx, by - 72, '🛏️ Tap!');
          }
        });
      }
    };
  }

  return { init, start, stop, resize };
})();
