// SURGE Daily Realm Chronicles — Automatic daily content updates driven by the calendar date.
import { mulberry32 } from '../noise.js';

const DAILY_STORAGE_KEY = 'skycraft_daily_v1';

const REALM_THEMES = [
  {
    name: 'Festival of Starlight',
    subtitle: 'Shimmering star-auroras bathe the realm in silver & teal light.',
    auroraA: '#42f5d4', auroraB: '#9d66ff', moteColor: '#ffe68a',
    blessing: 'Starlit Fortune (+25% XP from mining & combat today)',
    featuredSeedName: 'Starspire Valley',
    giftName: 'Starlight Builder Bundle',
    gift: [['starlight_crystal', 8], ['arcane_lantern', 4], ['wisteria_planks', 16], ['bread', 4]],
  },
  {
    name: 'Whispering Grove Day',
    subtitle: 'Ancient Hytale woods bloom brighter and fireflies gather at dusk.',
    auroraA: '#5ef28a', auroraB: '#38c8ff', moteColor: '#baff7a',
    blessing: 'Grove Blessing (Extra luminous forest fireflies)',
    featuredSeedName: 'Emerald Hollow',
    giftName: 'Hytale Timber Pack',
    gift: [['wisteria_log', 12], ['azure_log', 12], ['redwood_heart', 8], ['apple', 6]],
  },
  {
    name: 'Frostspire Aurora',
    subtitle: 'Crystalline curtains shimmer across the northern peaks.',
    auroraA: '#64d8ff', auroraB: '#8e78ff', moteColor: '#bdf0ff',
    blessing: 'Winter Clarity (Crisp azure aurora over ice castles)',
    featuredSeedName: 'Glacier Crown',
    giftName: 'Frostspire Relics',
    gift: [['frost_crystal', 8], ['ice_bricks', 24], ['arcane_lantern', 4], ['cooked_venison', 4]],
  },
  {
    name: 'Arcane Solstice',
    subtitle: 'Runestones pulse with ancient amethyst energy beneath the earth.',
    auroraA: '#c468ff', auroraB: '#48e8ff', moteColor: '#e4a8ff',
    blessing: 'Runic Resonance (+25% XP & violet twilight glow)',
    featuredSeedName: 'Runestone Basin',
    giftName: 'Mage Architect Kit',
    gift: [['rune_stone', 16], ['amethyst_crystal', 8], ['spell_altar', 1], ['bookshelf', 4]],
  },
  {
    name: 'Ember Crown Tide',
    subtitle: 'Golden twilight warms every castle tower and desert pyramid.',
    auroraA: '#ff964a', auroraB: '#e8489c', moteColor: '#ffcf70',
    blessing: 'Sunforge Warmth (Golden dusk skies)',
    featuredSeedName: 'Sunforge Keep',
    giftName: 'Royal Mason Crate',
    gift: [['ember_crystal', 6], ['stone_bricks', 24], ['banner_gold', 4], ['steak', 4]],
  },
  {
    name: 'Mystic Lantern Night',
    subtitle: 'Lanterns burn bright along every village road and cavern arch.',
    auroraA: '#3cf2c8', auroraB: '#ffd460', moteColor: '#ffe074',
    blessing: 'Wayfarer Light (Warm lantern haze)',
    featuredSeedName: 'Lanternreach',
    giftName: 'Traveler Lantern Pack',
    gift: [['lantern', 8], ['arcane_lantern', 4], ['torch', 16], ['bread', 5]],
  },
  {
    name: 'Redwood Canopy Rise',
    subtitle: 'Towering hundred-block giants sway beneath emerald sky ribbons.',
    auroraA: '#4af0a8', auroraB: '#7a7cff', moteColor: '#c2ff96',
    blessing: 'Giant\'s Trail (Mist-kissed redwood valleys)',
    featuredSeedName: 'Crimson Giants',
    giftName: 'Redwood Ranger Pack',
    gift: [['redwood_planks', 24], ['redwood_vslab', 12], ['campfire', 2], ['cooked_pork', 4]],
  },
  {
    name: 'Dragonwatch Vigil',
    subtitle: 'Legends stir above the Kneeling King and frozen citadels.',
    auroraA: '#68b4ff', auroraB: '#ff6e9c', moteColor: '#ffd4a0',
    blessing: 'Hero\'s Resolve (+25% XP from creatures)',
    featuredSeedName: 'Dragoncrest',
    giftName: 'Dragonhunter Kit',
    gift: [['mithril_sword', 1], ['longbow', 1], ['arrow', 16], ['golden_apple', 2]],
  },
  {
    name: 'Starfall Conjuration',
    subtitle: 'Shooting stars rain across the night as spell staffs hum with power.',
    auroraA: '#48f2ff', auroraB: '#b868ff', moteColor: '#c8f8ff',
    blessing: 'Starfall Surge (+25% XP & glowing night meteors)',
    featuredSeedName: 'Astral Peak',
    giftName: 'Archmage Relic Chest',
    gift: [['arcane_staff', 1], ['recall_stone', 1], ['starlight_crystal', 6], ['open_grimoire', 1]],
  },
  {
    name: 'Royal Coronation Day',
    subtitle: 'Banners flutter from every castle rampart across the kingdom.',
    auroraA: '#ffd862', auroraB: '#9e58ff', moteColor: '#ffe484',
    blessing: 'Crown Favor (Royal mason & throne gifts)',
    featuredSeedName: 'Kingswatch',
    giftName: 'Sovereign Hall Pack',
    gift: [['royal_throne', 1], ['royal_bed', 1], ['banner_gold', 6], ['stone_bricks_arch', 8]],
  },
  {
    name: 'Glacier Sanctuary Eve',
    subtitle: 'Crystal caves glisten beneath the snowfields and frozen peaks.',
    auroraA: '#80e8ff', auroraB: '#5484ff', moteColor: '#d2f6ff',
    blessing: 'Glacier Grace (+25% XP in snowy realms)',
    featuredSeedName: 'Winterspire',
    giftName: 'Frostmage Bundle',
    gift: [['frost_staff', 1], ['frost_crystal', 8], ['ice_bricks', 24], ['cooked_fish', 4]],
  },
  {
    name: 'Emberforge Awakening',
    subtitle: 'Volcanic heat glows beneath the desert pyramids and deep ruins.',
    auroraA: '#ff7e38', auroraB: '#ff4280', moteColor: '#ffb85c',
    blessing: 'Dragonflame Blessing (Fiery dusk horizons)',
    featuredSeedName: 'Cinderkeep',
    giftName: 'Pyromancer Crate',
    gift: [['ember_staff', 1], ['ember_crystal', 6], ['brazier', 4], ['steak', 4]],
  },
  {
    name: 'Wayfarer\'s Moon',
    subtitle: 'Silver moonlight illuminates ancient waystones and village roads.',
    auroraA: '#c2d8ff', auroraB: '#5af0d8', moteColor: '#e0eeff',
    blessing: 'Waystone Guidance (+25% XP while exploring)',
    featuredSeedName: 'Moonhaven',
    giftName: 'Explorer Waystone Pack',
    gift: [['waystone', 2], ['recall_stone', 1], ['arcane_door', 2], ['golden_apple', 1]],
  },
  {
    name: 'Hytale Timber Jamboree',
    subtitle: 'Master builders gather rare spiral, wisteria, and redwood timbers.',
    auroraA: '#64f2a8', auroraB: '#c87eff', moteColor: '#c4ffaa',
    blessing: 'Artisan\'s Craft (Exotic Hytale wood kit)',
    featuredSeedName: 'Wisteria Glen',
    giftName: 'Master Carpenter Chest',
    gift: [['wisteria_door', 2], ['spiral_planks', 24], ['redwood_stairs', 12], ['oak_bed', 1]],
  },
];

const QUEST_POOL = [
  { id: 'mine', label: 'Mine %n blocks', min: 12, max: 32, reward: ['amethyst_crystal', 4], xp: 15 },
  { id: 'place', label: 'Build with %n blocks', min: 15, max: 40, reward: ['rune_stone', 8], xp: 15 },
  { id: 'craft', label: 'Craft %n items', min: 2, max: 6, reward: ['arcane_lantern', 3], xp: 12 },
  { id: 'explore', label: 'Discover %n biomes', min: 2, max: 3, reward: ['starlight_crystal', 4], xp: 18 },
  { id: 'mob', label: 'Defeat %n hostile creatures', min: 2, max: 5, reward: ['emerald', 2], xp: 20 },
  { id: 'structure', label: 'Visit %n world landmark', min: 1, max: 1, reward: ['gold_ingot', 4], xp: 20 },
];

export function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function prettyDate(date = new Date()) {
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function hashDate(key) {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export class SurgeDaily {
  constructor() {
    this.dateKey = todayKey();
    this.displayDate = prettyDate();
    this.seed = hashDate('SURGE-DAILY-' + this.dateKey);
    const rnd = mulberry32(this.seed);

    this.theme = REALM_THEMES[this.seed % REALM_THEMES.length];
    this.worldSeed = 100000 + Math.floor(rnd() * 899999999);

    // Pick 3 unique daily quests deterministically for today
    const shuffled = [...QUEST_POOL].sort(() => rnd() - 0.5);
    this.quests = shuffled.slice(0, 3).map((q) => {
      const target = q.min + Math.floor(rnd() * (q.max - q.min + 1));
      return {
        id: q.id,
        label: q.label.replace('%n', String(target)),
        target,
        reward: q.reward,
        xp: q.xp,
      };
    });

    this.state = this.loadState();
  }

  loadState() {
    const fresh = {
      dateKey: this.dateKey,
      claimedGift: false,
      progress: {},
      completed: {},
      biomesSeen: [],
      streak: 1,
      lastPlayDate: this.dateKey,
    };
    try {
      const saved = JSON.parse(localStorage.getItem(DAILY_STORAGE_KEY) || 'null');
      if (!saved) {
        this.saveState(fresh);
        return fresh;
      }
      if (saved.dateKey === this.dateKey) return saved;
      // New day: compute streak
      const prev = new Date(saved.lastPlayDate + 'T00:00:00');
      const cur = new Date(this.dateKey + 'T00:00:00');
      const diffDays = Math.round((cur - prev) / 86400000);
      fresh.streak = diffDays === 1 ? (saved.streak || 1) + 1 : 1;
      this.saveState(fresh);
      return fresh;
    } catch (e) {
      return fresh;
    }
  }

  saveState(st = this.state) {
    try {
      localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify(st));
    } catch (e) { /* storage unavailable */ }
  }

  record(eventType, amount = 1, game = null, extraKey = null) {
    if (!this.state) return;
    if (eventType === 'explore' && extraKey !== null) {
      if (this.state.biomesSeen.includes(extraKey)) return;
      this.state.biomesSeen.push(extraKey);
      amount = 1;
    }
    let changed = false;
    for (const q of this.quests) {
      if (q.id !== eventType || this.state.completed[q.id]) continue;
      const next = (this.state.progress[q.id] || 0) + amount;
      this.state.progress[q.id] = Math.min(q.target, next);
      changed = true;
      if (next >= q.target) {
        this.state.completed[q.id] = true;
        if (game && game.player) {
          game.player.give(q.reward[0], q.reward[1]);
          game.giveXp(q.xp, game.player.pos);
          game.toast('Daily Quest Complete!', q.label);
          game.chat(`Daily Chronicle: "${q.label}" completed! Earned +${q.xp} XP & ${q.reward[1]}× ${q.reward[0].replace(/_/g, ' ')}.`);
        }
      }
    }
    if (changed) this.saveState();
  }

  claimGift(game) {
    if (this.state.claimedGift) return false;
    this.state.claimedGift = true;
    this.saveState();
    if (game && game.player) {
      for (const [name, count] of this.theme.gift) {
        const left = game.player.give(name, count);
        if (left > 0) game.dropItem(name, left, game.player.pos.x, game.player.pos.y + 1, game.player.pos.z);
      }
      game.toast('Daily Gift Claimed!', this.theme.giftName);
      game.chat(`Claimed today's ${this.theme.giftName} (${this.displayDate})!`);
    }
    return true;
  }

  xpBonusMultiplier() {
    return this.theme.blessing.includes('+25% XP') ? 1.25 : 1.0;
  }
}
