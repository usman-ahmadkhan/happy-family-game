/* Happy Family — Cute 2D Cartoon Canvas Art Renderer */
window.CartoonArt = (() => {
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawSky(ctx, w, h, phaseId, t) {
    const g = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    if (phaseId === 'morning') {
      g.addColorStop(0, '#38bdf8');
      g.addColorStop(1, '#bae6fd');
    } else if (phaseId === 'afternoon') {
      g.addColorStop(0, '#0ea5e9');
      g.addColorStop(1, '#fef08a');
    } else if (phaseId === 'evening') {
      g.addColorStop(0, '#7c3aed');
      g.addColorStop(0.55, '#fb7185');
      g.addColorStop(1, '#fde047');
    } else {
      g.addColorStop(0, '#0f172a');
      g.addColorStop(1, '#312e81');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    if (phaseId === 'night') {
      // Twinkling stars & crescent moon
      ctx.fillStyle = '#fef9c3';
      for (let i = 0; i < 24; i++) {
        const sx = (i * 73 + 19) % w;
        const sy = (i * 41 + 15) % (h * 0.45);
        const r = 1.3 + Math.sin(t * 3 + i) * 0.8;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(0.5, r), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(w - 54, 48, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath();
      ctx.arc(w - 46, 43, 18, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Cheerful sun
      const sunY = phaseId === 'evening' ? h * 0.32 : 48;
      ctx.fillStyle = 'rgba(254, 240, 138, 0.35)';
      ctx.beginPath();
      ctx.arc(w - 54, sunY, 34 + Math.sin(t * 2) * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(w - 54, sunY, 24, 0, Math.PI * 2);
      ctx.fill();

      // Fluffy clouds
      drawCloud(ctx, ((t * 14) % (w + 120)) - 60, 42, 0.85);
      drawCloud(ctx, ((t * 9 + 180) % (w + 140)) - 70, 74, 0.65);
    }
  }

  function drawCloud(ctx, x, y, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.arc(20, -6, 22, 0, Math.PI * 2);
    ctx.arc(42, 0, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHouse(ctx, cx, groundY, scale = 1, isNight = false) {
    ctx.save();
    ctx.translate(cx, groundY);
    ctx.scale(scale, scale);

    // Wall
    ctx.fillStyle = '#fffbeb';
    ctx.strokeStyle = '#2d1e2f';
    ctx.lineWidth = 3.5;
    roundRect(ctx, -78, -96, 156, 96, 10);
    ctx.fill();
    ctx.stroke();

    // Roof
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(-94, -92);
    ctx.lineTo(0, -158);
    ctx.lineTo(94, -92);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Chimney
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(42, -148, 22, 34);
    ctx.strokeRect(42, -148, 22, 34);

    // Door
    ctx.fillStyle = '#b45309';
    roundRect(ctx, -20, -56, 40, 56, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(10, -28, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Windows
    const winColor = isNight ? '#fef08a' : '#7dd3fc';
    [[-62, -72], [30, -72]].forEach(([wx, wy]) => {
      ctx.fillStyle = winColor;
      roundRect(ctx, wx, wy, 32, 30, 6);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(wx + 16, wy);
      ctx.lineTo(wx + 16, wy + 30);
      ctx.moveTo(wx, wy + 15);
      ctx.lineTo(wx + 32, wy + 15);
      ctx.stroke();
    });

    // Little heart plaque above door
    ctx.fillStyle = '#ef4444';
    ctx.font = '16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('❤️', 0, -68);

    ctx.restore();
  }

  function drawTree(ctx, x, y, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#92400e';
    ctx.strokeStyle = '#2d1e2f';
    ctx.lineWidth = 3;
    roundRect(ctx, -8, -42, 16, 42, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(0, -60, 26, 0, Math.PI * 2);
    ctx.arc(-18, -46, 20, 0, Math.PI * 2);
    ctx.arc(18, -46, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Draw Mama, Baba, or any of the 4 Kids as a cute animated cartoon character!
   */
  function drawCharacter(ctx, cfg) {
    const {
      x, y,
      scale = 1,
      role = 'kid', // 'mama' | 'baba' | 'kid'
      shirt = '#ef4444',
      hair = '#1e293b',
      accessory = '',
      mood = 'happy', // 'happy' | 'hungry' | 'sleepy' | 'excited' | 'eating'
      name = '',
      t = 0,
      walkPhase = 0,
      showLabel = true
    } = cfg;

    const bounce = Math.abs(Math.sin(t * 3.6 + x * 0.05)) * (mood === 'excited' ? 6 : 2.5);
    const isParent = role === 'mama' || role === 'baba';
    const headR = isParent ? 20 : 16;
    const bodyW = isParent ? 30 : 24;
    const bodyH = isParent ? 34 : 24;

    ctx.save();
    ctx.translate(x, y - bounce);
    ctx.scale(scale, scale);

    // Soft shadow on ground
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath();
    ctx.ellipse(0, bounce + 3, bodyW * 0.65, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Animated little legs
    const legSwing = Math.sin(walkPhase) * 5;
    ctx.strokeStyle = '#2d1e2f';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -10);
    ctx.lineTo(-6 - legSwing, 0);
    ctx.moveTo(6, -10);
    ctx.lineTo(6 + legSwing, 0);
    ctx.stroke();

    // Body / Shirt
    ctx.fillStyle = shirt;
    ctx.strokeStyle = '#2d1e2f';
    ctx.lineWidth = 3;
    roundRect(ctx, -bodyW / 2, -10 - bodyH, bodyW, bodyH, 10);
    ctx.fill();
    ctx.stroke();

    // Little arms (waving when excited!)
    const armWave = mood === 'excited' ? -14 + Math.sin(t * 14) * 6 : Math.sin(t * 2.5) * 3;
    ctx.strokeStyle = '#fed7aa';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-bodyW / 2 + 2, -10 - bodyH + 10);
    ctx.lineTo(-bodyW / 2 - 9, -10 - bodyH + 16 + armWave);
    ctx.moveTo(bodyW / 2 - 2, -10 - bodyH + 10);
    ctx.lineTo(bodyW / 2 + 9, -10 - bodyH + 16 - armWave * 0.5);
    ctx.stroke();

    // Hair back accessories (Mama bun / pigtails)
    const headY = -10 - bodyH - headR + 3;
    ctx.fillStyle = hair;
    ctx.strokeStyle = '#2d1e2f';
    ctx.lineWidth = 2.6;
    if (role === 'mama') {
      ctx.beginPath();
      ctx.arc(0, headY - headR - 4, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (accessory === 'pigtails') {
      ctx.beginPath();
      ctx.arc(-headR - 3, headY - 2, 7, 0, Math.PI * 2);
      ctx.arc(headR + 3, headY - 2, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Head
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.arc(0, headY, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rosy cheeks
    ctx.fillStyle = 'rgba(244, 63, 94, 0.35)';
    ctx.beginPath();
    ctx.arc(-headR * 0.52, headY + 4, 4, 0, Math.PI * 2);
    ctx.arc(headR * 0.52, headY + 4, 4, 0, Math.PI * 2);
    ctx.fill();

    // Hair top / Cap / Bow
    if (accessory === 'cap') {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(0, headY - 3, headR, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(-headR - 2, headY - 6, headR * 2 + 8, 5);
    } else {
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.arc(0, headY - 3, headR, Math.PI * 1.05, Math.PI * 1.95);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    if (accessory === 'bow') {
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.ellipse(-5, headY - headR - 1, 6, 4, -0.3, 0, Math.PI * 2);
      ctx.ellipse(5, headY - headR - 1, 6, 4, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Baba glasses & cute neat beard
    if (role === 'baba') {
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.strokeRect(-11, headY - 5, 9, 7);
      ctx.strokeRect(2, headY - 5, 9, 7);
      ctx.beginPath();
      ctx.moveTo(-2, headY - 2);
      ctx.lineTo(2, headY - 2);
      ctx.stroke();
    }

    // Eyes (with occasional blink!)
    const blinking = Math.sin(t * 2.1 + x) > 0.96 || mood === 'sleepy';
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.2;
    if (blinking) {
      ctx.beginPath();
      ctx.moveTo(-8, headY);
      ctx.lineTo(-4, headY);
      ctx.moveTo(4, headY);
      ctx.lineTo(8, headY);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(-6.5, headY - 1, 2.6, 0, Math.PI * 2);
      ctx.arc(6.5, headY - 1, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(-7.3, headY - 2, 1, 0, Math.PI * 2);
      ctx.arc(5.7, headY - 2, 1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Mouth based on mood
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    if (mood === 'eating') {
      ctx.fillStyle = '#ef4444';
      const open = 3 + Math.abs(Math.sin(t * 16)) * 4;
      ctx.ellipse(0, headY + 7, 5, open, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (mood === 'hungry') {
      ctx.arc(0, headY + 11, 5, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else if (mood === 'sleepy') {
      ctx.arc(0, headY + 8, 3, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.arc(0, headY + 5, 6, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }

    // Name Tag Pill
    if (showLabel && name) {
      ctx.font = 'bold 11px Nunito, sans-serif';
      const tw = ctx.measureText(name).width + 12;
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.strokeStyle = '#2d1e2f';
      ctx.lineWidth = 1.8;
      roundRect(ctx, -tw / 2, 6, tw, 17, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2d1e2f';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(name, 0, 14.5);
    }

    ctx.restore();
  }

  function drawThoughtBubble(ctx, x, y, text) {
    ctx.save();
    ctx.font = 'bold 13px sans-serif';
    const w = Math.max(36, ctx.measureText(text).width + 18);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#2d1e2f';
    ctx.lineWidth = 2.5;
    roundRect(ctx, x - w / 2, y - 28, w, 28, 12);
    ctx.fill();
    ctx.stroke();
    // Little pointer circle
    ctx.beginPath();
    ctx.arc(x, y + 4, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2d1e2f';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y - 14);
    ctx.restore();
  }

  /**
   * Draw the cartoon family car (top-down / rear-3/4 view for driving mini-games!)
   */
  function drawFamilyCar(ctx, x, y, car, t = 0) {
    ctx.save();
    const bob = Math.sin(t * 22) * 1.4;
    ctx.translate(x, y + bob);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 32, 34, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wheels
    ctx.fillStyle = '#1e293b';
    roundRect(ctx, -31, -24, 10, 18, 4);
    ctx.fill();
    roundRect(ctx, 21, -24, 10, 18, 4);
    ctx.fill();
    roundRect(ctx, -31, 10, 10, 18, 4);
    ctx.fill();
    roundRect(ctx, 21, 10, 10, 18, 4);
    ctx.fill();

    // Car body
    ctx.fillStyle = car.color || '#ef4444';
    ctx.strokeStyle = '#2d1e2f';
    ctx.lineWidth = 3;
    roundRect(ctx, -27, -36, 54, 72, 16);
    ctx.fill();
    ctx.stroke();

    // Windshield & rear window
    ctx.fillStyle = '#bae6fd';
    roundRect(ctx, -21, -24, 42, 18, 7);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, -20, 12, 40, 14, 6);
    ctx.fill();
    ctx.stroke();

    // Roof
    ctx.fillStyle = car.roof || '#fca5a5';
    roundRect(ctx, -20, -8, 40, 22, 8);
    ctx.fill();
    ctx.stroke();

    // Tiny cute heads of Baba & Mama in front, 4 kids peeking in back!
    ctx.fillStyle = '#fed7aa';
    [[-9, -15], [9, -15]].forEach(([hx, hy]) => {
      ctx.beginPath();
      ctx.arc(hx, hy, 5.5, 0, Math.PI * 2);
      ctx.fill();
    });
    [[-12, 19], [-4, 19], [4, 19], [12, 19]].forEach(([hx, hy]) => {
      ctx.beginPath();
      ctx.arc(hx, hy, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // Headlights & Taillights
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-20, -37, 10, 4);
    ctx.fillRect(10, -37, 10, 4);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(-20, 33, 10, 4);
    ctx.fillRect(10, 33, 10, 4);

    ctx.restore();
  }

  /**
   * Draw cute animated cartoon zoo animals!
   */
  function drawZooAnimal(ctx, id, x, y, t, excitedTimer = 0) {
    ctx.save();
    const jump = excitedTimer > 0 ? Math.abs(Math.sin(t * 16)) * 18 : Math.sin(t * 3) * 3;
    ctx.translate(x, y - jump);
    ctx.strokeStyle = '#2d1e2f';
    ctx.lineWidth = 3.2;

    if (id === 'lion') {
      // Fluffy mane
      ctx.fillStyle = '#d97706';
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + Math.sin(t * 4) * 0.08;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 30, -28 + Math.sin(a) * 30, 14, 0, Math.PI * 2);
        ctx.fill();
      }
      // Body
      ctx.fillStyle = '#fbbf24';
      roundRect(ctx, -28, -4, 56, 44, 20);
      ctx.fill();
      ctx.stroke();
      // Face
      ctx.beginPath();
      ctx.arc(0, -28, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Nose & smile
      ctx.fillStyle = '#7c2d12';
      ctx.beginPath();
      ctx.moveTo(-6, -24);
      ctx.lineTo(6, -24);
      ctx.lineTo(0, -17);
      ctx.closePath();
      ctx.fill();
    } else if (id === 'elephant') {
      ctx.fillStyle = '#94a3b8';
      // Big floppy ears
      ctx.beginPath();
      ctx.ellipse(-34, -22, 18, 26, -0.2, 0, Math.PI * 2);
      ctx.ellipse(34, -22, 18, 26, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Body & head
      roundRect(ctx, -34, -6, 68, 48, 24);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -26, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Trunk
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -16);
      const lift = excitedTimer > 0 ? -38 : 6;
      ctx.quadraticCurveTo(18, -6 + lift * 0.5, 22, lift);
      ctx.stroke();
      if (excitedTimer > 0) {
        ctx.fillStyle = '#38bdf8';
        for (let i = 0; i < 6; i++) {
          ctx.beginPath();
          ctx.arc(24 + Math.cos(t * 10 + i) * 16, lift - 12 - i * 4, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.strokeStyle = '#2d1e2f';
      ctx.lineWidth = 3;
    } else if (id === 'giraffe') {
      ctx.fillStyle = '#facc15';
      // Tall neck
      roundRect(ctx, -12, -62, 24, 68, 10);
      ctx.fill();
      ctx.stroke();
      // Body
      roundRect(ctx, -28, -4, 56, 44, 18);
      ctx.fill();
      ctx.stroke();
      // Spots
      ctx.fillStyle = '#b45309';
      [[-10, 12], [12, 16], [0, -28], [-4, -44]].forEach(([sx, sy]) => {
        ctx.beginPath();
        ctx.arc(sx, sy, 6, 0, Math.PI * 2);
        ctx.fill();
      });
      // Head & ossicones
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.ellipse(0, -68, 20, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-8, -82);
      ctx.lineTo(-10, -94);
      ctx.moveTo(8, -82);
      ctx.lineTo(10, -94);
      ctx.stroke();
    } else if (id === 'monkey') {
      // Tail
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(22, 22);
      ctx.bezierCurveTo(50, 18, 52, -16, 36, -12 + Math.sin(t * 6) * 8);
      ctx.stroke();
      ctx.strokeStyle = '#2d1e2f';
      ctx.lineWidth = 3;
      // Ears
      ctx.fillStyle = '#92400e';
      ctx.beginPath();
      ctx.arc(-28, -28, 10, 0, Math.PI * 2);
      ctx.arc(28, -28, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Body & head
      roundRect(ctx, -24, -4, 48, 44, 18);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -28, 25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Light face mask
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.ellipse(0, -22, 18, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'panda') {
      // Ears
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(-22, -48, 11, 0, Math.PI * 2);
      ctx.arc(22, -48, 11, 0, Math.PI * 2);
      ctx.fill();
      // Body
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, -30, -4, 60, 44, 22);
      ctx.fill();
      ctx.stroke();
      // Black arms
      ctx.fillStyle = '#1e293b';
      roundRect(ctx, -36, 0, 14, 26, 7);
      ctx.fill();
      roundRect(ctx, 22, 0, 14, 26, 7);
      ctx.fill();
      // Head
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, -28, 27, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Eye patches
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(-10, -30, 8, 6, -0.3, 0, Math.PI * 2);
      ctx.ellipse(10, -30, 8, 6, 0.3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Penguin
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(0, -6, 28, 44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0, 2, 19, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      // Beak
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(-7, -20);
      ctx.lineTo(7, -20);
      ctx.lineTo(0, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Universal cute cartoon eyes (adjust y for giraffe)
    const eyeY = id === 'giraffe' ? -72 : -30;
    ctx.fillStyle = id === 'panda' ? '#ffffff' : '#1e293b';
    ctx.beginPath();
    ctx.arc(-9, eyeY, 3.2, 0, Math.PI * 2);
    ctx.arc(9, eyeY, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Happy smile
    if (id !== 'penguin') {
      ctx.strokeStyle = '#2d1e2f';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, eyeY + 12, 7, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    }

    ctx.restore();
  }

  return {
    roundRect,
    drawSky,
    drawCloud,
    drawHouse,
    drawTree,
    drawCharacter,
    drawThoughtBubble,
    drawFamilyCar,
    drawZooAnimal
  };
})();
