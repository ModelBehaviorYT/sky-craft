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
  {
    name: 'Sakura Blossom Drift',
    subtitle: 'Pink blossom groves shimmer beneath rose-tinted twilight auroras.',
    auroraA: '#ff96c2', auroraB: '#78e8ff', moteColor: '#ffd4e6',
    blessing: 'Blossom Breeze (Sakura builder pack)',
    featuredSeedName: 'Blossom Vale',
    giftName: 'Sakura Shrine Pack',
    gift: [['sakura_log', 16], ['sakura_planks', 24], ['sakura_door', 2], ['dye_lantern_rose', 4]],
  },
  {
    name: 'Crystalwood Awakening',
    subtitle: 'Frozen crystalwood boughs resonate with ancient starlight.',
    auroraA: '#68f2ff', auroraB: '#627cff', moteColor: '#c8ffff',
    blessing: 'Crystal Resonance (+25% XP today)',
    featuredSeedName: 'Crystalwood Reach',
    giftName: 'Crystalwood Arcana',
    gift: [['crystalwood_log', 16], ['crystalwood_planks', 24], ['dye_crystal_starlight_cyan', 6], ['arcane_lantern', 4]],
  },
  {
    name: 'Kweebec Harvest Festival',
    subtitle: 'Emerald grove villages celebrate with bread, apples, and glowing lanterns.',
    auroraA: '#54e87c', auroraB: '#ffe268', moteColor: '#d4ff8c',
    blessing: 'Grove Feast (Golden harvest gift)',
    featuredSeedName: 'Kweebec Hollow',
    giftName: 'Grove Harvest Basket',
    gift: [['realm_kweebec_lantern', 4], ['realm_kweebec_planks', 24], ['golden_apple', 2], ['bread', 6]],
  },
  {
    name: 'Dwarven Mithril Forge',
    subtitle: 'Sparks fly from deep mountain halls rich with gleaming mithril.',
    auroraA: '#70e2ff', auroraB: '#ff9c42', moteColor: '#ffe094',
    blessing: 'Forgemaster\'s Might (+25% XP from mining)',
    featuredSeedName: 'Ironhold Peaks',
    giftName: 'Dwarven Forgemaster Kit',
    gift: [['mithril_pickaxe', 1], ['mithril_ingot', 6], ['realm_dwarven_brazier', 2], ['steak', 4]],
  },
  {
    name: 'Elven Starbow Vigil',
    subtitle: 'Ancient elven glades glow under silver moonlight and aurora ribbons.',
    auroraA: '#82f8b8', auroraB: '#7a98ff', moteColor: '#d6ffe6',
    blessing: 'Ranger\'s Sight (Elven Longbow & Quiver)',
    featuredSeedName: 'Elven Glade',
    giftName: 'Elven Ranger Pack',
    gift: [['longbow', 1], ['arrow', 32], ['realm_elven_arch', 6], ['cooked_venison', 4]],
  },
  {
    name: 'Sunken Atlantis Tide',
    subtitle: 'Teal ocean currents shimmer with prismarine and shipwreck gold.',
    auroraA: '#36e8d2', auroraB: '#3e78ff', moteColor: '#9cf8ee',
    blessing: 'Tidecaller\'s Gift (Prismarine relics)',
    featuredSeedName: 'Atlantis Shoals',
    giftName: 'Sea King Chest',
    gift: [['realm_atlantis_brick', 24], ['realm_atlantis_lantern', 4], ['prismarine_pillar', 8], ['cooked_fish', 6]],
  },
  {
    name: 'Celestial Observatory Night',
    subtitle: 'Astronomers align starstone spires with drifting constellations.',
    auroraA: '#946cff', auroraB: '#ffd862', moteColor: '#e4d4ff',
    blessing: 'Astral Wisdom (+25% XP under the stars)',
    featuredSeedName: 'Astral Spire',
    giftName: 'Stargazer Bundle',
    gift: [['realm_celestial_rune', 8], ['open_grimoire', 1], ['starstone_pillar', 8], ['recall_stone', 1]],
  },
  {
    name: 'Viking Meadhall Feast',
    subtitle: 'Warm hearthfires blaze inside timber halls beneath northern lights.',
    auroraA: '#48f2a8', auroraB: '#48a4ff', moteColor: '#ffe0a0',
    blessing: 'Northern Spirit (Timber hall feast)',
    featuredSeedName: 'Frostfjord',
    giftName: 'Jarl\'s Hall Crate',
    gift: [['realm_viking_table', 2], ['realm_viking_chair', 4], ['realm_viking_brazier', 2], ['cooked_pork', 6]],
  },
  {
    name: 'Sands of the Feran',
    subtitle: 'Golden sunstone glitters above desert pyramids and oasis palms.',
    auroraA: '#ffc454', auroraB: '#3ce0d4', moteColor: '#ffe694',
    blessing: 'Oasis Mirage (Sunstone treasure)',
    featuredSeedName: 'Feran Dunes',
    giftName: 'Desert Caravan Pack',
    gift: [['realm_feran_brick', 24], ['sunstone_rune', 6], ['ember_blade', 1], ['bread', 5]],
  },
  {
    name: 'Outlander Frost Citadel',
    subtitle: 'Cyan runes illuminate the frozen citadels of the far north.',
    auroraA: '#42e8ff', auroraB: '#7a5cff', moteColor: '#aef6ff',
    blessing: 'Runic Frost (+25% XP in snowy peaks)',
    featuredSeedName: 'Outlander Keep',
    giftName: 'Citadel Runekeeper Kit',
    gift: [['realm_outlander_rune', 8], ['frost_blade', 1], ['dye_glass_frost', 12], ['cooked_mutton', 4]],
  },
  {
    name: 'Shadowkeep Eclipse',
    subtitle: 'Violet starlight halos the dark spires of ancient shadow fortresses.',
    auroraA: '#a654ff', auroraB: '#ff4e94', moteColor: '#d8a4ff',
    blessing: 'Eclipse Power (+25% XP from combat)',
    featuredSeedName: 'Shadowkeep Ridge',
    giftName: 'Shadowlord Vault',
    gift: [['realm_shadowkeep_brick', 24], ['voidstone_rune', 6], ['arcane_sword', 1], ['golden_apple', 1]],
  },
  {
    name: 'Druid Circle Solstice',
    subtitle: 'Ancient elderwood stones hum with verdant emerald magic.',
    auroraA: '#54f094', auroraB: '#44d4ff', moteColor: '#b4ffca',
    blessing: 'Verdant Pulse (Elderwood & fairy moss)',
    featuredSeedName: 'Elderwood Circle',
    giftName: 'Archdruid Satchel',
    gift: [['elderwood_log', 16], ['enchanted_moss', 16], ['glow_mushroom', 8], ['spell_altar', 1]],
  },
  {
    name: 'Skywatch Knight Tournament',
    subtitle: 'Royal banners fly high above sunlit stone castles and courtyards.',
    auroraA: '#68b8ff', auroraB: '#ffd458', moteColor: '#fff0a8',
    blessing: 'Knight\'s Honor (+25% XP today)',
    featuredSeedName: 'Skywatch Heights',
    giftName: 'Champion\'s Armory',
    gift: [['realm_skywatch_brick', 24], ['dye_tapestry_royal_blue', 6], ['iron_door', 2], ['steak', 6]],
  },
  {
    name: 'Dragon Sanctum Awakening',
    subtitle: 'Ancient embers glow high above the Kneeling King and mountain peaks.',
    auroraA: '#ff7a34', auroraB: '#b84aff', moteColor: '#ffc878',
    blessing: 'Dragonblood Valor (+25% XP vs bosses)',
    featuredSeedName: 'Dragon Sanctum',
    giftName: 'Dragonlord Cache',
    gift: [['realm_dragon_sanctum_brick', 24], ['ember_staff', 1], ['dragonstone_rune', 6], ['golden_apple', 2]],
  },
  {
    name: 'Wisteria Court Masquerade',
    subtitle: 'Lavender lanterns illuminate marble pavilions under velvet twilight.',
    auroraA: '#d284ff', auroraB: '#66f0ff', moteColor: '#f2d2ff',
    blessing: 'Courtly Charm (Wisteria palace pack)',
    featuredSeedName: 'Wisteria Gardens',
    giftName: 'Royal Pavilion Set',
    gift: [['realm_wisteria_court_pillar', 8], ['dye_lantern_celestial', 4], ['dye_throne_amethyst', 1], ['apple', 6]],
  },
  {
    name: 'Dawnwatch Horizon',
    subtitle: 'Warm peach dawn breaks over redwoods, castles, and golden plains.',
    auroraA: '#ffaa64', auroraB: '#66e8ff', moteColor: '#ffe2a4',
    blessing: 'First Light (+25% XP on new adventures)',
    featuredSeedName: 'Dawnwatch Valley',
    giftName: 'Dawn Explorer Kit',
    gift: [['arcane_staff', 1], ['realm_dawnwatch_lantern', 4], ['waystone', 1], ['golden_apple', 1]],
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
