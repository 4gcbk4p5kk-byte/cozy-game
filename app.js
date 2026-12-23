/* ==========================================================================
   COZY KITCHEN — Contrôleur Principal du Jeu
   Salle personnalisable, Clients vivants, Économie, Boutique, Gestion & Save
   ========================================================================== */

(function (global) {
  'use strict';

  const SAVE_KEY = 'cozy_kitchen_save_v1';

  const DEFAULT_STATE = () => ({
    coins: 65,
    xp: 0,
    level: 1,
    reputation: 4.8,
    day: 1,
    ordersServed: 0,
    perfectOrders: 0,
    unlockedRecipes: global.CozyData.RECIPES.filter(r => r.unlockedByDefault).map(r => r.id),
    customRecipes: [],
    ownedShop: ['wall-cream', 'floor-oak', 'counter-wood', 'equip-cream'],
    equipped: {
      wall: 'wall-cream',
      floor: 'floor-oak',
      counter: 'counter-wood',
      equipColor: 'equip-cream',
      decors: []
    },
    upgrades: [],
    customerHearts: {},
    claimedChallenges: [],
    lastDailyClaim: '',
    dailyStreak: 0,
    shopName: 'Cozy Kitchen'
  });

  let state = DEFAULT_STATE();
  let currentTab = 'cafe';
  let recipeFilter = 'all';
  let shopFilter = 'all';
  let currentOrder = null;
  let kitchenEngine = null;

  // =========================================================================
  // SAUVEGARDE AUTOMATIQUE
  // =========================================================================
  function loadState() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      state = {
        ...DEFAULT_STATE(),
        ...parsed,
        equipped: { ...DEFAULT_STATE().equipped, ...(parsed.equipped || {}) }
      };
    } catch (e) {}
  }

  function saveState() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  function getAllRecipes() {
    return [...global.CozyData.RECIPES, ...(state.customRecipes || [])];
  }

  function getUnlockedRecipes() {
    const all = getAllRecipes();
    return all.filter(r => state.unlockedRecipes.includes(r.id) || r.cat === 'perso');
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function addXP(amount) {
    state.xp += amount;
    const needed = state.level * 60;
    if (state.xp >= needed) {
      state.xp -= needed;
      state.level += 1;
      state.coins += 25;
      showToast(`🎉 Niveau ${state.level} atteint ! +25 🪙 offerts !`);
    }
  }

  function getEquipColorHex() {
    const item = global.CozyData.SHOP_ITEMS.find(i => i.id === state.equipped.equipColor);
    return (item && item.hex) || '#F3E5CF';
  }

  function getTipBonusRate() {
    let rate = 0;
    global.CozyData.SHOP_ITEMS.forEach(item => {
      if (item.bonusTip && (state.equipped.counter === item.id || state.equipped.decors.includes(item.id))) {
        rate += item.bonusTip;
      }
    });
    if (state.upgrades.includes('room-salon')) rate += 0.20;
    return rate;
  }

  function getStaffFlatBonus() {
    let coins = 0;
    global.CozyData.UPGRADES.forEach(u => {
      if (u.bonusCoins && state.upgrades.includes(u.id)) coins += u.bonusCoins;
    });
    return coins;
  }

  // =========================================================================
  // PORTRAIT SVG ILLUSTRÉ DES CLIENTS VIVANTS
  // =========================================================================
  function renderCustomerSVG(c, mood) {
    const smilePath = mood === 'ecstatic'
      ? 'M68 88 Q80 102 92 88 Z'
      : (mood === 'happy' ? 'M69 89 Q80 99 91 89' : 'M72 91 Q80 96 88 91');
    const eyes = mood === 'ecstatic'
      ? '<path d="M62 76 Q67 70 72 76" stroke="#3B241A" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M88 76 Q93 70 98 76" stroke="#3B241A" stroke-width="3" fill="none" stroke-linecap="round"/>'
      : '<circle cx="67" cy="76" r="3.6" fill="#3B241A"/><circle cx="93" cy="76" r="3.6" fill="#3B241A"/><circle cx="68.2" cy="74.8" r="1.2" fill="#FFF"/><circle cx="94.2" cy="74.8" r="1.2" fill="#FFF"/>';
    const glasses = c.glasses
      ? '<circle cx="67" cy="76" r="10" fill="rgba(255,255,255,0.22)" stroke="#5E4234" stroke-width="2.2"/><circle cx="93" cy="76" r="10" fill="rgba(255,255,255,0.22)" stroke="#5E4234" stroke-width="2.2"/><line x1="77" y1="76" x2="83" y2="76" stroke="#5E4234" stroke-width="2.2"/>'
      : '';
    let hairBack = '';
    if (c.hairStyle === 'bun') {
      hairBack = `<circle cx="80" cy="24" r="17" fill="${c.hair}"/><path d="M44 68 Q44 28 80 28 Q116 28 116 68 Z" fill="${c.hair}"/>`;
    } else if (c.hairStyle === 'long') {
      hairBack = `<path d="M40 124 Q38 30 80 28 Q122 30 120 124 Z" fill="${c.hair}"/>`;
    } else if (c.hairStyle === 'bob') {
      hairBack = `<path d="M42 98 Q40 28 80 28 Q120 28 118 98 Z" fill="${c.hair}"/>`;
    } else if (c.hairStyle === 'curly') {
      hairBack = `<circle cx="54" cy="46" r="16" fill="${c.hair}"/><circle cx="80" cy="36" r="18" fill="${c.hair}"/><circle cx="106" cy="46" r="16" fill="${c.hair}"/><circle cx="48" cy="64" r="13" fill="${c.hair}"/><circle cx="112" cy="64" r="13" fill="${c.hair}"/>`;
    } else {
      hairBack = `<path d="M46 72 Q46 28 80 28 Q114 28 114 72 Z" fill="${c.hair}"/>`;
    }

    return `<svg class="customer-portrait-svg" viewBox="0 0 160 170" xmlns="http://www.w3.org/2000/svg">
      ${hairBack}
      <path d="M36 168 Q40 122 80 120 Q120 122 124 168 Z" fill="${c.outfit}"/>
      <path d="M64 121 Q80 134 96 121" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="3" stroke-linecap="round"/>
      <rect x="71" y="106" width="18" height="20" rx="8" fill="${c.skin}"/>
      <ellipse cx="80" cy="76" rx="31" ry="34" fill="${c.skin}"/>
      <ellipse cx="59" cy="84" rx="6.5" ry="3.8" fill="#E89AA9" opacity="0.45"/>
      <ellipse cx="101" cy="84" rx="6.5" ry="3.8" fill="#E89AA9" opacity="0.45"/>
      <path d="M48 64 Q64 40 94 46 Q110 50 112 64 Q98 52 80 54 Q62 52 48 64 Z" fill="${c.hair}"/>
      ${eyes}
      ${glasses}
      <path d="${smilePath}" stroke="#4A3327" stroke-width="2.8" fill="${mood === 'ecstatic' ? '#D66E81' : 'none'}" stroke-linecap="round"/>
    </svg>`;
  }

  // =========================================================================
  // GÉNÉRATEUR DE COMMANDES PERSONNALISÉES
  // =========================================================================
  function spawnNextCustomer(forcedRecipeId) {
    const unlocked = getUnlockedRecipes();
    const customers = global.CozyData.CUSTOMERS;
    const customer = customers[Math.floor(Math.random() * customers.length)];

    let recipe = null;
    if (forcedRecipeId) {
      recipe = unlocked.find(r => r.id === forcedRecipeId);
    }
    if (!recipe) {
      // 55 % de chance que le client commande un de ses plats favoris s'il est débloqué !
      const favUnlocked = unlocked.filter(r => customer.favorites.includes(r.id));
      if (favUnlocked.length && Math.random() < 0.55) {
        recipe = favUnlocked[Math.floor(Math.random() * favUnlocked.length)];
      } else {
        recipe = unlocked[Math.floor(Math.random() * unlocked.length)];
      }
    }

    // Personnalisation de la commande (glaçage et/ou garnitures demandées)
    const pipeStep = recipe.steps.find(s => s.type === 'pipe');
    const topStep = recipe.steps.find(s => s.type === 'top');

    let requestedFrosting = null;
    if (pipeStep) {
      const fPool = global.CozyData.FROSTING_COLORS;
      requestedFrosting = Math.random() < 0.6
        ? (pipeStep.defaultFrosting || 'fraise')
        : fPool[Math.floor(Math.random() * fPool.length)].id;
    }

    let requestedToppings = [];
    if (topStep) {
      const baseSug = (topStep.suggested && topStep.suggested.length) ? topStep.suggested : ['fraise', 'choco'];
      requestedToppings = baseSug.slice(0, 2);
    }

    const greeting = customer.greetings[Math.floor(Math.random() * customer.greetings.length)];
    currentOrder = {
      customer,
      recipe,
      requestedFrosting,
      requestedToppings,
      greeting,
      mood: 'neutral'
    };

    if (global.CozyAudio && currentTab === 'cafe') {
      global.CozyAudio.playDoorBell();
    }
    renderCafeView();
  }

  // =========================================================================
  // RENDU HUD & NAVIGATION
  // =========================================================================
  function updateHUD() {
    document.getElementById('hudCoins').textContent = Math.floor(state.coins);
    document.getElementById('hudLevel').textContent = `Niv. ${state.level}`;
    document.getElementById('hudRep').textContent = `${state.reputation.toFixed(1)} ★`;
    document.getElementById('hudSub').textContent = `Jour ${state.day} • ${state.ordersServed} commandes servies`;

    // Badge défis prêts à réclamer
    const readyCount = getClaimableChallengesCount();
    const bdg = document.getElementById('dockManageBadge');
    if (bdg) {
      bdg.style.display = readyCount > 0 ? 'inline-block' : 'none';
      bdg.textContent = String(readyCount);
    }

    // Pulse bouton cadeau quotidien si disponible aujourd'hui
    const dailyBtn = document.getElementById('btnDaily');
    if (dailyBtn) {
      const today = new Date().toISOString().slice(0, 10);
      dailyBtn.classList.toggle('pulse', state.lastDailyClaim !== today);
    }
  }

  function switchTab(tabId) {
    currentTab = tabId;
    document.querySelectorAll('.view-panel').forEach(p => p.classList.remove('active'));
    const target = document.getElementById('view-' + tabId);
    if (target) target.classList.add('active');

    document.querySelectorAll('.dock-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.tab === tabId);
    });

    if (tabId !== 'kitchen' && kitchenEngine) {
      kitchenEngine.stop();
    }

    if (tabId === 'cafe') renderCafeView();
    else if (tabId === 'recipes') renderRecipesView();
    else if (tabId === 'shop') renderShopView();
    else if (tabId === 'manage') renderManageView();
  }

  // =========================================================================
  // VUE 1 : COMPTOIR & SALLE PERSONNALISÉE
  // =========================================================================
  function renderCafeView() {
    if (!currentOrder) {
      spawnNextCustomer();
      return;
    }

    const wallItem = global.CozyData.SHOP_ITEMS.find(i => i.id === state.equipped.wall) || global.CozyData.SHOP_ITEMS[0];
    const floorItem = global.CozyData.SHOP_ITEMS.find(i => i.id === state.equipped.floor) || global.CozyData.SHOP_ITEMS[6];
    const counterItem = global.CozyData.SHOP_ITEMS.find(i => i.id === state.equipped.counter) || global.CozyData.SHOP_ITEMS[10];

    const wallEl = document.getElementById('cafeWall');
    const floorEl = document.getElementById('cafeFloor');
    const counterEl = document.getElementById('cafeCounter');
    wallEl.className = 'cafe-wall ' + wallItem.css;
    floorEl.className = 'cafe-floor ' + floorItem.css;
    counterEl.className = 'cafe-counter ' + counterItem.css;

    // Décorations actives
    const dec = state.equipped.decors || [];
    const decLayer = document.getElementById('sceneDecorLayer');
    let decHtml = '';
    if (dec.includes('dec-lights')) {
      decHtml += `<div class="decor-item decor-lights">${'<span class="fairy-bulb"></span>'.repeat(8)}</div>`;
    }
    if (dec.includes('dec-board')) {
      decHtml += `<div class="decor-item decor-board">MENU DU JOUR<br/>🥐 ${currentOrder.recipe.emoji} ☕</div>`;
    }
    if (dec.includes('dec-flowers')) {
      decHtml += `<div class="decor-item decor-flowers">💐 🌸 💐</div>`;
    }
    if (dec.includes('dec-plants')) {
      decHtml += `<div class="decor-item decor-plant-left">🪴</div><div class="decor-item decor-plant-right">🌿</div>`;
    }
    if (dec.includes('dec-cat')) {
      decHtml += `<div class="decor-item decor-cat" title="Brioche le chat">🐱</div>`;
    }
    decLayer.innerHTML = decHtml;

    // Bougie sur le comptoir
    document.getElementById('counterCandle').style.visibility = dec.includes('dec-candle') ? 'visible' : 'hidden';

    // Employés embauchés visibles
    const staffWrap = document.getElementById('staffBadges');
    const chips = [];
    if (state.upgrades.includes('staff-lea')) chips.push('<span class="staff-chip">👩‍🍳 Léa</span>');
    if (state.upgrades.includes('staff-colette')) chips.push('<span class="staff-chip">👵 Colette</span>');
    staffWrap.innerHTML = chips.join('');

    // Extension info sol
    const rooms = ['Boulangerie-Café'];
    if (state.upgrades.includes('room-salon')) rooms.push('Salon de Thé');
    if (state.upgrades.includes('room-terrace')) rooms.push('Terrasse Fleurie');
    document.getElementById('floorRoomLabel').textContent = '🏡 ' + rooms.join(' + ');
    document.getElementById('floorTipLabel').textContent = `✨ Bonus déco : +${Math.round(getTipBonusRate() * 100)} % pourboires`;

    // Client illustré
    const c = currentOrder.customer;
    const hearts = Math.min(5, Math.floor((state.customerHearts[c.id] || 0) / 2) + 1);
    const stage = document.getElementById('customerStage');
    stage.innerHTML = renderCustomerSVG(c, currentOrder.mood);
    stage.classList.remove('entering');
    void stage.offsetWidth;
    stage.classList.add('entering');

    // Panneau commande
    document.getElementById('custName').textContent = c.name;
    document.getElementById('custRole').textContent = c.role;
    document.getElementById('custHearts').textContent = '♥'.repeat(hearts) + '♡'.repeat(5 - hearts);
    document.getElementById('custSpeech').textContent = `« ${currentOrder.greeting} Je voudrais : ${currentOrder.recipe.name} s’il te plaît ! »`;

    const r = currentOrder.recipe;
    document.getElementById('ticketEmoji').textContent = r.emoji;
    document.getElementById('ticketName').textContent = r.name;
    document.getElementById('ticketMeta').textContent = `Prix : ${r.price} 🪙 • Ingrédients : -${r.cost} 🪙${r.rare ? ' • ⭐ Recette rare' : ''}`;

    const extras = [];
    if (currentOrder.requestedFrosting) {
      const f = global.CozyData.FROSTING_COLORS.find(x => x.id === currentOrder.requestedFrosting);
      if (f) extras.push(`<span class="extra-tag rose">🎀 Crème : ${f.label}</span>`);
    }
    if (currentOrder.requestedToppings && currentOrder.requestedToppings.length) {
      currentOrder.requestedToppings.forEach(tid => {
        const t = global.CozyData.TOPPINGS.find(x => x.id === tid);
        if (t) extras.push(`<span class="extra-tag">${t.emoji} ${t.label}</span>`);
      });
    }
    document.getElementById('ticketExtras').innerHTML = extras.join('');

    document.getElementById('ticketSteps').innerHTML = r.steps
      .map(s => `<span class="step-chip">${global.CozyData.STEP_LABELS[s.type] || s.type}</span>`)
      .join('');
  }

  // =========================================================================
  // VUE 2 : LANCEMENT DE LA CUISINE TACTILE
  // =========================================================================
  function startCookingCurrentOrder() {
    if (!currentOrder) return;
    if (global.CozyAudio) global.CozyAudio.unlock();

    switchTab('kitchen');
    const r = currentOrder.recipe;
    document.getElementById('kitchenDishLabel').textContent = `${r.emoji} ${r.name}`;

    if (!kitchenEngine) {
      const canvas = document.getElementById('cookingCanvas');
      kitchenEngine = new global.CozyKitchenEngine(canvas, {
        onStepChange: handleKitchenStepChange,
        onProgress: (pct) => {
          const fill = document.getElementById('canvasProgressFill');
          if (fill) fill.style.width = pct + '%';
        },
        onFreeStepReady: (ready) => {
          const btn = document.getElementById('btnKitchenConfirm');
          if (btn) btn.style.display = ready ? 'inline-flex' : 'none';
        },
        onOrderComplete: handleOrderCompleted
      });
    }

    kitchenEngine.startOrder(r, currentOrder, {
      equipHex: getEquipColorHex(),
      hasOvenPro: state.upgrades.includes('up-oven'),
      hasKnife: state.upgrades.includes('up-knife'),
      hasMixer: state.upgrades.includes('up-mixer')
    });
  }

  function handleKitchenStepChange(stepIdx, step, stepState) {
    const r = currentOrder.recipe;
    const dotsEl = document.getElementById('kitchenStepsDots');
    dotsEl.innerHTML = r.steps.map((st, idx) => {
      const cls = idx < stepIdx ? 'done' : (idx === stepIdx ? 'active' : '');
      return `<span class="k-dot ${cls}">${idx < stepIdx ? '✓ ' : ''}${global.CozyData.STEP_LABELS[st.type] || st.type}</span>`;
    }).join('');

    const banners = {
      chop: `🔪 Fais glisser ton doigt sur les traits pour couper : ${step.ingredient || 'ingrédients'}`,
      crack: '🥚 Glisse chaque œuf sur le bol (ou tape le bol) pour le casser !',
      pour: `🥛 Maintiens ton doigt sur l’écran pour verser (${step.ingredient || 'préparation'}) jusqu’à la ligne verte`,
      mix: '🥣 Dessine des cercles avec ton doigt dans le bol pour mélanger !',
      knead: '🥖 Passe le rouleau de gauche à droite avec ton doigt pour étaler la pâte',
      fill: '🧁 Glisse ton doigt sur chaque moule pour les remplir de pâte',
      bake: '🔥 Glisse la plaque dans le four, puis touche le four quand le curseur est dans le vert !',
      pipe: '🎀 Dessine ta crème / latte art directement sur le plat avec ton doigt !',
      top: '🍓 Choisis une garniture et touche le plat pour la poser joliment !',
      wrap: '🎁 Glisse ton doigt sur la boîte pour l’emballer et la servir !'
    };

    const shortBanners = {
      chop: '🔪 Glisse pour couper',
      crack: '🥚 Casse les œufs dans le bol',
      pour: '🥛 Maintiens pour verser',
      mix: '🥣 Tourne en cercles',
      knead: '🥖 Étale au rouleau',
      fill: '🧁 Remplis chaque moule',
      bake: '🔥 Glisse au four & surveille',
      pipe: '🎀 Dessine à la poche à douille',
      top: '🍓 Touche pour garnir',
      wrap: '🎁 Glisse pour emballer'
    };

    const bannerEl = document.getElementById('canvasBanner');
    bannerEl.textContent = shortBanners[step.type] || 'Prépare avec ton doigt !';
    document.getElementById('toolInstruction').textContent = banners[step.type] || '';
    const activeDot = dotsEl.querySelector('.k-dot.active');
    if (activeDot && activeDot.scrollIntoView) {
      activeDot.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }

    const palTitle = document.getElementById('paletteTitle');
    const palGrid = document.getElementById('paletteGrid');
    const confirmBtn = document.getElementById('btnKitchenConfirm');
    confirmBtn.style.display = 'none';

    if (step.type === 'pipe') {
      palTitle.textContent = '🎀 Couleur de poche à douille';
      confirmBtn.textContent = '✓ J’ai fini de décorer';
      confirmBtn.style.display = 'inline-flex';
      palGrid.innerHTML = global.CozyData.FROSTING_COLORS.map(f => {
        const isReq = currentOrder.requestedFrosting === f.id;
        const isSel = stepState.frostingId === f.id;
        return `<button class="palette-btn ${isSel ? 'selected' : ''}" onclick="window.CozyApp.pickFrosting('${f.id}', this)">
          <span class="swatch-dot" style="background:${f.color}"></span>
          <span>${f.label.split(' ')[0]}${isReq ? ' ⭐' : ''}</span>
        </button>`;
      }).join('');
    } else if (step.type === 'top') {
      palTitle.textContent = '🍓 Garnitures (touche le plat)';
      confirmBtn.textContent = '✓ Terminer le dressage';
      confirmBtn.style.display = 'inline-flex';
      const req = currentOrder.requestedToppings || [];
      palGrid.innerHTML = global.CozyData.TOPPINGS.slice(0, 10).map(t => {
        const isReq = req.includes(t.id);
        const isSel = stepState.selectedTopping === t.id;
        return `<button class="palette-btn ${isSel ? 'selected' : ''}" onclick="window.CozyApp.pickTopping('${t.id}', this)">
          <span>${t.emoji}</span>
          <span>${t.label.split(' ')[0]}${isReq ? ' ⭐' : ''}</span>
        </button>`;
      }).join('');
    } else if (step.type === 'bake') {
      palTitle.textContent = '🔥 Surveillance du four';
      palGrid.innerHTML = `<button class="btn-cozy btn-sage btn-sm" style="grid-column:1/-1;" onclick="window.CozyApp.confirmKitchenStep()">🔔 Sortir du four maintenant</button>`;
    } else {
      palTitle.textContent = '✨ Commande client';
      const reqList = [];
      if (currentOrder.requestedFrosting) {
        const f = global.CozyData.FROSTING_COLORS.find(x => x.id === currentOrder.requestedFrosting);
        if (f) reqList.push(`🎀 ${f.label}`);
      }
      (currentOrder.requestedToppings || []).forEach(tid => {
        const t = global.CozyData.TOPPINGS.find(x => x.id === tid);
        if (t) reqList.push(`${t.emoji} ${t.label}`);
      });
      palGrid.innerHTML = `<div style="grid-column:1/-1;font-size:12.5px;font-weight:700;color:var(--choco-soft);padding:6px;">
        Client : <strong>${currentOrder.customer.name}</strong><br/>
        ${reqList.length ? 'Demande : ' + reqList.join(' • ') : 'Préparation classique maison'}
      </div>`;
    }
  }

  function handleOrderCompleted(qualityScore) {
    const r = currentOrder.recipe;
    const c = currentOrder.customer;

    const stars = qualityScore >= 0.88 ? 3 : (qualityScore >= 0.72 ? 2 : 1);
    let basePrice = r.price;
    if (r.cat === 'patisserie' && state.upgrades.includes('up-vitrine')) {
      basePrice = Math.round(basePrice * 1.15);
    }
    if (state.upgrades.includes('room-terrace')) {
      basePrice = Math.round(basePrice * 1.25);
    }

    const baseTip = Math.round(basePrice * (stars === 3 ? 0.30 : (stars === 2 ? 0.16 : 0.05)));
    const decorTip = Math.round(basePrice * getTipBonusRate());
    const staffBonus = getStaffFlatBonus();
    const netGain = Math.max(4, basePrice - r.cost + baseTip + decorTip + staffBonus);

    state.coins += netGain;
    state.ordersServed += 1;
    if (stars === 3) state.perfectOrders += 1;
    if (state.ordersServed % 4 === 0) state.day += 1;
    state.customerHearts[c.id] = (state.customerHearts[c.id] || 0) + (stars >= 2 ? 1 : 0);
    state.reputation = Math.min(5.0, Math.max(4.0, state.reputation + (stars === 3 ? 0.04 : 0.01)));
    addXP(stars === 3 ? 25 : 16);
    saveState();
    updateHUD();

    if (global.CozyAudio) global.CozyAudio.playCoin();

    // Modale de paiement & réaction client
    const happyLine = c.happyLines[Math.floor(Math.random() * c.happyLines.length)];
    document.getElementById('receiptEmoji').textContent = r.emoji;
    document.getElementById('receiptTitle').textContent = stars === 3 ? 'Commande Parfaite !' : 'Très joli plat !';
    document.getElementById('receiptStars').textContent = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
    document.getElementById('receiptQuote').textContent = `${c.name} : « ${happyLine} »`;

    document.getElementById('receiptLines').innerHTML = `
      <div class="receipt-line"><span>${r.emoji} ${r.name}</span><span>+${basePrice} 🪙</span></div>
      <div class="receipt-line"><span>🧺 Coût des ingrédients</span><span>-${r.cost} 🪙</span></div>
      <div class="receipt-line"><span>💖 Pourboire satisfaction (${stars}★)</span><span>+${baseTip} 🪙</span></div>
      ${decorTip ? `<div class="receipt-line"><span>🪴 Bonus ambiance cosy</span><span>+${decorTip} 🪙</span></div>` : ''}
      ${staffBonus ? `<div class="receipt-line"><span>👩‍🍳 Bonus équipe</span><span>+${staffBonus} 🪙</span></div>` : ''}
      <div class="receipt-line total"><span>Total encaissé</span><span>+${netGain} 🪙</span></div>
    `;

    document.getElementById('receiptModal').classList.add('show');
  }

  // =========================================================================
  // VUE 3 : LIVRE DE RECETTES & CRÉATEUR DE RECETTES PERSO
  // =========================================================================
  function renderRecipesView() {
    const all = getAllRecipes();
    const unlockedCount = getUnlockedRecipes().length;
    document.getElementById('recipesSummary').textContent =
      `${unlockedCount} / ${all.length} recettes débloquées • Crée aussi tes propres recettes !`;

    const pillsEl = document.getElementById('recipeFilterPills');
    pillsEl.innerHTML = global.CozyData.CATEGORIES.map(cat =>
      `<button class="f-pill ${recipeFilter === cat.id ? 'active' : ''}" onclick="window.CozyApp.setRecipeFilter('${cat.id}')">${cat.emoji} ${cat.label}</button>`
    ).join('');

    const filtered = recipeFilter === 'all' ? all : all.filter(r => r.cat === recipeFilter);
    const grid = document.getElementById('recipesGrid');

    grid.innerHTML = filtered.map(r => {
      const unlocked = state.unlockedRecipes.includes(r.id) || r.cat === 'perso';
      return `<div class="cozy-card ${unlocked ? '' : 'locked'}">
        <div class="card-head">
          <div class="card-emoji">${r.emoji}</div>
          <div>
            <div class="card-title">${r.name}</div>
            <div class="card-sub">${r.seasonal ? r.seasonal : r.cat.toUpperCase()} ${r.rare ? '<span class="rare-badge">Rare</span>' : ''}</div>
          </div>
        </div>
        <p class="card-desc">${r.desc}</p>
        <div class="ticket-steps-preview">
          ${r.steps.map(s => `<span class="step-chip">${global.CozyData.STEP_LABELS[s.type] || s.type}</span>`).join('')}
        </div>
        <div class="card-footer">
          <span class="price-badge">Vendu ${r.price} 🪙</span>
          ${unlocked
            ? `<button class="btn-cozy btn-sage btn-sm" onclick="window.CozyApp.cookRecipeNow('${r.id}')">👩‍🍳 Cuisiner</button>`
            : `<button class="btn-cozy btn-gold btn-sm" onclick="window.CozyApp.unlockRecipe('${r.id}')">🔓 ${r.unlockCost} 🪙</button>`
          }
        </div>
      </div>`;
    }).join('');
  }

  function createCustomRecipe(e) {
    e.preventDefault();
    const name = (document.getElementById('customName').value || '').trim();
    const emoji = document.getElementById('customEmoji').value;
    const baseStyle = document.getElementById('customBase').value;
    const frosting = document.getElementById('customFrosting').value;
    const topping = document.getElementById('customTopping').value;
    if (!name) {
      showToast('Donne un joli nom à ta recette ✨');
      return;
    }

    const stepsByBase = {
      patisserie: [
        { type: 'crack', eggs: 2 },
        { type: 'mix', batterColor: '#FCE8C2' },
        { type: 'bake', dish: 'cake', rawColor: '#FBE5BC', cookedColor: '#DE9F51' },
        { type: 'pipe', base: 'cake', defaultFrosting: frosting },
        { type: 'top', suggested: [topping, 'sucre'] },
        { type: 'wrap', boxStyle: 'pastel' }
      ],
      boulangerie: [
        { type: 'pour', ingredient: 'Farine & Beurre', isPowder: true, color: '#FAF2E1' },
        { type: 'knead', shape: 'croissant', doughColor: '#F6E2B8' },
        { type: 'bake', dish: 'croissant', rawColor: '#F3DFB4', cookedColor: '#D48A3B' },
        { type: 'top', suggested: [topping] },
        { type: 'wrap', boxStyle: 'kraft' }
      ],
      boisson: [
        { type: 'pour', ingredient: 'Lait & Base maison', isPowder: false, color: '#F4C4CF' },
        { type: 'pipe', base: 'cup', defaultFrosting: frosting },
        { type: 'top', suggested: [topping] },
        { type: 'wrap', boxStyle: 'cup' }
      ],
      plat: [
        { type: 'chop', ingredient: 'Ingrédients frais', itemEmoji: '🥑', itemColor: '#81AF5F' },
        { type: 'top', suggested: [topping, 'basilic'] },
        { type: 'bake', dish: 'pizza', rawColor: '#F1DBA8', cookedColor: '#D69447' },
        { type: 'wrap', boxStyle: 'plate' }
      ]
    };

    const newRec = {
      id: 'custom_' + Date.now(),
      name,
      cat: 'perso',
      emoji,
      price: 28,
      cost: 5,
      unlockCost: 0,
      unlockedByDefault: true,
      rare: true,
      color: '#E8B4BC',
      doughColor: '#FBE8C2',
      desc: 'Ta création originale disponible dans le menu pour tes clients !',
      steps: stepsByBase[baseStyle] || stepsByBase.patisserie,
      defaultToppings: [topping]
    };

    state.customRecipes.push(newRec);
    state.unlockedRecipes.push(newRec.id);
    saveState();
    updateHUD();
    document.getElementById('customName').value = '';
    if (global.CozyAudio) global.CozyAudio.playSuccess();
    showToast(`🌟 « ${name} » ajoutée à ton livre !`);
    recipeFilter = 'perso';
    renderRecipesView();
  }

  // =========================================================================
  // VUE 4 : BOUTIQUE DÉCORATION & PERSONNALISATION
  // =========================================================================
  function renderShopView() {
    const slots = [
      { id: 'all', label: '✨ Tout' },
      { id: 'wall', label: '🎨 Murs' },
      { id: 'floor', label: '🪵 Sols' },
      { id: 'counter', label: '🧁 Comptoirs' },
      { id: 'equipColor', label: '🔥 Couleur Four' },
      { id: 'decor', label: '🪴 Déco & Chat' }
    ];

    document.getElementById('shopFilterPills').innerHTML = slots.map(s =>
      `<button class="f-pill ${shopFilter === s.id ? 'active' : ''}" onclick="window.CozyApp.setShopFilter('${s.id}')">${s.label}</button>`
    ).join('');

    const items = shopFilter === 'all'
      ? global.CozyData.SHOP_ITEMS
      : global.CozyData.SHOP_ITEMS.filter(i => i.slot === shopFilter);

    document.getElementById('shopGrid').innerHTML = items.map(item => {
      const owned = state.ownedShop.includes(item.id);
      const isEquipped = item.slot === 'decor'
        ? state.equipped.decors.includes(item.id)
        : state.equipped[item.slot] === item.id;

      let btnHtml = '';
      if (!owned) {
        btnHtml = `<button class="btn-cozy btn-gold btn-sm" onclick="window.CozyApp.buyShopItem('${item.id}')">Acheter ${item.price} 🪙</button>`;
      } else if (item.slot === 'decor') {
        btnHtml = `<button class="btn-cozy ${isEquipped ? 'btn-soft' : 'btn-sage'} btn-sm" onclick="window.CozyApp.toggleDecor('${item.id}')">${isEquipped ? '✓ Installé (retirer)' : 'Installer'}</button>`;
      } else {
        btnHtml = isEquipped
          ? `<span class="extra-tag">✓ Équipé</span>`
          : `<button class="btn-cozy btn-sage btn-sm" onclick="window.CozyApp.equipShopItem('${item.id}')">Appliquer</button>`;
      }

      return `<div class="cozy-card ${isEquipped ? 'equipped' : ''}">
        <div class="card-head">
          <div class="card-emoji">${item.emoji}</div>
          <div>
            <div class="card-title">${item.name}</div>
            <div class="card-sub">${owned ? 'Dans ta collection' : 'Boutique Cosy'}</div>
          </div>
        </div>
        <p class="card-desc">${item.desc}</p>
        <div class="card-footer">
          <span class="price-badge">${item.price === 0 ? 'Offert' : item.price + ' 🪙'}</span>
          ${btnHtml}
        </div>
      </div>`;
    }).join('');
  }

  // =========================================================================
  // VUE 5 : GESTION, ÉQUIPEMENTS, PIÈCES, EMPLOYÉS & DÉFIS
  // =========================================================================
  function getChallengeProgress(ch) {
    if (ch.stat === 'ordersServed') return state.ordersServed;
    if (ch.stat === 'perfectOrders') return state.perfectOrders;
    if (ch.stat === 'decorOwned') return Math.max(0, state.ownedShop.length - 4);
    if (ch.stat === 'customCount') return (state.customRecipes || []).length;
    if (ch.stat === 'recipesUnlocked') return getUnlockedRecipes().length;
    return 0;
  }

  function getClaimableChallengesCount() {
    return global.CozyData.CHALLENGES.filter(ch =>
      !state.claimedChallenges.includes(ch.id) && getChallengeProgress(ch) >= ch.target
    ).length;
  }

  function renderManageView() {
    // Améliorations, extensions & employés
    document.getElementById('upgradesGrid').innerHTML = global.CozyData.UPGRADES.map(u => {
      const owned = state.upgrades.includes(u.id);
      const typeLabels = { equipment: 'Équipement', room: 'Extension', staff: 'Équipe' };
      return `<div class="cozy-card ${owned ? 'equipped' : ''}">
        <div class="card-head">
          <div class="card-emoji">${u.emoji}</div>
          <div>
            <div class="card-title">${u.name}</div>
            <div class="card-sub">${typeLabels[u.type] || 'Amélioration'}</div>
          </div>
        </div>
        <p class="card-desc">${u.desc}</p>
        <div class="card-footer">
          <span class="price-badge">${u.price} 🪙</span>
          ${owned
            ? '<span class="extra-tag">✓ Actif</span>'
            : `<button class="btn-cozy btn-gold btn-sm" onclick="window.CozyApp.buyUpgrade('${u.id}')">Débloquer</button>`
          }
        </div>
      </div>`;
    }).join('');

    // Défis culinaires
    document.getElementById('challengesGrid').innerHTML = global.CozyData.CHALLENGES.map(ch => {
      const val = Math.min(ch.target, getChallengeProgress(ch));
      const claimed = state.claimedChallenges.includes(ch.id);
      const ready = !claimed && val >= ch.target;
      return `<div class="cozy-card ${claimed ? 'equipped' : ''}">
        <div class="card-head">
          <div class="card-emoji">${claimed ? '🏆' : '🎯'}</div>
          <div>
            <div class="card-title">${ch.title}</div>
            <div class="card-sub">Progression : ${val} / ${ch.target}</div>
          </div>
        </div>
        <p class="card-desc">${ch.desc}</p>
        <div class="card-footer">
          <span class="price-badge">+${ch.reward} 🪙</span>
          ${claimed
            ? '<span class="extra-tag">✓ Réclamé</span>'
            : (ready
              ? `<button class="btn-cozy btn-rose btn-sm" onclick="window.CozyApp.claimChallenge('${ch.id}')">🎁 Récupérer</button>`
              : '<span class="card-sub">En cours…</span>')
          }
        </div>
      </div>`;
    }).join('');

    // Habitués / Clients fidèles
    document.getElementById('clientsGrid').innerHTML = global.CozyData.CUSTOMERS.map(c => {
      const visits = state.customerHearts[c.id] || 0;
      const hearts = Math.min(5, Math.floor(visits / 2) + 1);
      const favNames = c.favorites
        .map(fid => (global.CozyData.RECIPES.find(r => r.id === fid) || {}).name)
        .filter(Boolean).slice(0, 2).join(', ');
      return `<div class="cozy-card">
        <div class="card-head">
          <div class="card-emoji" style="overflow:hidden;padding:2px;">${renderCustomerSVG(c, 'happy').replace('customer-portrait-svg', '')}</div>
          <div>
            <div class="card-title">${c.name}</div>
            <div class="card-sub">${c.role}</div>
          </div>
        </div>
        <p class="card-desc">${c.bio}</p>
        <div class="card-footer">
          <span class="extra-tag rose">${'♥'.repeat(hearts)}${'♡'.repeat(5 - hearts)}</span>
          <span class="card-sub">Aime : ${favNames}</span>
        </div>
      </div>`;
    }).join('');
  }

  // =========================================================================
  // RÉCOMPENSE QUOTIDIENNE
  // =========================================================================
  function openDailyModal() {
    const today = new Date().toISOString().slice(0, 10);
    const alreadyClaimed = state.lastDailyClaim === today;
    const nextIdx = state.dailyStreak % global.CozyData.DAILY_REWARDS.length;
    const reward = global.CozyData.DAILY_REWARDS[nextIdx];

    document.getElementById('dailyContent').innerHTML = global.CozyData.DAILY_REWARDS.map((r, i) => `
      <div class="receipt-line" style="${i === nextIdx && !alreadyClaimed ? 'color:var(--rose-deep);font-weight:900;' : ''}">
        <span>Jour ${r.day}</span>
        <span>${r.label} ${i < nextIdx ? '✓' : ''}</span>
      </div>
    `).join('');

    const btn = document.getElementById('btnClaimDaily');
    if (alreadyClaimed) {
      btn.textContent = '✓ Déjà récupérée aujourd’hui !';
      btn.disabled = true;
      btn.style.opacity = '0.6';
    } else {
      btn.textContent = `🎁 Récupérer +${reward.coins} 🪙`;
      btn.disabled = false;
      btn.style.opacity = '1';
      btn.onclick = () => {
        state.coins += reward.coins;
        state.dailyStreak += 1;
        state.lastDailyClaim = today;
        saveState();
        updateHUD();
        if (global.CozyAudio) global.CozyAudio.playCoin();
        document.getElementById('dailyModal').classList.remove('show');
        showToast(`🎁 +${reward.coins} 🪙 reçus ! Bon jeu cosy ✨`);
      };
    }
    document.getElementById('dailyModal').classList.add('show');
  }

  // =========================================================================
  // API PUBLIQUE DES BOUTONS UI
  // =========================================================================
  global.CozyApp = {
    switchTab,
    startCookingCurrentOrder,
    nextCustomer() {
      spawnNextCustomer();
      showToast('🔔 Un nouveau client arrive au comptoir !');
    },
    closeReceiptAndNext() {
      document.getElementById('receiptModal').classList.remove('show');
      switchTab('cafe');
      spawnNextCustomer();
    },
    cancelKitchen() {
      if (kitchenEngine) kitchenEngine.stop();
      switchTab('cafe');
    },
    pickFrosting(id, btnEl) {
      if (kitchenEngine) kitchenEngine.setSelectedFrosting(id);
      document.querySelectorAll('#paletteGrid .palette-btn').forEach(b => b.classList.remove('selected'));
      if (btnEl) btnEl.classList.add('selected');
    },
    pickTopping(id, btnEl) {
      if (kitchenEngine) kitchenEngine.setSelectedTopping(id);
      document.querySelectorAll('#paletteGrid .palette-btn').forEach(b => b.classList.remove('selected'));
      if (btnEl) btnEl.classList.add('selected');
    },
    confirmKitchenStep() {
      if (kitchenEngine) kitchenEngine.confirmManualStep();
    },
    setRecipeFilter(cat) {
      recipeFilter = cat;
      renderRecipesView();
    },
    unlockRecipe(id) {
      const r = getAllRecipes().find(x => x.id === id);
      if (!r) return;
      if (state.coins < r.unlockCost) {
        showToast(`Il te manque ${r.unlockCost - state.coins} 🪙 pour débloquer cette recette !`);
        return;
      }
      state.coins -= r.unlockCost;
      if (!state.unlockedRecipes.includes(id)) state.unlockedRecipes.push(id);
      saveState();
      updateHUD();
      if (global.CozyAudio) global.CozyAudio.playSuccess();
      showToast(`📖 « ${r.name} » débloquée !`);
      renderRecipesView();
    },
    cookRecipeNow(id) {
      spawnNextCustomer(id);
      startCookingCurrentOrder();
    },
    createCustomRecipe,
    setShopFilter(slot) {
      shopFilter = slot;
      renderShopView();
    },
    buyShopItem(id) {
      const item = global.CozyData.SHOP_ITEMS.find(i => i.id === id);
      if (!item) return;
      if (state.coins < item.price) {
        showToast(`Il te manque ${item.price - state.coins} 🪙 !`);
        return;
      }
      state.coins -= item.price;
      state.ownedShop.push(id);
      if (item.slot === 'decor') {
        if (!state.equipped.decors.includes(id)) state.equipped.decors.push(id);
      } else {
        state.equipped[item.slot] = id;
      }
      saveState();
      updateHUD();
      if (global.CozyAudio) global.CozyAudio.playCoin();
      showToast(`✨ ${item.name} installé dans ta boutique !`);
      renderShopView();
    },
    equipShopItem(id) {
      const item = global.CozyData.SHOP_ITEMS.find(i => i.id === id);
      if (!item) return;
      state.equipped[item.slot] = id;
      saveState();
      if (global.CozyAudio) global.CozyAudio.playPlop();
      showToast(`🎨 ${item.name} appliqué !`);
      renderShopView();
    },
    toggleDecor(id) {
      const idx = state.equipped.decors.indexOf(id);
      if (idx >= 0) state.equipped.decors.splice(idx, 1);
      else state.equipped.decors.push(id);
      saveState();
      if (global.CozyAudio) global.CozyAudio.playPlop();
      renderShopView();
    },
    buyUpgrade(id) {
      const u = global.CozyData.UPGRADES.find(x => x.id === id);
      if (!u) return;
      if (state.coins < u.price) {
        showToast(`Il te manque ${u.price - state.coins} 🪙 !`);
        return;
      }
      state.coins -= u.price;
      state.upgrades.push(id);
      saveState();
      updateHUD();
      if (global.CozyAudio) global.CozyAudio.playSuccess();
      showToast(`🎉 ${u.name} activé !`);
      renderManageView();
    },
    claimChallenge(id) {
      const ch = global.CozyData.CHALLENGES.find(x => x.id === id);
      if (!ch || state.claimedChallenges.includes(id)) return;
      state.claimedChallenges.push(id);
      state.coins += ch.reward;
      addXP(20);
      saveState();
      updateHUD();
      if (global.CozyAudio) global.CozyAudio.playCoin();
      showToast(`🏆 Défi « ${ch.title} » validé ! +${ch.reward} 🪙`);
      renderManageView();
    },
    openDailyModal,
    closeModal(id) {
      const el = document.getElementById(id);
      if (el) el.classList.remove('show');
    },
    toggleSound() {
      if (!global.CozyAudio) return;
      global.CozyAudio.soundOn = !global.CozyAudio.soundOn;
      const btn = document.getElementById('btnSound');
      btn.textContent = global.CozyAudio.soundOn ? '🔊' : '🔇';
      btn.classList.toggle('muted', !global.CozyAudio.soundOn);
      showToast(global.CozyAudio.soundOn ? '🔊 Sons ASMR activés' : '🔇 Sons coupés');
    },
    toggleMusic() {
      if (!global.CozyAudio) return;
      const on = global.CozyAudio.toggleMusic();
      const btn = document.getElementById('btnMusic');
      btn.classList.toggle('muted', !on);
      showToast(on ? '🎵 Ambiance café douce activée' : '🎵 Musique en pause');
    },
    resetSave() {
      if (!confirm('Recommencer une toute nouvelle boulangerie depuis zéro ?')) return;
      localStorage.removeItem(SAVE_KEY);
      state = DEFAULT_STATE();
      saveState();
      updateHUD();
      spawnNextCustomer();
      switchTab('cafe');
      showToast('✨ Nouvelle partie cosy prête !');
    }
  };

  // =========================================================================
  // INITIALISATION AU CHARGEMENT
  // =========================================================================
  document.addEventListener('DOMContentLoaded', () => {
    loadState();
    updateHUD();
    spawnNextCustomer();

    // Débloque l'audio au premier geste tactile sur iPad / iPhone
    document.addEventListener('pointerdown', () => {
      if (global.CozyAudio) global.CozyAudio.unlock();
    }, { once: true, passive: true });

    // Service worker PWA
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  });
})(window);
