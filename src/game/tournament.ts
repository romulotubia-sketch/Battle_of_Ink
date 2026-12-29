import { ArenaId, ARENA_IDS, buildArenaRotation } from './arenas';
import { CHARACTERS, CHARACTER_IDS } from './characters';
import { CharacterId, Difficulty } from './types';

export type TournamentRound = 'quarterfinal' | 'semifinal' | 'final';

export interface TournamentCompetitor {
  id: string;
  heroId: CharacterId;
  seed: number; // 1 = strongest AI/seed, 8 = lowest
  rating: number; // Power rating shown on bracket
  isPlayer: boolean;
  eliminated: boolean;
}

export interface TournamentMatch {
  id: string;
  round: TournamentRound;
  slotIndex: number; // QF: 0..3, SF: 0..1, F: 0
  arenaId: ArenaId;
  difficulty: Difficulty;
  competitorA: string | null; // competitor.id
  competitorB: string | null; // competitor.id
  winnerId: string | null;
  scoreLabel?: string; // e.g., "KO · 42s" or "AI SIM"
  completed: boolean;
}

export interface TournamentRewardItem {
  id: string;
  name: string;
  kind: 'currency' | 'xp' | 'cosmetic' | 'title';
  desc: string;
  unlockRequirement: string;
  cosmeticId?: string;
  titleText?: string;
}

export const TOURNAMENT_REWARD_CATALOG: TournamentRewardItem[] = [
  {
    id: 'reward_participation',
    name: 'Ink Seals (Participation)',
    kind: 'currency',
    desc: '+40 Ink Seals earned on your first tournament bout.',
    unlockRequirement: 'Complete 1 tournament match',
  },
  {
    id: 'reward_qf',
    name: 'Quarterfinal Victor',
    kind: 'xp',
    desc: '+60 Ink Seals & +65 Mastery XP for your hero.',
    unlockRequirement: 'Win Quarterfinal',
  },
  {
    id: 'reward_sf_laurel',
    name: 'Ink Laurel',
    kind: 'cosmetic',
    desc: 'Tournament-exclusive woven monochrome laurel halo.',
    unlockRequirement: 'Win Semifinal',
    cosmeticId: 'tournament_laurel',
  },
  {
    id: 'reward_champ_crown',
    name: "Champion's Crown",
    kind: 'cosmetic',
    desc: 'Tournament Champion exclusive bold 3-peak ink crown.',
    unlockRequirement: 'Win Final',
    cosmeticId: 'tournament_crown',
  },
  {
    id: 'reward_champ_title',
    name: 'Title: Ink Champion',
    kind: 'title',
    desc: 'Prestigious championship title displayed on your profile.',
    unlockRequirement: 'Win Final',
    titleText: 'Ink Champion',
  },
  {
    id: 'reward_banner_grand',
    name: "Victor's Ribbon",
    kind: 'cosmetic',
    desc: 'Exclusive flowing champion ribbon unlocked after 2 tournament titles.',
    unlockRequirement: 'Win 2 Tournaments',
    cosmeticId: 'tournament_banner',
  },
];

export interface TournamentRun {
  id: string;
  createdAt: number;
  playerHero: CharacterId;
  selectedArena: ArenaId;
  randomArenaRotation: boolean;
  roundArenas: Record<TournamentRound, ArenaId>;
  competitors: TournamentCompetitor[];
  matches: TournamentMatch[];
  currentRound: TournamentRound;
  status: 'active' | 'eliminated' | 'champion';
  isReplay: boolean;
  rewardsClaimedTiers: Array<'participation' | 'quarterfinal' | 'semifinal' | 'champion'>;
  lastRewardNotes: string[];
}

export interface TournamentProfile {
  currency: number;
  titles: string[];
  equippedTitle: string | null;
  unlockedCosmetics: string[];
  tournamentsPlayed: number;
  tournamentsWon: number;
  bestStage: 'none' | 'quarterfinal' | 'semifinal' | 'final' | 'champion';
  rewardedTournamentIds: string[];
}

export interface TournamentSaveData {
  version: 1;
  profile: TournamentProfile;
  currentRun: TournamentRun | null;
  history: Array<{
    id: string;
    playerHero: CharacterId;
    status: 'eliminated' | 'champion';
    reachedRound: TournamentRound;
    date: number;
    arenaId: ArenaId;
  }>;
}

export interface TournamentRewardGrant {
  currencyGained: number;
  masteryXpGained: number;
  unlockedCosmetics: string[];
  unlockedTitles: string[];
  notes: string[];
  isReplayBlocked: boolean;
}

const TOURNAMENT_STORAGE_KEY = 'inkbound_tournament_v1';
let memoryTournamentFallback: TournamentSaveData | null = null;

export function createDefaultTournamentSave(): TournamentSaveData {
  return {
    version: 1,
    profile: {
      currency: 0,
      titles: [],
      equippedTitle: null,
      unlockedCosmetics: [],
      tournamentsPlayed: 0,
      tournamentsWon: 0,
      bestStage: 'none',
      rewardedTournamentIds: [],
    },
    currentRun: null,
    history: [],
  };
}

function sanitizeSave(raw: unknown): TournamentSaveData {
  const def = createDefaultTournamentSave();
  if (!raw || typeof raw !== 'object') return def;
  const r = raw as Partial<TournamentSaveData>;
  if (r.version !== 1 || !r.profile) return def;
  return {
    version: 1,
    profile: {
      currency: Number.isFinite(r.profile.currency) ? Math.max(0, Math.floor(r.profile.currency)) : 0,
      titles: Array.isArray(r.profile.titles) ? Array.from(new Set(r.profile.titles.filter((t): t is string => typeof t === 'string'))) : [],
      equippedTitle: typeof r.profile.equippedTitle === 'string' ? r.profile.equippedTitle : null,
      unlockedCosmetics: Array.isArray(r.profile.unlockedCosmetics)
        ? Array.from(new Set(r.profile.unlockedCosmetics.filter((c): c is string => typeof c === 'string')))
        : [],
      tournamentsPlayed: Number.isFinite(r.profile.tournamentsPlayed) ? Math.max(0, Math.floor(r.profile.tournamentsPlayed)) : 0,
      tournamentsWon: Number.isFinite(r.profile.tournamentsWon) ? Math.max(0, Math.floor(r.profile.tournamentsWon)) : 0,
      bestStage: r.profile.bestStage ?? 'none',
      rewardedTournamentIds: Array.isArray(r.profile.rewardedTournamentIds)
        ? Array.from(new Set(r.profile.rewardedTournamentIds.filter((i): i is string => typeof i === 'string')))
        : [],
    },
    currentRun: r.currentRun && typeof r.currentRun === 'object' ? r.currentRun : null,
    history: Array.isArray(r.history) ? r.history.slice(0, 12) : [],
  };
}

export function loadTournamentSave(): TournamentSaveData {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return memoryTournamentFallback ? JSON.parse(JSON.stringify(memoryTournamentFallback)) : createDefaultTournamentSave();
    }
    const raw = window.localStorage.getItem(TOURNAMENT_STORAGE_KEY);
    if (!raw) return createDefaultTournamentSave();
    return sanitizeSave(JSON.parse(raw));
  } catch {
    return createDefaultTournamentSave();
  }
}

export function saveTournamentSave(data: TournamentSaveData): void {
  memoryTournamentFallback = JSON.parse(JSON.stringify(data));
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(TOURNAMENT_STORAGE_KEY, JSON.stringify(data));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function getRoundDifficulty(round: TournamentRound): Difficulty {
  if (round === 'quarterfinal') return 'easy';
  if (round === 'semifinal') return 'normal';
  return 'hard';
}

export function getRoundLabel(round: TournamentRound): string {
  if (round === 'quarterfinal') return 'Quarterfinals';
  if (round === 'semifinal') return 'Semifinals';
  return 'Final';
}

function getHeroBaseRating(cid: CharacterId): number {
  const ch = CHARACTERS[cid];
  const score =
    ch.clashPowerMultiplier * 28 +
    ch.projectileSpeedMultiplier * 16 +
    ch.moveSpeed * 3.8 +
    (2.5 - ch.inkRegenDelay) * 8 +
    (1.2 - ch.skillInkMultiplier) * 18;
  return Math.round(72 + Math.max(0, Math.min(26, score - 68)));
}

function pickRandomAiWinner(
  a: TournamentCompetitor,
  b: TournamentCompetitor,
  strongestId: string
): TournamentCompetitor {
  // Guarantee the strongest AI competitor always reaches the Final from the opposite side
  if (a.id === strongestId) return a;
  if (b.id === strongestId) return b;
  const biasA = a.rating + Math.random() * 14;
  const biasB = b.rating + Math.random() * 14;
  return biasA >= biasB ? a : b;
}

export function createNewTournamentRun(
  playerHero: CharacterId,
  selectedArena: ArenaId,
  randomArenaRotation: boolean
): TournamentRun {
  const safeArena: ArenaId = ARENA_IDS.includes(selectedArena) ? selectedArena : 'courtyard';
  const rotation = randomArenaRotation ? buildArenaRotation(3) : [safeArena, safeArena, safeArena];
  const roundArenas: Record<TournamentRound, ArenaId> = {
    quarterfinal: rotation[0],
    semifinal: rotation[1],
    final: rotation[2],
  };

  // Pick 7 unique AI heroes excluding the player's hero
  const pool = CHARACTER_IDS.filter((id) => id !== playerHero);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const pickedAi = pool.slice(0, 7);

  // Rank AI competitors so the strongest AI sits at Seed #1 on the opposite bracket half
  const aiCompetitors: TournamentCompetitor[] = pickedAi
    .map((heroId, idx) => ({
      id: `ai_${idx}_${heroId}`,
      heroId,
      seed: 0,
      rating: getHeroBaseRating(heroId) + Math.floor(Math.random() * 6),
      isPlayer: false,
      eliminated: false,
    }))
    .sort((a, b) => b.rating - a.rating);

  // Ensure clear rating gap so Seed #1 is unmistakably the strongest AI competitor
  aiCompetitors[0].rating = Math.max(aiCompetitors[0].rating, (aiCompetitors[1]?.rating ?? 85) + 4);
  const aiSeeds = [1, 2, 3, 4, 5, 6, 7];
  aiCompetitors.forEach((c, i) => {
    c.seed = aiSeeds[i] + 1; // temporarily 2..8; then set top AI to seed 1
  });
  aiCompetitors[0].seed = 1;
  // Re-label remaining AI seeds 2..7 while player gets a balanced mid seed slot
  const strongestAi = aiCompetitors[0];
  const playerComp: TournamentCompetitor = {
    id: 'player',
    heroId: playerHero,
    seed: 5,
    rating: getHeroBaseRating(playerHero),
    isPlayer: true,
    eliminated: false,
  };

  // Bracket layout:
  // Top Half (Left):
  //   QF0: player vs weakest AI (easy)
  //   QF1: AI_A vs AI_B
  // Bottom Half (Right - opposite side):
  //   QF2: strongestAi (#1) vs AI_C  --> strongestAi guaranteed to reach Final!
  //   QF3: AI_D vs AI_E
  const restAi = aiCompetitors.slice(1); // 6 remaining AI competitors (sorted descending)
  const qfOpp = restAi[restAi.length - 1]; // weakest AI faces player in QF0
  const others = restAi.slice(0, restAi.length - 1); // 5 remaining

  // Assign clean bracket seeds 1..8
  strongestAi.seed = 1;
  others[0].seed = 2;
  others[1].seed = 3;
  others[2].seed = 4;
  playerComp.seed = 5;
  others[3].seed = 6;
  others[4].seed = 7;
  qfOpp.seed = 8;

  const competitors: TournamentCompetitor[] = [
    playerComp,
    qfOpp,
    others[2],
    others[3],
    strongestAi,
    others[4],
    others[0],
    others[1],
  ];

  const matches: TournamentMatch[] = [
    {
      id: 'qf_0',
      round: 'quarterfinal',
      slotIndex: 0,
      arenaId: roundArenas.quarterfinal,
      difficulty: 'easy',
      competitorA: playerComp.id,
      competitorB: qfOpp.id,
      winnerId: null,
      completed: false,
    },
    {
      id: 'qf_1',
      round: 'quarterfinal',
      slotIndex: 1,
      arenaId: roundArenas.quarterfinal,
      difficulty: 'easy',
      competitorA: others[2].id,
      competitorB: others[3].id,
      winnerId: null,
      completed: false,
    },
    {
      id: 'qf_2',
      round: 'quarterfinal',
      slotIndex: 2,
      arenaId: roundArenas.quarterfinal,
      difficulty: 'easy',
      competitorA: strongestAi.id,
      competitorB: others[4].id,
      winnerId: null,
      completed: false,
    },
    {
      id: 'qf_3',
      round: 'quarterfinal',
      slotIndex: 3,
      arenaId: roundArenas.quarterfinal,
      difficulty: 'easy',
      competitorA: others[0].id,
      competitorB: others[1].id,
      winnerId: null,
      completed: false,
    },
    {
      id: 'sf_0',
      round: 'semifinal',
      slotIndex: 0,
      arenaId: roundArenas.semifinal,
      difficulty: 'normal',
      competitorA: null,
      competitorB: null,
      winnerId: null,
      completed: false,
    },
    {
      id: 'sf_1',
      round: 'semifinal',
      slotIndex: 1,
      arenaId: roundArenas.semifinal,
      difficulty: 'normal',
      competitorA: null,
      competitorB: null,
      winnerId: null,
      completed: false,
    },
    {
      id: 'f_0',
      round: 'final',
      slotIndex: 0,
      arenaId: roundArenas.final,
      difficulty: 'hard',
      competitorA: null,
      competitorB: null,
      winnerId: null,
      completed: false,
    },
  ];

  return {
    id: `trn_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    createdAt: Date.now(),
    playerHero,
    selectedArena: safeArena,
    randomArenaRotation,
    roundArenas,
    competitors,
    matches,
    currentRound: 'quarterfinal',
    status: 'active',
    isReplay: false,
    rewardsClaimedTiers: [],
    lastRewardNotes: [],
  };
}

/**
 * Creates a fresh replay run of the exact same bracket & competitors.
 * Marks isReplay = true so completed tournament rewards cannot be farmed repeatedly.
 */
export function createReplayRun(previous: TournamentRun): TournamentRun {
  const competitors = previous.competitors.map((c) => ({ ...c, eliminated: false }));
  const matches: TournamentMatch[] = previous.matches.map((m) => ({
    ...m,
    competitorA: m.round === 'quarterfinal' ? m.competitorA : null,
    competitorB: m.round === 'quarterfinal' ? m.competitorB : null,
    winnerId: null,
    scoreLabel: undefined,
    completed: false,
  }));
  return {
    ...previous,
    competitors,
    matches,
    currentRound: 'quarterfinal',
    status: 'active',
    isReplay: true,
    rewardsClaimedTiers: ['participation', 'quarterfinal', 'semifinal', 'champion'],
    lastRewardNotes: ['Replay mode: tournament rewards already claimed for this bracket.'],
  };
}

export function getCompetitorById(
  run: TournamentRun,
  id: string | null
): TournamentCompetitor | null {
  if (!id) return null;
  return run.competitors.find((c) => c.id === id) ?? null;
}

export function getPlayerCurrentMatch(run: TournamentRun): TournamentMatch | null {
  if (run.status !== 'active') return null;
  return (
    run.matches.find(
      (m) =>
        m.round === run.currentRound &&
        !m.completed &&
        (m.competitorA === 'player' || m.competitorB === 'player')
    ) ?? null
  );
}

export function getPlayerOpponent(run: TournamentRun): TournamentCompetitor | null {
  const match = getPlayerCurrentMatch(run);
  if (!match) return null;
  const oppId = match.competitorA === 'player' ? match.competitorB : match.competitorA;
  return getCompetitorById(run, oppId);
}

function getStrongestAiId(run: TournamentRun): string {
  const ais = run.competitors.filter((c) => !c.isPlayer);
  ais.sort((a, b) => a.seed - b.seed);
  return ais[0]?.id ?? '';
}

function advanceWinnerIntoNextRound(run: TournamentRun, match: TournamentMatch, winnerId: string): void {
  if (match.round === 'quarterfinal') {
    const sfIndex = Math.floor(match.slotIndex / 2);
    const sf = run.matches.find((m) => m.round === 'semifinal' && m.slotIndex === sfIndex);
    if (sf) {
      if (match.slotIndex % 2 === 0) sf.competitorA = winnerId;
      else sf.competitorB = winnerId;
    }
  } else if (match.round === 'semifinal') {
    const fin = run.matches.find((m) => m.round === 'final' && m.slotIndex === 0);
    if (fin) {
      if (match.slotIndex === 0) fin.competitorA = winnerId;
      else fin.competitorB = winnerId;
    }
  }
}

function simulateAiMatchesForRound(run: TournamentRun, round: TournamentRound): void {
  const strongestId = getStrongestAiId(run);
  for (const m of run.matches) {
    if (m.round !== round || m.completed) continue;
    if (m.competitorA === 'player' || m.competitorB === 'player') continue;
    if (!m.competitorA || !m.competitorB) continue;
    const compA = getCompetitorById(run, m.competitorA);
    const compB = getCompetitorById(run, m.competitorB);
    if (!compA || !compB) continue;
    const winner = pickRandomAiWinner(compA, compB, strongestId);
    const loser = winner.id === compA.id ? compB : compA;
    loser.eliminated = true;
    m.winnerId = winner.id;
    m.completed = true;
    m.scoreLabel = `${Math.floor(28 + Math.random() * 24)}s`;
    advanceWinnerIntoNextRound(run, m, winner.id);
  }
}

const STAGE_ORDER: Record<TournamentProfile['bestStage'], number> = {
  none: 0,
  quarterfinal: 1,
  semifinal: 2,
  final: 3,
  champion: 4,
};

export function resolvePlayerTournamentMatch(
  save: TournamentSaveData,
  won: boolean,
  durationSec: number
): { updatedSave: TournamentSaveData; rewardGrant: TournamentRewardGrant } {
  const next: TournamentSaveData = JSON.parse(JSON.stringify(save));
  const grant: TournamentRewardGrant = {
    currencyGained: 0,
    masteryXpGained: 0,
    unlockedCosmetics: [],
    unlockedTitles: [],
    notes: [],
    isReplayBlocked: false,
  };

  const run = next.currentRun;
  if (!run || run.status !== 'active') return { updatedSave: next, rewardGrant: grant };

  const match = getPlayerCurrentMatch(run);
  if (!match) return { updatedSave: next, rewardGrant: grant };

  const oppId = match.competitorA === 'player' ? match.competitorB : match.competitorA;
  const winnerId = won ? 'player' : oppId;
  const loserId = won ? oppId : 'player';
  if (!winnerId || !loserId) return { updatedSave: next, rewardGrant: grant };

  match.winnerId = winnerId;
  match.completed = true;
  match.scoreLabel = `${won ? 'WIN' : 'KO'} · ${Math.max(1, Math.floor(durationSec))}s`;

  const loser = getCompetitorById(run, loserId);
  if (loser) loser.eliminated = true;

  advanceWinnerIntoNextRound(run, match, winnerId);
  simulateAiMatchesForRound(run, match.round);

  const alreadyRewarded =
    run.isReplay || next.profile.rewardedTournamentIds.includes(run.id);

  if (alreadyRewarded) {
    grant.isReplayBlocked = true;
    grant.notes.push('Replay bracket — no duplicate rewards granted.');
  } else {
    // Participation reward (once per tournament run)
    if (!run.rewardsClaimedTiers.includes('participation')) {
      run.rewardsClaimedTiers.push('participation');
      next.profile.currency += 40;
      grant.currencyGained += 40;
      grant.notes.push('+40 Ink Seals (Participation)');
    }

    if (won) {
      if (match.round === 'quarterfinal' && !run.rewardsClaimedTiers.includes('quarterfinal')) {
        run.rewardsClaimedTiers.push('quarterfinal');
        next.profile.currency += 60;
        grant.currencyGained += 60;
        grant.masteryXpGained += 65;
        grant.notes.push('+60 Ink Seals & +65 Mastery XP (Quarterfinal Win)');
      } else if (match.round === 'semifinal' && !run.rewardsClaimedTiers.includes('semifinal')) {
        run.rewardsClaimedTiers.push('semifinal');
        next.profile.currency += 110;
        grant.currencyGained += 110;
        grant.masteryXpGained += 110;
        grant.notes.push('+110 Ink Seals & +110 Mastery XP (Semifinal Win)');
        if (!next.profile.unlockedCosmetics.includes('tournament_laurel')) {
          next.profile.unlockedCosmetics.push('tournament_laurel');
          grant.unlockedCosmetics.push('tournament_laurel');
          grant.notes.push('Unlocked Exclusive Cosmetic: Ink Laurel');
        }
      } else if (match.round === 'final' && !run.rewardsClaimedTiers.includes('champion')) {
        run.rewardsClaimedTiers.push('champion');
        next.profile.currency += 220;
        grant.currencyGained += 220;
        grant.masteryXpGained += 200;
        grant.notes.push('+220 Ink Seals & +200 Mastery XP (Champion!)');
        if (!next.profile.titles.includes('Ink Champion')) {
          next.profile.titles.push('Ink Champion');
          grant.unlockedTitles.push('Ink Champion');
          if (!next.profile.equippedTitle) next.profile.equippedTitle = 'Ink Champion';
          grant.notes.push('Unlocked Title: Ink Champion');
        }
        if (!next.profile.unlockedCosmetics.includes('tournament_crown')) {
          next.profile.unlockedCosmetics.push('tournament_crown');
          grant.unlockedCosmetics.push('tournament_crown');
          grant.notes.push("Unlocked Exclusive Cosmetic: Champion's Crown");
        }
      }
    }
  }

  run.lastRewardNotes = grant.notes;

  // Update best stage
  if (won) {
    const newStage: TournamentProfile['bestStage'] =
      match.round === 'quarterfinal'
        ? 'semifinal'
        : match.round === 'semifinal'
        ? 'final'
        : 'champion';
    if (STAGE_ORDER[newStage] > STAGE_ORDER[next.profile.bestStage]) {
      next.profile.bestStage = newStage;
    }

    if (match.round === 'quarterfinal') {
      run.currentRound = 'semifinal';
    } else if (match.round === 'semifinal') {
      run.currentRound = 'final';
    } else {
      run.status = 'champion';
      if (!run.isReplay && !next.profile.rewardedTournamentIds.includes(run.id)) {
        next.profile.rewardedTournamentIds.push(run.id);
        next.profile.tournamentsPlayed += 1;
        next.profile.tournamentsWon += 1;
        if (
          next.profile.tournamentsWon >= 2 &&
          !next.profile.unlockedCosmetics.includes('tournament_banner')
        ) {
          next.profile.unlockedCosmetics.push('tournament_banner');
          grant.unlockedCosmetics.push('tournament_banner');
          grant.notes.push("Unlocked Exclusive Cosmetic: Victor's Ribbon");
          if (!next.profile.titles.includes('Grand Duelist')) {
            next.profile.titles.push('Grand Duelist');
            grant.unlockedTitles.push('Grand Duelist');
            grant.notes.push('Unlocked Title: Grand Duelist');
          }
        }
        next.history.unshift({
          id: run.id,
          playerHero: run.playerHero,
          status: 'champion',
          reachedRound: 'final',
          date: Date.now(),
          arenaId: run.selectedArena,
        });
        next.history = next.history.slice(0, 12);
      }
    }
  } else {
    // Eliminated — simulate remaining matches to fill out the completed bracket cleanly
    if (match.round === 'quarterfinal') {
      simulateAiMatchesForRound(run, 'semifinal');
      simulateAiMatchesForRound(run, 'final');
    } else if (match.round === 'semifinal') {
      simulateAiMatchesForRound(run, 'final');
    }
    run.status = 'eliminated';
    if (!run.isReplay && !next.profile.rewardedTournamentIds.includes(run.id)) {
      next.profile.rewardedTournamentIds.push(run.id);
      next.profile.tournamentsPlayed += 1;
      if (STAGE_ORDER[match.round] > STAGE_ORDER[next.profile.bestStage]) {
        next.profile.bestStage = match.round;
      }
      next.history.unshift({
        id: run.id,
        playerHero: run.playerHero,
        status: 'eliminated',
        reachedRound: match.round,
        date: Date.now(),
        arenaId: run.selectedArena,
      });
      next.history = next.history.slice(0, 12);
    }
  }

  saveTournamentSave(next);
  return { updatedSave: next, rewardGrant: grant };
}

export function equipTournamentTitle(save: TournamentSaveData, title: string | null): TournamentSaveData {
  const next: TournamentSaveData = JSON.parse(JSON.stringify(save));
  if (title === null || next.profile.titles.includes(title)) {
    next.profile.equippedTitle = title;
  }
  saveTournamentSave(next);
  return next;
}
