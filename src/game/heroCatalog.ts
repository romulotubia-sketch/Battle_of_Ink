import { CharacterId, SkillId, SkillSlotId, SpecialPatternId, UltimateId } from './types';

export type CosmeticSlotCategory =
  | 'head'
  | 'face'
  | 'body'
  | 'shoulder'
  | 'back'
  | 'hand'
  | 'signature'
  | 'mastery';

export type CosmeticRenderStyle =
  | 'crown'
  | 'horns'
  | 'plume'
  | 'visor'
  | 'mask'
  | 'cloak'
  | 'armor'
  | 'scarf'
  | 'wings'
  | 'banner'
  | 'pauldron'
  | 'gauntlet'
  | 'orb'
  | 'halo'
  | 'sigil'
  | 'orrery'
  | 'feathers'
  | 'waves'
  | 'gears'
  | 'flasks'
  | 'spirit'
  | 'stars';

export interface HeroCosmeticDef {
  id: string;
  characterId?: CharacterId;
  category?: CosmeticSlotCategory;
  name: string;
  desc: string;
  unlockSource: string;
  unlockLevel?: number;
  renderStyle?: CosmeticRenderStyle;
}

export type ChallengeMetric =
  | 'blocks'
  | 'evades'
  | 'elemental_hits'
  | 'clashes_won'
  | 'decoys_used'
  | 'anchor_hits'
  | 'gravity_bends'
  | 'chain_hits'
  | 'wins'
  | 'flawless_wins'
  | 'abilities_used'
  | 'damage_dealt'
  | 'ultimates_used'
  | 'construct_hits'
  | 'trap_hits'
  | 'spirit_blocks'
  | 'spirit_links'
  | 'wind_disrupts'
  | 'sound_disrupts'
  | 'mark_hits'
  | 'stasis_catches'
  | 'alchemy_reactions'
  | 'wave_hits'
  | 'counter_blocks'
  | 'bounces_hit'
  | 'high_ink_hits'
  | 'aerial_hits'
  | 'long_range_hits';

export interface HeroChallengeDef {
  id: string;
  characterId: CharacterId;
  metric: ChallengeMetric;
  title: string;
  desc: string;
  target: number;
  xpReward: number;
  cosmeticReward?: string;
  unlockLevel?: number;
}

export interface ExtraPassiveDef {
  id: string;
  name: string;
  unlockLevel: number;
  desc: string;
  tradeoff: string;
}

export interface ExtraSkillDef {
  id: SkillId;
  slot: SkillSlotId;
  name: string;
  shortName: string;
  unlockLevel: number;
  pattern: SpecialPatternId;
  minInk: number;
  cooldown: number;
  desc: string;
  strength: string;
  weakness: string;
}

export interface ExtraUltimateDef {
  id: UltimateId;
  name: string;
  unlockLevel: number;
  inkCost: number;
  cooldown: number;
  desc: string;
  strength: string;
  weakness: string;
}

export const EXTRA_PASSIVES: Record<Exclude<CharacterId, 'guardian' | 'assassin' | 'elementalist' | 'arcanist'>, [ExtraPassiveDef, ExtraPassiveDef]> = {
  sharpshooter: [
    {
      id: 'deadeye_sight',
      name: 'Deadeye Sight',
      unlockLevel: 1,
      desc: 'Unobstructed shots gain up to +30% bonus damage at long range.',
      tradeoff: 'Requires clear sightline beyond 12u.',
    },
    {
      id: 'eagle_draw',
      name: 'Eagle Draw',
      unlockLevel: 4,
      desc: 'All projectiles travel +14% faster with tighter accuracy.',
      tradeoff: 'Standard long-range damage multiplier.',
    },
  ],
  illusionist: [
    {
      id: 'false_tell',
      name: 'False Tell',
      unlockLevel: 1,
      desc: 'Floating in-air previews subtly offset horizontally to mask launch angle.',
      tradeoff: 'Masks preview angle only, not release travel line.',
    },
    {
      id: 'phantom_tempo',
      name: 'Phantom Tempo',
      unlockLevel: 4,
      desc: 'Casting decoys or feints trims 0.9s from active Dash cooldown.',
      tradeoff: 'Previews remain centered on cast angle.',
    },
  ],
  chronomancer: [
    {
      id: 'borrowed_time',
      name: 'Borrowed Time',
      unlockLevel: 1,
      desc: 'Winning a projectile clash trims 1.2s from active skill cooldowns.',
      tradeoff: 'Triggers only on winning projectile clashes.',
    },
    {
      id: 'second_hand',
      name: 'Second Hand',
      unlockLevel: 4,
      desc: 'Passive ink regen starts 0.22s sooner after casting spells.',
      tradeoff: 'No cooldown refund on projectile clashes.',
    },
  ],
  summoner: [
    {
      id: 'living_ink',
      name: 'Living Ink',
      unlockLevel: 1,
      desc: 'Ink constructs last +25% longer, have +20% HP, and scale with stroke weight.',
      tradeoff: 'Summons still fall to focused heavy spells.',
    },
    {
      id: 'pack_frenzy',
      name: 'Pack Frenzy',
      unlockLevel: 4,
      desc: 'Summoned constructs move and attack 20% faster.',
      tradeoff: 'Standard construct HP and duration.',
    },
  ],
  windcaller: [
    {
      id: 'tailwind',
      name: 'Tailwind',
      unlockLevel: 1,
      desc: 'Moving continuously gradually improves movement speed (up to +28%).',
      tradeoff: 'Speed boost decays smoothly when you stop moving.',
    },
    {
      id: 'jetstream',
      name: 'Jetstream',
      unlockLevel: 4,
      desc: 'Boosts jump height (+10%) and trims Dash cooldown by 12%.',
      tradeoff: 'No gradual continuous run speed ramp.',
    },
  ],
  vanguard: [
    {
      id: 'resolve',
      name: 'Resolve',
      unlockLevel: 1,
      desc: 'Taking a hit briefly strengthens your next defensive action (4s).',
      tradeoff: 'Active only right after absorbing damage.',
    },
    {
      id: 'iron_will',
      name: 'Iron Will',
      unlockLevel: 4,
      desc: 'Reduces knockback distance and incoming heavy hit damage by 10%.',
      tradeoff: 'No post-hit defensive boost trigger.',
    },
  ],
  resonator: [
    {
      id: 'harmonics',
      name: 'Harmonics',
      unlockLevel: 1,
      desc: 'Repeated hits build stacks (up to 3) strengthening your next resonance skill.',
      tradeoff: 'Stacks reset after empowering a resonance skill.',
    },
    {
      id: 'overtone',
      name: 'Overtone',
      unlockLevel: 4,
      desc: 'Sound wave cooldowns recover 14% faster.',
      tradeoff: 'Standard harmonic stack damage.',
    },
  ],
  tactician: [
    {
      id: 'battlefield_insight',
      name: 'Battlefield Insight',
      unlockLevel: 1,
      desc: 'Reveals nearby enemy traps & constructs (+20% bonus damage against them).',
      tradeoff: 'Utility passive with no direct hero HP boost.',
    },
    {
      id: 'supply_discipline',
      name: 'Supply Discipline',
      unlockLevel: 4,
      desc: 'Lowers all tactical skill ink costs by 14%.',
      tradeoff: 'Standard damage against enemy constructs.',
    },
  ],
  dreamweaver: [
    {
      id: 'lucid_drift',
      name: 'Reverie',
      unlockLevel: 1,
      desc: 'Successfully avoiding an attack briefly improves the next illusion ability.',
      tradeoff: 'Rewards active dodging to empower illusions.',
    },
    {
      id: 'rem_focus',
      name: 'REM Focus',
      unlockLevel: 4,
      desc: 'Special ink costs drop 12% while ink regeneration delay shrinks.',
      tradeoff: 'Does not grant Reverie empowerment.',
    },
  ],
  radiant: [
    {
      id: 'sunburst',
      name: 'Bright Focus',
      unlockLevel: 1,
      desc: 'Consecutive accurate hits gradually improve projectile strength (up to +24%).',
      tradeoff: 'Stacks fade if you go several seconds without landing a hit.',
    },
    {
      id: 'prism_edge',
      name: 'Prism Edge',
      unlockLevel: 4,
      desc: 'High-power casts (25+ ink) gain +12% clash power and speed.',
      tradeoff: 'No consecutive hit stacking.',
    },
  ],
  astralist: [
    {
      id: 'star_chart',
      name: 'Orbit',
      unlockLevel: 1,
      desc: 'A small star construct periodically circles Bituin and intercepts a weak projectile.',
      tradeoff: 'Respawns periodically after intercepting.',
    },
    {
      id: 'celestial_drift',
      name: 'Celestial Drift',
      unlockLevel: 4,
      desc: 'Skill projectiles gain +14% clash radius and faster cooldown recovery (10%).',
      tradeoff: 'Replaces the periodic Orbit guardian star.',
    },
  ],
  trickster: [
    {
      id: 'quick_wit',
      name: 'Unpredictable',
      unlockLevel: 1,
      desc: 'Successful dodges reduce active normal skill cooldowns by 1.2s.',
      tradeoff: 'Requires timing dashes or jumps through threats.',
    },
    {
      id: 'loaded_dice',
      name: 'Loaded Dice',
      unlockLevel: 4,
      desc: 'Bounced and zigzag shots deal +22% extra damage and travel faster.',
      tradeoff: 'No dodge cooldown reduction.',
    },
  ],
  spiritcaller: [
    {
      id: 'spirit_guard',
      name: 'Spirit Guard',
      unlockLevel: 1,
      desc: 'A small spirit periodically (6.5s) absorbs up to 10 incoming projectile power.',
      tradeoff: 'Recharges over time after blocking a hit.',
    },
    {
      id: 'ancestral_echo',
      name: 'Ancestral Echo',
      unlockLevel: 4,
      desc: 'Spirits remain active +25% longer and fire 15% faster.',
      tradeoff: 'No periodic self-shield absorption.',
    },
  ],
  tideweaver: [
    {
      id: 'flow_state',
      name: 'Flow State',
      unlockLevel: 1,
      desc: 'Consecutive movement without stopping empowers your next wave attack (+22%).',
      tradeoff: 'Charge decays smoothly when standing still.',
    },
    {
      id: 'high_tide',
      name: 'High Tide',
      unlockLevel: 4,
      desc: 'Wave and curved shots gain +16% clash radius and wider pushback.',
      tradeoff: 'No movement empowerment charge.',
    },
  ],
  artificer: [
    {
      id: 'craftsmanship',
      name: 'Craftsmanship',
      unlockLevel: 1,
      desc: 'Deployed mechanisms gain +35% durability (HP) and +20% active duration.',
      tradeoff: 'Applies only to deployed devices, not freehand shots.',
    },
    {
      id: 'overclocked_gears',
      name: 'Overclocked Gears',
      unlockLevel: 4,
      desc: 'Mechanism cooldowns are 15% shorter and repeaters fire faster.',
      tradeoff: 'Standard mechanism durability.',
    },
  ],
  alchemist: [
    {
      id: 'reactive_ink',
      name: 'Reactive Ink',
      unlockLevel: 1,
      desc: 'Alternating between different attacks strengthens the next reaction effect (+18%).',
      tradeoff: 'Repeating the exact same spell gives no bonus.',
    },
    {
      id: 'volatile_catalyst',
      name: 'Volatile Catalyst',
      unlockLevel: 4,
      desc: 'Alchemical blast and puddle radii expand by +18%.',
      tradeoff: 'No alternation damage bonus.',
    },
  ],
};

export const EXTRA_ALT_SKILLS: Record<
  Exclude<CharacterId, 'guardian' | 'assassin' | 'elementalist' | 'arcanist'>,
  [ExtraSkillDef, ExtraSkillDef, ExtraSkillDef]
> = {
  sharpshooter: [
    {
      id: 'rail_lance',
      slot: 'skill1',
      name: 'Rail Lance',
      shortName: 'Rail',
      unlockLevel: 2,
      pattern: 'diamond',
      minInk: 20,
      cooldown: 6.5,
      desc: 'Piercing armor needle cutting through 1 weaker projectile at high speed.',
      strength: 'Ignores light clash intercepts.',
      weakness: 'Higher ink cost and slightly slower cooldown.',
    },
    {
      id: 'split_ricochet',
      slot: 'skill2',
      name: 'Split Ricochet',
      shortName: 'SplitR',
      unlockLevel: 3,
      pattern: 'triangle',
      minInk: 20,
      cooldown: 7.5,
      desc: 'Fires 2 angled bank shots that bounce off walls and mark foes.',
      strength: 'Pressures behind cover from two angles.',
      weakness: 'Lower damage per individual bolt.',
    },
    {
      id: 'snare_mine_wire',
      slot: 'skill3',
      name: 'Cross Snare',
      shortName: 'Snare',
      unlockLevel: 7,
      pattern: 'box',
      minInk: 18,
      cooldown: 9.0,
      desc: 'Deploys twin parallel ink tripwires sealing a wider lane.',
      strength: 'Much harder to dash past unpunished.',
      weakness: 'Shorter lifetime per wire.',
    },
  ],
  illusionist: [
    {
      id: 'twin_feint',
      slot: 'skill1',
      name: 'Twin Feint',
      shortName: 'Twins',
      unlockLevel: 2,
      pattern: 'diamond',
      minInk: 16,
      cooldown: 5.5,
      desc: 'Releases 2 crossing phantom bolts that vanish near the target.',
      strength: 'Forces wide defensive dodges or wasted barriers.',
      weakness: 'Deals zero direct HP damage.',
    },
    {
      id: 'mirror_dash',
      slot: 'skill2',
      name: 'Mirror Dash',
      shortName: 'MDash',
      unlockLevel: 3,
      pattern: 'zslash',
      minInk: 18,
      cooldown: 7.5,
      desc: 'Rapidly blinks sideways leaving 2 flanking decoys behind.',
      strength: 'Fast escape with instant confusion.',
      weakness: 'Shorter swap distance than Swap Veil.',
    },
    {
      id: 'prism_veil',
      slot: 'skill3',
      name: 'Prism Veil',
      shortName: 'Prism',
      unlockLevel: 7,
      pattern: 'triangle',
      minInk: 20,
      cooldown: 9.0,
      desc: 'Veil wall that hides casts and deflects 1 weak projectile.',
      strength: 'Adds real light projectile deflection.',
      weakness: 'Shorter veil duration.',
    },
  ],
  chronomancer: [
    {
      id: 'chrono_skip',
      slot: 'skill1',
      name: 'Chrono Skip',
      shortName: 'Skip',
      unlockLevel: 2,
      pattern: 'spiral',
      minInk: 18,
      cooldown: 8.0,
      desc: 'Surge of speed that trims 1.5s off your other active skill cooldowns.',
      strength: 'Accelerates full combo cycle.',
      weakness: 'Shorter movement speed burst than Haste.',
    },
    {
      id: 'time_bubble',
      slot: 'skill2',
      name: 'Time Bubble',
      shortName: 'Bubble',
      unlockLevel: 3,
      pattern: 'box',
      minInk: 22,
      cooldown: 9.5,
      desc: 'Wide stasis dome freezing enemy shots passing inside before reversing.',
      strength: 'Much easier catch window.',
      weakness: 'Higher ink cost and cooldown.',
    },
    {
      id: 'rewind_bolt',
      slot: 'skill3',
      name: 'Rewind Bolt',
      shortName: 'RBolt',
      unlockLevel: 7,
      pattern: 'vshape',
      minInk: 18,
      cooldown: 7.0,
      desc: 'Sends a delayed echo bolt firing twice along your aim line.',
      strength: 'Reliable double-beat pressure without prior cast.',
      weakness: 'Moderate individual shot power.',
    },
  ],
  summoner: [
    {
      id: 'alpha_hound',
      slot: 'skill1',
      name: 'Alpha Hound',
      shortName: 'Alpha',
      unlockLevel: 2,
      pattern: 'diamond',
      minInk: 24,
      cooldown: 9.0,
      desc: 'Summons an armored large ink hound with higher HP and heavy bite.',
      strength: 'Soaks more fire and breaks enemy decoys.',
      weakness: 'Slower turn speed and higher ink cost.',
    },
    {
      id: 'mortar_glyph',
      slot: 'skill2',
      name: 'Mortar Glyph',
      shortName: 'Mortar',
      unlockLevel: 3,
      pattern: 'circle',
      minInk: 24,
      cooldown: 10.5,
      desc: 'Plants a heavy glyph firing explosive splash darts over low cover.',
      strength: 'Area pressure around pillars.',
      weakness: 'Slower fire rate than Turret Glyph.',
    },
    {
      id: 'sentinel_swarm',
      slot: 'skill3',
      name: 'Sentinel Swarm',
      shortName: 'Swarm',
      unlockLevel: 7,
      pattern: 'spiral',
      minInk: 22,
      cooldown: 9.0,
      desc: 'Releases 3 rapid flanking ink wisps swarming the rival.',
      strength: 'Overwhelms single-target interceptors.',
      weakness: 'Each wisp is fragile and deals light damage.',
    },
  ],
  windcaller: [
    {
      id: 'shear_gust',
      slot: 'skill1',
      name: 'Shear Gust',
      shortName: 'Shear',
      unlockLevel: 2,
      pattern: 'zslash',
      minInk: 17,
      cooldown: 6.0,
      desc: 'Wider gale wave dealing stronger damage and heavier knockback.',
      strength: 'Punishes close-range rushers cleanly.',
      weakness: 'Slightly longer cooldown.',
    },
    {
      id: 'razor_gale',
      slot: 'skill2',
      name: 'Razor Gale',
      shortName: 'Razor',
      unlockLevel: 3,
      pattern: 'diamond',
      minInk: 18,
      cooldown: 6.0,
      desc: 'Twin curved wind-blades sweeping around both flanks.',
      strength: 'Hard to dodge from mid-range cover.',
      weakness: 'Reduced power per blade.',
    },
    {
      id: 'eye_vortex',
      slot: 'skill3',
      name: 'Eye Vortex',
      shortName: 'Vortex',
      unlockLevel: 7,
      pattern: 'circle',
      minInk: 22,
      cooldown: 9.0,
      desc: 'Larger storm cell dragging incoming shots harder off target.',
      strength: 'Superior lane protection and swirl.',
      weakness: 'Costs more ink to maintain.',
    },
  ],
  vanguard: [
    {
      id: 'iron_parry',
      slot: 'skill1',
      name: 'Iron Parry',
      shortName: 'Parry',
      unlockLevel: 2,
      pattern: 'vshape',
      minInk: 18,
      cooldown: 6.5,
      desc: 'Shorter counter window that reflects a heavier shockbolt on block.',
      strength: 'Punishing counter-damage payoff.',
      weakness: 'Tighter activation timing.',
    },
    {
      id: 'ram_vanguard',
      slot: 'skill2',
      name: 'Ram Vanguard',
      shortName: 'Ram',
      unlockLevel: 3,
      pattern: 'caret',
      minInk: 20,
      cooldown: 8.5,
      desc: 'Longer armored lunge smashing straight through weak spells.',
      strength: 'Fast gap closer with heavy knockback.',
      weakness: 'Longer recovery cooldown.',
    },
    {
      id: 'thorn_guard',
      slot: 'skill3',
      name: 'Thorn Guard',
      shortName: 'Thorns',
      unlockLevel: 7,
      pattern: 'circle',
      minInk: 17,
      cooldown: 7.5,
      desc: 'Releases an immediate radial pulse while storing absorbed damage.',
      strength: 'Clears close pressure on cast.',
      weakness: 'Stores slightly less retaliation cap.',
    },
  ],
  resonator: [
    {
      id: 'bass_wave',
      slot: 'skill1',
      name: 'Bass Wave',
      shortName: 'Bass',
      unlockLevel: 2,
      pattern: 'spiral',
      minInk: 18,
      cooldown: 6.5,
      desc: 'Heavy low-frequency wave pushing foes back harder and shattering weak shots.',
      strength: 'Superior space control and damage.',
      weakness: 'Slower travel speed.',
    },
    {
      id: 'twin_chord',
      slot: 'skill2',
      name: 'Twin Chord',
      shortName: 'Chord',
      unlockLevel: 3,
      pattern: 'diamond',
      minInk: 17,
      cooldown: 6.5,
      desc: 'Echoes 2 fanned weaker copies of your last launched cast.',
      strength: 'Wider coverage and faster harmonic stacking.',
      weakness: 'Lower power per echoed bolt.',
    },
    {
      id: 'dissonant_ring',
      slot: 'skill3',
      name: 'Dissonant Ring',
      shortName: 'DisRing',
      unlockLevel: 7,
      pattern: 'triangle',
      minInk: 20,
      cooldown: 8.5,
      desc: 'Wider expanding shock ring applying brief slow to caught foes.',
      strength: 'Disrupts both shots and enemy footwork.',
      weakness: 'Higher ink cost.',
    },
  ],
  tactician: [
    {
      id: 'war_zone',
      slot: 'skill1',
      name: 'War Zone',
      shortName: 'WarZ',
      unlockLevel: 2,
      pattern: 'triangle',
      minInk: 18,
      cooldown: 8.5,
      desc: 'Wider command field boosting movement and slowly damaging enemies inside.',
      strength: 'Dual offense and terrain control.',
      weakness: 'Shorter field duration.',
    },
    {
      id: 'cross_wire',
      slot: 'skill2',
      name: 'Cross Wire',
      shortName: 'XWire',
      unlockLevel: 3,
      pattern: 'zslash',
      minInk: 19,
      cooldown: 8.5,
      desc: 'Lays twin crisscrossing triplines shutting down side flanks.',
      strength: 'Covers twice the ground against runners.',
      weakness: 'Higher ink commitment.',
    },
    {
      id: 'taunt_totem',
      slot: 'skill3',
      name: 'Taunt Totem',
      shortName: 'Totem',
      unlockLevel: 7,
      pattern: 'circle',
      minInk: 20,
      cooldown: 9.5,
      desc: 'Armored decoy marker (70 HP) that bursts on destruction.',
      strength: 'Punishes enemies who shoot it at close range.',
      weakness: 'Longer cooldown between deployments.',
    },
  ],
  dreamweaver: [
    {
      id: 'sleep_wave',
      slot: 'skill1',
      name: 'Sleep Wave',
      shortName: 'Sleep',
      unlockLevel: 2,
      pattern: 'vshape',
      minInk: 18,
      cooldown: 8.0,
      desc: 'Wide drifting wave inflicting stronger slow and brief haze damage.',
      strength: 'Easier to land against lateral strafers.',
      weakness: 'Shorter distortion than Dream Veil.',
    },
    {
      id: 'lucid_orb',
      slot: 'skill2',
      name: 'Lucid Orb',
      shortName: 'Lucid',
      unlockLevel: 3,
      pattern: 'diamond',
      minInk: 20,
      cooldown: 8.5,
      desc: 'Homing dream orb that tracks slowly toward the rival before snaring.',
      strength: 'Forces active dashes or clashes.',
      weakness: 'Fragile in head-on spell clashes.',
    },
    {
      id: 'phantom_flutter',
      slot: 'skill3',
      name: 'Phantom Flutter',
      shortName: 'Flutter',
      unlockLevel: 7,
      pattern: 'zslash',
      minInk: 18,
      cooldown: 6.5,
      desc: 'Launches 2 rapid weaving bolts oscillating at split angles.',
      strength: 'Creates erratic visual pressure.',
      weakness: 'Lower individual bolt power.',
    },
  ],
  radiant: [
    {
      id: 'solar_lance',
      slot: 'skill1',
      name: 'Solar Lance',
      shortName: 'Solar',
      unlockLevel: 2,
      pattern: 'caret',
      minInk: 22,
      cooldown: 7.5,
      desc: 'Piercing narrow light bolt blazing through 2 weak projectiles.',
      strength: 'Cuts straight through spam lanes.',
      weakness: 'Higher ink cost.',
    },
    {
      id: 'nova_flash',
      slot: 'skill2',
      name: 'Nova Flash',
      shortName: 'Nova',
      unlockLevel: 3,
      pattern: 'spiral',
      minInk: 18,
      cooldown: 9.0,
      desc: 'Larger burst ring inflicting knockback and clearing nearby shots.',
      strength: 'Safer anti-rush panic button.',
      weakness: 'Longer cooldown than Flash Burst.',
    },
    {
      id: 'sun_pane',
      slot: 'skill3',
      name: 'Sun Pane',
      shortName: 'Sun',
      unlockLevel: 7,
      pattern: 'triangle',
      minInk: 20,
      cooldown: 8.5,
      desc: 'Reflective light wall bouncing weak incoming projectiles back.',
      strength: 'Turns poke damage into instant counters.',
      weakness: 'Breaks swiftly to heavy spells.',
    },
  ],
  astralist: [
    {
      id: 'twin_meteor',
      slot: 'skill1',
      name: 'Twin Meteor',
      shortName: 'Meteors',
      unlockLevel: 2,
      pattern: 'diamond',
      minInk: 20,
      cooldown: 7.0,
      desc: 'Drops 2 smaller explosive comets bracketing the target.',
      strength: 'Covers dodge lanes behind cover.',
      weakness: 'Smaller blast radius per meteor.',
    },
    {
      id: 'orbit_guard',
      slot: 'skill2',
      name: 'Orbit Guard',
      shortName: 'Guard',
      unlockLevel: 3,
      pattern: 'box',
      minInk: 19,
      cooldown: 8.5,
      desc: 'Calls 2 orbiting star motes absorbing multi-hit pokes.',
      strength: 'Blocks twice as many light shots.',
      weakness: 'Higher ink cost.',
    },
    {
      id: 'star_weave',
      slot: 'skill3',
      name: 'Star Weave',
      shortName: 'Weave',
      unlockLevel: 7,
      pattern: 'spiral',
      minInk: 22,
      cooldown: 9.0,
      desc: 'Launches 3 seeking star darts curving smoothly toward the rival.',
      strength: 'Reliable chip pressure from any angle.',
      weakness: 'Easy for barriers to absorb.',
    },
  ],
  trickster: [
    {
      id: 'cluster_bomb',
      slot: 'skill1',
      name: 'Cluster Bomb',
      shortName: 'Cluster',
      unlockLevel: 2,
      pattern: 'box',
      minInk: 19,
      cooldown: 7.0,
      desc: 'Ricocheting orb that splits into mini droplets after firing.',
      strength: 'Chaotic lane coverage.',
      weakness: 'Lower direct hit burst.',
    },
    {
      id: 'blink_toss',
      slot: 'skill2',
      name: 'Blink Toss',
      shortName: 'BlinkT',
      unlockLevel: 3,
      pattern: 'caret',
      minInk: 20,
      cooldown: 8.0,
      desc: 'Feints with a side-hop blink and fires a quick counter shot.',
      strength: 'Strong dodge-and-punish tool.',
      weakness: 'Higher cooldown than Zigzag Shot.',
    },
    {
      id: 'twin_snap',
      slot: 'skill3',
      name: 'Twin Snap',
      shortName: '2Trap',
      unlockLevel: 7,
      pattern: 'triangle',
      minInk: 19,
      cooldown: 9.5,
      desc: 'Places 2 staggered snap traps narrowing escape routes.',
      strength: 'Punishes predictable strafing.',
      weakness: 'Lower damage per trap.',
    },
  ],
  spiritcaller: [
    {
      id: 'twin_wisps',
      slot: 'skill1',
      name: 'Twin Wisps',
      shortName: '2Wisps',
      unlockLevel: 2,
      pattern: 'circle',
      minInk: 20,
      cooldown: 7.5,
      desc: 'Summons 2 flanking attack wisps firing steady light bolts.',
      strength: 'Double crossfire pressure.',
      weakness: 'Shorter lifetime per wisp.',
    },
    {
      id: 'aegis_spirit',
      slot: 'skill2',
      name: 'Aegis Spirit',
      shortName: 'AegisS',
      unlockLevel: 3,
      pattern: 'box',
      minInk: 20,
      cooldown: 9.0,
      desc: 'Sturdier orbiting guardian spirit (58 HP) blocking heavy spells.',
      strength: 'Much higher defensive durability.',
      weakness: 'Longer cooldown and higher ink.',
    },
    {
      id: 'spirit_surge',
      slot: 'skill3',
      name: 'Spirit Surge',
      shortName: 'SurgeS',
      unlockLevel: 7,
      pattern: 'diamond',
      minInk: 18,
      cooldown: 7.5,
      desc: 'Activates Spirit Link and instantly summons a guardian wisp.',
      strength: 'Combines echo offense with immediate defense.',
      weakness: 'Shorter link duration.',
    },
  ],
  tideweaver: [
    {
      id: 'twin_current',
      slot: 'skill1',
      name: 'Twin Current',
      shortName: '2Arc',
      unlockLevel: 2,
      pattern: 'caret',
      minInk: 19,
      cooldown: 6.5,
      desc: 'Fires 2 curving water arcs bracketing the opponent from both sides.',
      strength: 'Harder to sidestep in open space.',
      weakness: 'Reduced power per arc.',
    },
    {
      id: 'whirlpool_pull',
      slot: 'skill2',
      name: 'Whirlpool',
      shortName: 'Whirl',
      unlockLevel: 3,
      pattern: 'circle',
      minInk: 21,
      cooldown: 8.5,
      desc: 'Stronger wide undertow vortex chips enemy projectile power.',
      strength: 'Denies spell corridors completely.',
      weakness: 'Higher ink cost.',
    },
    {
      id: 'tidal_barrier',
      slot: 'skill3',
      name: 'Tidal Barrier',
      shortName: 'TWall',
      unlockLevel: 7,
      pattern: 'diamond',
      minInk: 20,
      cooldown: 8.5,
      desc: 'Wider fortified wave wall advancing steadily with extra HP.',
      strength: 'Shields wider lane advances.',
      weakness: 'Slightly slower forward pace.',
    },
  ],
  artificer: [
    {
      id: 'cluster_mine',
      slot: 'skill1',
      name: 'Cluster Mine',
      shortName: 'CMine',
      unlockLevel: 2,
      pattern: 'diamond',
      minInk: 20,
      cooldown: 8.5,
      desc: 'Deploys 2 compact mines guarding separate approach angles.',
      strength: 'Locks down flanking lanes.',
      weakness: 'Lower blast damage per mine.',
    },
    {
      id: 'rapid_repeater',
      slot: 'skill2',
      name: 'Rapid Repeater',
      shortName: 'Rapid',
      unlockLevel: 3,
      pattern: 'zslash',
      minInk: 22,
      cooldown: 9.5,
      desc: 'Faster-firing turret peppering opponents with light ink darts.',
      strength: 'Higher sustained pressure.',
      weakness: 'Slightly lower turret HP.',
    },
    {
      id: 'overclock_node',
      slot: 'skill3',
      name: 'Overclock Node',
      shortName: 'OCNode',
      unlockLevel: 7,
      pattern: 'vshape',
      minInk: 21,
      cooldown: 9.5,
      desc: 'Barrier node raising a wider reflective shield pane.',
      strength: 'Reflects weak poke shots automatically.',
      weakness: 'Higher ink commitment.',
    },
  ],
  alchemist: [
    {
      id: 'acid_stream',
      slot: 'skill1',
      name: 'Acid Stream',
      shortName: 'Stream',
      unlockLevel: 2,
      pattern: 'spiral',
      minInk: 19,
      cooldown: 7.0,
      desc: 'Wider corrosive pool persisting longer and melting cover faster.',
      strength: 'Punishes bunker and barrier setups.',
      weakness: 'Longer cooldown.',
    },
    {
      id: 'foam_burst',
      slot: 'skill2',
      name: 'Foam Burst',
      shortName: 'Foam',
      unlockLevel: 3,
      pattern: 'triangle',
      minInk: 18,
      cooldown: 6.5,
      desc: 'Splits into 5 brisk droplets blanketing a wider cone.',
      strength: 'Clears decoys and disrupts strafing.',
      weakness: 'Lower per-droplet clash power.',
    },
    {
      id: 'cluster_vial',
      slot: 'skill3',
      name: 'Cluster Vial',
      shortName: 'CVial',
      unlockLevel: 7,
      pattern: 'box',
      minInk: 21,
      cooldown: 8.5,
      desc: 'Drops a fast-fusing volatile mix triggering twin staggered blasts.',
      strength: 'Higher total zone denial.',
      weakness: 'Higher ink cost.',
    },
  ],
};

export const EXTRA_ALT_ULTIMATES: Record<
  Exclude<CharacterId, 'guardian' | 'assassin' | 'elementalist' | 'arcanist'>,
  ExtraUltimateDef
> = {
  sharpshooter: {
    id: 'meteor_volley',
    name: 'Pinpoint Barrage',
    unlockLevel: 5,
    inkCost: 30,
    cooldown: 14.5,
    desc: 'Fires 3 rapid needle shots converging from flanking sniper angles.',
    strength: 'Harder to dodge than one locked beam.',
    weakness: 'Lower per-shot armor piercing.',
  },
  illusionist: {
    id: 'phantom_parade',
    name: 'Phantom Parade',
    unlockLevel: 5,
    inkCost: 28,
    cooldown: 14.0,
    desc: 'Creates 3 flanking decoys while launching a burst of crossing phantom bolts.',
    strength: 'Total visual chaos across the arena.',
    weakness: 'Decoys break in a single hit.',
  },
  chronomancer: {
    id: 'time_dilation',
    name: 'Time Dilation',
    unlockLevel: 5,
    inkCost: 30,
    cooldown: 15.5,
    desc: 'Grants extended Haste, places a wide stasis seal, and slows the rival.',
    strength: 'Dominates match tempo without teleport risk.',
    weakness: 'Does not restore spent ink or position.',
  },
  summoner: {
    id: 'ink_legion',
    name: 'Ink Legion',
    unlockLevel: 5,
    inkCost: 36,
    cooldown: 16.0,
    desc: 'Summons 2 ink hounds and 2 flanking wisps advancing together.',
    strength: 'Multi-angle swarm pressure.',
    weakness: 'Individual summons fall quicker than Titan.',
  },
  windcaller: {
    id: 'cyclone_barrage',
    name: 'Cyclone Barrage',
    unlockLevel: 5,
    inkCost: 30,
    cooldown: 14.5,
    desc: 'Unleashes 2 twin cyclones sweeping across both sides of the lane.',
    strength: 'Wider projectile deflection zone.',
    weakness: 'Smaller pull per individual cyclone.',
  },
  vanguard: {
    id: 'citadel_breaker',
    name: 'Citadel Breaker',
    unlockLevel: 5,
    inkCost: 32,
    cooldown: 15.0,
    desc: 'Surges forward with armor and slams an immediate shockwave ring.',
    strength: 'Explosive close-range finisher.',
    weakness: 'Less sustained resistance than Last Stand.',
  },
  resonator: {
    id: 'symphony_burst',
    name: 'Symphony Burst',
    unlockLevel: 5,
    inkCost: 32,
    cooldown: 14.5,
    desc: 'Emits 3 rapid wide sound pulses fanning forward to clear the lane.',
    strength: 'Strong forward pressure at mid-range.',
    weakness: 'Less radial protection behind Lira.',
  },
  tactician: {
    id: 'grand_ambush',
    name: 'Grand Ambush',
    unlockLevel: 5,
    inkCost: 34,
    cooldown: 15.5,
    desc: 'Deploys a command zone, flanking triplines, and a decoy marker simultaneously.',
    strength: 'Instant fortified battlefield setup.',
    weakness: 'Enemies can jump triplines.',
  },
  dreamweaver: {
    id: 'lucid_eclipse',
    name: 'Lucid Eclipse',
    unlockLevel: 5,
    inkCost: 32,
    cooldown: 15.5,
    desc: 'Summons twin drifting dream snares and a wide slowing haze.',
    strength: 'Longer zone disruption.',
    weakness: 'Shorter skill-lock window.',
  },
  radiant: {
    id: 'solar_corona',
    name: 'Solar Corona',
    unlockLevel: 5,
    inkCost: 34,
    cooldown: 15.0,
    desc: 'Blasts a massive radial sunburst ring pushing foes and clearing shots.',
    strength: 'Instant defensive and offensive swing.',
    weakness: 'Requires closer proximity than Solar Break.',
  },
  astralist: {
    id: 'supernova_grid',
    name: 'Supernova Grid',
    unlockLevel: 5,
    inkCost: 34,
    cooldown: 15.0,
    desc: 'Drops a cluster of 3 explosive star meteors across the rival’s lane.',
    strength: 'Area saturation bypassing cover.',
    weakness: 'Telegraphed drop pattern.',
  },
  trickster: {
    id: 'jackpot_chaos',
    name: 'Jackpot Chaos',
    unlockLevel: 5,
    inkCost: 32,
    cooldown: 14.0,
    desc: 'Fires 4 rapid bouncing bombs while scattering a snap trap ahead.',
    strength: 'Pure ricochet mayhem.',
    weakness: 'Erratic trajectories.',
  },
  spiritcaller: {
    id: 'ancestral_choir',
    name: 'Ancestral Choir',
    unlockLevel: 5,
    inkCost: 34,
    cooldown: 15.0,
    desc: 'Calls 3 aggressive attack wisps and activates Spirit Link immediately.',
    strength: 'Maximum offensive spirit volley.',
    weakness: 'Fewer defensive guardian spirits.',
  },
  tideweaver: {
    id: 'abyssal_surge',
    name: 'Abyssal Surge',
    unlockLevel: 5,
    inkCost: 34,
    cooldown: 15.5,
    desc: 'Summons a churning whirlpool ahead while launching a heavy surge wave.',
    strength: 'Combines projectile denial with lane push.',
    weakness: 'Narrower wave than Tidal Collapse.',
  },
  artificer: {
    id: 'siege_factory',
    name: 'Siege Factory',
    unlockLevel: 5,
    inkCost: 36,
    cooldown: 16.0,
    desc: 'Instantly deploys a repeater turret, barrier node, and ink mine.',
    strength: 'Instant fortified kill-zone.',
    weakness: 'Stationary compared to War Machine.',
  },
  alchemist: {
    id: 'philosopher_blast',
    name: 'Philosopher Blast',
    unlockLevel: 5,
    inkCost: 34,
    cooldown: 15.5,
    desc: 'Drops twin volatile reaction zones and fires a cone of bubbling droplets.',
    strength: 'Massive burst coverage across the field.',
    weakness: 'Shorter corrosive barrier melt.',
  },
};

type CosmeticSeed = [string, CosmeticSlotCategory, string, string, string, CosmeticRenderStyle, number?];

function makeHeroCosmetics(cid: CharacterId, seeds: CosmeticSeed[]): HeroCosmeticDef[] {
  return seeds.map(([suffix, category, name, desc, unlockSource, renderStyle, unlockLevel]) => ({
    id: suffix.startsWith('legacy:') ? suffix.slice(7) : `${cid}_${suffix}`,
    characterId: cid,
    category,
    name,
    desc,
    unlockSource,
    renderStyle,
    unlockLevel,
  }));
}

export const HERO_COSMETICS_LIST: Record<CharacterId, HeroCosmeticDef[]> = {
  guardian: makeHeroCosmetics('guardian', [
    ['visor', 'face', 'Slit Visor', 'Clean narrow horizontal ink faceplate.', 'Mastery Lv.2', 'visor', 2],
    ['legacy:shield_trim', 'shoulder', 'Iron Trim', 'Double-ink crest lines above shoulders.', 'Challenge: Iron Bulwark', 'pauldron'],
    ['mantle', 'body', 'Stone Tabard', 'Heavy squared ink tabard etched down chest.', 'Mastery Lv.3', 'armor', 3],
    ['cape', 'back', 'Citadel Cloak', 'Crisp rectilinear half-cape behind shoulders.', 'Mastery Lv.4', 'cloak', 4],
    ['gauntlets', 'hand', 'Aegis Bracers', 'Thick cross-hatched forearm guard plates.', 'Mastery Lv.6', 'gauntlet', 6],
    ['sig_banner', 'signature', 'Watchman Crest', 'Angular diamond emblem floating over shield.', 'Challenge: Citadel Keeper', 'sigil'],
    ['helm_plume', 'head', 'Sentinel Plume', 'Tall swept ink crest crowning helmet.', 'Mastery Lv.8', 'plume', 8],
    ['legacy:crown_bastion', 'mastery', 'Bastion Crown', 'Angular fortress crown around helm.', 'Mastery Lv.10', 'crown', 10],
  ]),
  assassin: makeHeroCosmetics('assassin', [
    ['veil_mask', 'face', 'Shadow Mask', 'Sharp half-face ink cloth with twin ties.', 'Mastery Lv.2', 'mask', 2],
    ['legacy:smoke_scarf', 'back', 'Ink Ribbon', 'Long trailing ink ribbon behind head.', 'Challenge: Ghost Footwork', 'scarf'],
    ['blades', 'hand', 'Phantom Grips', 'Curved dark ink blade wraps along hands.', 'Mastery Lv.3', 'gauntlet', 3],
    ['cloak_shroud', 'body', 'Dusk Vest', 'Asymmetric slanted ink harness across torso.', 'Mastery Lv.4', 'armor', 4],
    ['shoulder_spike', 'shoulder', 'Raven Pauldron', 'Sleek angled winglet over lead shoulder.', 'Mastery Lv.6', 'pauldron', 6],
    ['headband', 'head', 'Night Knot', 'Whipped monochrome headband tails.', 'Mastery Lv.8', 'plume', 8],
    ['sig_after', 'signature', 'Eclipse Halo', 'Crescent ink slash orbiting shoulders.', 'Challenge: Shadow Unscathed', 'sigil'],
    ['legacy:twin_trails', 'mastery', 'Twin Shadows', 'Twin curved ink horns and double scarf.', 'Mastery Lv.10', 'horns', 10],
  ]),
  elementalist: makeHeroCosmetics('elementalist', [
    ['pointed_brim', 'head', 'Storm Brim', 'Sharp-etched wizard brim with rune notch.', 'Mastery Lv.2', 'crown', 2],
    ['legacy:ember_dots', 'signature', 'Spark Motes', 'Tiny black spark motes orbiting cloak.', 'Challenge: Elemental Adept', 'orb'],
    ['rune_mask', 'face', 'Tri-Glyph Veil', 'Minimalist geometric cheek sigils.', 'Mastery Lv.3', 'mask', 3],
    ['robe_trim', 'body', 'Tempest Robe', 'Cross-hatched hem bands swirling around torso.', 'Mastery Lv.4', 'armor', 4],
    ['shawl', 'shoulder', 'Cloud Mantle', 'Drifting layered ink shoulder folds.', 'Mastery Lv.6', 'pauldron', 6],
    ['cape_ember', 'back', 'Arc Tail', 'Forked lightning-tip ink coat trailing back.', 'Mastery Lv.8', 'cloak', 8],
    ['palm_focus', 'hand', 'Elemental Rings', 'Floating micro rings spinning around palms.', 'Challenge: Tri-Element Master', 'gauntlet'],
    ['legacy:orbit_runes', 'mastery', 'Storm Halo', 'Rotating elemental rune diamonds.', 'Mastery Lv.10', 'sigil', 10],
  ]),
  arcanist: makeHeroCosmetics('arcanist', [
    ['monocle', 'face', 'Lens Sigil', 'Fine crosshair drafting monocle over eye.', 'Mastery Lv.2', 'visor', 2],
    ['legacy:sigil_halo', 'signature', 'Rune Ring', 'Thin dashed drafting ring behind head.', 'Challenge: Sigil Duelist', 'halo'],
    ['stole', 'body', 'Scholar Stole', 'Twin vertical glyph ribbons down chest.', 'Mastery Lv.3', 'armor', 3],
    ['quill_back', 'back', 'Drafting Wings', 'Symmetric feather-quill arcs behind back.', 'Mastery Lv.4', 'wings', 4],
    ['epaulets', 'shoulder', 'Compass Shoulders', 'Cardinal point ticks framing shoulders.', 'Mastery Lv.6', 'pauldron', 6],
    ['cuffs', 'hand', 'Glyph Cuffs', 'Floating geometric square bracers at wrists.', 'Mastery Lv.8', 'gauntlet', 8],
    ['diadem', 'head', 'Archmage Diadem', 'Fine triangular needle crown.', 'Challenge: Void Architect', 'crown'],
    ['legacy:grand_orrery', 'mastery', 'Grand Orrery', 'Counter-rotating celestial ink rings.', 'Mastery Lv.10', 'orrery', 10],
  ]),
  sharpshooter: makeHeroCosmetics('sharpshooter', [
    ['eye_scope', 'face', 'Deadeye Lens', 'Precision reticule lens angled over right eye.', 'Mastery Lv.2', 'visor', 2],
    ['feather_cap', 'head', 'Falcon Crest', 'Swept ink fletching plume off hood.', 'Challenge: Long-Range Marksman', 'feathers'],
    ['poncho', 'body', 'Scout Mantle', 'Diagonal ranger cloak draped across chest.', 'Mastery Lv.3', 'armor', 3],
    ['quiver', 'back', 'Bolt Quiver', 'Bundled inked spear-bolts slanted behind back.', 'Mastery Lv.4', 'banner', 4],
    ['shoulder_guard', 'shoulder', 'Brace Guard', 'Sleek notched shooting shoulder plate.', 'Mastery Lv.6', 'pauldron', 6],
    ['aim_gloves', 'hand', 'Trigger Wraps', 'Crisp striped archer wraps on wrists.', 'Mastery Lv.8', 'gauntlet', 8],
    ['reticle_sig', 'signature', 'Crosshair Halo', 'Rotating four-tick scope ring behind Tala.', 'Challenge: Pinpoint Legend', 'halo'],
    ['starfall_crest', 'mastery', 'Starfall Crown', 'Radiant fletched sniper halo framing head.', 'Mastery Lv.10', 'stars', 10],
  ]),
  illusionist: makeHeroCosmetics('illusionist', [
    ['harlequin_mask', 'face', 'Split Mask', 'Half-shaded monochrome masquerade mask.', 'Mastery Lv.2', 'mask', 2],
    ['top_ribbon', 'head', 'Velvet Brim', 'Jaunty tilted hat line with twin ink notches.', 'Challenge: Master of Feints', 'crown'],
    ['tailcoat', 'body', 'Showman Coat', 'Crisp diamond-button vest with sharp lapels.', 'Mastery Lv.3', 'armor', 3],
    ['mirage_cape', 'back', 'Veil Tails', 'Split twin trailing ink ribbons behind back.', 'Mastery Lv.4', 'scarf', 4],
    ['puff_sh', 'shoulder', 'Stage Mantle', 'Curved geometric shoulder flares.', 'Mastery Lv.6', 'pauldron', 6],
    ['cards_hand', 'hand', 'Prism Wrists', 'Orbiting diamond cards around cast hand.', 'Mastery Lv.8', 'orb', 8],
    ['echo_halo', 'signature', 'Mirror Arcs', 'Double offset silhouette rings behind torso.', 'Challenge: Grand Deceiver', 'sigil'],
    ['masquerade_crown', 'mastery', 'Masquerade Sovereign', 'Three-pointed floating illusion crown.', 'Mastery Lv.10', 'orrery', 10],
  ]),
  chronomancer: makeHeroCosmetics('chronomancer', [
    ['dial_mask', 'face', 'Tick Visor', 'Minimalist clock-tick strip across eyes.', 'Mastery Lv.2', 'visor', 2],
    ['hour_crown', 'head', 'Minute Horns', 'Twin slender clock-hand crests above head.', 'Challenge: Time Bender', 'horns'],
    ['stole_time', 'body', 'Pendulum Sash', 'Crisp hanging dial sash down front.', 'Mastery Lv.3', 'armor', 3],
    ['pendulum_back', 'back', 'Gear Wheel', 'Dashed clockwork halo turning behind back.', 'Mastery Lv.4', 'gears', 4],
    ['roman_sh', 'shoulder', 'Epoch Pauldrons', 'Curved arc guards etched with hour ticks.', 'Mastery Lv.6', 'pauldron', 6],
    ['watch_hand', 'hand', 'Chrono Cuffs', 'Paired ticking compass rings around wrists.', 'Mastery Lv.8', 'gauntlet', 8],
    ['hourglass_sig', 'signature', 'Sand Echo', 'Floating monochrome hourglass glyph.', 'Challenge: Master of Tempo', 'sigil'],
    ['sovereign_dial', 'mastery', 'Astral Chronometer', 'Dual counter-spinning clock rings.', 'Mastery Lv.10', 'orrery', 10],
  ]),
  summoner: makeHeroCosmetics('summoner', [
    ['ink_horns', 'head', 'Familiar Horns', 'Paired stubby ink horns echoing Ink Hound.', 'Mastery Lv.2', 'horns', 2],
    ['talisman_mask', 'face', 'Glyph Band', 'Vertical ink charm stripe across cheek.', 'Challenge: Pack Leader', 'mask'],
    ['summoner_robe', 'body', 'Brushmaster Coat', 'Wide-sleeved ink robe trimmed in bold strokes.', 'Mastery Lv.3', 'armor', 3],
    ['scroll_back', 'back', 'Living Scroll', 'Large coiled summoning scroll strapped behind.', 'Mastery Lv.4', 'banner', 4],
    ['totem_sh', 'shoulder', 'Gargoyle Spikes', 'Tiny silhouette fins along shoulders.', 'Mastery Lv.6', 'pauldron', 6],
    ['brush_hand', 'hand', 'Calligraphy Cuff', 'Floating ink brush droplet around wrist.', 'Mastery Lv.8', 'orb', 8],
    ['orbit_wisp', 'signature', 'Companion Wisp', 'Tiny loyal ink wisp hovering by Ramon.', 'Challenge: Titan Architect', 'spirit'],
    ['monolith_mantle', 'mastery', 'Colossus Crown', 'Heavy geometric stone-ink crown & aura.', 'Mastery Lv.10', 'crown', 10],
  ]),
  windcaller: makeHeroCosmetics('windcaller', [
    ['gale_plume', 'head', 'Amihan Plume', 'Swept layered ink feathers trailing backward.', 'Mastery Lv.2', 'feathers', 2],
    ['breeze_veil', 'face', 'Sky Veil', 'Airy horizontal wind-line across lower face.', 'Challenge: Gale Deflector', 'mask'],
    ['flow_sash', 'body', 'Zephyr Tunic', 'Curved swirling wind lines along chest.', 'Mastery Lv.3', 'armor', 3],
    ['pinion_wings', 'back', 'Draft Pinions', 'Graceful open ink feather-wings behind back.', 'Mastery Lv.4', 'wings', 4],
    ['cloud_sh', 'shoulder', 'Cirrus Guards', 'Wispy scalloped feather shoulder trims.', 'Mastery Lv.6', 'pauldron', 6],
    ['gust_wrist', 'hand', 'Spiral Bracers', 'Tiny swirling wind coils around forearms.', 'Mastery Lv.8', 'gauntlet', 8],
    ['cyclone_sig', 'signature', 'Sky Slipstream', 'Rotating dashed wind ribbon encircling Amihan.', 'Challenge: Eye of the Storm', 'halo'],
    ['tempest_crest', 'mastery', 'Sovereign Gale', 'Twin soaring feather crowns and wind ring.', 'Mastery Lv.10', 'feathers', 10],
  ]),
  vanguard: makeHeroCosmetics('vanguard', [
    ['crest_helm', 'head', 'Spearhead Crest', 'Bold triangular front-line helm ridge.', 'Mastery Lv.2', 'plume', 2],
    ['jaw_guard', 'face', 'Iron Gorget', 'Solid angular black jawplate.', 'Challenge: Counter Master', 'visor'],
    ['brigandine', 'body', 'Shieldplate Vest', 'Layered diagonal ink armor plates.', 'Mastery Lv.3', 'armor', 3],
    ['war_pennant', 'back', 'Vanguard Pennant', 'Tall notched battle flag behind shoulder.', 'Mastery Lv.4', 'banner', 4],
    ['spike_sh', 'shoulder', 'Bulwark Pauldrons', 'Wide reinforced diamond shoulder shields.', 'Mastery Lv.6', 'pauldron', 6],
    ['heavy_gaunt', 'hand', 'Breaker Fists', 'Heavy boxed ink gauntlets framing hands.', 'Mastery Lv.8', 'gauntlet', 8],
    ['resolve_sig', 'signature', 'Shield Sigil', 'Solid double-line ward crest above chest.', 'Challenge: Unyielding Hero', 'sigil'],
    ['bayani_laurel', 'mastery', 'Heroic Laurel', 'Sharp radiant ink crown & broad shoulders.', 'Mastery Lv.10', 'crown', 10],
  ]),
  resonator: makeHeroCosmetics('resonator', [
    ['tuning_crest', 'head', 'Tuning Fork', 'Elegant twin-prong ink crest above head.', 'Mastery Lv.2', 'horns', 2],
    ['note_mark', 'face', 'Harmonic Bar', 'Three minimalist pulse bars near cheek.', 'Challenge: Sonic Disruptor', 'mask'],
    ['chord_vest', 'body', 'Stave Mantle', 'Five fine horizontal stave lines across chest.', 'Mastery Lv.3', 'armor', 3],
    ['lyre_wings', 'back', 'Lyre Frame', 'Curved acoustic ink harp arc behind back.', 'Mastery Lv.4', 'wings', 4],
    ['bell_sh', 'shoulder', 'Chime Guards', 'Flared bell-shaped shoulder trims.', 'Mastery Lv.6', 'pauldron', 6],
    ['pulse_ring', 'hand', 'Beat Rings', 'Concentric micro rings pulsing at wrists.', 'Mastery Lv.8', 'orb', 8],
    ['wave_halo', 'signature', 'Resonance Halo', 'Fine rippled sound rings radiating gently.', 'Challenge: Grand Conductor', 'halo'],
    ['crescendo_crown', 'mastery', 'Symphonic Crown', 'Harmonic wave crown with orbiting nodes.', 'Mastery Lv.10', 'orrery', 10],
  ]),
  tactician: makeHeroCosmetics('tactician', [
    ['officer_peak', 'head', 'Command Cap', 'Sharp geometric tactician visor cap.', 'Mastery Lv.2', 'crown', 2],
    ['monocle_tac', 'face', 'Map Eyepiece', 'Grid-etched tactical monocle.', 'Challenge: Field Commander', 'visor'],
    ['sash_cmd', 'body', 'Rank Sash', 'Bold diagonal sash bearing three diamond pips.', 'Mastery Lv.3', 'armor', 3],
    ['flag_back', 'back', 'War Standard', 'Crossed ink banner poles rising behind Datu.', 'Mastery Lv.4', 'banner', 4],
    ['rank_sh', 'shoulder', 'Epaulet Bars', 'Clean striped commander shoulder bars.', 'Mastery Lv.6', 'pauldron', 6],
    ['compass_hand', 'hand', 'Vector Wrist', 'Small directional needle cuff.', 'Mastery Lv.8', 'gauntlet', 8],
    ['grid_sig', 'signature', 'Checkmate Sigil', 'Crisp miniature chessboard diamond behind.', 'Challenge: Grand Strategist', 'sigil'],
    ['datu_crown', 'mastery', 'Sovereign Standard', 'Gold-line monochrome diadem & twin flags.', 'Mastery Lv.10', 'banner', 10],
  ]),
  dreamweaver: makeHeroCosmetics('dreamweaver', [
    ['crescent_pin', 'head', 'Crescent Pin', 'Delicate tilted moon-arc above head.', 'Mastery Lv.2', 'horns', 2],
    ['sleep_mask', 'face', 'Dusk Blindfold', 'Slender inked ribbon band over eyes.', 'Challenge: Drift Dancer', 'mask'],
    ['star_drape', 'body', 'Lullaby Drape', 'Soft curved cloud bands down torso.', 'Mastery Lv.3', 'armor', 3],
    ['veil_dream', 'back', 'Slumber Veil', 'Trailing dotted mist ribbon floating behind.', 'Mastery Lv.4', 'scarf', 4],
    ['cloud_puff', 'shoulder', 'Mist Shoulders', 'Rounded pillowy cloud line arcs.', 'Mastery Lv.6', 'pauldron', 6],
    ['dream_orb', 'hand', 'Dream Bubble', 'Floating tiny ink bubble by palm.', 'Mastery Lv.8', 'orb', 8],
    ['moon_sig', 'signature', 'Eclipse Crescent', 'Crisp lunar arc framing shoulders.', 'Challenge: Endless Dreamer', 'halo'],
    ['hiraya_crown', 'mastery', 'Astral Lullaby', 'Halo of moons and drifting dream beads.', 'Mastery Lv.10', 'stars', 10],
  ]),
  radiant: makeHeroCosmetics('radiant', [
    ['sun_spikes', 'head', 'Sunburst Spikes', 'Sharp minimalist ray crown above head.', 'Mastery Lv.2', 'crown', 2],
    ['glare_visor', 'face', 'Prism Visor', 'High-contrast white-slit eye band.', 'Challenge: Solar Burst', 'visor'],
    ['light_sash', 'body', 'Dawn Mantle', 'Crisp sunburst lines fanning across chest.', 'Mastery Lv.3', 'armor', 3],
    ['halo_rays', 'back', 'Ray Pinions', 'Radiating geometric ray fan behind back.', 'Mastery Lv.4', 'wings', 4],
    ['prism_sh', 'shoulder', 'Flare Plates', 'Diamond-sharp light shoulder crests.', 'Mastery Lv.6', 'pauldron', 6],
    ['beacon_hand', 'hand', 'Prism Cuffs', 'Bright ringed wrist emitters.', 'Mastery Lv.8', 'gauntlet', 8],
    ['zenith_sig', 'signature', 'Zenith Ring', 'Bold double-stroke solar disc behind head.', 'Challenge: Noon Sovereign', 'sigil'],
    ['corona_master', 'mastery', 'Radiant Corona', 'Full radiant sun-ray halo crowning Sinag.', 'Mastery Lv.10', 'orrery', 10],
  ]),
  astralist: makeHeroCosmetics('astralist', [
    ['star_pin', 'head', 'North Star', 'Crisp four-point star floating above brow.', 'Mastery Lv.2', 'stars', 2],
    ['const_mask', 'face', 'Chart Veil', 'Fine dotted starline tracing cheekbone.', 'Challenge: Star Collector', 'mask'],
    ['night_coat', 'body', 'Atlas Robe', 'Diagonal dotted constellation across chest.', 'Mastery Lv.3', 'armor', 3],
    ['celest_back', 'back', 'Comet Tail', 'Sweeping star-dotted arc behind shoulders.', 'Mastery Lv.4', 'scarf', 4],
    ['saturn_sh', 'shoulder', 'Ringed Guards', 'Tiny ringed planet silhouettes at shoulders.', 'Mastery Lv.6', 'pauldron', 6],
    ['mote_hand', 'hand', 'Orbiting Star', 'Circling miniature star diamond at hand.', 'Mastery Lv.8', 'orb', 8],
    ['grid_stars', 'signature', 'Constellation Arc', 'Linked 3-star triangle behind Bituin.', 'Challenge: Celestial Architect', 'sigil'],
    ['alignment_crown', 'mastery', 'Celestial Crown', 'Tilted ringed star orrery crowning head.', 'Mastery Lv.10', 'orrery', 10],
  ]),
  trickster: makeHeroCosmetics('trickster', [
    ['jester_tips', 'head', 'Spark Horns', 'Playful asymmetric tilted ink cap tips.', 'Mastery Lv.2', 'horns', 2],
    ['grin_mask', 'face', 'Wink Mask', 'Half-moon playful ink masquerade grin.', 'Challenge: Ricochet Ace', 'mask'],
    ['check_vest', 'body', 'Spark Check', 'Crisp two-tone checker sash across torso.', 'Mastery Lv.3', 'armor', 3],
    ['ribbon_tail', 'back', 'Bounce Ribbons', 'Curly bouncing double-ink ribbons behind.', 'Mastery Lv.4', 'scarf', 4],
    ['bell_pauld', 'shoulder', 'Tassel Flaps', 'Sharp diamond flaps on shoulders.', 'Mastery Lv.6', 'pauldron', 6],
    ['dice_hand', 'hand', 'Trickster Cuffs', 'Floating tiny square pip around wrist.', 'Mastery Lv.8', 'orb', 8],
    ['wild_sig', 'signature', 'Wildcard Halo', 'Tilted rotating diamond card frame.', 'Challenge: Wildcard Legend', 'sigil'],
    ['kislap_crown', 'mastery', 'Spark Sovereign', 'Twin jester-star crests & bouncing sparks.', 'Mastery Lv.10', 'stars', 10],
  ]),
  spiritcaller: makeHeroCosmetics('spiritcaller', [
    ['antler_pins', 'head', 'Spirit Antlers', 'Branching fine ink spirit twigs above head.', 'Mastery Lv.2', 'horns', 2],
    ['ancestral_mask', 'face', 'Ancestral Mask', 'Minimalist carved spirit-mask contour.', 'Challenge: Spirit Shield', 'mask'],
    ['woven_sash', 'body', 'Ritual Sash', 'Cross-hatched ancestral weave across torso.', 'Mastery Lv.3', 'armor', 3],
    ['lantern_back', 'back', 'Soul Lanterns', 'Twin suspended ink charms trailing behind.', 'Mastery Lv.4', 'banner', 4],
    ['bead_sh', 'shoulder', 'Wisp Mantles', 'Floating bead arcs framing shoulders.', 'Mastery Lv.6', 'pauldron', 6],
    ['spirit_hand', 'hand', 'Soul Beads', 'Tiny inked bracelet beads orbiting wrist.', 'Mastery Lv.8', 'orb', 8],
    ['ally_wisp', 'signature', 'Guardian Wisp', 'Small ancestral wisp spirit drifting near Diwa.', 'Challenge: Ancestral Bond', 'spirit'],
    ['diwa_halo', 'mastery', 'Ancestral Chorus', 'Full spirit ring & twin glowing ink companions.', 'Mastery Lv.10', 'halo', 10],
  ]),
  tideweaver: makeHeroCosmetics('tideweaver', [
    ['crest_fin', 'head', 'Wave Crest', 'Curved crashing-wave ink ridge above head.', 'Mastery Lv.2', 'waves', 2],
    ['foam_mask', 'face', 'Tide Band', 'Flowing ripple line over lower face.', 'Challenge: Flow Rider', 'mask'],
    ['ocean_sash', 'body', 'Current Sash', 'Layered wave stripes sweeping across torso.', 'Mastery Lv.3', 'armor', 3],
    ['stream_back', 'back', 'Riptide Scarf', 'Undulating ink wave ribbon behind Agos.', 'Mastery Lv.4', 'waves', 4],
    ['shell_sh', 'shoulder', 'Nautilus Guards', 'Spiral shell curves capping shoulders.', 'Mastery Lv.6', 'pauldron', 6],
    ['droplet_hand', 'hand', 'Splash Cuffs', 'Floating water droplets orbiting wrist.', 'Mastery Lv.8', 'orb', 8],
    ['tide_sig', 'signature', 'Undertow Ring', 'Concentric swirling current rings behind.', 'Challenge: Tidal Sovereign', 'halo'],
    ['maelstrom_crown', 'mastery', 'Abyssal Crest', 'Sweeping double wave crown & spinning rings.', 'Mastery Lv.10', 'waves', 10],
  ]),
  artificer: makeHeroCosmetics('artificer', [
    ['goggles', 'face', 'Tinker Goggles', 'Twin circular drafting goggles on brow.', 'Mastery Lv.2', 'visor', 2],
    ['cog_crown', 'head', 'Ratchet Crest', 'Notched mechanical gear arc behind head.', 'Challenge: Master Tinkerer', 'gears'],
    ['apron_body', 'body', 'Workshop Apron', 'Belted leather-ink apron with tool ticks.', 'Mastery Lv.3', 'armor', 3],
    ['pack_back', 'back', 'Clockwork Pack', 'Twin miniature cogs turning on backpack.', 'Mastery Lv.4', 'gears', 4],
    ['rivet_sh', 'shoulder', 'Riveted Guards', 'Bolted boxed iron plates at shoulders.', 'Mastery Lv.6', 'pauldron', 6],
    ['wrench_hand', 'hand', 'Piston Gauntlet', 'Striped mechanical brace on cast arm.', 'Mastery Lv.8', 'gauntlet', 8],
    ['blueprint_sig', 'signature', 'Gear Halo', 'Spinning dashed gear schematic behind Lakan.', 'Challenge: War Machine', 'sigil'],
    ['clockwork_master', 'mastery', 'Grand Automaton', 'Interlocking triple gear crown & harness.', 'Mastery Lv.10', 'gears', 10],
  ]),
  alchemist: makeHeroCosmetics('alchemist', [
    ['flask_hood', 'head', 'Distiller Hood', 'Sharp peaked ink hood with cork notch.', 'Mastery Lv.2', 'plume', 2],
    ['reagent_mask', 'face', 'Fume Filter', 'Clean dual-vent monochrome breather mask.', 'Challenge: Reactive Chemist', 'mask'],
    ['coat_vials', 'body', 'Vial Bandolier', 'Diagonal sash lined with tiny ink flasks.', 'Mastery Lv.3', 'armor', 3],
    ['bottle_back', 'back', 'Crucible Pack', 'Bubbling glass flask silhouette behind back.', 'Mastery Lv.4', 'flasks', 4],
    ['collar_sh', 'shoulder', 'Lab Collar', 'Stiff high-collared notched shoulders.', 'Mastery Lv.6', 'pauldron', 6],
    ['pipette_hand', 'hand', 'Bubbling Gloves', 'Cuffs emitting rising monochrome ink drops.', 'Mastery Lv.8', 'flasks', 8],
    ['formula_sig', 'signature', 'Reaction Ring', 'Hexagonal molecular ring hovering behind.', 'Challenge: Grand Reactionist', 'sigil'],
    ['opus_crown', 'mastery', 'Magnum Opus', 'Orbiting vials and geometric alembic halo.', 'Mastery Lv.10', 'orrery', 10],
  ]),
};

export const EXTRA_COSMETICS_BY_ID: Record<string, HeroCosmeticDef> = {};
export const EXTRA_MASTER_COSMETIC_BY_CHAR: Partial<Record<CharacterId, string>> = {};

for (const cid of Object.keys(HERO_COSMETICS_LIST) as CharacterId[]) {
  for (const cos of HERO_COSMETICS_LIST[cid]) {
    EXTRA_COSMETICS_BY_ID[cos.id] = cos;
    if (cos.category === 'mastery') {
      EXTRA_MASTER_COSMETIC_BY_CHAR[cid] = cos.id;
    }
  }
}

export const ALL_HERO_CHALLENGES: HeroChallengeDef[] = [
  // === ORIGINAL 4 HEROES (preserving all 12 original IDs & targets + adding 2 more each = 5 each!) ===
  // Gabriel (Guardian)
  { id: 'g_blocks', characterId: 'guardian', metric: 'blocks', title: 'Iron Bulwark', desc: 'Block 12 attacks with walls or Citadel', target: 12, xpReward: 90, cosmeticReward: 'shield_trim', unlockLevel: 1 },
  { id: 'g_anchor', characterId: 'guardian', metric: 'anchor_hits', title: 'Stand Firm', desc: 'Soak 8 hits while Ground Anchor/Brace is active', target: 8, xpReward: 110, unlockLevel: 1 },
  { id: 'g_wins', characterId: 'guardian', metric: 'wins', title: 'Unshakable', desc: 'Win 3 duels as Gabriel', target: 3, xpReward: 140, unlockLevel: 1 },
  { id: 'g_clashes', characterId: 'guardian', metric: 'clashes_won', title: 'Fortress Impact', desc: 'Win 12 projectile clashes using armored spells', target: 12, xpReward: 130, unlockLevel: 2 },
  { id: 'g_citadel', characterId: 'guardian', metric: 'flawless_wins', title: 'Citadel Keeper', desc: 'Win a duel taking under 90 damage (or 5 blocks in a win)', target: 2, xpReward: 180, cosmeticReward: 'guardian_sig_banner', unlockLevel: 4 },

  // Maya (Assassin)
  { id: 'a_evades', characterId: 'assassin', metric: 'evades', title: 'Ghost Footwork', desc: 'Evade 15 incoming spells via Dash or Jump', target: 15, xpReward: 90, cosmeticReward: 'smoke_scarf', unlockLevel: 1 },
  { id: 'a_decoys', characterId: 'assassin', metric: 'decoys_used', title: 'Double Vision', desc: 'Deploy 5 Afterimage or Mirage decoys', target: 5, xpReward: 110, unlockLevel: 1 },
  { id: 'a_wins', characterId: 'assassin', metric: 'wins', title: 'Silent Blade', desc: 'Win 3 duels as Maya', target: 3, xpReward: 140, unlockLevel: 1 },
  { id: 'a_abilities', characterId: 'assassin', metric: 'abilities_used', title: 'Relentless Flurry', desc: 'Activate 18 special skills or ultimates as Maya', target: 18, xpReward: 130, unlockLevel: 2 },
  { id: 'a_unscathed', characterId: 'assassin', metric: 'flawless_wins', title: 'Shadow Unscathed', desc: 'Win 2 duels while taking under 90 total damage', target: 2, xpReward: 180, cosmeticReward: 'assassin_sig_after', unlockLevel: 4 },

  // Alon (Elementalist)
  { id: 'e_hits', characterId: 'elementalist', metric: 'elemental_hits', title: 'Elemental Adept', desc: 'Land 15 elemental skill hits', target: 15, xpReward: 90, cosmeticReward: 'ember_dots', unlockLevel: 1 },
  { id: 'e_chains', characterId: 'elementalist', metric: 'chain_hits', title: 'Chain Reaction', desc: 'Trigger 6 lightning chains or frost ticks', target: 6, xpReward: 110, unlockLevel: 1 },
  { id: 'e_wins', characterId: 'elementalist', metric: 'wins', title: 'Storm Bringer', desc: 'Win 3 duels as Alon', target: 3, xpReward: 140, unlockLevel: 1 },
  { id: 'e_damage', characterId: 'elementalist', metric: 'damage_dealt', title: 'Scorched Canvas', desc: 'Deal 650 total damage across duels as Alon', target: 650, xpReward: 135, unlockLevel: 2 },
  { id: 'e_ults', characterId: 'elementalist', metric: 'ultimates_used', title: 'Tri-Element Master', desc: 'Unleash 4 Elemental Storms or Tempest Rings', target: 4, xpReward: 180, cosmeticReward: 'elementalist_palm_focus', unlockLevel: 4 },

  // Isagani (Arcanist)
  { id: 'ar_clashes', characterId: 'arcanist', metric: 'clashes_won', title: 'Sigil Duelist', desc: 'Win 15 projectile clashes', target: 15, xpReward: 90, cosmeticReward: 'sigil_halo', unlockLevel: 1 },
  { id: 'ar_bends', characterId: 'arcanist', metric: 'gravity_bends', title: 'Gravity Shift', desc: 'Deflect or curve 10 projectiles with wells', target: 10, xpReward: 110, unlockLevel: 1 },
  { id: 'ar_wins', characterId: 'arcanist', metric: 'wins', title: 'Grand Archmage', desc: 'Win 3 duels as Isagani', target: 3, xpReward: 140, unlockLevel: 1 },
  { id: 'ar_high', characterId: 'arcanist', metric: 'high_ink_hits', title: 'Heavy Glyph', desc: 'Land 10 high-ink casts (25+ ink) as Isagani', target: 10, xpReward: 135, unlockLevel: 2 },
  { id: 'ar_void', characterId: 'arcanist', metric: 'ultimates_used', title: 'Void Architect', desc: 'Cast 4 Arcane Cataclysms or Void Singularities', target: 4, xpReward: 180, cosmeticReward: 'arcanist_diadem', unlockLevel: 4 },

  // === 16 REMAINING HEROES (5 TAILORED CHALLENGES EACH!) ===
  // Tala (Sharpshooter)
  { id: 'sh_range', characterId: 'sharpshooter', metric: 'long_range_hits', title: 'Long-Range Marksman', desc: 'Land 10 unobstructed hits from long range (14u+)', target: 10, xpReward: 95, cosmeticReward: 'sharpshooter_feather_cap', unlockLevel: 1 },
  { id: 'sh_marks', characterId: 'sharpshooter', metric: 'mark_hits', title: 'Marked Quarry', desc: 'Trigger 8 Ricochet Mark follow-up bonus hits', target: 8, xpReward: 110, unlockLevel: 1 },
  { id: 'sh_wins', characterId: 'sharpshooter', metric: 'wins', title: 'Deadeye Duelist', desc: 'Win 3 duels as Tala', target: 3, xpReward: 140, unlockLevel: 2 },
  { id: 'sh_clashes', characterId: 'sharpshooter', metric: 'clashes_won', title: 'Thread the Needle', desc: 'Win 12 projectile clashes with sniper bolts', target: 12, xpReward: 135, unlockLevel: 3 },
  { id: 'sh_legend', characterId: 'sharpshooter', metric: 'flawless_wins', title: 'Pinpoint Legend', desc: 'Win 2 duels taking under 90 total damage', target: 2, xpReward: 180, cosmeticReward: 'sharpshooter_reticle_sig', unlockLevel: 5 },

  // Nico (Illusionist)
  { id: 'il_decoys', characterId: 'illusionist', metric: 'decoys_used', title: 'Master of Feints', desc: 'Summon 10 decoys or mirage illusions', target: 10, xpReward: 95, cosmeticReward: 'illusionist_top_ribbon', unlockLevel: 1 },
  { id: 'il_evades', characterId: 'illusionist', metric: 'evades', title: 'Now You See Me', desc: 'Evade 12 incoming spells with swaps or dashes', target: 12, xpReward: 110, unlockLevel: 1 },
  { id: 'il_abilities', characterId: 'illusionist', metric: 'abilities_used', title: 'Curtain Call', desc: 'Cast 16 illusion skills across duels', target: 16, xpReward: 125, unlockLevel: 2 },
  { id: 'il_wins', characterId: 'illusionist', metric: 'wins', title: 'Smoke & Mirrors', desc: 'Win 3 duels as Nico', target: 3, xpReward: 145, unlockLevel: 3 },
  { id: 'il_grand', characterId: 'illusionist', metric: 'ultimates_used', title: 'Grand Deceiver', desc: 'Cast 4 Grand Masquerade or Phantom Parade ultimates', target: 4, xpReward: 180, cosmeticReward: 'illusionist_echo_halo', unlockLevel: 5 },

  // Sabel (Chronomancer)
  { id: 'ch_stasis', characterId: 'chronomancer', metric: 'stasis_catches', title: 'Time Bender', desc: 'Freeze or reverse 6 incoming projectiles with Stasis', target: 6, xpReward: 95, cosmeticReward: 'chronomancer_hour_crown', unlockLevel: 1 },
  { id: 'ch_evades', characterId: 'chronomancer', metric: 'evades', title: 'Borrowed Step', desc: 'Evade 12 incoming spells using Haste or dashes', target: 12, xpReward: 110, unlockLevel: 1 },
  { id: 'ch_clashes', characterId: 'chronomancer', metric: 'clashes_won', title: 'Split-Second Clash', desc: 'Win 12 projectile clashes to trim cooldowns', target: 12, xpReward: 130, unlockLevel: 2 },
  { id: 'ch_wins', characterId: 'chronomancer', metric: 'wins', title: 'Timeless Victor', desc: 'Win 3 duels as Sabel', target: 3, xpReward: 145, unlockLevel: 3 },
  { id: 'ch_tempo', characterId: 'chronomancer', metric: 'ultimates_used', title: 'Master of Tempo', desc: 'Activate 4 Rewind Clock or Time Dilation ultimates', target: 4, xpReward: 180, cosmeticReward: 'chronomancer_hourglass_sig', unlockLevel: 5 },

  // Ramon (Summoner)
  { id: 'su_hits', characterId: 'summoner', metric: 'construct_hits', title: 'Pack Leader', desc: 'Land 12 hits with hounds, turrets, or wisps', target: 12, xpReward: 95, cosmeticReward: 'summoner_talisman_mask', unlockLevel: 1 },
  { id: 'su_abilities', characterId: 'summoner', metric: 'abilities_used', title: 'Living Sketchbook', desc: 'Summon 16 constructs or ink swarms', target: 16, xpReward: 110, unlockLevel: 1 },
  { id: 'su_damage', characterId: 'summoner', metric: 'damage_dealt', title: 'Swarm Pressure', desc: 'Deal 600 total damage across duels as Ramon', target: 600, xpReward: 130, unlockLevel: 2 },
  { id: 'su_wins', characterId: 'summoner', metric: 'wins', title: 'Master Summoner', desc: 'Win 3 duels as Ramon', target: 3, xpReward: 145, unlockLevel: 3 },
  { id: 'su_titan', characterId: 'summoner', metric: 'ultimates_used', title: 'Titan Architect', desc: 'Deploy 4 Monolith Titans or Ink Legions', target: 4, xpReward: 180, cosmeticReward: 'summoner_orbit_wisp', unlockLevel: 5 },

  // Amihan (Windcaller)
  { id: 'wi_disrupt', characterId: 'windcaller', metric: 'wind_disrupts', title: 'Gale Deflector', desc: 'Push or swirl 10 enemy projectiles with wind', target: 10, xpReward: 95, cosmeticReward: 'windcaller_breeze_veil', unlockLevel: 1 },
  { id: 'wi_evades', characterId: 'windcaller', metric: 'evades', title: 'Tailwind Stride', desc: 'Evade 14 incoming spells via agile movement', target: 14, xpReward: 110, unlockLevel: 1 },
  { id: 'wi_aerial', characterId: 'windcaller', metric: 'aerial_hits', title: 'Sky Cutter', desc: 'Land 8 spells while airborne', target: 8, xpReward: 130, unlockLevel: 2 },
  { id: 'wi_wins', characterId: 'windcaller', metric: 'wins', title: 'Rider of the Gale', desc: 'Win 3 duels as Amihan', target: 3, xpReward: 145, unlockLevel: 3 },
  { id: 'wi_storm', characterId: 'windcaller', metric: 'ultimates_used', title: 'Eye of the Storm', desc: 'Unleash 4 Tempest or Cyclone Barrage ultimates', target: 4, xpReward: 180, cosmeticReward: 'windcaller_cyclone_sig', unlockLevel: 5 },

  // Bayani (Vanguard)
  { id: 'va_counter', characterId: 'vanguard', metric: 'counter_blocks', title: 'Counter Master', desc: 'Absorb or counter 8 projectiles with Counterforce/Parry', target: 8, xpReward: 95, cosmeticReward: 'vanguard_jaw_guard', unlockLevel: 1 },
  { id: 'va_clashes', characterId: 'vanguard', metric: 'clashes_won', title: 'Frontline Wall', desc: 'Win 12 projectile clashes', target: 12, xpReward: 110, unlockLevel: 1 },
  { id: 'va_damage', characterId: 'vanguard', metric: 'damage_dealt', title: 'Heavy Impact', desc: 'Deal 650 total damage as Bayani', target: 650, xpReward: 130, unlockLevel: 2 },
  { id: 'va_wins', characterId: 'vanguard', metric: 'wins', title: 'Champion of Ink', desc: 'Win 3 duels as Bayani', target: 3, xpReward: 145, unlockLevel: 3 },
  { id: 'va_hero', characterId: 'vanguard', metric: 'flawless_wins', title: 'Unyielding Hero', desc: 'Win 2 duels taking under 90 total damage', target: 2, xpReward: 180, cosmeticReward: 'vanguard_resolve_sig', unlockLevel: 5 },

  // Lira (Resonator)
  { id: 're_disrupt', characterId: 'resonator', metric: 'sound_disrupts', title: 'Sonic Disruptor', desc: 'Disrupt 10 incoming projectiles with sound waves', target: 10, xpReward: 95, cosmeticReward: 'resonator_note_mark', unlockLevel: 1 },
  { id: 're_abilities', characterId: 'resonator', metric: 'abilities_used', title: 'Steady Cadence', desc: 'Cast 16 harmonic skills across duels', target: 16, xpReward: 110, unlockLevel: 1 },
  { id: 're_clashes', characterId: 'resonator', metric: 'clashes_won', title: 'Resonant Echo', desc: 'Win 12 projectile clashes', target: 12, xpReward: 130, unlockLevel: 2 },
  { id: 're_wins', characterId: 'resonator', metric: 'wins', title: 'Voice of Ink', desc: 'Win 3 duels as Lira', target: 3, xpReward: 145, unlockLevel: 3 },
  { id: 're_cond', characterId: 'resonator', metric: 'ultimates_used', title: 'Grand Conductor', desc: 'Perform 4 Grand Crescendo or Symphony Burst ultimates', target: 4, xpReward: 180, cosmeticReward: 'resonator_wave_halo', unlockLevel: 5 },

  // Datu (Tactician)
  { id: 'ta_traps', characterId: 'tactician', metric: 'trap_hits', title: 'Field Commander', desc: 'Catch foes with 6 Triplines or Cross Wires', target: 6, xpReward: 95, cosmeticReward: 'tactician_monocle_tac', unlockLevel: 1 },
  { id: 'ta_abilities', characterId: 'tactician', metric: 'abilities_used', title: 'Terrain Mastery', desc: 'Deploy 16 tactical zones, lines, or markers', target: 16, xpReward: 110, unlockLevel: 1 },
  { id: 'ta_clashes', characterId: 'tactician', metric: 'clashes_won', title: 'Calculated Clash', desc: 'Win 12 projectile clashes', target: 12, xpReward: 130, unlockLevel: 2 },
  { id: 'ta_wins', characterId: 'tactician', metric: 'wins', title: 'Master Strategist', desc: 'Win 3 duels as Datu', target: 3, xpReward: 145, unlockLevel: 3 },
  { id: 'ta_check', characterId: 'tactician', metric: 'ultimates_used', title: 'Grand Strategist', desc: 'Execute 4 Checkmate or Grand Ambush ultimates', target: 4, xpReward: 180, cosmeticReward: 'tactician_grid_sig', unlockLevel: 5 },

  // Hiraya (Dreamweaver)
  { id: 'dr_aerial', characterId: 'dreamweaver', metric: 'aerial_hits', title: 'Drift Dancer', desc: 'Land 8 airborne spells while floating', target: 8, xpReward: 95, cosmeticReward: 'dreamweaver_sleep_mask', unlockLevel: 1 },
  { id: 'dr_abilities', characterId: 'dreamweaver', metric: 'abilities_used', title: 'Waking Dream', desc: 'Cast 15 dream skills across duels', target: 15, xpReward: 110, unlockLevel: 1 },
  { id: 'dr_evades', characterId: 'dreamweaver', metric: 'evades', title: 'Lucid Escape', desc: 'Evade 12 spells with jumps or dashes', target: 12, xpReward: 130, unlockLevel: 2 },
  { id: 'dr_wins', characterId: 'dreamweaver', metric: 'wins', title: 'Night Weaver', desc: 'Win 3 duels as Hiraya', target: 3, xpReward: 145, unlockLevel: 3 },
  { id: 'dr_endless', characterId: 'dreamweaver', metric: 'ultimates_used', title: 'Endless Dreamer', desc: 'Cast 4 Dreamscape or Lucid Eclipse ultimates', target: 4, xpReward: 180, cosmeticReward: 'dreamweaver_moon_sig', unlockLevel: 5 },

  // Sinag (Radiant)
  { id: 'ra_high', characterId: 'radiant', metric: 'high_ink_hits', title: 'Solar Burst', desc: 'Land 10 high-ink burst casts (25+ ink)', target: 10, xpReward: 95, cosmeticReward: 'radiant_glare_visor', unlockLevel: 1 },
  { id: 'ra_damage', characterId: 'radiant', metric: 'damage_dealt', title: 'Blinding Contrast', desc: 'Deal 650 total damage as Sinag', target: 650, xpReward: 110, unlockLevel: 1 },
  { id: 'ra_clashes', characterId: 'radiant', metric: 'clashes_won', title: 'Prism Breaker', desc: 'Win 12 projectile clashes', target: 12, xpReward: 130, unlockLevel: 2 },
  { id: 'ra_wins', characterId: 'radiant', metric: 'wins', title: 'Dawn Bringer', desc: 'Win 3 duels as Sinag', target: 3, xpReward: 145, unlockLevel: 3 },
  { id: 'ra_noon', characterId: 'radiant', metric: 'ultimates_used', title: 'Noon Sovereign', desc: 'Unleash 4 Solar Break or Solar Corona ultimates', target: 4, xpReward: 180, cosmeticReward: 'radiant_zenith_sig', unlockLevel: 5 },

  // Bituin (Astralist)
  { id: 'as_clashes', characterId: 'astralist', metric: 'clashes_won', title: 'Star Collector', desc: 'Win 12 projectile clashes as Bituin', target: 12, xpReward: 95, cosmeticReward: 'astralist_const_mask', unlockLevel: 1 },
  { id: 'as_abilities', characterId: 'astralist', metric: 'abilities_used', title: 'Night Sky Cartographer', desc: 'Cast 15 astral skills across duels', target: 15, xpReward: 110, unlockLevel: 1 },
  { id: 'as_blocks', characterId: 'astralist', metric: 'blocks', title: 'Orbital Guard', desc: 'Intercept 6 incoming spells with Orbiting Stars', target: 6, xpReward: 130, unlockLevel: 2 },
  { id: 'as_wins', characterId: 'astralist', metric: 'wins', title: 'Astral Navigator', desc: 'Win 3 duels as Bituin', target: 3, xpReward: 145, unlockLevel: 3 },
  { id: 'as_celest', characterId: 'astralist', metric: 'ultimates_used', title: 'Celestial Architect', desc: 'Cast 4 Celestial Formation or Supernova Grid ultimates', target: 4, xpReward: 180, cosmeticReward: 'astralist_grid_stars', unlockLevel: 5 },

  // Kislap (Trickster)
  { id: 'tr_bounce', characterId: 'trickster', metric: 'bounces_hit', title: 'Ricochet Ace', desc: 'Land 6 bounced bomb shots or wall banks', target: 6, xpReward: 95, cosmeticReward: 'trickster_grin_mask', unlockLevel: 1 },
  { id: 'tr_traps', characterId: 'trickster', metric: 'trap_hits', title: 'Gotcha!', desc: 'Catch foes in 6 Twin Snap traps or Swap Mark dodges', target: 6, xpReward: 110, unlockLevel: 1 },
  { id: 'tr_evades', characterId: 'trickster', metric: 'evades', title: 'Slippery Spark', desc: 'Evade 12 incoming spells with nimble dashes', target: 12, xpReward: 130, unlockLevel: 2 },
  { id: 'tr_wins', characterId: 'trickster', metric: 'wins', title: 'Master Prankster', desc: 'Win 3 duels as Kislap', target: 3, xpReward: 145, unlockLevel: 3 },
  { id: 'tr_wild', characterId: 'trickster', metric: 'ultimates_used', title: 'Wildcard Legend', desc: 'Cast 4 Chaos Circuit or Jackpot Chaos ultimates', target: 4, xpReward: 180, cosmeticReward: 'trickster_wild_sig', unlockLevel: 5 },

  // Diwa (Spiritcaller)
  { id: 'sp_blocks', characterId: 'spiritcaller', metric: 'spirit_blocks', title: 'Spirit Shield', desc: 'Intercept 8 attacks with guardian spirits or passive', target: 8, xpReward: 95, cosmeticReward: 'spiritcaller_ancestral_mask', unlockLevel: 1 },
  { id: 'sp_links', characterId: 'spiritcaller', metric: 'spirit_links', title: 'Echoed Bond', desc: 'Trigger 6 Spirit Link repeat attacks', target: 6, xpReward: 110, unlockLevel: 1 },
  { id: 'sp_abilities', characterId: 'spiritcaller', metric: 'abilities_used', title: 'Channel the Ancestors', desc: 'Summon 16 spirits or links across duels', target: 16, xpReward: 130, unlockLevel: 2 },
  { id: 'sp_wins', characterId: 'spiritcaller', metric: 'wins', title: 'Spirit Guide', desc: 'Win 3 duels as Diwa', target: 3, xpReward: 145, unlockLevel: 3 },
  { id: 'sp_bond', characterId: 'spiritcaller', metric: 'ultimates_used', title: 'Ancestral Bond', desc: 'Summon 4 Ancestral Gatherings or Choirs', target: 4, xpReward: 180, cosmeticReward: 'spiritcaller_ally_wisp', unlockLevel: 5 },

  // Agos (Tideweaver)
  { id: 'ti_waves', characterId: 'tideweaver', metric: 'wave_hits', title: 'Flow Rider', desc: 'Land 10 curved Water Arcs or wave pushes', target: 10, xpReward: 95, cosmeticReward: 'tideweaver_foam_mask', unlockLevel: 1 },
  { id: 'ti_bends', characterId: 'tideweaver', metric: 'gravity_bends', title: 'Undertow Pull', desc: 'Pull or disrupt 8 projectiles with Undertow/Whirlpool', target: 8, xpReward: 110, unlockLevel: 1 },
  { id: 'ti_blocks', characterId: 'tideweaver', metric: 'blocks', title: 'Surge Breaker', desc: 'Weaken or block 8 shots using Surge Wall/Tidal Barrier', target: 8, xpReward: 130, unlockLevel: 2 },
  { id: 'ti_wins', characterId: 'tideweaver', metric: 'wins', title: 'Master of Currents', desc: 'Win 3 duels as Agos', target: 3, xpReward: 145, unlockLevel: 3 },
  { id: 'ti_sov', characterId: 'tideweaver', metric: 'ultimates_used', title: 'Tidal Sovereign', desc: 'Cast 4 Tidal Collapse or Abyssal Surge ultimates', target: 4, xpReward: 180, cosmeticReward: 'tideweaver_tide_sig', unlockLevel: 5 },

  // Lakan (Artificer)
  { id: 'af_traps', characterId: 'artificer', metric: 'trap_hits', title: 'Master Tinkerer', desc: 'Trigger 6 Ink Mine or Cluster Mine blasts', target: 6, xpReward: 95, cosmeticReward: 'artificer_cog_crown', unlockLevel: 1 },
  { id: 'af_constructs', characterId: 'artificer', metric: 'construct_hits', title: 'Clockwork Pressure', desc: 'Land 12 hits with repeaters or war machines', target: 12, xpReward: 110, unlockLevel: 1 },
  { id: 'af_blocks', characterId: 'artificer', metric: 'blocks', title: 'Node Defense', desc: 'Block 8 incoming shots with barrier nodes', target: 8, xpReward: 130, unlockLevel: 2 },
  { id: 'af_wins', characterId: 'artificer', metric: 'wins', title: 'Chief Engineer', desc: 'Win 3 duels as Lakan', target: 3, xpReward: 145, unlockLevel: 3 },
  { id: 'af_machine', characterId: 'artificer', metric: 'ultimates_used', title: 'War Machine', desc: 'Deploy 4 War Machines or Siege Factories', target: 4, xpReward: 180, cosmeticReward: 'artificer_blueprint_sig', unlockLevel: 5 },

  // Talaia (Alchemist)
  { id: 'al_react', characterId: 'alchemist', metric: 'alchemy_reactions', title: 'Reactive Chemist', desc: 'Trigger 8 Reactive Ink or alchemical zone reactions', target: 8, xpReward: 95, cosmeticReward: 'alchemist_reagent_mask', unlockLevel: 1 },
  { id: 'al_damage', characterId: 'alchemist', metric: 'damage_dealt', title: 'Corrosive Formula', desc: 'Deal 600 total damage across duels as Talaia', target: 600, xpReward: 110, unlockLevel: 1 },
  { id: 'al_abilities', characterId: 'alchemist', metric: 'abilities_used', title: 'Volatile Lab', desc: 'Brew 16 alchemical spells across duels', target: 16, xpReward: 130, unlockLevel: 2 },
  { id: 'al_wins', characterId: 'alchemist', metric: 'wins', title: 'Grand Alchemist', desc: 'Win 3 duels as Talaia', target: 3, xpReward: 145, unlockLevel: 3 },
  { id: 'al_opus', characterId: 'alchemist', metric: 'ultimates_used', title: 'Grand Reactionist', desc: 'Detonate 4 Grand Reactions or Philosopher Blasts', target: 4, xpReward: 180, cosmeticReward: 'alchemist_formula_sig', unlockLevel: 5 },
];
