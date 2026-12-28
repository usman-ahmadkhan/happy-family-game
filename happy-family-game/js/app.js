/* Happy Family — Main Application Controller */
(() => {
  const screens = {
    splash: document.getElementById('splash-screen'),
    home: document.getElementById('home-screen'),
    minigame: document.getElementById('minigame-screen')
  };

  const modalBackdrop = document.getElementById('modal-backdrop');
  const modalTitle = document.getElementById('modal-title');
  const modalBody = document.getElementById('modal-body');
  const toastEl = document.getElementById('home-toast');
  let toastTimer = null;

  function showScreen(name) {
    Object.entries(screens).forEach(([k, el]) => {
      el.classList.toggle('active', k === name);
    });
    if (name === 'home') {
      HomeScene.start();
      renderHomeUI();
    } else {
      HomeScene.stop();
    }
  }

  function showToast(msg, ms = 2200) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), ms);
  }

  function openModal(title, html) {
    modalTitle.textContent = title;
    modalBody.innerHTML = html;
    modalBackdrop.classList.remove('hidden');
  }

  function closeModal() {
    modalBackdrop.classList.add('hidden');
  }

  /* ==================== SPLASH CANVAS PREVIEW ==================== */
  function drawSplashPortrait() {
    const c = document.getElementById('splash-canvas');
    if (!c) return;
    const ctx = c.getContext('2d');
    let animId;
    const start = performance.now();

    function frame(ts) {
      if (!screens.splash.classList.contains('active')) return;
      const t = (ts - start) / 1000;
      const w = c.width;
      const h = c.height;
      const s = GameState.get();

      ctx.clearRect(0, 0, w, h);
      CartoonArt.drawSky(ctx, w, h, 'morning', t);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(0, h * 0.68, w, h);
      CartoonArt.drawHouse(ctx, w * 0.5, h * 0.72, 0.72, false);

      CartoonArt.drawCharacter(ctx, {
        x: w * 0.2, y: h * 0.82, scale: 0.85, role: 'baba',
        shirt: s.parents.baba.shirt, hair: s.parents.baba.hair, name: s.parents.baba.name, t, mood: 'excited'
      });
      CartoonArt.drawCharacter(ctx, {
        x: w * 0.8, y: h * 0.82, scale: 0.85, role: 'mama',
        shirt: s.parents.mama.shirt, hair: s.parents.mama.hair, name: s.parents.mama.name, t, mood: 'excited'
      });
      s.kids.forEach((kid, i) => {
        CartoonArt.drawCharacter(ctx, {
          x: w * (0.31 + i * 0.125), y: h * 0.88, scale: 0.72, role: 'kid',
          shirt: kid.shirt, hair: kid.hair, accessory: kid.accessory, name: kid.name, t, mood: 'happy'
        });
      });

      animId = requestAnimationFrame(frame);
    }
    animId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(animId);
  }

  /* ==================== HOME HUB UI RENDERING ==================== */
  function renderHomeUI() {
    const s = GameState.get();
    const phase = GameState.PHASES[s.phaseIdx] || GameState.PHASES[0];

    document.getElementById('hud-time-icon').textContent = phase.icon;
    document.getElementById('hud-day-label').textContent = `Day ${s.day}`;
    document.getElementById('hud-phase-label').textContent = phase.label;
    document.getElementById('hud-coins').textContent = s.coins;
    document.getElementById('hud-hearts').textContent = s.hearts;
    document.getElementById('btn-sound').textContent = SoundFX.isEnabled() ? '🔊' : '🔇';

    // Daily Missions Strip
    const missions = [
      { key: 'fed', label: '🍽️ Feed Kids', done: s.today.fed },
      { key: 'school', label: '🎒 School Run', done: s.today.school },
      { key: 'zoo', label: '🦁 Visit Zoo', done: s.today.zoo },
      { key: 'drive', label: '🚗 Long Drive', done: s.today.drive }
    ];
    document.getElementById('daily-missions').innerHTML = missions.map((m) => `
      <div class="mission-chip ${m.done ? 'done' : ''}">
        ${m.done ? '✅' : '⭕'} ${m.label}
      </div>
    `).join('');

    // 4 Kids Status Cards
    const strip = document.getElementById('kids-strip');
    strip.innerHTML = s.kids.map((k, idx) => {
      const needsHelp = k.hunger < 40 || k.energy < 35 || k.fun < 40;
      const emoji = k.hunger < 40 ? '🍔' : k.energy < 35 ? '😴' : k.fun < 40 ? '🥺' : '😊';
      return `
        <div class="kid-card ${needsHelp ? 'alert' : ''}" data-kid="${idx}">
          <div class="kid-head">
            <span class="kid-name">${k.name}</span>
            <span>${emoji}</span>
          </div>
          <div class="stat-row"><span>🍽️</span><div class="stat-bar"><div class="stat-fill hunger" style="width:${k.hunger}%"></div></div></div>
          <div class="stat-row"><span>😊</span><div class="stat-bar"><div class="stat-fill fun" style="width:${k.fun}%"></div></div></div>
          <div class="stat-row"><span>⚡</span><div class="stat-bar"><div class="stat-fill energy" style="width:${k.energy}%"></div></div></div>
        </div>
      `;
    }).join('');

    strip.querySelectorAll('.kid-card').forEach((card) => {
      card.addEventListener('click', () => {
        const kid = s.kids[Number(card.dataset.kid)];
        SoundFX.heart();
        HomeScene.celebrate();
        if (kid.hunger < 45) showToast(`${kid.name} says: "Mama/Baba, I'm hungry! 🍽️"`);
        else if (kid.energy < 35) showToast(`${kid.name} says: "I'm sleepy! Bedtime soon? 🌙"`);
        else showToast(`${kid.name} (Age ${kid.age}) gives you a big hug! ❤️`);
      });
    });
  }

  /* ==================== FAMILY SHOP MODAL ==================== */
  function openShopModal() {
    const s = GameState.get();
    const carsHtml = GameState.CARS.map((c) => {
      const owned = s.ownedCars.includes(c.id);
      const equipped = s.selectedCar === c.id;
      const btn = equipped
        ? `<button class="btn-cartoon btn-mint btn-xs" disabled>Using ✓</button>`
        : owned
        ? `<button class="btn-cartoon btn-ocean btn-xs" data-equip-car="${c.id}">Drive</button>`
        : `<button class="btn-cartoon btn-secondary btn-xs" data-buy-car="${c.id}">🪙 ${c.cost}</button>`;
      return `
        <div class="shop-item">
          <div class="shop-info">
            <span class="shop-emoji">${c.emoji}</span>
            <div>
              <div class="shop-name">${c.name}</div>
              <div class="shop-desc">${c.desc}</div>
            </div>
          </div>
          ${btn}
        </div>
      `;
    }).join('');

    const foodsHtml = GameState.FOODS.filter((f) => f.cost > 0).map((f) => {
      const unlocked = s.unlockedFoods.includes(f.id);
      const btn = unlocked
        ? `<button class="btn-cartoon btn-mint btn-xs" disabled>Unlocked ✓</button>`
        : `<button class="btn-cartoon btn-secondary btn-xs" data-buy-food="${f.id}">🪙 ${f.cost}</button>`;
      return `
        <div class="shop-item">
          <div class="shop-info">
            <span class="shop-emoji">${f.emoji}</span>
            <div>
              <div class="shop-name">${f.name}</div>
              <div class="shop-desc">+${f.hunger} Hunger • +${f.fun} Fun</div>
            </div>
          </div>
          ${btn}
        </div>
      `;
    }).join('');

    openModal(`🛍️ Family Shop (🪙 ${s.coins})`, `
      <div class="shop-section-title">🚗 Family Vehicles (School &amp; Long Drive)</div>
      ${carsHtml}
      <div class="shop-section-title">🍽️ Special Kitchen Dishes</div>
      ${foodsHtml}
    `);

    modalBody.querySelectorAll('[data-buy-car]').forEach((b) => {
      b.addEventListener('click', () => {
        const car = GameState.CARS.find((x) => x.id === b.dataset.buyCar);
        if (s.coins < car.cost) {
          SoundFX.oops();
          showToast(`Need ${car.cost - s.coins} more coins! Play mini-games 🪙`);
          return;
        }
        s.coins -= car.cost;
        s.ownedCars.push(car.id);
        s.selectedCar = car.id;
        GameState.save();
        SoundFX.fanfare();
        renderHomeUI();
        openShopModal();
      });
    });

    modalBody.querySelectorAll('[data-equip-car]').forEach((b) => {
      b.addEventListener('click', () => {
        s.selectedCar = b.dataset.equipCar;
        GameState.save();
        SoundFX.pop();
        renderHomeUI();
        openShopModal();
      });
    });

    modalBody.querySelectorAll('[data-buy-food]').forEach((b) => {
      b.addEventListener('click', () => {
        const food = GameState.FOODS.find((x) => x.id === b.dataset.buyFood);
        if (s.coins < food.cost) {
          SoundFX.oops();
          showToast(`Need ${food.cost - s.coins} more coins! 🪙`);
          return;
        }
        s.coins -= food.cost;
        s.unlockedFoods.push(food.id);
        GameState.save();
        SoundFX.coin();
        renderHomeUI();
        openShopModal();
      });
    });
  }

  /* ==================== FAMILY PHOTO ALBUM MODAL ==================== */
  function openAlbumModal() {
    const s = GameState.get();
    const cards = s.album.map((m) => `
      <div class="polaroid">
        <div class="polaroid-art" style="background:${m.color}">${m.emoji}</div>
        <div class="polaroid-cap">${m.caption}</div>
        <div class="polaroid-day">Day ${m.day}</div>
      </div>
    `).join('');

    openModal('📸 Family Photo Album', `
      <div style="font-size:12px;font-weight:800;color:#475569;text-align:center;">
        Meals: ${s.stats.totalMeals} • School: ${s.stats.totalSchool} • Zoo: ${s.stats.totalZoo} • Drive: ${s.stats.totalDriveKm}km
      </div>
      <div class="album-grid">${cards}</div>
    `);
  }

  /* ==================== FAMILY SETTINGS / RENAME MODAL ==================== */
  function openSettingsModal() {
    const s = GameState.get();
    openModal('⚙️ Customize Your Family', `
      <div class="name-field"><label>👩 Mama:</label><input id="in-mama" maxlength="14" value="${s.parents.mama.name}" /></div>
      <div class="name-field"><label>👨 Baba:</label><input id="in-baba" maxlength="14" value="${s.parents.baba.name}" /></div>
      ${s.kids.map((k, i) => `
        <div class="name-field"><label>🧒 Kid ${i + 1} (${k.age}y):</label><input id="in-kid-${i}" maxlength="14" value="${k.name}" /></div>
      `).join('')}
      <button id="btn-save-names" class="btn-cartoon btn-mint btn-md">💾 Save Family Names</button>
      <button id="btn-reset-save" class="btn-cartoon btn-white btn-xs" style="margin-top:6px;color:#dc2626;">🗑️ Reset Game Progress</button>
    `);

    document.getElementById('btn-save-names').addEventListener('click', () => {
      s.parents.mama.name = document.getElementById('in-mama').value.trim() || 'Mama';
      s.parents.baba.name = document.getElementById('in-baba').value.trim() || 'Baba';
      s.kids.forEach((k, i) => {
        k.name = document.getElementById(`in-kid-${i}`).value.trim() || k.name;
      });
      GameState.save();
      SoundFX.heart();
      closeModal();
      renderHomeUI();
      showToast('❤️ Family names saved!');
    });

    document.getElementById('btn-reset-save').addEventListener('click', () => {
      if (confirm('Start a brand-new Happy Family save from Day 1?')) {
        GameState.reset();
        closeModal();
        renderHomeUI();
        showToast('🏡 Started a fresh family adventure!');
      }
    });
  }

  /* ==================== MINI-GAME LAUNCH & REWARD ==================== */
  function launchActivity(activity) {
    SoundFX.pop();
    if (activity === 'shop') {
      openShopModal();
      return;
    }
    showScreen('minigame');
    MiniGames.start(activity, (summary) => {
      showScreen('home');
      HomeScene.celebrate();
      openModal(`${summary.icon} ${summary.title}`, `
        <div class="summary-box">
          <div class="summary-stars">⭐⭐⭐</div>
          <p style="font-size:14px;font-weight:800;">${summary.message}</p>
          <div style="display:flex;justify-content:center;gap:12px;margin-top:6px;">
            <span class="hud-pill coin-pill">+${summary.coins} 🪙</span>
            <span class="hud-pill heart-pill">+${summary.hearts} ❤️</span>
          </div>
        </div>
        <button id="btn-summary-ok" class="btn-cartoon btn-primary btn-md">🎉 Yay! Back Home</button>
      `);
      document.getElementById('btn-summary-ok').addEventListener('click', () => {
        SoundFX.pop();
        closeModal();
      });
    });
  }

  /* ==================== BOOTSTRAP ==================== */
  function boot() {
    SoundFX.setEnabled(GameState.get().soundOn);

    HomeScene.init(document.getElementById('home-canvas'), (actor) => {
      const s = GameState.get();
      s.hearts += 1;
      GameState.save();
      renderHomeUI();
      if (actor.role === 'mama') showToast(`${s.parents.mama.name}: "I love our happy family! ❤️"`);
      else if (actor.role === 'baba') showToast(`${s.parents.baba.name}: "Ready for a fun family trip? 🚗"`);
      else {
        const kid = s.kids[actor.kidIdx];
        kid.fun = GameState.clamp(kid.fun + 4);
        GameState.save();
        renderHomeUI();
        showToast(`${kid.name} giggled! 😊 +1 ❤️`);
      }
    });

    MiniGames.init({
      canvas: document.getElementById('mg-canvas'),
      controls: document.getElementById('mg-controls'),
      title: document.getElementById('mg-title'),
      subtitle: document.getElementById('mg-subtitle'),
      score: document.getElementById('mg-score-badge'),
      banner: document.getElementById('mg-banner')
    });

    document.getElementById('btn-play-start').addEventListener('click', () => {
      SoundFX.fanfare();
      showScreen('home');
      showToast('🏡 Welcome home! Feed the kids or head out together!');
    });

    document.getElementById('btn-splash-rename').addEventListener('click', () => {
      SoundFX.pop();
      openSettingsModal();
    });

    document.getElementById('btn-sound').addEventListener('click', () => {
      const on = SoundFX.toggle();
      GameState.get().soundOn = on;
      GameState.save();
      renderHomeUI();
    });

    document.getElementById('btn-album').addEventListener('click', () => {
      SoundFX.pop();
      openAlbumModal();
    });

    document.getElementById('btn-settings').addEventListener('click', () => {
      SoundFX.pop();
      openSettingsModal();
    });

    document.getElementById('btn-mg-back').addEventListener('click', () => {
      SoundFX.pop();
      MiniGames.stop();
      showScreen('home');
    });

    document.getElementById('btn-modal-close').addEventListener('click', closeModal);
    modalBackdrop.addEventListener('click', (e) => {
      if (e.target === modalBackdrop) closeModal();
    });

    document.querySelectorAll('.act-card').forEach((btn) => {
      btn.addEventListener('click', () => launchActivity(btn.dataset.activity));
    });

    // Android hardware Back button handler
    window.__handleAndroidBack = () => {
      if (!modalBackdrop.classList.contains('hidden')) {
        closeModal();
        return 'handled';
      }
      if (screens.minigame.classList.contains('active')) {
        MiniGames.stop();
        showScreen('home');
        return 'handled';
      }
      return 'exit';
    };

    // Register Service Worker for offline PWA support
    if ('serviceWorker' in navigator && !window.__HAPPY_FAMILY_ANDROID_APP) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    drawSplashPortrait();
  }

  window.addEventListener('DOMContentLoaded', boot);
})();
