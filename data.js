/* ==========================================================================
   COZY KITCHEN — Données Complètes du Jeu
   28 Recettes (+ saisonnières), 12 Clients vivants, Boutique Déco, Équipements,
   Pièces, Employés, Défis culinaires & Récompenses quotidiennes
   ========================================================================== */

(function (global) {
  'use strict';

  const CATEGORIES = [
    { id: 'all', label: 'Tout', emoji: '✨' },
    { id: 'boulangerie', label: 'Boulangerie', emoji: '🥐' },
    { id: 'patisserie', label: 'Pâtisserie', emoji: '🧁' },
    { id: 'restaurant', label: 'Restaurant', emoji: '🍕' },
    { id: 'brunch', label: 'Brunch', emoji: '🥞' },
    { id: 'boissons', label: 'Boissons', emoji: '☕' },
    { id: 'saison', label: 'Saison', emoji: '🍂' },
    { id: 'perso', label: 'Mes Créations', emoji: '🌟' }
  ];

  /*
    Chaque étape interactive correspond à un mini-jeu tactile réel au doigt :
      - chop  : découper légumes/fruits/chocolat sur la planche avec un couteau
      - crack : casser des œufs sur le bord du bol
      - pour  : verser farine, lait, sucre, café, crème dans le bol/tasse
      - mix   : mélanger en cercles avec le fouet/cuillère
      - knead : pétrir & étaler la pâte au rouleau
      - fill  : remplir les moules à cupcakes / fond de tarte / bol
      - bake  : glisser au four ou à la poêle et surveiller la dorure parfaite
      - pipe  : dessiner à la poche à douille / latte art directement au doigt
      - top   : poser les garnitures & dresser joliment l'assiette
      - wrap  : plier la boîte kraft, nouer le ruban et servir
  */
  const STEP_LABELS = {
    chop: '🔪 Découper',
    crack: '🥚 Casser',
    pour: '🥛 Verser',
    mix: '🥣 Mélanger',
    knead: '🥖 Étaler',
    fill: '🧁 Mouler',
    bake: '🔥 Cuire',
    pipe: '🎀 Poche à douille',
    top: '🍓 Garnir',
    wrap: '🎁 Emballer'
  };

  const FROSTING_COLORS = [
    { id: 'vanille', label: 'Vanille Crème', color: '#FFF4DC' },
    { id: 'fraise', label: 'Rose Fraise', color: '#F3A8BA' },
    { id: 'choco', label: 'Chocolat', color: '#6E4532' },
    { id: 'sauge', label: 'Matcha Sauge', color: '#9CB896' },
    { id: 'caramel', label: 'Caramel', color: '#D89A54' },
    { id: 'myrtille', label: 'Myrtille', color: '#A39AD8' }
  ];

  const TOPPINGS = [
    { id: 'fraise', label: 'Fraises', emoji: '🍓', color: '#E04D5E' },
    { id: 'choco', label: 'Pépites Choco', emoji: '🍫', color: '#5A3828' },
    { id: 'myrtille', label: 'Myrtilles', emoji: '🫐', color: '#4B5FA8' },
    { id: 'menthe', label: 'Menthe', emoji: '🌿', color: '#6F9F68' },
    { id: 'sucre', label: 'Perles Sucre', emoji: '✨', color: '#F4C96B' },
    { id: 'noix', label: 'Noisettes', emoji: '🌰', color: '#A47148' },
    { id: 'basilic', label: 'Basilic', emoji: '🍃', color: '#588B4E' },
    { id: 'fromage', label: 'Mozzarella', emoji: '🧀', color: '#FFF1BD' },
    { id: 'avocat', label: 'Avocat', emoji: '🥑', color: '#8BB865' },
    { id: 'guimauve', label: 'Guimauves', emoji: '☁️', color: '#FFFDF8' },
    { id: 'bougie', label: 'Bougies', emoji: '🕯️', color: '#F48A9A' },
    { id: 'perles', label: 'Perles Boba', emoji: '⚫', color: '#3E2A22' }
  ];

  const RECIPES = [
    // ================= BOULANGERIE (6) =================
    {
      id: 'croissant',
      name: 'Croissant au Beurre',
      cat: 'boulangerie',
      emoji: '🥐',
      price: 14,
      cost: 3,
      unlockCost: 0,
      unlockedByDefault: true,
      rare: false,
      color: '#DFA053',
      doughColor: '#F6E2B8',
      desc: 'Feuilletage croustillant au beurre doux, doré à cœur.',
      steps: [
        { type: 'pour', ingredient: 'Farine & Beurre', isPowder: true, color: '#FAF2E1' },
        { type: 'knead', shape: 'croissant', doughColor: '#F6E2B8' },
        { type: 'bake', dish: 'croissant', rawColor: '#F3DFB4', cookedColor: '#D48A3B' },
        { type: 'wrap', boxStyle: 'kraft' }
      ],
      defaultToppings: ['sucre']
    },
    {
      id: 'pain-choco',
      name: 'Pain au Chocolat',
      cat: 'boulangerie',
      emoji: '🍫',
      price: 16,
      cost: 4,
      unlockCost: 0,
      unlockedByDefault: true,
      rare: false,
      color: '#C9833D',
      doughColor: '#F5DFB0',
      desc: 'Deux barres de chocolat noir fondant dans une pâte feuilletée.',
      steps: [
        { type: 'chop', ingredient: 'Barres de chocolat', itemEmoji: '🍫', itemColor: '#5C3828' },
        { type: 'knead', shape: 'rect', doughColor: '#F5DFB0' },
        { type: 'bake', dish: 'pain-choco', rawColor: '#F2DCAA', cookedColor: '#C97E34' },
        { type: 'wrap', boxStyle: 'kraft' }
      ],
      defaultToppings: ['choco']
    },
    {
      id: 'baguette',
      name: 'Baguette Tradition',
      cat: 'boulangerie',
      emoji: '🥖',
      price: 13,
      cost: 2,
      unlockCost: 0,
      unlockedByDefault: true,
      rare: false,
      color: '#D6994A',
      doughColor: '#F4E5C8',
      desc: 'Croûte dorée qui chante et mie alvéolée toute chaude.',
      steps: [
        { type: 'pour', ingredient: 'Farine & Eau tiède', isPowder: true, color: '#F9F3E6' },
        { type: 'mix', batterColor: '#F4E5C8' },
        { type: 'knead', shape: 'baguette', doughColor: '#F4E5C8' },
        { type: 'bake', dish: 'baguette', rawColor: '#EFE0C1', cookedColor: '#CE8C3E' },
        { type: 'wrap', boxStyle: 'kraft' }
      ],
      defaultToppings: []
    },
    {
      id: 'brioche',
      name: 'Brioche Tressée',
      cat: 'boulangerie',
      emoji: '🍞',
      price: 19,
      cost: 4,
      unlockCost: 0,
      unlockedByDefault: true,
      rare: false,
      color: '#E5A952',
      doughColor: '#FCE3A4',
      desc: 'Mie filante ultra moelleuse parfumée à la fleur d’oranger.',
      steps: [
        { type: 'crack', eggs: 2 },
        { type: 'mix', batterColor: '#FCE3A4' },
        { type: 'knead', shape: 'round', doughColor: '#FCE3A4' },
        { type: 'bake', dish: 'brioche', rawColor: '#FAE2A2', cookedColor: '#D9943B' },
        { type: 'top', suggested: ['sucre'] },
        { type: 'wrap', boxStyle: 'kraft' }
      ],
      defaultToppings: ['sucre']
    },
    {
      id: 'pain-noix',
      name: 'Pain Noix & Miel',
      cat: 'boulangerie',
      emoji: '🌰',
      price: 22,
      cost: 5,
      unlockCost: 45,
      unlockedByDefault: false,
      rare: false,
      color: '#A77246',
      doughColor: '#DFC39F',
      desc: 'Pain de campagne rustique aux noix torréfiées et miel de fleurs.',
      steps: [
        { type: 'chop', ingredient: 'Noix croquantes', itemEmoji: '🌰', itemColor: '#9C6840' },
        { type: 'knead', shape: 'round', doughColor: '#DFC39F' },
        { type: 'bake', dish: 'round', rawColor: '#DEC19B', cookedColor: '#9F6638' },
        { type: 'wrap', boxStyle: 'kraft' }
      ],
      defaultToppings: ['noix']
    },
    {
      id: 'focaccia',
      name: 'Focaccia Romarin',
      cat: 'boulangerie',
      emoji: '🫓',
      price: 21,
      cost: 5,
      unlockCost: 50,
      unlockedByDefault: false,
      rare: false,
      color: '#D8A25A',
      doughColor: '#F3E1BD',
      desc: 'Pâte moelleuse à l’huile d’olive, tomates cerises et herbes.',
      steps: [
        { type: 'knead', shape: 'rect', doughColor: '#F3E1BD' },
        { type: 'top', suggested: ['basilic', 'fromage'] },
        { type: 'bake', dish: 'rect', rawColor: '#F1DDBA', cookedColor: '#CF9245' },
        { type: 'wrap', boxStyle: 'kraft' }
      ],
      defaultToppings: ['basilic']
    },

    // ================= PÂTISSERIE (9) =================
    {
      id: 'cupcake',
      name: 'Cupcake Vanille-Fraise',
      cat: 'patisserie',
      emoji: '🧁',
      price: 20,
      cost: 4,
      unlockCost: 0,
      unlockedByDefault: true,
      rare: false,
      color: '#F3A8BA',
      doughColor: '#FBE8C2',
      desc: 'Génoise légère, crème montée à la poche à douille et fraise fraîche.',
      steps: [
        { type: 'crack', eggs: 2 },
        { type: 'mix', batterColor: '#FBE8C2' },
        { type: 'fill', slots: 4, batterColor: '#FBE8C2' },
        { type: 'bake', dish: 'cupcake', rawColor: '#FBE5B8', cookedColor: '#E1A45B' },
        { type: 'pipe', base: 'cupcake', defaultFrosting: 'fraise' },
        { type: 'top', suggested: ['fraise', 'sucre'] },
        { type: 'wrap', boxStyle: 'pastel' }
      ],
      defaultToppings: ['fraise', 'sucre']
    },
    {
      id: 'cookie',
      name: 'Cookies Pépites Choco',
      cat: 'patisserie',
      emoji: '🍪',
      price: 15,
      cost: 3,
      unlockCost: 0,
      unlockedByDefault: true,
      rare: false,
      color: '#C78E54',
      doughColor: '#E5BC86',
      desc: 'Cœur coulant au chocolat noir et bords légèrement caramélisés.',
      steps: [
        { type: 'pour', ingredient: 'Sucre roux & Farine', isPowder: true, color: '#E8C594' },
        { type: 'mix', batterColor: '#E5BC86' },
        { type: 'fill', slots: 4, batterColor: '#E5BC86' },
        { type: 'top', suggested: ['choco', 'noix'] },
        { type: 'bake', dish: 'cookie', rawColor: '#E4BA83', cookedColor: '#C07F3E' },
        { type: 'wrap', boxStyle: 'kraft' }
      ],
      defaultToppings: ['choco']
    },
    {
      id: 'brownie',
      name: 'Brownie Fondant Noix',
      cat: 'patisserie',
      emoji: '🟫',
      price: 19,
      cost: 4,
      unlockCost: 0,
      unlockedByDefault: true,
      rare: false,
      color: '#6A402E',
      doughColor: '#764834',
      desc: 'Chocolat intense 70 % et éclats de noisettes croquantes.',
      steps: [
        { type: 'chop', ingredient: 'Chocolat & Noisettes', itemEmoji: '🍫', itemColor: '#5B3525' },
        { type: 'crack', eggs: 2 },
        { type: 'mix', batterColor: '#6D412E' },
        { type: 'bake', dish: 'rect', rawColor: '#754632', cookedColor: '#4E2C1E' },
        { type: 'top', suggested: ['noix', 'choco'] },
        { type: 'wrap', boxStyle: 'pastel' }
      ],
      defaultToppings: ['noix']
    },
    {
      id: 'donut',
      name: 'Donut Glaçage Rose',
      cat: 'patisserie',
      emoji: '🍩',
      price: 17,
      cost: 3,
      unlockCost: 0,
      unlockedByDefault: true,
      rare: false,
      color: '#EE9BB1',
      doughColor: '#F3D29C',
      desc: 'Beignet aérien nappé d’un glaçage rose poudré et perles sucrées.',
      steps: [
        { type: 'knead', shape: 'donut', doughColor: '#F3D29C' },
        { type: 'bake', dish: 'donut', rawColor: '#F2CF95', cookedColor: '#D69143' },
        { type: 'pipe', base: 'donut', defaultFrosting: 'fraise' },
        { type: 'top', suggested: ['sucre', 'choco'] },
        { type: 'wrap', boxStyle: 'pastel' }
      ],
      defaultToppings: ['sucre']
    },
    {
      id: 'tarte-fraises',
      name: 'Tarte aux Fraises',
      cat: 'patisserie',
      emoji: '🍓',
      price: 26,
      cost: 6,
      unlockCost: 0,
      unlockedByDefault: true,
      rare: false,
      color: '#E0576A',
      doughColor: '#F0D59E',
      desc: 'Pâte sablée croustillante, crème diplomate vanille et fraises juteuses.',
      steps: [
        { type: 'knead', shape: 'round', doughColor: '#F0D59E' },
        { type: 'bake', dish: 'round', rawColor: '#EED29A', cookedColor: '#D4984B' },
        { type: 'chop', ingredient: 'Fraises fraîches', itemEmoji: '🍓', itemColor: '#DE4A5C' },
        { type: 'pipe', base: 'cake', defaultFrosting: 'vanille' },
        { type: 'top', suggested: ['fraise', 'menthe'] },
        { type: 'wrap', boxStyle: 'pastel' }
      ],
      defaultToppings: ['fraise', 'menthe']
    },
    {
      id: 'cheesecake',
      name: 'Cheesecake Fruits Rouges',
      cat: 'patisserie',
      emoji: '🍰',
      price: 28,
      cost: 6,
      unlockCost: 55,
      unlockedByDefault: false,
      rare: false,
      color: '#F5E7CE',
      doughColor: '#F8EED8',
      desc: 'Crème veloutée sur lit de biscuits spéculoos et baies fraîches.',
      steps: [
        { type: 'pour', ingredient: 'Fromage frais & Vanille', isPowder: false, color: '#FFF7E8' },
        { type: 'mix', batterColor: '#FFF5E0' },
        { type: 'bake', dish: 'round', rawColor: '#FFF4DC', cookedColor: '#F2D8A8' },
        { type: 'top', suggested: ['fraise', 'myrtille', 'menthe'] },
        { type: 'wrap', boxStyle: 'pastel' }
      ],
      defaultToppings: ['fraise', 'myrtille']
    },
    {
      id: 'macarons',
      name: 'Macarons Framboise',
      cat: 'patisserie',
      emoji: '🩷',
      price: 30,
      cost: 7,
      unlockCost: 70,
      unlockedByDefault: false,
      rare: true,
      color: '#E99EB1',
      doughColor: '#F3B4C4',
      desc: 'Coques lisses à la poudre d’amande et ganache fondante framboise.',
      steps: [
        { type: 'crack', eggs: 2 },
        { type: 'mix', batterColor: '#F3B4C4' },
        { type: 'fill', slots: 4, batterColor: '#F3B4C4' },
        { type: 'bake', dish: 'cookie', rawColor: '#F3B4C4', cookedColor: '#E28CA3' },
        { type: 'pipe', base: 'cupcake', defaultFrosting: 'fraise' },
        { type: 'wrap', boxStyle: 'pastel' }
      ],
      defaultToppings: ['sucre']
    },
    {
      id: 'gateau-anniv',
      name: 'Gâteau d’Anniversaire',
      cat: 'patisserie',
      emoji: '🎂',
      price: 38,
      cost: 9,
      unlockCost: 90,
      unlockedByDefault: false,
      rare: true,
      color: '#F5B5C6',
      doughColor: '#FCE9C6',
      desc: 'Gâteau festif à décorer librement avec poche à douille et bougies !',
      steps: [
        { type: 'crack', eggs: 3 },
        { type: 'pour', ingredient: 'Farine, Sucre & Lait', isPowder: true, color: '#FFF6E6' },
        { type: 'mix', batterColor: '#FCE9C6' },
        { type: 'bake', dish: 'cake', rawColor: '#FBE5BC', cookedColor: '#DE9F51' },
        { type: 'pipe', base: 'cake', defaultFrosting: 'fraise' },
        { type: 'top', suggested: ['bougie', 'fraise', 'sucre'] },
        { type: 'wrap', boxStyle: 'pastel' }
      ],
      defaultToppings: ['bougie', 'fraise', 'sucre']
    },
    {
      id: 'layer-cake',
      name: 'Layer Cake Choco-Sauge',
      cat: 'patisserie',
      emoji: '🍰',
      price: 42,
      cost: 10,
      unlockCost: 120,
      unlockedByDefault: false,
      rare: true,
      color: '#9CB896',
      doughColor: '#6F4431',
      desc: 'Pièce signature à étages chocolat noir et crème légère vert sauge.',
      steps: [
        { type: 'crack', eggs: 3 },
        { type: 'mix', batterColor: '#6F4431' },
        { type: 'bake', dish: 'cake', rawColor: '#764A36', cookedColor: '#532F20' },
        { type: 'pipe', base: 'cake', defaultFrosting: 'sauge' },
        { type: 'top', suggested: ['choco', 'menthe', 'noix'] },
        { type: 'wrap', boxStyle: 'pastel' }
      ],
      defaultToppings: ['choco', 'menthe']
    },

    // ================= RESTAURANT (5) =================
    {
      id: 'pizza',
      name: 'Pizza Margherita',
      cat: 'restaurant',
      emoji: '🍕',
      price: 25,
      cost: 6,
      unlockCost: 0,
      unlockedByDefault: true,
      rare: false,
      color: '#DC6B49',
      doughColor: '#F3E0B8',
      desc: 'Pâte étalée à la main, sauce tomate fraîche, mozzarella et basilic.',
      steps: [
        { type: 'chop', ingredient: 'Tomates & Basilic', itemEmoji: '🍅', itemColor: '#D94A3D' },
        { type: 'knead', shape: 'round', doughColor: '#F3E0B8' },
        { type: 'top', suggested: ['fromage', 'basilic'] },
        { type: 'bake', dish: 'pizza', rawColor: '#F1DBA8', cookedColor: '#D69447' },
        { type: 'wrap', boxStyle: 'kraft' }
      ],
      defaultToppings: ['fromage', 'basilic']
    },
    {
      id: 'burger',
      name: 'Burger Brioché Maison',
      cat: 'restaurant',
      emoji: '🍔',
      price: 27,
      cost: 7,
      unlockCost: 60,
      unlockedByDefault: false,
      rare: false,
      color: '#C77A3E',
      doughColor: '#D89B54',
      desc: 'Pain brioché toasté, fromage fondant, avocat et crudités croquantes.',
      steps: [
        { type: 'chop', ingredient: 'Tomate & Avocat', itemEmoji: '🥑', itemColor: '#7EA85B' },
        { type: 'bake', dish: 'burger', rawColor: '#C57B60', cookedColor: '#7D442B' },
        { type: 'top', suggested: ['fromage', 'avocat', 'basilic'] },
        { type: 'wrap', boxStyle: 'kraft' }
      ],
      defaultToppings: ['fromage', 'avocat']
    },
    {
      id: 'pates',
      name: 'Pâtes Crème & Herbes',
      cat: 'restaurant',
      emoji: '🍝',
      price: 24,
      cost: 5,
      unlockCost: 50,
      unlockedByDefault: false,
      rare: false,
      color: '#E6C27A',
      doughColor: '#F7E5B4',
      desc: 'Tagliatelles fraîches, sauce crème onctueuse et feuilles de basilic.',
      steps: [
        { type: 'pour', ingredient: 'Crème fraîche & Bouillon', isPowder: false, color: '#FFF6E3' },
        { type: 'mix', batterColor: '#F7E5B4' },
        { type: 'top', suggested: ['fromage', 'basilic'] },
        { type: 'wrap', boxStyle: 'plate' }
      ],
      defaultToppings: ['fromage', 'basilic']
    },
    {
      id: 'salade',
      name: 'Salade Campagnarde',
      cat: 'restaurant',
      emoji: '🥗',
      price: 21,
      cost: 4,
      unlockCost: 0,
      unlockedByDefault: true,
      rare: false,
      color: '#88AA79',
      doughColor: '#B5CE9D',
      desc: 'Jeunes pousses, avocat tranché minute, noix et fromage frais.',
      steps: [
        { type: 'chop', ingredient: 'Avocat & Légumes frais', itemEmoji: '🥑', itemColor: '#81AF5F' },
        { type: 'mix', batterColor: '#98BD82' },
        { type: 'top', suggested: ['avocat', 'noix', 'fromage'] },
        { type: 'wrap', boxStyle: 'plate' }
      ],
      defaultToppings: ['avocat', 'noix']
    },
    {
      id: 'sandwich',
      name: 'Club Sandwich Avocat',
      cat: 'restaurant',
      emoji: '🥪',
      price: 20,
      cost: 4,
      unlockCost: 40,
      unlockedByDefault: false,
      rare: false,
      color: '#D5A76B',
      doughColor: '#EBD1A7',
      desc: 'Pain de campagne grillé, avocat écrasé, mozzarella et basilic.',
      steps: [
        { type: 'chop', ingredient: 'Avocat & Fromage', itemEmoji: '🥑', itemColor: '#86B263' },
        { type: 'top', suggested: ['avocat', 'fromage', 'basilic'] },
        { type: 'wrap', boxStyle: 'kraft' }
      ],
      defaultToppings: ['avocat', 'fromage']
    },

    // ================= PETIT-DÉJEUNER & BRUNCH (4) =================
    {
      id: 'pancakes',
      name: 'Pancakes Sirop d’Érable',
      cat: 'brunch',
      emoji: '🥞',
      price: 21,
      cost: 4,
      unlockCost: 0,
      unlockedByDefault: true,
      rare: false,
      color: '#DDA154',
      doughColor: '#F7DFAC',
      desc: 'Pile de pancakes ultra fluffy, baies fraîches et filet d’érable.',
      steps: [
        { type: 'crack', eggs: 2 },
        { type: 'pour', ingredient: 'Lait & Farine', isPowder: false, color: '#FFF6E4' },
        { type: 'mix', batterColor: '#F7DFAC' },
        { type: 'bake', dish: 'pancake', rawColor: '#F5DC9F', cookedColor: '#CF8A3E' },
        { type: 'top', suggested: ['myrtille', 'fraise', 'menthe'] },
        { type: 'wrap', boxStyle: 'plate' }
      ],
      defaultToppings: ['myrtille', 'fraise']
    },
    {
      id: 'gaufre',
      name: 'Gaufre Chantilly-Baies',
      cat: 'brunch',
      emoji: '🧇',
      price: 22,
      cost: 4,
      unlockCost: 0,
      unlockedByDefault: true,
      rare: false,
      color: '#DCA050',
      doughColor: '#F7E0AD',
      desc: 'Gaufre croustillante, nuage de chantilly vanille et fraises.',
      steps: [
        { type: 'mix', batterColor: '#F7E0AD' },
        { type: 'bake', dish: 'rect', rawColor: '#F3DA9E', cookedColor: '#D4903D' },
        { type: 'pipe', base: 'cake', defaultFrosting: 'vanille' },
        { type: 'top', suggested: ['fraise', 'choco'] },
        { type: 'wrap', boxStyle: 'plate' }
      ],
      defaultToppings: ['fraise', 'choco']
    },
    {
      id: 'avocado-toast',
      name: 'Avocado Toast Cosy',
      cat: 'brunch',
      emoji: '🥑',
      price: 23,
      cost: 5,
      unlockCost: 0,
      unlockedByDefault: true,
      rare: false,
      color: '#8CB469',
      doughColor: '#DFC08E',
      desc: 'Grande tranche de pain doré, avocat tranché finement et herbes.',
      steps: [
        { type: 'chop', ingredient: 'Avocat mûr à point', itemEmoji: '🥑', itemColor: '#86B260' },
        { type: 'crack', eggs: 1 },
        { type: 'top', suggested: ['avocat', 'basilic', 'fromage'] },
        { type: 'wrap', boxStyle: 'plate' }
      ],
      defaultToppings: ['avocat', 'basilic']
    },
    {
      id: 'granola',
      name: 'Granola Bowl Miel-Baies',
      cat: 'brunch',
      emoji: '🥣',
      price: 19,
      cost: 4,
      unlockCost: 35,
      unlockedByDefault: false,
      rare: false,
      color: '#E9C594',
      doughColor: '#FFF5E6',
      desc: 'Yaourt grec onctueux, fruits frais découpés, myrtilles et noisettes.',
      steps: [
        { type: 'pour', ingredient: 'Yaourt grec & Miel', isPowder: false, color: '#FFF8EC' },
        { type: 'chop', ingredient: 'Fraises du marché', itemEmoji: '🍓', itemColor: '#DF4E60' },
        { type: 'top', suggested: ['fraise', 'myrtille', 'noix'] },
        { type: 'wrap', boxStyle: 'plate' }
      ],
      defaultToppings: ['fraise', 'myrtille', 'noix']
    },

    // ================= BOISSONS (4) =================
    {
      id: 'cappuccino',
      name: 'Cappuccino Latte Art',
      cat: 'boissons',
      emoji: '☕',
      price: 14,
      cost: 2,
      unlockCost: 0,
      unlockedByDefault: true,
      rare: false,
      color: '#A97852',
      doughColor: '#B5835A',
      desc: 'Espresso velouté, mousse de lait chaude et dessin latte art au doigt.',
      steps: [
        { type: 'pour', ingredient: 'Espresso & Lait chaud', isPowder: false, color: '#8C5B38' },
        { type: 'pipe', base: 'cup', defaultFrosting: 'vanille' },
        { type: 'wrap', boxStyle: 'cup' }
      ],
      defaultToppings: []
    },
    {
      id: 'matcha-latte',
      name: 'Matcha Latte Sauge',
      cat: 'boissons',
      emoji: '🍵',
      price: 17,
      cost: 3,
      unlockCost: 0,
      unlockedByDefault: true,
      rare: false,
      color: '#93B087',
      doughColor: '#9DB892',
      desc: 'Thé matcha cérémoniel fouetté, lait d’avoine crémeux et mousse douce.',
      steps: [
        { type: 'pour', ingredient: 'Lait d’avoine & Matcha', isPowder: false, color: '#9DB892' },
        { type: 'mix', batterColor: '#98B48C' },
        { type: 'pipe', base: 'cup', defaultFrosting: 'vanille' },
        { type: 'wrap', boxStyle: 'cup' }
      ],
      defaultToppings: ['menthe']
    },
    {
      id: 'chocolat-chaud',
      name: 'Chocolat Chaud Guimauve',
      cat: 'boissons',
      emoji: '🍫',
      price: 16,
      cost: 3,
      unlockCost: 0,
      unlockedByDefault: true,
      rare: false,
      color: '#6C4330',
      doughColor: '#6C4330',
      desc: 'Vrai chocolat fondu à l’ancienne, chantilly et nuages de guimauves.',
      steps: [
        { type: 'pour', ingredient: 'Chocolat chaud onctueux', isPowder: false, color: '#683E2B' },
        { type: 'pipe', base: 'cup', defaultFrosting: 'vanille' },
        { type: 'top', suggested: ['guimauve', 'choco'] },
        { type: 'wrap', boxStyle: 'cup' }
      ],
      defaultToppings: ['guimauve', 'choco']
    },
    {
      id: 'bubble-tea',
      name: 'Bubble Tea Fraise-Lait',
      cat: 'boissons',
      emoji: '🧋',
      price: 19,
      cost: 4,
      unlockCost: 0,
      unlockedByDefault: true,
      rare: false,
      color: '#ECB1BF',
      doughColor: '#F4C4CF',
      desc: 'Thé au lait velouté à la fraise et perles de tapioca moelleuses.',
      steps: [
        { type: 'top', suggested: ['perles', 'fraise'] },
        { type: 'pour', ingredient: 'Thé au lait fraise', isPowder: false, color: '#F2B9C7' },
        { type: 'mix', batterColor: '#F2B9C7' },
        { type: 'wrap', boxStyle: 'cup' }
      ],
      defaultToppings: ['perles', 'fraise']
    },

    // ================= SAISONNIÈRES & ÉVÉNEMENTS (3) =================
    {
      id: 'galette-rois',
      name: 'Galette Frangipane Dorée',
      cat: 'saison',
      emoji: '👑',
      price: 34,
      cost: 7,
      unlockCost: 0,
      unlockedByDefault: true,
      rare: true,
      seasonal: 'Hiver Cosy ❄️',
      color: '#DE9F47',
      doughColor: '#F6DFAB',
      desc: 'Spécialité d’hiver feuilletée à la crème d’amande et fève secrète !',
      steps: [
        { type: 'mix', batterColor: '#F3D999' },
        { type: 'knead', shape: 'round', doughColor: '#F6DFAB' },
        { type: 'bake', dish: 'round', rawColor: '#F3DA9E', cookedColor: '#D68D37' },
        { type: 'top', suggested: ['sucre'] },
        { type: 'wrap', boxStyle: 'pastel' }
      ],
      defaultToppings: ['sucre']
    },
    {
      id: 'buche-praline',
      name: 'Bûche Praliné-Chocolat',
      cat: 'saison',
      emoji: '🎄',
      price: 40,
      cost: 9,
      unlockCost: 80,
      unlockedByDefault: false,
      rare: true,
      seasonal: 'Fêtes de Noël ✨',
      color: '#754732',
      doughColor: '#7F4E37',
      desc: 'Biscuit roulé au praliné fondant, ganache montée et étoiles dorées.',
      steps: [
        { type: 'crack', eggs: 3 },
        { type: 'mix', batterColor: '#7F4E37' },
        { type: 'bake', dish: 'rect', rawColor: '#8B5940', cookedColor: '#613825' },
        { type: 'pipe', base: 'cake', defaultFrosting: 'choco' },
        { type: 'top', suggested: ['sucre', 'noix', 'menthe'] },
        { type: 'wrap', boxStyle: 'pastel' }
      ],
      defaultToppings: ['sucre', 'noix']
    },
    {
      id: 'tarte-citrouille',
      name: 'Tarte Épicée d’Automne',
      cat: 'saison',
      emoji: '🥧',
      price: 29,
      cost: 6,
      unlockCost: 65,
      unlockedByDefault: false,
      rare: true,
      seasonal: 'Automne Doux 🍂',
      color: '#D97B38',
      doughColor: '#E5964C',
      desc: 'Velouté doux à la cannelle, pâte sablée et nuage de crème vanille.',
      steps: [
        { type: 'pour', ingredient: 'Purée douce & Cannelle', isPowder: false, color: '#DF823E' },
        { type: 'mix', batterColor: '#DF823E' },
        { type: 'bake', dish: 'round', rawColor: '#E18842', cookedColor: '#C46828' },
        { type: 'pipe', base: 'cake', defaultFrosting: 'vanille' },
        { type: 'wrap', boxStyle: 'kraft' }
      ],
      defaultToppings: ['noix']
    }
  ];

  // ================= 12 CLIENTS VIVANTS AVEC PERSONNALITÉ & HISTOIRE =================
  const CUSTOMERS = [
    {
      id: 'claire',
      name: 'Claire',
      role: 'Fleuriste du coin 🌸',
      skin: '#F7D7C4',
      hair: '#6B4635',
      hairStyle: 'bun',
      outfit: '#9DB59B',
      glasses: false,
      favorites: ['croissant', 'matcha-latte', 'tarte-fraises'],
      bio: 'Arrive chaque matin après avoir ouvert sa boutique de pivoines juste en face.',
      greetings: [
        'Coucou ! Ça sent tellement bon le beurre chaud depuis ma boutique de fleurs !',
        'Bonjour ! Une petite douceur pour bien démarrer la matinée ?'
      ],
      happyLines: [
        'Oh c’est divin ! Je te rapporte un petit bouquet demain 🌸',
        'Toujours aussi parfait, tu es la meilleure !'
      ]
    },
    {
      id: 'lucas',
      name: 'Lucas',
      role: 'Étudiant en architecture 📐',
      skin: '#EAC0A4',
      hair: '#3A2820',
      hairStyle: 'curly',
      outfit: '#C98A68',
      glasses: true,
      favorites: ['cappuccino', 'pain-choco', 'pizza'],
      bio: 'Révise ses croquis près de la fenêtre ensoleillée avec un cappuccino.',
      greetings: [
        'Salut ! J’ai une grosse maquette à finir, il me faut du réconfort !',
        'Hey ! J’adore tellement l’ambiance cosy ici, je ne peux plus m’en passer.'
      ],
      happyLines: [
        'Incroyable ! Avec ça je vais réussir mon projet haut la main !',
        'Exactement ce dont j’avais besoin, merci mille fois !'
      ]
    },
    {
      id: 'mamie-louise',
      name: 'Mamie Louise',
      role: 'Habituée gourmande 🧶',
      skin: '#F4D5C4',
      hair: '#E7E2DC',
      hairStyle: 'bun',
      outfit: '#E3A4B3',
      glasses: true,
      favorites: ['brioche', 'baguette', 'galette-rois', 'chocolat-chaud'],
      bio: 'Tricote des écharpes pastel et connaît tous les secrets de la boulangerie.',
      greetings: [
        'Bonjour ma chérie ! Tes viennoiseries me rappellent celles de mon enfance.',
        'Oh quel joli comptoir aujourd’hui ! Prépare-moi un petit plaisir tout doux.'
      ],
      happyLines: [
        'Merveilleux ! Une vraie merveille faite avec le cœur 💖',
        'Quel talent ! Je vais en parler à tout mon club de tricot !'
      ]
    },
    {
      id: 'maya',
      name: 'Maya',
      role: 'Illustratrice freelance 🎨',
      skin: '#C88D6B',
      hair: '#291D1A',
      hairStyle: 'bob',
      outfit: '#DFAA5B',
      glasses: false,
      favorites: ['bubble-tea', 'cupcake', 'donut', 'macarons'],
      bio: 'Adore prendre en photo tes pâtisseries pastel pour son carnet de croquis.',
      greetings: [
        'Hello ! J’ai envie de quelque chose d’aussi joli que délicieux ✨',
        'Coucou ! Tes desserts sont de vraies petites œuvres d’art !'
      ],
      happyLines: [
        'OMG c’est trop mignon, je fais un dessin avant de le manger !',
        '10/10 sur le goût ET l’esthétique ✨'
      ]
    },
    {
      id: 'theo',
      name: 'Théo',
      role: 'Musicien acoustique 🎸',
      skin: '#F1CCB3',
      hair: '#8D5A36',
      hairStyle: 'wavy',
      outfit: '#6E7F6B',
      glasses: false,
      favorites: ['pancakes', 'cookie', 'brownie', 'burger'],
      bio: 'Joue de la guitare sur la place du village et craque pour le chocolat.',
      greetings: [
        'Salut ! Une pause gourmande avant ma répétition du soir ?',
        'Coucou ! L’odeur du four m’a guidé jusqu’ici les yeux fermés !'
      ],
      happyLines: [
        'C’est une vraie symphonie en bouche 🎶',
        'Tu gères trop, à très vite !'
      ]
    },
    {
      id: 'ines',
      name: 'Inès',
      role: 'Prof de yoga 🌿',
      skin: '#D69F7E',
      hair: '#2B1F1B',
      hairStyle: 'long',
      outfit: '#A9BE9F',
      glasses: false,
      favorites: ['avocado-toast', 'salade', 'matcha-latte', 'granola'],
      bio: 'Aime les ingrédients frais, le vert sauge et les matins calmes.',
      greetings: [
        'Bonjour tout doux ! J’ai envie de frais et de lumineux aujourd’hui 🌿',
        'Quel endroit apaisant… Je vais prendre quelque chose de sain et gourmand !'
      ],
      happyLines: [
        'Tellement frais et équilibré, je me sens ressourcée 🌿',
        'Merci pour cette belle énergie et ce délice !'
      ]
    },
    {
      id: 'arthur',
      name: 'Arthur',
      role: 'Libraire passionné 📚',
      skin: '#F5D8C5',
      hair: '#5A3E2D',
      hairStyle: 'short',
      outfit: '#7B5A49',
      glasses: true,
      favorites: ['cappuccino', 'chocolat-chaud', 'cheesecake', 'pain-noix'],
      bio: 'Lit toujours un roman policier en dégustant une part de gâteau.',
      greetings: [
        'Bonjour ! Un petit encas parfait pour accompagner mon nouveau roman ?',
        'Ah, mon refuge préféré ! Que me conseilles-tu aujourd’hui ?'
      ],
      happyLines: [
        'Un véritable chef-d’œuvre, digne d’un grand classique 📚',
        'Sublime ! Je reviendrai finir mon chapitre demain.'
      ]
    },
    {
      id: 'chloe',
      name: 'Chloé',
      role: 'Organisatrice de fêtes 🎀',
      skin: '#F8DDD0',
      hair: '#D6A468',
      hairStyle: 'long',
      outfit: '#E8A8B8',
      glasses: false,
      favorites: ['gateau-anniv', 'cupcake', 'layer-cake', 'gaufre'],
      bio: 'Prépare toujours des goûters d’anniversaire et adore la poche à douille !',
      greetings: [
        'Coucou ! C’est jour de fête, il me faut une création canon 🎀',
        'Salut ! J’ai une envie folle de crème fouettée et de jolies garnitures !'
      ],
      happyLines: [
        'WAOUH ! Tout le monde va adorer, c’est magnifique 🎂',
        'Tu as des mains de fée, merci beaucoup !'
      ]
    },
    {
      id: 'noah',
      name: 'Noah',
      role: 'Photographe voyageur 📷',
      skin: '#A56D4E',
      hair: '#1E1614',
      hairStyle: 'curly',
      outfit: '#C99B68',
      glasses: false,
      favorites: ['pizza', 'pates', 'sandwich', 'focaccia'],
      bio: 'Revient toujours d’un voyage avec plein d’anecdotes et un grand appétit.',
      greetings: [
        'Salut ! Je rentre tout juste de voyage et j’ai rêvé de ta cuisine !',
        'Bonjour ! Rien ne vaut un bon plat fait maison ici.'
      ],
      happyLines: [
        'J’ai voyagé partout, et c’est toujours ici mon adresse numéro 1 !',
        'Incroyable, chaleureux et généreux — merci !'
      ]
    },
    {
      id: 'camille',
      name: 'Camille',
      role: 'Céramiste du village 🏺',
      skin: '#F3D2BE',
      hair: '#965638',
      hairStyle: 'bob',
      outfit: '#D9A78B',
      glasses: false,
      favorites: ['tarte-citrouille', 'buche-praline', 'cookie', 'brioche'],
      bio: 'A fabriqué les jolies tasses en céramique beige de ton café !',
      greetings: [
        'Coucou ! Mes mains sortent de l’argile, j’ai besoin d’une douceur !',
        'Salut ! Nos tasses sont encore plus belles remplies de tes créations.'
      ],
      happyLines: [
        'C’est chaud, doux et réconfortant, j’adore 🏺',
        'Un pur moment de bonheur, merci !'
      ]
    }
  ];

  // ================= BOUTIQUE DÉCORATION, PERSONNALISATION & GESTION =================
  const SHOP_ITEMS = [
    // Murs
    { id: 'wall-cream', slot: 'wall', name: 'Mur Crème Vanille', emoji: '🧈', price: 0, desc: 'Doux, lumineux et intemporel.', css: 'wall-cream' },
    { id: 'wall-rose', slot: 'wall', name: 'Mur Rose Poudré', emoji: '🌸', price: 45, desc: 'Ambiance salon de thé parisien.', css: 'wall-rose' },
    { id: 'wall-sage', slot: 'wall', name: 'Mur Vert Sauge', emoji: '🌿', price: 50, desc: 'Calme, botanique et moderne.', css: 'wall-sage' },
    { id: 'wall-floral', slot: 'wall', name: 'Papier Peint Fleuri', emoji: '💐', price: 75, desc: 'Petites fleurs délicates de campagne.', css: 'wall-floral' },
    { id: 'wall-brick', slot: 'wall', name: 'Briques Campagne', emoji: '🧱', price: 85, desc: 'Chaleur d’une boulangerie artisanale.', css: 'wall-brick' },
    { id: 'wall-wood', slot: 'wall', name: 'Lambris Bois Clair', emoji: '🪵', price: 95, desc: 'Chalet café ultra chaleureux.', css: 'wall-wood' },

    // Sols
    { id: 'floor-oak', slot: 'floor', name: 'Parquet Chêne Clair', emoji: '🪵', price: 0, desc: 'Bois naturel chaleureux.', css: 'floor-oak' },
    { id: 'floor-checker', slot: 'floor', name: 'Damier Crème Vintage', emoji: '🏁', price: 60, desc: 'Charme de pâtisserie rétro.', css: 'floor-checker' },
    { id: 'floor-terracotta', slot: 'floor', name: 'Tommettes Provençales', emoji: '🧡', price: 70, desc: 'Esprit maison de campagne au soleil.', css: 'floor-terracotta' },
    { id: 'floor-marble', slot: 'floor', name: 'Marbre Doux Crème', emoji: '✨', price: 110, desc: 'Élégance raffinée et lumineuse.', css: 'floor-marble' },

    // Comptoirs & Vitrines
    { id: 'counter-wood', slot: 'counter', name: 'Comptoir Bois Clair', emoji: '🪑', price: 0, desc: 'Comptoir artisanal en bois massif.', css: 'counter-wood' },
    { id: 'counter-rose', slot: 'counter', name: 'Comptoir Rose Pâtissier', emoji: '🧁', price: 65, desc: 'Vitrine douce rose poudré.', css: 'counter-rose' },
    { id: 'counter-sage', slot: 'counter', name: 'Comptoir Sauge Vintage', emoji: '🍃', price: 75, desc: 'Esprit coffee shop indépendant.', css: 'counter-sage' },
    { id: 'counter-marble', slot: 'counter', name: 'Comptoir Marbre & Or', emoji: '👑', price: 130, desc: 'Finition marbre et liseré doré (+5% pourboires).', css: 'counter-marble', bonusTip: 0.05 },

    // Couleurs des équipements de cuisine
    { id: 'equip-cream', slot: 'equipColor', name: 'Équipements Crème', emoji: '🤍', price: 0, desc: 'Four et ustensiles crème vintage.', hex: '#F3E5CF' },
    { id: 'equip-rose', slot: 'equipColor', name: 'Équipements Rose Poudré', emoji: '🎀', price: 55, desc: 'Four et batteur rose poudré.', hex: '#E9AEBE' },
    { id: 'equip-sage', slot: 'equipColor', name: 'Équipements Vert Sauge', emoji: '🌿', price: 55, desc: 'Finition sauge mat apaisante.', hex: '#9EB699' },
    { id: 'equip-copper', slot: 'equipColor', name: 'Équipements Cuivre Doré', emoji: '✨', price: 95, desc: 'Style grande maison de cuisine.', hex: '#D89A6A' },

    // Décorations & Plantes (activables en même temps !)
    { id: 'dec-lights', slot: 'decor', name: 'Guirlande Lumineuse', emoji: '💡', price: 40, desc: 'Petites ampoules chaudes au plafond (+4% pourboires).', bonusTip: 0.04 },
    { id: 'dec-plants', slot: 'decor', name: 'Plantes & Olivier', emoji: '🪴', price: 50, desc: 'Verdure apaisante des deux côtés (+4% pourboires).', bonusTip: 0.04 },
    { id: 'dec-flowers', slot: 'decor', name: 'Bouquet de Pivoines', emoji: '💐', price: 45, desc: 'Fleurs fraîches suspendues (+4% pourboires).', bonusTip: 0.04 },
    { id: 'dec-candle', slot: 'decor', name: 'Bougies Parfumées', emoji: '🕯️', price: 35, desc: 'Douce lueur vanille sur le comptoir (+3% pourboires).', bonusTip: 0.03 },
    { id: 'dec-board', slot: 'decor', name: 'Ardoise Menu du Jour', emoji: '📋', price: 30, desc: 'Joli tableau noir à la craie (+3% pourboires).', bonusTip: 0.03 },
    { id: 'dec-cat', slot: 'decor', name: 'Brioche le Chat Cosy', emoji: '🐱', price: 120, desc: 'Ronronne près de la fenêtre ! Les clients fondent (+10% pourboires).', bonusTip: 0.10 }
  ];

  // ================= AMÉLIORATIONS, PIÈCES & EMPLOYÉS =================
  const UPGRADES = [
    { id: 'up-oven', type: 'equipment', name: 'Four Chaleur Tournante Pro', emoji: '🔥', price: 85, desc: 'Zone de cuisson dorée plus large et cuisson encore plus douce.' },
    { id: 'up-knife', type: 'equipment', name: 'Couteau de Chef Forgé', emoji: '🔪', price: 65, desc: 'Découpe ultra fluide + bonus qualité de présentation (+10%).' },
    { id: 'up-mixer', type: 'equipment', name: 'Batteur Pâtissier Vintage', emoji: '🥣', price: 75, desc: 'Mélanges et pâtes plus rapides et encore plus onctueux.' },
    { id: 'up-vitrine', type: 'equipment', name: 'Grande Vitrine Pâtissière', emoji: '🍰', price: 110, desc: '+15 % de valeur sur toutes les pâtisseries et gâteaux.' },
    { id: 'room-salon', type: 'room', name: 'Extension Salon de Thé', emoji: '🛋️', price: 160, desc: 'Agrandit ton établissement avec des tables cosy (+20 % de pourboires).' },
    { id: 'room-terrace', type: 'room', name: 'Terrasse Fleurie Campagne', emoji: '🌻', price: 240, desc: 'Débloque une terrasse ensoleillée (+25 % de gains par commande).' },
    { id: 'staff-lea', type: 'staff', name: 'Embaucher Léa (Barista)', emoji: '👩‍🍳', price: 150, desc: 'Prépare le lait chaud et ajoute +4 🪙 de bonus sur chaque commande !', bonusCoins: 4 },
    { id: 'staff-colette', type: 'staff', name: 'Embaucher Colette (Pâtissière)', emoji: '👵', price: 220, desc: 'Sa touche secrète augmente la satisfaction client et ajoute +6 🪙 !', bonusCoins: 6 }
  ];

  const CHALLENGES = [
    { id: 'ch-3orders', title: 'Premiers Sourires', desc: 'Servir 3 clients avec soin', target: 3, stat: 'ordersServed', reward: 35 },
    { id: 'ch-10orders', title: 'Boulangerie Populaire', desc: 'Servir 10 commandes complètes', target: 10, stat: 'ordersServed', reward: 80 },
    { id: 'ch-5perfect', title: 'Chef Étoilée', desc: 'Obtenir 5 commandes parfaites (3★)', target: 5, stat: 'perfectOrders', reward: 75 },
    { id: 'ch-3decor', title: 'Décoratrice Cosy', desc: 'Posséder 3 décorations ou thèmes', target: 3, stat: 'decorOwned', reward: 55 },
    { id: 'ch-custom', title: 'Recette Signature', desc: 'Créer ta propre recette personnalisée', target: 1, stat: 'customCount', reward: 60 },
    { id: 'ch-20recipes', title: 'Collectionneuse Gourmande', desc: 'Débloquer 20 recettes dans le livre', target: 20, stat: 'recipesUnlocked', reward: 120 }
  ];

  const DAILY_REWARDS = [
    { day: 1, coins: 30, label: '30 🪙 de bienvenue' },
    { day: 2, coins: 45, label: '45 🪙 matin doux' },
    { day: 3, coins: 60, label: '60 🪙 beurre & miel' },
    { day: 4, coins: 80, label: '80 🪙 pâtissière' },
    { day: 5, coins: 120, label: '120 🪙 coffret VIP' }
  ];

  global.CozyData = {
    CATEGORIES,
    STEP_LABELS,
    FROSTING_COLORS,
    TOPPINGS,
    RECIPES,
    CUSTOMERS,
    SHOP_ITEMS,
    UPGRADES,
    CHALLENGES,
    DAILY_REWARDS
  };
})(window);
