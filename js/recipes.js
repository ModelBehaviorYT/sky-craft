// SURGE Recipes: all 25 Hytale woods, medieval masonry, furniture, mystical blocks & enchanted blades.
import { WOODS } from './blocks.js';

export const RECIPES = [];
const R = (out, n, ins, station = null) => RECIPES.push({ out, n, ins, station });

for (const w of WOODS) { R(w[0] + '_planks', 4, [[w[0] + '_log', 1]]); }
R('redwood_planks', 6, [['redwood_heart', 1]]);
R('stick', 4, [['*planks', 2]]);
R('crafting_bench', 1, [['*planks', 4]]);
R('torch', 4, [['stick', 1], ['coal', 1]]);
R('campfire', 1, [['stick', 3], ['*log', 1]]);

// Tools & Weapons
const TOOLS = [['wood', '*planks'], ['stone', 'cobble'], ['iron', 'iron_ingot'], ['gold', 'gold_ingot'], ['diamond', 'diamond'], ['mithril', 'mithril_ingot'], ['adamant', 'adamant']];
for (const [t, mat] of TOOLS) {
  R(t + '_pickaxe', 1, [[mat, 3], ['stick', 2]], 'bench');
  R(t + '_axe', 1, [[mat, 3], ['stick', 2]], 'bench');
  R(t + '_shovel', 1, [[mat, 1], ['stick', 2]], 'bench');
  R(t + '_sword', 1, [[mat, 2], ['stick', 1]], 'bench');
}

// Mystical Blades, Magic Staffs, Bow, Relics & Arcane Blocks
R('arcane_sword', 1, [['adamant', 2], ['amethyst_crystal', 2], ['stick', 1]], 'bench');
R('frost_blade', 1, [['iron_ingot', 2], ['frost_scale', 2], ['ice_crystal', 2]], 'bench');
R('ember_blade', 1, [['gold_ingot', 2], ['fire_scale', 2], ['ruby', 2]], 'bench');
R('arcane_staff', 1, [['starlight_crystal', 2], ['mithril_ingot', 1], ['stick', 2]], 'bench');
R('frost_staff', 1, [['frost_crystal', 2], ['ice_crystal', 2], ['stick', 2]], 'bench');
R('ember_staff', 1, [['ember_crystal', 2], ['gold_ingot', 2], ['stick', 2]], 'bench');
R('longbow', 1, [['stick', 3], ['string', 3]], 'bench');
R('arrow', 6, [['stick', 2], ['iron_ingot', 1], ['feather', 1]], 'bench');
R('recall_stone', 1, [['starlight_crystal', 1], ['rune_stone', 2], ['gold_ingot', 1]], 'bench');
R('golden_apple', 1, [['apple', 1], ['gold_ingot', 4]], 'bench');
R('rune_stone', 4, [['stone_bricks', 4], ['sapphire', 1]], 'bench');
R('rune_pillar', 4, [['marble_pillar', 2], ['amethyst_crystal', 1]], 'bench');
R('arcane_lantern', 2, [['lantern', 2], ['starlight_crystal', 1]], 'bench');
R('spell_altar', 1, [['obsidian', 4], ['book', 2], ['amethyst_crystal', 2]], 'bench');
R('open_grimoire', 1, [['bookshelf', 1], ['book', 2], ['starlight_crystal', 1]], 'bench');
R('waystone', 1, [['rune_stone', 4], ['starlight_crystal', 2]], 'bench');
R('cauldron', 1, [['iron_ingot', 6], ['emerald', 1]], 'bench');
R('brazier', 1, [['stone_bricks', 4], ['coal', 2]], 'bench');
R('arcane_glass', 4, [['glass', 4], ['amethyst_crystal', 1]], 'bench');
R('obsidian_bricks', 4, [['obsidian', 4]], 'bench');
R('gilded_obsidian', 4, [['obsidian_bricks', 4], ['gold_ingot', 1]], 'bench');
R('oak_door', 1, [['*planks', 6]], 'bench');
R('oak_trapdoor', 2, [['*planks', 6]], 'bench');
R('mine_rail', 8, [['iron_ingot', 3], ['stick', 2]], 'bench');
R('healing_salve', 1, [['healing_herb', 1], ['apple', 1]]);
R('diamond_block', 1, [['diamond', 9]], 'bench');
R('iron_door', 1, [['iron_ingot', 6]], 'bench');
R('arcane_door', 1, [['rune_stone', 4], ['starlight_crystal', 2]], 'bench');
R('oak_bed', 1, [['*planks', 3], ['wool_white', 3]], 'bench');
R('royal_bed', 1, [['timber_planks', 3], ['wool_red', 3], ['gold_ingot', 1]], 'bench');
R('royal_throne', 1, [['timber_planks', 4], ['wool_red', 2], ['gold_ingot', 2]], 'bench');

// Furniture & Building
R('chest', 1, [['*planks', 8]], 'bench');
R('barrel', 1, [['*planks', 6]], 'bench');
R('chair', 1, [['*planks', 4], ['stick', 2]], 'bench');
R('table', 1, [['*planks', 3], ['stick', 2]], 'bench');
R('bookshelf', 1, [['*planks', 6], ['book', 3]], 'bench');
R('books', 1, [['book', 3]]);
R('furnace', 1, [['cobble', 8]], 'bench');
R('lantern', 1, [['iron_ingot', 1], ['torch', 1]], 'bench');
R('fence', 2, [['stick', 3]]);
R('stone_bricks', 4, [['cobble', 4]], 'bench');
R('stone_slab', 6, [['stone_bricks', 3]], 'bench');
R('stone_vslab', 6, [['stone_bricks', 3], ['stick', 1]], 'bench');
R('stone_stairs', 4, [['stone_bricks', 6]], 'bench');
R('ice_stairs', 4, [['ice_bricks', 6]], 'bench');
R('sandstone_stairs', 4, [['sandstone_bricks', 6]], 'bench');
R('marble_vslab', 6, [['marble_bricks', 3], ['stick', 1]], 'bench');
R('ice_vslab', 6, [['ice_bricks', 3], ['stick', 1]], 'bench');
R('cobble_slab', 6, [['cobble', 3]], 'bench');
R('polished_stone', 4, [['stone', 4]], 'bench');
for (const n of ['oak', 'timber', 'redwood', 'spruce', 'birch', 'wisteria', 'azure']) R(n + '_slab', 6, [[n + '_planks', 3]], 'bench');
for (const n of ['timber', 'redwood']) R(n + '_vslab', 6, [[n + '_planks', 3], ['stick', 1]], 'bench');
for (const n of ['oak', 'timber', 'redwood']) R(n + '_stairs', 4, [[n + '_planks', 6]], 'bench');
R('timber_frame', 4, [['timber_planks', 2], ['clay', 1]], 'bench');
R('timber_cross', 4, [['timber_planks', 2], ['sand', 1]], 'bench');
R('plaster', 4, [['clay', 2], ['sand', 2]], 'bench');
R('thatch', 2, [['wheat_item', 4]]);
R('roof_tiles', 4, [['clay', 4]], 'furnace');
R('sandstone', 1, [['sand', 4]]);
R('sandstone_bricks', 4, [['sandstone', 4]], 'bench');
R('ice_bricks', 4, [['packed_ice', 4]], 'bench');
R('wool_white', 1, [['string', 4]]);
R('red_carpet', 3, [['wool_red', 2]]);
R('wool_red', 1, [['wool_white', 1], ['flower_red', 1]]);
R('wool_yellow', 1, [['wool_white', 1], ['flower_yellow', 1]]);
R('wool_blue', 1, [['wool_white', 1], ['flower_blue', 1]]);
R('wool_purple', 1, [['wool_white', 1], ['moonflower', 1]]);
R('wool_black', 1, [['wool_white', 1], ['coal', 1]]);
R('banner_red', 1, [['wool_red', 3], ['stick', 1]], 'bench');
R('banner_blue', 1, [['wool_blue', 3], ['stick', 1]], 'bench');
R('banner_gold', 1, [['wool_yellow', 3], ['gold_ingot', 1]], 'bench');
R('banner_purple', 1, [['wool_purple', 3], ['stick', 1]], 'bench');
R('banner_emerald', 1, [['wool_green', 3], ['emerald', 1]], 'bench');
R('clay_bricks', 4, [['clay', 4]], 'furnace');
R('terracotta', 1, [['clay', 1]], 'furnace');
R('slate_bricks', 4, [['slate', 4]], 'bench');
R('granite_bricks', 4, [['granite', 4]], 'bench');
R('marble_bricks', 4, [['marble', 4]], 'bench');
R('marble_pillar', 2, [['marble', 2]], 'bench');
R('mud_bricks', 4, [['dirt', 3], ['wheat_item', 1]], 'bench');
for (const g of ['red', 'blue', 'green', 'yellow', 'purple']) {
  R('glass_' + g, 4, [['glass', 4], [{ red: 'ruby', blue: 'sapphire', green: 'emerald', yellow: 'gold_ingot', purple: 'adamant' }[g], 1]], 'bench');
}
for (const m of ['copper', 'silver']) R(m + '_block', 1, [[m + '_ingot', 9]], 'bench');
for (const m of ['ruby', 'sapphire', 'emerald']) R(m + '_block', 1, [[m, 9]], 'bench');
R('hay_bale', 1, [['wheat_item', 9]]);
R('iron_block', 1, [['iron_ingot', 9]], 'bench');
R('gold_block', 1, [['gold_ingot', 9]], 'bench');
R('bread', 1, [['wheat_item', 3]]);
R('seeds', 2, [['wheat_item', 1]]);

// Smelting & Cooking
R('stone', 1, [['cobble', 1], ['coal', 0.25]], 'furnace');
R('glass', 1, [['sand', 1], ['coal', 0.25]], 'furnace');
for (const m of ['copper', 'iron', 'silver', 'gold']) R(m + '_ingot', 1, [['raw_' + m, 1], ['coal', 0.25]], 'furnace');
for (const [raw, cooked] of [['raw_mutton', 'cooked_mutton'], ['raw_beef', 'steak'], ['raw_pork', 'cooked_pork'], ['raw_chicken', 'cooked_chicken'], ['raw_venison', 'cooked_venison']]) {
  R(cooked, 1, [[raw, 1]], 'fire');
}
