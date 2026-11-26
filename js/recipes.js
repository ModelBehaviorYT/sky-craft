// Shapeless recipe list. station: null | 'bench' | 'furnace' (furnace also accepts a campfire for food)
import { WOODS } from './blocks.js';

export const RECIPES = [];
const R = (out, n, ins, station = null) => RECIPES.push({ out, n, ins, station });

for (const w of WOODS) { R(w[0] + '_planks', 4, [[w[0] + '_log', 1]]); }
R('oak_planks', 6, [['redwood_heart', 1]]);
R('stick', 4, [['*planks', 2]]);
R('crafting_bench', 1, [['*planks', 4]]);
R('torch', 4, [['stick', 1], ['coal', 1]]);
R('campfire', 1, [['stick', 3], ['*log', 1]]);
// tools
const TOOLS = [['wood', '*planks'], ['stone', 'cobble'], ['iron', 'iron_ingot'], ['gold', 'gold_ingot'], ['adamant', 'adamant']];
for (const [t, mat] of TOOLS) {
  R(t + '_pickaxe', 1, [[mat, 3], ['stick', 2]], 'bench');
  R(t + '_axe', 1, [[mat, 3], ['stick', 2]], 'bench');
  R(t + '_shovel', 1, [[mat, 1], ['stick', 2]], 'bench');
  R(t + '_sword', 1, [[mat, 2], ['stick', 1]], 'bench');
}
// furniture + building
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
R('cobble_slab', 6, [['cobble', 3]], 'bench');
R('polished_stone', 4, [['stone', 4]], 'bench');
for (const n of ['oak', 'timber', 'redwood', 'spruce', 'birch']) R(n + '_slab', 6, [[n + '_planks', 3]], 'bench');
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
R('wool_black', 1, [['wool_white', 1], ['coal', 1]]);
R('banner_red', 1, [['wool_red', 3], ['stick', 1]], 'bench');
R('banner_blue', 1, [['wool_blue', 3], ['stick', 1]], 'bench');
R('clay_bricks', 4, [['clay', 4]], 'furnace');
R('terracotta', 1, [['clay', 1]], 'furnace');
R('slate_bricks', 4, [['slate', 4]], 'bench');
R('granite_bricks', 4, [['granite', 4]], 'bench');
R('marble_bricks', 4, [['marble', 4]], 'bench');
R('marble_pillar', 2, [['marble', 2]], 'bench');
R('mud_bricks', 4, [['dirt', 3], ['wheat_item', 1]], 'bench');
for (const g of ['red', 'blue', 'green', 'yellow', 'purple']) R('glass_' + g, 4, [['glass', 4], [{ red: 'ruby', blue: 'sapphire', green: 'emerald', yellow: 'gold_ingot', purple: 'adamant' }[g], 1]], 'bench');
for (const m of ['copper', 'silver']) R(m + '_block', 1, [[m + '_ingot', 9]], 'bench');
for (const m of ['ruby', 'sapphire', 'emerald']) R(m + '_block', 1, [[m, 9]], 'bench');
R('hay_bale', 1, [['wheat_item', 9]]);
R('iron_block', 1, [['iron_ingot', 9]], 'bench');
R('gold_block', 1, [['gold_ingot', 9]], 'bench');
R('bread', 1, [['wheat_item', 3]]);
R('seeds', 2, [['wheat_item', 1]]);
// smelting
R('stone', 1, [['cobble', 1], ['coal', 0.25]], 'furnace');
R('glass', 1, [['sand', 1], ['coal', 0.25]], 'furnace');
for (const m of ['copper', 'iron', 'silver', 'gold']) R(m + '_ingot', 1, [['raw_' + m, 1], ['coal', 0.25]], 'furnace');
for (const [raw, cooked] of [['raw_mutton', 'cooked_mutton'], ['raw_beef', 'steak'], ['raw_pork', 'cooked_pork'], ['raw_chicken', 'cooked_chicken'], ['raw_venison', 'cooked_venison']]) R(cooked, 1, [[raw, 1]], 'fire');
