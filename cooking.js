/* ==========================================================================
   COZY KITCHEN — Moteur de Cuisine Tactile Interactif (HTML5 Canvas + Pointer)
   10 gestes manuels au doigt, 60 FPS, fluide sur iPad et iPhone
   ========================================================================== */

(function (global) {
  'use strict';

  function lerp(a, b, t) { return a + (b - a) * Math.max(0, Math.min(1, t)); }

  function hexToRgb(hex) {
    const clean = (hex || '#E5B887').replace('#', '');
    const n = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function lerpColor(hexA, hexB, t) {
    const a = hexToRgb(hexA), b = hexToRgb(hexB);
    const k = Math.max(0, Math.min(1, t));
    return `rgb(${Math.round(lerp(a.r, b.r, k))},${Math.round(lerp(a.g, b.g, k))},${Math.round(lerp(a.b, b.b, k))})`;
  }

  class CozyKitchenEngine {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.cb = callbacks || {};
      this.w = 600;
      this.h = 420;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.active = false;
      this.rafId = null;
      this.lastTime = 0;

      this.recipe = null;
      this.order = null;
      this.options = {};
      this.stepIndex = 0;
      this.stepScores = [];
      this.stepState = null;

      // État visuel persistant du plat en cours (glaçage + garnitures conservés)
      this.dishArtwork = {
        pipingPoints: [],
        placedToppings: []
      };

      this.pointer = { down: false, x: 0, y: 0, px: 0, py: 0, startX: 0, startY: 0 };
      this.particles = [];
      this.lastSoundAt = 0;

      this._bindEvents();
    }

    _bindEvents() {
      const getPos = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        return {
          x: (e.clientX - rect.left),
          y: (e.clientY - rect.top)
        };
      };

      this.canvas.addEventListener('pointerdown', (e) => {
        if (!this.active) return;
        e.preventDefault();
        if (global.CozyAudio) global.CozyAudio.unlock();
        try { this.canvas.setPointerCapture(e.pointerId); } catch {}
        const p = getPos(e);
        this.pointer.down = true;
        this.pointer.x = p.x;
        this.pointer.y = p.y;
        this.pointer.px = p.x;
        this.pointer.py = p.y;
        this.pointer.startX = p.x;
        this.pointer.startY = p.y;
        this._onDown(p.x, p.y);
      }, { passive: false });

      this.canvas.addEventListener('pointermove', (e) => {
        if (!this.active || !this.pointer.down) return;
        e.preventDefault();
        const p = getPos(e);
        this.pointer.px = this.pointer.x;
        this.pointer.py = this.pointer.y;
        this.pointer.x = p.x;
        this.pointer.y = p.y;
        this._onMove(p.x, p.y, p.x - this.pointer.px, p.y - this.pointer.py);
      }, { passive: false });

      const onEnd = (e) => {
        if (!this.active || !this.pointer.down) return;
        e.preventDefault();
        this.pointer.down = false;
        this._onUp(this.pointer.x, this.pointer.y);
      };
      this.canvas.addEventListener('pointerup', onEnd, { passive: false });
      this.canvas.addEventListener('pointercancel', onEnd, { passive: false });

      window.addEventListener('resize', () => {
        if (this.active) this.resize();
      });
    }

    resize() {
      const parent = this.canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      this.w = Math.max(280, Math.floor(rect.width));
      this.h = Math.max(220, Math.floor(rect.height));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(this.w * this.dpr);
      this.canvas.height = Math.floor(this.h * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    startOrder(recipe, order, options) {
      this.recipe = recipe;
      this.order = order;
      this.options = options || {};
      this.stepIndex = 0;
      this.stepScores = [];
      this.particles = [];
      this.dishArtwork = { pipingPoints: [], placedToppings: [] };
      this.active = true;
      this.resize();
      this._initStep(0);
      this.lastTime = performance.now();
      if (this.rafId) cancelAnimationFrame(this.rafId);
      const tick = (t) => {
        if (!this.active) return;
        const dt = Math.min(0.05, (t - this.lastTime) / 1000);
        this.lastTime = t;
        this._update(dt, t / 1000);
        this._render(t / 1000);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    stop() {
      this.active = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    getCurrentStep() {
      return this.recipe && this.recipe.steps[this.stepIndex];
    }

    // Choix depuis la barre d'outils latérale (couleur poche à douille / garniture)
    setSelectedFrosting(frostingId) {
      if (this.stepState && this.stepState.type === 'pipe') {
        const f = global.CozyData.FROSTING_COLORS.find(x => x.id === frostingId);
        if (f) {
          this.stepState.frostingId = f.id;
          this.stepState.frostingColor = f.color;
        }
      }
    }

    setSelectedTopping(toppingId) {
      if (this.stepState && this.stepState.type === 'top') {
        this.stepState.selectedTopping = toppingId;
      }
    }

    // Permet au joueur de valider manuellement les étapes libres (poche à douille / dressage)
    confirmManualStep() {
      if (!this.stepState) return;
      if (this.stepState.type === 'pipe') {
        const count = this.dishArtwork.pipingPoints.length;
        const requested = this.order.requestedFrosting;
        const usedRequested = !requested || this.dishArtwork.pipingPoints.some(p => p.id === requested);
        const coverage = Math.min(1, count / 18);
        const score = 0.65 + coverage * 0.25 + (usedRequested ? 0.1 : 0);
        this._completeStep(Math.min(1, score));
      } else if (this.stepState.type === 'top') {
        const placed = this.dishArtwork.placedToppings;
        const req = this.order.requestedToppings || [];
        let matched = 0;
        req.forEach(rid => {
          if (placed.some(p => p.id === rid)) matched++;
        });
        const matchRatio = req.length ? matched / req.length : 1;
        const qtyRatio = Math.min(1, placed.length / 3);
        const score = 0.55 + matchRatio * 0.3 + qtyRatio * 0.15;
        this._completeStep(Math.min(1, score));
      } else if (this.stepState.type === 'bake' && this.stepState.phase === 'baking') {
        this._pullFromOven();
      }
    }

    _spawnParticles(x, y, color, count, opts) {
      const o = opts || {};
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = (o.speed || 75) * (0.4 + Math.random() * 0.8);
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - (o.lift || 25),
          r: (o.size || 4.5) * (0.6 + Math.random() * 0.7),
          color,
          life: 1,
          decay: o.decay || 1.8,
          gravity: o.gravity !== undefined ? o.gravity : 180,
          star: !!o.star
        });
      }
    }

    _throttleSound(ms, fn) {
      const now = performance.now();
      if (now - this.lastSoundAt >= ms) {
        this.lastSoundAt = now;
        fn();
      }
    }

    _initStep(idx) {
      this.stepIndex = idx;
      const step = this.recipe.steps[idx];
      if (!step) {
        this._finishAll();
        return;
      }

      const cx = this.w / 2;
      const cy = this.h / 2;

      if (step.type === 'chop') {
        const cuts = 5;
        this.stepState = {
          type: 'chop',
          cutsTotal: cuts,
          cutDone: Array(cuts).fill(false),
          knifeX: cx + 110,
          knifeY: cy - 60,
          slashTrail: []
        };
      } else if (step.type === 'crack') {
        const total = step.eggs || 2;
        const eggs = [];
        for (let i = 0; i < total; i++) {
          eggs.push({
            id: i,
            homeX: Math.max(58, cx - 150 + i * 52),
            homeY: Math.max(66, cy - 105),
            x: Math.max(58, cx - 150 + i * 52),
            y: Math.max(66, cy - 105),
            cracks: 0,
            opened: false,
            dragging: false
          });
        }
        this.stepState = {
          type: 'crack',
          eggs,
          yolks: [],
          activeEgg: null
        };
      } else if (step.type === 'pour') {
        this.stepState = {
          type: 'pour',
          fill: 0,
          pouring: false,
          tilt: 0,
          color: step.color || '#FFF5E1',
          isPowder: !!step.isPowder,
          sweetMin: 0.76,
          sweetMax: 0.98
        };
      } else if (step.type === 'mix') {
        const hasMixer = this.options.hasMixer;
        this.stepState = {
          type: 'mix',
          progress: 0,
          angle: 0,
          lastAngle: null,
          speedMult: hasMixer ? 1.45 : 1.0,
          batterColor: step.batterColor || '#F6E2B8'
        };
      } else if (step.type === 'knead') {
        this.stepState = {
          type: 'knead',
          progress: 0,
          pinX: cx,
          pinY: cy,
          doughColor: step.doughColor || '#F6E2B8',
          shape: step.shape || 'round'
        };
      } else if (step.type === 'fill') {
        const slots = step.slots || 4;
        this.stepState = {
          type: 'fill',
          slots: Array.from({ length: slots }, () => ({ filled: false, pop: 0 })),
          scooping: false,
          scoopX: cx,
          scoopY: cy - 90,
          batterColor: step.batterColor || '#FBE8C2'
        };
      } else if (step.type === 'bake') {
        const hasOvenPro = this.options.hasOvenPro;
        this.stepState = {
          type: 'bake',
          phase: 'insert', // insert -> baking -> done
          trayOffsetY: 95,
          draggingTray: false,
          cook: 0,
          goldMin: hasOvenPro ? 0.56 : 0.62,
          goldMax: hasOvenPro ? 0.88 : 0.84,
          dinged: false,
          rawColor: step.rawColor || '#F4DFB4',
          cookedColor: step.cookedColor || '#D48A3B',
          dish: step.dish || 'croissant'
        };
      } else if (step.type === 'pipe') {
        const defId = this.order.requestedFrosting || step.defaultFrosting || 'fraise';
        const fObj = global.CozyData.FROSTING_COLORS.find(f => f.id === defId) || global.CozyData.FROSTING_COLORS[0];
        this.stepState = {
          type: 'pipe',
          base: step.base || 'cupcake',
          frostingId: fObj.id,
          frostingColor: fObj.color,
          bagX: cx + 90,
          bagY: cy - 70,
          lastDotX: -999,
          lastDotY: -999
        };
      } else if (step.type === 'top') {
        const suggested = (this.order.requestedToppings && this.order.requestedToppings.length)
          ? this.order.requestedToppings
          : (step.suggested || ['fraise', 'choco']);
        this.stepState = {
          type: 'top',
          selectedTopping: suggested[0] || 'fraise',
          suggested
        };
      } else if (step.type === 'wrap') {
        this.stepState = {
          type: 'wrap',
          stage: 0, // 0 = fermer / plier, 1 = nouer le ruban, 2 = glisser vers le client
          progress: 0,
          boxY: 0,
          boxStyle: step.boxStyle || 'kraft'
        };
      }

      if (this.cb.onStepChange) {
        this.cb.onStepChange(this.stepIndex, step, this.stepState);
      }
      this._notifyProgress(0);
    }

    _notifyProgress(pct) {
      if (this.cb.onProgress) this.cb.onProgress(Math.max(0, Math.min(100, Math.round(pct * 100))));
    }

    _completeStep(score) {
      if (!this.stepState || this.stepState._completed) return;
      this.stepState._completed = true;
      const bonusKnife = (this.stepState.type === 'chop' && this.options.hasKnife) ? 0.08 : 0;
      const finalScore = Math.max(0.6, Math.min(1, (score || 0.95) + bonusKnife));
      this.stepScores.push(finalScore);
      this._notifyProgress(1);
      this._spawnParticles(this.w / 2, this.h / 2, '#F4C96B', 18, { speed: 120, star: true, gravity: 60 });
      if (global.CozyAudio) global.CozyAudio.playSuccess();

      setTimeout(() => {
        if (!this.active) return;
        this._initStep(this.stepIndex + 1);
      }, 420);
    }

    _finishAll() {
      const avg = this.stepScores.length
        ? this.stepScores.reduce((a, b) => a + b, 0) / this.stepScores.length
        : 0.9;
      this.stop();
      if (this.cb.onOrderComplete) {
        this.cb.onOrderComplete(avg, this.dishArtwork);
      }
    }

    _pullFromOven() {
      const s = this.stepState;
      if (!s || s.type !== 'bake' || s.phase !== 'baking') return;
      s.phase = 'done';
      let score = 0.72;
      if (s.cook >= s.goldMin && s.cook <= s.goldMax) {
        score = 1.0;
      } else if (s.cook >= s.goldMin - 0.14 && s.cook <= s.goldMax + 0.12) {
        score = 0.85;
      }
      if (global.CozyAudio) global.CozyAudio.playOvenDing();
      this._completeStep(score);
    }

    // =========================================================================
    // GESTION DES GESTES TACTILES (DOWN / MOVE / UP)
    // =========================================================================
    _onDown(x, y) {
      const s = this.stepState;
      if (!s || s._completed) return;
      const cx = this.w / 2, cy = this.h / 2;

      if (s.type === 'chop') {
        s.knifeX = x; s.knifeY = y;
        s.slashTrail = [{ x, y, life: 1 }];
        this._checkChopHit(x, y);
      } else if (s.type === 'crack') {
        for (let i = s.eggs.length - 1; i >= 0; i--) {
          const egg = s.eggs[i];
          if (egg.opened) continue;
          if (Math.hypot(x - egg.x, y - egg.y) < 38) {
            egg.dragging = true;
            s.activeEgg = egg;
            break;
          }
        }
        // Si on tape directement sur un œuf déjà posé sur le bol -> craque !
        if (!s.activeEgg) {
          const nextEgg = s.eggs.find(e => !e.opened);
          if (nextEgg && Math.hypot(x - cx, y - (cy + 16)) < 110) {
            this._crackEggStep(nextEgg);
          }
        }
      } else if (s.type === 'pour') {
        s.pouring = true;
      } else if (s.type === 'mix') {
        s.lastAngle = Math.atan2(y - cy, x - cx);
      } else if (s.type === 'knead') {
        s.pinX = x; s.pinY = y;
      } else if (s.type === 'fill') {
        s.scooping = true;
        s.scoopX = x; s.scoopY = y;
        this._checkFillSlot(x, y);
      } else if (s.type === 'bake') {
        if (s.phase === 'insert') {
          s.draggingTray = true;
        } else if (s.phase === 'baking' && s.cook >= 0.35) {
          this._pullFromOven();
        }
      } else if (s.type === 'pipe') {
        s.bagX = x; s.bagY = y;
        this._addPipeDot(x, y);
      } else if (s.type === 'top') {
        this._placeTopping(x, y);
      } else if (s.type === 'wrap') {
        this._advanceWrap(0.28, x, y);
      }
    }

    _onMove(x, y, dx, dy) {
      const s = this.stepState;
      if (!s || s._completed) return;
      const cx = this.w / 2, cy = this.h / 2;
      const dist = Math.hypot(dx, dy);

      if (s.type === 'chop') {
        s.knifeX = x; s.knifeY = y;
        s.slashTrail.push({ x, y, life: 1 });
        if (s.slashTrail.length > 14) s.slashTrail.shift();
        if (dist > 3) this._checkChopHit(x, y);
      } else if (s.type === 'crack' && s.activeEgg) {
        s.activeEgg.x = x;
        s.activeEgg.y = y;
        // Si on amène l'œuf au-dessus du bol, il craque automatiquement au rebord !
        if (Math.hypot(x - cx, y - (cy + 12)) < 95) {
          this._crackEggStep(s.activeEgg);
          s.activeEgg.dragging = false;
          s.activeEgg = null;
        }
      } else if (s.type === 'mix') {
        const ang = Math.atan2(y - cy, x - cx);
        if (s.lastAngle !== null && Math.hypot(x - cx, y - cy) < Math.min(this.w, this.h) * 0.44) {
          let delta = ang - s.lastAngle;
          if (delta > Math.PI) delta -= Math.PI * 2;
          if (delta < -Math.PI) delta += Math.PI * 2;
          const amount = Math.abs(delta);
          if (amount > 0.02 && amount < 1.2) {
            s.angle += delta;
            s.progress = Math.min(1, s.progress + (amount / (Math.PI * 5.2)) * s.speedMult);
            this._notifyProgress(s.progress);
            this._throttleSound(150, () => global.CozyAudio && global.CozyAudio.playMix());
            if (Math.random() < 0.35) {
              this._spawnParticles(x, y, '#FFFBF2', 1, { speed: 28, size: 3.5, gravity: 20 });
            }
            if (s.progress >= 1) this._completeStep(1.0);
          }
        }
        s.lastAngle = ang;
      } else if (s.type === 'knead') {
        s.pinX = x; s.pinY = y;
        if (dist > 2 && Math.hypot(x - cx, y - cy) < Math.min(this.w, this.h) * 0.45) {
          s.progress = Math.min(1, s.progress + dist / 860);
          this._notifyProgress(s.progress);
          this._throttleSound(170, () => global.CozyAudio && global.CozyAudio.playKnead());
          if (Math.random() < 0.4) {
            this._spawnParticles(x, y, '#FFFDF7', 2, { speed: 35, size: 4, gravity: 35 });
          }
          if (s.progress >= 1) this._completeStep(1.0);
        }
      } else if (s.type === 'fill' && s.scooping) {
        s.scoopX = x; s.scoopY = y;
        this._checkFillSlot(x, y);
      } else if (s.type === 'bake' && s.phase === 'insert' && s.draggingTray) {
        s.trayOffsetY = Math.max(0, Math.min(105, s.trayOffsetY + dy));
        if (s.trayOffsetY <= 18) {
          s.trayOffsetY = 0;
          s.phase = 'baking';
          s.draggingTray = false;
          if (global.CozyAudio) global.CozyAudio.playSizzle();
        }
      } else if (s.type === 'pipe') {
        s.bagX = x; s.bagY = y;
        if (Math.hypot(x - s.lastDotX, y - s.lastDotY) >= 11) {
          this._addPipeDot(x, y);
        }
      } else if (s.type === 'wrap') {
        if (dist > 3) {
          this._advanceWrap(dist / 320, x, y);
        }
      }
    }

    _onUp() {
      const s = this.stepState;
      if (!s || s._completed) return;

      if (s.type === 'crack' && s.activeEgg) {
        const egg = s.activeEgg;
        egg.dragging = false;
        s.activeEgg = null;
        if (!egg.opened) {
          egg.x = egg.homeX;
          egg.y = egg.homeY;
        }
      } else if (s.type === 'pour') {
        s.pouring = false;
        if (s.fill >= s.sweetMin) {
          const score = (s.fill <= s.sweetMax) ? 1.0 : 0.86;
          this._completeStep(score);
        }
      } else if (s.type === 'fill') {
        s.scooping = false;
      } else if (s.type === 'bake' && s.phase === 'insert') {
        s.draggingTray = false;
        if (s.trayOffsetY < 45) {
          s.trayOffsetY = 0;
          s.phase = 'baking';
          if (global.CozyAudio) global.CozyAudio.playSizzle();
        }
      }
    }

    _checkChopHit(x, y) {
      const s = this.stepState;
      const cx = this.w / 2, cy = this.h / 2 + 12;
      const boardW = Math.min(this.w * 0.72, 340);
      const startX = cx - boardW * 0.38;
      const spacing = (boardW * 0.76) / (s.cutsTotal - 1);

      for (let i = 0; i < s.cutsTotal; i++) {
        if (s.cutDone[i]) continue;
        const lineX = startX + i * spacing;
        if (Math.abs(x - lineX) < 22 && Math.abs(y - cy) < 62) {
          s.cutDone[i] = true;
          if (global.CozyAudio) global.CozyAudio.playChop();
          const step = this.getCurrentStep();
          this._spawnParticles(lineX, cy, step.itemColor || '#DF4E60', 8, { speed: 70 });
          const doneCount = s.cutDone.filter(Boolean).length;
          this._notifyProgress(doneCount / s.cutsTotal);
          if (doneCount >= s.cutsTotal) this._completeStep(1.0);
        }
      }
    }

    _crackEggStep(egg) {
      const s = this.stepState;
      const cx = this.w / 2, cy = this.h / 2 + 18;
      egg.opened = true;
      if (global.CozyAudio) global.CozyAudio.playCrack();
      this._spawnParticles(cx, cy - 32, '#FFF8EE', 10, { speed: 90 });
      s.yolks.push({
        x: cx + (Math.random() - 0.5) * 44,
        y: cy + (Math.random() - 0.5) * 26,
        r: 18
      });
      const openedCount = s.eggs.filter(e => e.opened).length;
      this._notifyProgress(openedCount / s.eggs.length);
      if (openedCount >= s.eggs.length) {
        this._completeStep(1.0);
      }
    }

    _getFillSlotPositions() {
      const s = this.stepState;
      const cx = this.w / 2, cy = this.h / 2 + 22;
      const count = s.slots.length;
      const spread = Math.min(this.w * 0.72, 330);
      return s.slots.map((_, i) => ({
        x: cx - spread / 2 + (spread / Math.max(1, count - 1)) * i,
        y: cy + (i % 2 === 0 ? -6 : 8)
      }));
    }

    _checkFillSlot(x, y) {
      const s = this.stepState;
      const coords = this._getFillSlotPositions();
      coords.forEach((pos, idx) => {
        if (!s.slots[idx].filled && Math.hypot(x - pos.x, y - pos.y) < 42) {
          s.slots[idx].filled = true;
          s.slots[idx].pop = 1;
          if (global.CozyAudio) global.CozyAudio.playPlop();
          this._spawnParticles(pos.x, pos.y, s.batterColor, 8, { speed: 60 });
          const done = s.slots.filter(sl => sl.filled).length;
          this._notifyProgress(done / s.slots.length);
          if (done >= s.slots.length) this._completeStep(1.0);
        }
      });
    }

    _addPipeDot(x, y) {
      const s = this.stepState;
      const cx = this.w / 2, cy = this.h / 2 + 8;
      const radius = Math.min(this.w, this.h) * 0.31;
      if (Math.hypot(x - cx, y - cy) > radius) return;
      s.lastDotX = x;
      s.lastDotY = y;
      this.dishArtwork.pipingPoints.push({
        nx: (x - cx) / radius,
        ny: (y - cy) / radius,
        color: s.frostingColor,
        id: s.frostingId,
        r: 13 + Math.random() * 4
      });
      this._throttleSound(95, () => global.CozyAudio && global.CozyAudio.playPipe());
      const pct = Math.min(1, this.dishArtwork.pipingPoints.length / 20);
      this._notifyProgress(pct);
      if (this.cb.onFreeStepReady) this.cb.onFreeStepReady(this.dishArtwork.pipingPoints.length >= 10);
    }

    _placeTopping(x, y) {
      const s = this.stepState;
      const cx = this.w / 2, cy = this.h / 2 + 8;
      const radius = Math.min(this.w, this.h) * 0.33;
      if (Math.hypot(x - cx, y - cy) > radius) return;
      const topObj = global.CozyData.TOPPINGS.find(t => t.id === s.selectedTopping) || global.CozyData.TOPPINGS[0];
      this.dishArtwork.placedToppings.push({
        nx: (x - cx) / radius,
        ny: (y - cy) / radius,
        id: topObj.id,
        emoji: topObj.emoji,
        color: topObj.color,
        rot: (Math.random() - 0.5) * 0.45
      });
      if (global.CozyAudio) global.CozyAudio.playPlop();
      this._spawnParticles(x, y, topObj.color, 6, { speed: 55, size: 3.5 });
      const pct = Math.min(1, this.dishArtwork.placedToppings.length / 4);
      this._notifyProgress(pct);
      if (this.cb.onFreeStepReady) this.cb.onFreeStepReady(this.dishArtwork.placedToppings.length >= 2);
    }

    _advanceWrap(amount, x, y) {
      const s = this.stepState;
      s.progress = Math.min(1, s.progress + amount);
      this._notifyProgress(s.progress);
      this._throttleSound(180, () => global.CozyAudio && global.CozyAudio.playWrap());
      if (s.progress >= 0.45 && s.stage === 0) {
        s.stage = 1;
        this._spawnParticles(this.w / 2, this.h / 2, '#E5A5B2', 10, { speed: 80 });
      }
      if (s.progress >= 0.82 && s.stage === 1) {
        s.stage = 2;
      }
      if (s.progress >= 1) {
        this._completeStep(1.0);
      }
    }

    // =========================================================================
    // MISE À JOUR CONTINUE (POUR / CUISSON / PARTICULES)
    // =========================================================================
    _update(dt) {
      const s = this.stepState;
      if (s && !s._completed) {
        if (s.type === 'pour') {
          if (s.pouring) {
            s.tilt = Math.min(1, s.tilt + dt * 5);
            s.fill = Math.min(1.06, s.fill + dt * 0.48);
            this._notifyProgress(s.fill);
            this._throttleSound(125, () => global.CozyAudio && global.CozyAudio.playPour(s.isPowder));
            if (Math.random() < 0.6) {
              this._spawnParticles(this.w / 2 + (Math.random() - 0.5) * 14, this.h / 2 + 28, s.color, 1, { speed: 35, size: 3.5 });
            }
            if (s.fill >= 0.96) {
              s.pouring = false;
              this._completeStep(1.0);
            }
          } else {
            s.tilt = Math.max(0, s.tilt - dt * 5);
          }
        } else if (s.type === 'bake' && s.phase === 'baking') {
          // Progression douce et confortable (~5.5 secondes jusqu'au doré parfait)
          s.cook = Math.min(1.05, s.cook + dt * 0.145);
          this._notifyProgress(s.cook);
          this._throttleSound(420, () => global.CozyAudio && global.CozyAudio.playSizzle());
          if (!s.dinged && s.cook >= s.goldMin) {
            s.dinged = true;
            if (global.CozyAudio) global.CozyAudio.playOvenDing();
            this._spawnParticles(this.w / 2, this.h / 2 - 20, '#F5CA63', 12, { speed: 80, star: true, gravity: 20 });
          }
          if (s.cook >= 1.04) {
            this._pullFromOven();
          }
        } else if (s.type === 'chop') {
          s.slashTrail.forEach(pt => { pt.life -= dt * 4.5; });
          s.slashTrail = s.slashTrail.filter(pt => pt.life > 0);
        }
      }

      // Mise à jour particules
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += p.gravity * dt;
        p.life -= p.decay * dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
    }

    // =========================================================================
    // RENDU 2.5D COSY ET APPÉTISSANT
    // =========================================================================
    _render(time) {
      const ctx = this.ctx;
      const w = this.w, h = this.h;
      const cx = w / 2, cy = h / 2;

      // Plan de travail en bois clair chaleureux
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#F2DFC5');
      bg.addColorStop(1, '#DFBE94');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Veines de bois subtiles
      ctx.strokeStyle = 'rgba(139, 99, 66, 0.08)';
      ctx.lineWidth = 2;
      for (let y = 26; y < h; y += 38) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(w * 0.3, y + 6, w * 0.7, y - 5, w, y + 2);
        ctx.stroke();
      }

      const s = this.stepState;
      if (!s) return;

      if (s.type === 'chop') this._drawChop(ctx, cx, cy, time);
      else if (s.type === 'crack') this._drawCrack(ctx, cx, cy);
      else if (s.type === 'pour') this._drawPour(ctx, cx, cy, time);
      else if (s.type === 'mix') this._drawMix(ctx, cx, cy);
      else if (s.type === 'knead') this._drawKnead(ctx, cx, cy);
      else if (s.type === 'fill') this._drawFill(ctx, cx, cy);
      else if (s.type === 'bake') this._drawBake(ctx, cx, cy, time);
      else if (s.type === 'pipe') this._drawPipe(ctx, cx, cy);
      else if (s.type === 'top') this._drawTop(ctx, cx, cy);
      else if (s.type === 'wrap') this._drawWrap(ctx, cx, cy, time);

      // Particules & étincelles
      this.particles.forEach(p => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        if (p.star) {
          ctx.translate(p.x, p.y);
          for (let i = 0; i < 4; i++) {
            ctx.rotate(Math.PI / 2);
            ctx.lineTo(0, -p.r * 1.8);
            ctx.lineTo(p.r * 0.45, -p.r * 0.45);
          }
          ctx.closePath();
        } else {
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.restore();
      });
    }

    _drawRoundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
    }

    // 1. DÉCOUPE AU COUTEAU
    _drawChop(ctx, cx, cy, time) {
      const s = this.stepState;
      const step = this.getCurrentStep();
      const bw = Math.min(this.w * 0.78, 360);
      const bh = Math.min(this.h * 0.56, 200);

      // Planche à découper chêne
      ctx.save();
      ctx.fillStyle = 'rgba(74, 51, 39, 0.14)';
      this._drawRoundRect(ctx, cx - bw / 2 + 4, cy - bh / 2 + 18, bw, bh, 22);
      ctx.fill();

      ctx.fillStyle = '#E8CAA1';
      ctx.strokeStyle = '#BD9363';
      ctx.lineWidth = 4;
      this._drawRoundRect(ctx, cx - bw / 2, cy - bh / 2 + 12, bw, bh, 22);
      ctx.fill();
      ctx.stroke();

      // Ingrédient long à trancher
      const startX = cx - bw * 0.38;
      const spacing = (bw * 0.76) / (s.cutsTotal - 1);
      const itemColor = step.itemColor || '#DE4E5E';

      for (let i = 0; i < s.cutsTotal; i++) {
        const px = startX + i * spacing;
        const sliced = s.cutDone[i];
        const offset = sliced ? 10 : 0;

        ctx.fillStyle = itemColor;
        ctx.beginPath();
        ctx.ellipse(px, cy + 12 - offset * 0.4, 24, 34, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.beginPath();
        ctx.ellipse(px - 6, cy + 4 - offset * 0.4, 7, 13, -0.3, 0, Math.PI * 2);
        ctx.fill();

        // Trait de coupe lumineux à glisser
        if (!sliced) {
          ctx.save();
          ctx.strokeStyle = `rgba(255, 250, 240, ${0.7 + Math.sin(time * 6) * 0.25})`;
          ctx.lineWidth = 3;
          ctx.setLineDash([7, 6]);
          ctx.beginPath();
          ctx.moveTo(px, cy - 42);
          ctx.lineTo(px, cy + 66);
          ctx.stroke();
          ctx.restore();
        } else {
          ctx.fillStyle = '#627F5E';
          ctx.font = 'bold 18px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('✓', px, cy + 68);
        }
      }

      // Traînée de lame
      if (s.slashTrail.length > 1) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        s.slashTrail.forEach((pt, idx) => idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
        ctx.stroke();
      }

      // Couteau de chef illustré
      ctx.save();
      ctx.translate(s.knifeX, s.knifeY);
      ctx.rotate(-0.45);
      // Lame
      ctx.fillStyle = '#EEF2F5';
      ctx.strokeStyle = '#9BA7B0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-46, -6);
      ctx.lineTo(22, -10);
      ctx.quadraticCurveTo(38, 2, 18, 14);
      ctx.lineTo(-46, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Manche bois
      ctx.fillStyle = '#6B442D';
      this._drawRoundRect(ctx, -84, -8, 40, 17, 7);
      ctx.fill();
      ctx.restore();
      ctx.restore();
    }

    // 2. CASSER LES ŒUFS
    _drawCrack(ctx, cx, cy) {
      const s = this.stepState;
      const bowlR = Math.min(this.w, this.h) * 0.26;

      // Bol en céramique crème
      ctx.save();
      ctx.fillStyle = 'rgba(74, 51, 39, 0.14)';
      ctx.beginPath();
      ctx.arc(cx + 4, cy + 24, bowlR + 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFF9F0';
      ctx.strokeStyle = '#D9C4AE';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cy + 18, bowlR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#F7EFE2';
      ctx.beginPath();
      ctx.arc(cx, cy + 18, bowlR - 12, 0, Math.PI * 2);
      ctx.fill();

      // Zone cible sur le rebord
      ctx.strokeStyle = 'rgba(201, 118, 137, 0.55)';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(cx, cy + 18, bowlR - 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Jaunes d'œufs déjà cassés
      s.yolks.forEach(yk => {
        ctx.fillStyle = 'rgba(255, 250, 232, 0.85)';
        ctx.beginPath();
        ctx.ellipse(yk.x, yk.y, 34, 26, 0.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#F3B438';
        ctx.beginPath();
        ctx.arc(yk.x, yk.y, yk.r, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath();
        ctx.arc(yk.x - 5, yk.y - 5, 5, 0, Math.PI * 2);
        ctx.fill();
      });

      // Œufs entiers à glisser/taper
      s.eggs.forEach(egg => {
        if (egg.opened) return;
        ctx.save();
        ctx.translate(egg.x, egg.y);
        ctx.fillStyle = '#F6E2CA';
        ctx.strokeStyle = '#CCA883';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, 22, 29, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.ellipse(-6, -8, 5, 9, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
      ctx.restore();
    }

    // 3. VERSER INGRÉDIENTS (FARINE / LAIT / CAFÉ)
    _drawPour(ctx, cx, cy, time) {
      const s = this.stepState;
      const cupW = 148, cupH = 116;
      const cupX = cx - cupW / 2, cupY = cy + 8;

      // Bol / Pichet bas
      ctx.save();
      ctx.fillStyle = '#FFF9F0';
      ctx.strokeStyle = '#D5BEA6';
      ctx.lineWidth = 5;
      this._drawRoundRect(ctx, cupX, cupY, cupW, cupH, [12, 12, 46, 46]);
      ctx.fill();
      ctx.stroke();

      // Remplissage animé
      ctx.save();
      this._drawRoundRect(ctx, cupX + 5, cupY + 5, cupW - 10, cupH - 10, [8, 8, 42, 42]);
      ctx.clip();
      const fillH = Math.min(1, s.fill) * (cupH - 12);
      ctx.fillStyle = s.color;
      ctx.fillRect(cupX, cupY + cupH - fillH, cupW, fillH + 4);
      // Vague douce en surface
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.ellipse(cx, cupY + cupH - fillH, cupW * 0.45, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Ligne cible verte
      const targetY = cupY + cupH - s.sweetMin * (cupH - 12);
      ctx.strokeStyle = '#627F5E';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(cupX - 14, targetY);
      ctx.lineTo(cupX + cupW + 14, targetY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#3E5A3A';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('✨ Parfait', cupX + cupW + 10, targetY + 4);

      // Filet qui coule quand on maintient le doigt
      if (s.pouring) {
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.roundRect(cx - 7 + Math.sin(time * 24) * 2, cy - 92, 14, cupH + 85 - fillH, 7);
        ctx.fill();
      }

      // Pichet / Sachet qui penche en haut
      ctx.save();
      ctx.translate(cx + 42, cy - 106);
      ctx.rotate(-0.18 - s.tilt * 0.72);
      ctx.fillStyle = this.options.equipHex || '#F3E5CF';
      ctx.strokeStyle = '#8B6342';
      ctx.lineWidth = 3;
      this._drawRoundRect(ctx, -38, -28, 76, 56, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4A3327';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(s.isPowder ? 'FARINE' : 'LAIT', 0, 5);
      ctx.restore();
      ctx.restore();
    }

    // 4. MÉLANGER EN CERCLES
    _drawMix(ctx, cx, cy) {
      const s = this.stepState;
      const r = Math.min(this.w, this.h) * 0.30;

      ctx.save();
      // Bol
      ctx.fillStyle = '#FFF9F0';
      ctx.strokeStyle = '#D5BEA6';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(cx, cy + 8, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Pâte qui s'homogénéise
      const blended = lerpColor('#FBF6EB', s.batterColor, s.progress);
      ctx.fillStyle = blended;
      ctx.beginPath();
      ctx.arc(cx, cy + 8, r - 12, 0, Math.PI * 2);
      ctx.fill();

      // Tourbillon de pâte rotatif
      ctx.save();
      ctx.translate(cx, cy + 8);
      ctx.rotate(s.angle);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      for (let k = 0; k < 3; k++) {
        ctx.rotate((Math.PI * 2) / 3);
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.55, 0, 1.3);
        ctx.stroke();
      }
      // Petits ingrédients bruts qui disparaissent au fur et à mesure
      if (s.progress < 0.85) {
        ctx.globalAlpha = 1 - s.progress;
        ctx.fillStyle = '#F3B438';
        ctx.beginPath(); ctx.arc(22, -10, 14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(-24, 16, 16, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      // Fouet / Cuillère en bois au bout du doigt
      const sx = cx + Math.cos(s.angle) * (r * 0.48);
      const sy = cy + 8 + Math.sin(s.angle) * (r * 0.48);
      ctx.strokeStyle = '#8B6342';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 48, sy - 64);
      ctx.stroke();
      ctx.fillStyle = '#C99B6B';
      ctx.beginPath();
      ctx.arc(sx, sy, 14, 0, Math.PI * 2);
      ctx.fill();

      // Flèche guide circulaire
      ctx.strokeStyle = 'rgba(201, 118, 137, 0.55)';
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.arc(cx, cy + 8, r + 14, 0, Math.PI * 1.65);
      ctx.stroke();
      ctx.restore();
    }

    // 5. PÉTRIR & ÉTALER LA PÂTE AU ROULEAU
    _drawKnead(ctx, cx, cy) {
      const s = this.stepState;
      const scaleX = lerp(0.55, 1.15, s.progress);
      const scaleY = lerp(0.55, 1.0, s.progress);

      ctx.save();
      // Nuage de farine sur le plan de travail
      ctx.fillStyle = 'rgba(255, 252, 245, 0.45)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 10, 155, 98, 0, 0, Math.PI * 2);
      ctx.fill();

      // Pâte qui prend forme
      ctx.save();
      ctx.translate(cx, cy + 10);
      ctx.scale(scaleX, scaleY);
      ctx.fillStyle = s.doughColor;
      ctx.strokeStyle = 'rgba(139, 99, 66, 0.28)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (s.shape === 'croissant') {
        ctx.moveTo(0, -72);
        ctx.lineTo(86, 62);
        ctx.quadraticCurveTo(0, 78, -86, 62);
        ctx.closePath();
      } else if (s.shape === 'baguette') {
        ctx.roundRect(-118, -32, 236, 64, 32);
      } else if (s.shape === 'rect') {
        ctx.roundRect(-95, -62, 190, 124, 18);
      } else {
        ctx.arc(0, 0, 76, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.stroke();
      if (s.shape === 'donut') {
        ctx.fillStyle = '#E6CBA3';
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Rouleau à pâtisserie en bois
      ctx.save();
      ctx.translate(s.pinX, s.pinY);
      ctx.fillStyle = '#B88454';
      this._drawRoundRect(ctx, -96, -12, 192, 24, 12);
      ctx.fill();
      ctx.fillStyle = '#E0B98C';
      this._drawRoundRect(ctx, -64, -18, 128, 36, 10);
      ctx.fill();
      ctx.strokeStyle = '#8B6342';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      ctx.restore();
    }

    // 6. REMPLIR LES MOULES
    _drawFill(ctx, cx, cy) {
      const s = this.stepState;
      const coords = this._getFillSlotPositions();

      // Plaque de cuisson douce
      ctx.save();
      ctx.fillStyle = '#6C6460';
      this._drawRoundRect(ctx, cx - Math.min(this.w * 0.42, 195), cy - 36, Math.min(this.w * 0.84, 390), 120, 20);
      ctx.fill();

      coords.forEach((pos, idx) => {
        const slot = s.slots[idx];
        // Caissette pastel
        ctx.fillStyle = idx % 2 === 0 ? '#F4C5D1' : '#CFE0CB';
        ctx.strokeStyle = '#FFF';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 33, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (slot.filled) {
          ctx.fillStyle = s.batterColor;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, 26, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.beginPath();
          ctx.arc(pos.x - 7, pos.y - 7, 7, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(74, 51, 39, 0.35)';
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Glisse ici', pos.x, pos.y + 4);
        }
      });

      // Cuillère à pâte au doigt
      const sx = s.scooping ? s.scoopX : cx;
      const sy = s.scooping ? s.scoopY : cy - 86;
      ctx.fillStyle = '#B88454';
      this._drawRoundRect(ctx, sx - 6, sy - 46, 12, 46, 6);
      ctx.fill();
      ctx.fillStyle = '#EAECEF';
      ctx.beginPath();
      ctx.arc(sx, sy, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = s.batterColor;
      ctx.beginPath();
      ctx.arc(sx, sy, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 7. CUISSON AU FOUR CHALEUREUX
    _drawBake(ctx, cx, cy, time) {
      const s = this.stepState;
      const ovenW = Math.min(this.w * 0.78, 350);
      const ovenH = Math.min(this.h * 0.66, 225);
      const ox = cx - ovenW / 2, oy = cy - ovenH / 2 - 4;

      ctx.save();
      // Corps du four dans la couleur choisie en boutique !
      ctx.fillStyle = this.options.equipHex || '#F3E5CF';
      ctx.strokeStyle = '#8B6342';
      ctx.lineWidth = 4;
      this._drawRoundRect(ctx, ox, oy, ovenW, ovenH, 24);
      ctx.fill();
      ctx.stroke();

      // Boutons du four en haut
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = '#D89E54';
        ctx.beginPath();
        ctx.arc(ox + 44 + i * 32, oy + 22, 9, 0, Math.PI * 2);
        ctx.fill();
      }

      // Vitre chaude du four
      const winX = ox + 22, winY = oy + 42, winW = ovenW - 44, winH = ovenH - 64;
      const glow = s.phase === 'baking' ? 0.85 : 0.35;
      const winGrad = ctx.createRadialGradient(cx, winY + winH / 2, 10, cx, winY + winH / 2, winW * 0.65);
      winGrad.addColorStop(0, `rgba(255, 198, 108, ${glow})`);
      winGrad.addColorStop(1, '#3C271E');
      ctx.fillStyle = winGrad;
      this._drawRoundRect(ctx, winX, winY, winW, winH, 16);
      ctx.fill();

      // Plaque + Plat qui gonfle et dore en temps réel !
      const trayY = winY + winH * 0.62 + (s.phase === 'insert' ? s.trayOffsetY : 0);
      ctx.fillStyle = '#554B46';
      this._drawRoundRect(ctx, cx - 96, trayY, 192, 14, 7);
      ctx.fill();

      const puff = 1 + Math.min(1, s.cook) * 0.14;
      const foodColor = s.cook <= s.goldMax
        ? lerpColor(s.rawColor, s.cookedColor, Math.min(1, s.cook / s.goldMax))
        : lerpColor(s.cookedColor, '#4A2B1D', (s.cook - s.goldMax) * 3);

      ctx.save();
      ctx.translate(cx, trayY - 12);
      ctx.scale(puff, puff);
      ctx.fillStyle = foodColor;
      ctx.strokeStyle = 'rgba(74, 51, 39, 0.28)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      if (s.dish === 'croissant') {
        ctx.arc(0, 12, 46, Math.PI * 1.08, Math.PI * 1.92);
        ctx.quadraticCurveTo(0, -14, -44, 0);
      } else if (s.dish === 'cupcake') {
        ctx.arc(0, -8, 30, Math.PI, 0);
        ctx.lineTo(24, 14);
        ctx.lineTo(-24, 14);
        ctx.closePath();
      } else {
        ctx.ellipse(0, -2, 54, 28, 0, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Vapeur chaude
      if (s.phase === 'baking' && s.cook > 0.3) {
        ctx.strokeStyle = 'rgba(255, 250, 240, 0.55)';
        ctx.lineWidth = 3;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          const sx = cx + i * 32;
          ctx.moveTo(sx, trayY - 38);
          ctx.quadraticCurveTo(sx + Math.sin(time * 5 + i) * 10, trayY - 58, sx, trayY - 76);
          ctx.stroke();
        }
      }

      // Thermomètre de dorure en bas du four
      if (s.phase === 'baking') {
        const barX = ox + 16, barY = oy + ovenH + 14, barW = ovenW - 32, barH = 18;
        ctx.fillStyle = '#EFE2CE';
        this._drawRoundRect(ctx, barX, barY, barW, barH, 9);
        ctx.fill();
        // Zone dorée parfaite en vert sauge / or
        ctx.fillStyle = '#8FA98B';
        this._drawRoundRect(ctx, barX + barW * s.goldMin, barY, barW * (s.goldMax - s.goldMin), barH, 9);
        ctx.fill();
        // Curseur
        const curX = barX + Math.min(1, s.cook) * barW;
        ctx.fillStyle = '#4A3327';
        ctx.beginPath();
        ctx.arc(curX, barY + barH / 2, 11, 0, Math.PI * 2);
        ctx.fill();
      } else if (s.phase === 'insert') {
        ctx.fillStyle = '#4A3327';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('⬆️ Glisse la plaque dans le four', cx, trayY + 34);
      }
      ctx.restore();
    }

    // 8 & 9. POCHE À DOUILLE & DRESSAGE GARNITURES (MÊME VUE DESSUS APPÉTISSANTE)
    _drawDishTopDown(ctx, cx, cy) {
      const radius = Math.min(this.w, this.h) * 0.32;
      const baseColor = this.recipe.color || '#DFA053';
      const isCup = this.recipe.cat === 'boissons';

      // Assiette / Soucoupe céramique
      ctx.save();
      ctx.fillStyle = 'rgba(74, 51, 39, 0.14)';
      ctx.beginPath();
      ctx.arc(cx + 5, cy + 14, radius + 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFDF9';
      ctx.strokeStyle = '#DFCDBB';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy + 8, radius + 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Base du plat / boisson
      ctx.fillStyle = baseColor;
      ctx.beginPath();
      ctx.arc(cx, cy + 8, radius, 0, Math.PI * 2);
      ctx.fill();

      if (isCup) {
        ctx.strokeStyle = '#FFFBF5';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.arc(cx, cy + 8, radius, 0, Math.PI * 2);
        ctx.stroke();
      } else if (this.recipe.id === 'donut') {
        ctx.fillStyle = '#FFFDF9';
        ctx.beginPath();
        ctx.arc(cx, cy + 8, radius * 0.32, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.recipe.id === 'pizza') {
        ctx.fillStyle = '#D95742';
        ctx.beginPath();
        ctx.arc(cx, cy + 8, radius * 0.84, 0, Math.PI * 2);
        ctx.fill();
      }

      // Traits de poche à douille / latte art dessinés au doigt
      this.dishArtwork.pipingPoints.forEach(pt => {
        const px = cx + pt.nx * radius;
        const py = cy + 8 + pt.ny * radius;
        ctx.fillStyle = 'rgba(74, 51, 39, 0.12)';
        ctx.beginPath();
        ctx.arc(px + 2, py + 3, pt.r, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(px, py, pt.r, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.beginPath();
        ctx.arc(px - pt.r * 0.25, py - pt.r * 0.25, pt.r * 0.36, 0, Math.PI * 2);
        ctx.fill();
      });

      // Garnitures posées manuellement
      this.dishArtwork.placedToppings.forEach(tp => {
        const px = cx + tp.nx * radius;
        const py = cy + 8 + tp.ny * radius;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(tp.rot || 0);
        ctx.font = '26px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tp.emoji, 0, 0);
        ctx.restore();
      });
      ctx.restore();
    }

    _drawPipe(ctx, cx, cy) {
      this._drawDishTopDown(ctx, cx, cy);
      const s = this.stepState;
      // Poche à douille au bout du doigt
      ctx.save();
      ctx.translate(s.bagX, s.bagY);
      ctx.rotate(-0.6);
      ctx.fillStyle = '#FFF9F0';
      ctx.strokeStyle = '#C97689';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(36, -64);
      ctx.lineTo(66, -42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = s.frostingColor;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawTop(ctx, cx, cy) {
      this._drawDishTopDown(ctx, cx, cy);
    }

    // 10. EMBALLER & SERVIR LA COMMANDE
    _drawWrap(ctx, cx, cy) {
      const s = this.stepState;
      const bw = 186, bh = 152;
      const by = cy - bh / 2 + 8 - (s.stage === 2 ? (s.progress - 0.8) * 180 : 0);

      ctx.save();
      // Boîte kraft ou pâtissière rose
      const boxCol = s.boxStyle === 'pastel' ? '#F6DCE3' : (s.boxStyle === 'cup' ? '#FFFBF4' : '#DFB889');
      const boxStroke = s.boxStyle === 'pastel' ? '#C97689' : '#8B6342';

      ctx.fillStyle = 'rgba(74, 51, 39, 0.14)';
      this._drawRoundRect(ctx, cx - bw / 2 + 6, by + 10, bw, bh, 22);
      ctx.fill();

      ctx.fillStyle = boxCol;
      ctx.strokeStyle = boxStroke;
      ctx.lineWidth = 4;
      this._drawRoundRect(ctx, cx - bw / 2, by, bw, bh, 22);
      ctx.fill();
      ctx.stroke();

      // Plat visible avant fermeture
      if (s.stage === 0) {
        ctx.font = '56px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.recipe.emoji, cx, by + bh / 2);
      } else {
        // Couvercle fermé + ruban satiné
        ctx.fillStyle = '#E5A5B2';
        ctx.fillRect(cx - 12, by, 24, bh);
        ctx.fillRect(cx - bw / 2, by + bh / 2 - 12, bw, 24);
        ctx.font = '38px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🎀', cx, by + bh / 2);
      }

      ctx.fillStyle = '#4A3327';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        s.stage === 0 ? '👉 Glisse ton doigt pour fermer & emballer' : '✨ Glisse pour servir au client !',
        cx, by + bh + 28
      );
      ctx.restore();
    }
  }

  global.CozyKitchenEngine = CozyKitchenEngine;
})(window);
