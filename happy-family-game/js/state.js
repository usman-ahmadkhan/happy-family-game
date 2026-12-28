/* Happy Family — State, Catalogs, Daily Routine & Auto-Save */
window.GameState = (() => {
  const STORAGE_KEY = 'happy_family_save_v1';

  const PHASES = [
    { id: 'morning', label: 'Morning', icon: '☀️' },
    { id: 'afternoon', label: 'Afternoon', icon: '🌤️' },
    { id: 'evening', label: 'Evening', icon: '🌅' },
    { id: 'night', label: 'Bedtime', icon: '🌙' }
  ];

  const FOODS = [
    { id: 'pancake', name: 'Pancakes', emoji: '🥞', hunger: 26, fun: 8, cost: 0, unlocked: true },
    { id: 'apple', name: 'Apple', emoji: '🍎', hunger: 18, fun: 6, cost: 0, unlocked: true },
    { id: 'milk', name: 'Milk', emoji: '🥛', hunger: 20, fun: 5, cost: 0, unlocked: true },
    { id: 'sandwich', name: 'Sandwich', emoji: '🥪', hunger: 28, fun: 7, cost: 0, unlocked: true },
    { id: 'burger', name: 'Burger', emoji: '🍔', hunger: 34, fun: 14, cost: 60, unlocked: false },
    { id: 'pizza', name: 'Pizza', emoji: '🍕', hunger: 36, fun: 18, cost: 90, unlocked: false },
    { id: 'icecream', name: 'Ice Cream', emoji: '🍦', hunger: 16, fun: 26, cost: 75, unlocked: false },
    { id: 'cupcake', name: 'Cupcake', emoji: '🧁', hunger: 18, fun: 24, cost: 110, unlocked: false }
  ];

  const CARS = [
    { id: 'sedan', name: 'Sunny Family Car', emoji: '🚗', color: '#ef4444', roof: '#fca5a5', speedBonus: 1.0, cost: 0, desc: 'Cozy red car for Mama, Baba & 4 kids!' },
    { id: 'van', name: 'Sky Blue Minivan', emoji: '🚐', color: '#3b82f6', roof: '#93c5fd', speedBonus: 1.1, cost: 140, desc: 'Extra comfy seats +20% trip coins!' },
    { id: 'suv', name: 'Safari Adventure SUV', emoji: '🚙', color: '#10b981', roof: '#6ee7b7', speedBonus: 1.18, cost: 260, desc: 'Smooth ride +35% trip coins!' },
    { id: 'camper', name: 'Dream Family RV', emoji: '🚌', color: '#f59e0b', roof: '#fde68a', speedBonus: 1.25, cost: 420, desc: 'Ultimate road trip home +50% coins!' }
  ];

  const ZOO_ANIMALS = [
    { id: 'lion', name: 'Leo the Lion', emoji: '🦁', treat: '🥩', treatName: 'Meat', bg: '#fef3c7', quote: 'ROAAR! Thanks kids!' },
    { id: 'elephant', name: 'Ellie Elephant', emoji: '🐘', treat: '🥜', treatName: 'Peanuts', bg: '#e0f2fe', quote: 'PAWOO! Splashy fun!' },
    { id: 'giraffe', name: 'Gigi Giraffe', emoji: '🦒', treat: '🌿', treatName: 'Leaves', bg: '#ecfccb', quote: 'Yum! Tallest snack!' },
    { id: 'monkey', name: 'Momo Monkey', emoji: '🐒', treat: '🍌', treatName: 'Banana', bg: '#dcfce7', quote: 'Ooh-ooh! Backflip!' },
    { id: 'panda', name: 'Pipo Panda', emoji: '🐼', treat: '🎋', treatName: 'Bamboo', bg: '#f1f5f9', quote: 'Crunchy bamboo!' },
    { id: 'penguin', name: 'Pip Penguin', emoji: '🐧', treat: '🐟', treatName: 'Fish', bg: '#dbeafe', quote: 'Wheee! Ice slide!' }
  ];

  function createDefaultState() {
    return {
      day: 1,
      phaseIdx: 0,
      coins: 120,
      hearts: 30,
      soundOn: true,
      selectedCar: 'sedan',
      ownedCars: ['sedan'],
      unlockedFoods: ['pancake', 'apple', 'milk', 'sandwich'],
      parents: {
        mama: { id: 'mama', name: 'Mama', shirt: '#ec4899', hair: '#451a03' },
        baba: { id: 'baba', name: 'Baba', shirt: '#2563eb', hair: '#1e293b' }
      },
      kids: [
        { id: 'k1', name: 'Ayaan', age: 9, gender: 'boy', shirt: '#ef4444', hair: '#1e293b', accessory: 'cap', hunger: 74, fun: 78, energy: 86 },
        { id: 'k2', name: 'Zara', age: 7, gender: 'girl', shirt: '#eab308', hair: '#451a03', accessory: 'pigtails', hunger: 78, fun: 82, energy: 84 },
        { id: 'k3', name: 'Hamza', age: 5, gender: 'boy', shirt: '#22c55e', hair: '#292524', accessory: 'tuft', hunger: 68, fun: 75, energy: 82 },
        { id: 'k4', name: 'Dua', age: 3, gender: 'girl', shirt: '#a855f7', hair: '#451a03', accessory: 'bow', hunger: 72, fun: 80, energy: 78 }
      ],
      today: {
        fed: false,
        school: false,
        zoo: false,
        drive: false,
        mealsServed: 0,
        schoolTrips: 0,
        zooVisits: 0,
        driveBest: 0
      },
      album: [
        { id: 'm0', emoji: '🏡', caption: 'Moving into our cozy home!', day: 1, color: '#fef08a' }
      ],
      stats: {
        totalMeals: 0,
        totalSchool: 0,
        totalZoo: 0,
        totalDriveKm: 0
      }
    };
  }

  let data = load();

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      const def = createDefaultState();
      return {
        ...def,
        ...parsed,
        parents: { ...def.parents, ...(parsed.parents || {}) },
        today: { ...def.today, ...(parsed.today || {}) },
        stats: { ...def.stats, ...(parsed.stats || {}) }
      };
    } catch (_) {
      return createDefaultState();
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {}
  }

  function clamp(v) {
    return Math.max(0, Math.min(100, Math.round(v)));
  }

  function addMemory(emoji, caption, color = '#dbeafe') {
    data.album.unshift({
      id: 'm_' + Date.now() + '_' + Math.floor(Math.random() * 999),
      emoji,
      caption,
      day: data.day,
      color
    });
    if (data.album.length > 24) data.album.pop();
    save();
  }

  function advanceTime(steps = 1) {
    data.phaseIdx = Math.min(PHASES.length - 1, data.phaseIdx + steps);
    // Slight natural stat tick
    data.kids.forEach((k) => {
      k.hunger = clamp(k.hunger - 7 * steps);
      k.energy = clamp(k.energy - 8 * steps);
      k.fun = clamp(k.fun - 4 * steps);
    });
    save();
  }

  function updateAllKids(dHunger, dFun, dEnergy) {
    data.kids.forEach((k) => {
      k.hunger = clamp(k.hunger + dHunger);
      k.fun = clamp(k.fun + dFun);
      k.energy = clamp(k.energy + dEnergy);
    });
    save();
  }

  function startNewDay() {
    data.day += 1;
    data.phaseIdx = 0;
    data.kids.forEach((k) => {
      k.energy = 100;
      k.hunger = clamp(Math.max(58, k.hunger - 12));
      k.fun = clamp(Math.max(68, k.fun + 10));
    });
    data.today = {
      fed: false,
      school: false,
      zoo: false,
      drive: false,
      mealsServed: 0,
      schoolTrips: 0,
      zooVisits: 0,
      driveBest: 0
    };
    save();
  }

  function getUnlockedFoods() {
    return FOODS.filter((f) => data.unlockedFoods.includes(f.id));
  }

  function getCurrentCar() {
    return CARS.find((c) => c.id === data.selectedCar) || CARS[0];
  }

  function getCarMultiplier() {
    const map = { sedan: 1.0, van: 1.2, suv: 1.35, camper: 1.5 };
    return map[data.selectedCar] || 1.0;
  }

  return {
    PHASES,
    FOODS,
    CARS,
    ZOO_ANIMALS,
    get: () => data,
    save,
    clamp,
    addMemory,
    advanceTime,
    updateAllKids,
    startNewDay,
    getUnlockedFoods,
    getCurrentCar,
    getCarMultiplier,
    reset() {
      data = createDefaultState();
      save();
    }
  };
})();
