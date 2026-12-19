// Provisional values
export const CONFIG = {
    qiBaseRate: 1.0,            // Qi per second, before multipliers
    stageCostStep: 0.25,        // +25% of base per subdivision step
    realmCostMultiplier: 8,     // x8 between major realms
    offlineCapHours: 8,
    foundationK: 2,             // bigger = tempering needs more excess Qi
    realmRateMultiplier: 3,     // base Qi/s multiplier per major realm
    foundationRateScale: 0.25,  // breakthrough reward -> permanent rate bonus
    spiritMax: 100,
    spiritRegenPerSecond: 1 / 300,  // +1 per 5 minutes while not waiting
    spiritDrainFloor: 10,       // drain never pushes Spirit below this
    spiritBlockSeconds: 1800,   // base drain: 1 Spirit per 30 minutes
    spiritFlatBlocks: 4,        // first 2 hours drain at the base rate
    spiritRampPerBlock: 0.5,    // after that, +0.5 Spirit per extra block
    secondaryMasteryFactor: 0.5,    // extra root elements start at this share of mastery
    nonInnateLearnFactor: 0.5,  // learning speed for techniques outside your root's elements
    masteryMax: 100,
    techniqueMaxRank: 5,
    techniqueRankBonusFactor: 0.25,
    realmPowerBase: 100,
    realmPowerMultiplier: 8,        // Realm Power x8 per major realm
    stagePowerStep: 0.1,            // +10% Realm Power per stage inside a realm
    externalTechniqueSlots: 3,
    masterySynergyThreshold: 20,    // Bonus starts above this mastery
    masterySynergyPerPoint: 0.0025, // +0.25% technique power per mastery point
    masterySynergyCap: 0.2,         // capped at +20%
    battleHpFactor: 10,             // HP = Power x 10
    battleAttackFactor: 1,          // Attack = Power x 1
    battleDefenceFactor: 0.3,       // Defence = Power x 0.3
    battleVarianceMin: 0.9,         // GDD 8.3: small random factor
    battleVarianceMax: 1.1,
    elementAdvantage: 1.25,
    elementDisadvantage: 0.8,
    battleTurnLimit: 100,           // total turns (both sides) before a stalemate
    raidAssumedBonus: 0.2,          // generated enemies assume this much arts/gear bonus
    raidRewardRealmMultiplier: 2,
    exploreCooldownSeconds: 60,
    npcEncounterChance: 0.1,        // chance an exploration turns into a boss-NPC meeting
    epiphanyMinutes: 10,            // an epiphany grants this many minutes of Qi
    sectTaskRefreshHours: 24,
    sectBossTaskChance: 0.15,       // chance a refresh adds a special boss task
    sectInviteChance: 0.06,         // exploring: a sect member invites you
    sectDiscoveryChance: 0.03,      // exploring: you simply find a sect
    mapDropChance: 0.04,            // a won ambush drops a region map
    battleBasicMultiplier: 1,       // damage multiplier of a plain attack
    battleArtMultiplier: 1.6,       // damage multiplier of a martial art, before its own power bonus
    battleArtCooldown: 3,           // turns before the same art can be used again
    fleeBaseChance: 0.5,            // times (your Power / enemy Power)
    fleeMinChance: 0.15,
    fleeMaxChance: 0.9,
    qinggongFactor: 1,              // your Qinggong = base realm Power × this × (1 + gear bonus)
    travelPixelsPerSecond: 77,      // map pixels per second at baseline (the map is 640 wide)
    travelMinSeconds: 1.5,
    travelMaxSeconds: 8,
    travelBaseQinggong: 100,        // Qinggong of a fresh cultivator
    travelSpeedExponent: 0.25,      // speed ∝ (Qinggong / base) ^ this
    battleFixedQi: 100,             // battle Qi before Core Formation, and the minimum after it
    battleFormulaRealm: 2,          // realm index where the formula starts (Core Formation)
    battleQiFraction: 0.016,        // pool = this × accumulated Qi, from that realm on
    battleQiRegenFraction: 0.05,    // regained per turn: this × pool × (your Qi/s ÷ your realm's baseline Qi/s)
    battleArtDecay: 0.75,           // an art's damage is multiplied by this for each realm you have outgrown it
    artUpgradeStones: 100,          // × raidRewardRealmMultiplier ^ target tier
    artUpgradeTimeFactor: 2,        // × learn time × (upgrade number)
    artUpgradeMasteryPerTier: 15,   // element arts need this × target tier
    artUpgradeUses: 25,             // battle uses needed, × (upgrade number)
    artUpgradePowerGrowth: 1.5,     // passive Power bonus per upgrade
    artUpgradeDamageStep: 0.25,     // active damage bonus per upgrade
    artUpgradeCostFactor: 4,        // Qi cost per upgrade
    sparRatios: [0.6, 0.9, 1.3, 2.0], // opponent power vs the sect's realm power: outer, inner, core, elder
    sparCooldownSeconds: 120,
    sparStones: 3,                  // spirit stones per rank step, scaled by realm
    sparContribution: 4,            // contribution per rank step, members only
    sparElderDropChance: 0.1,
    sectRankWins: [0, 3, 3, 1],     // disciples of that rank you must beat to hold it: outer, inner, core, elder
    sectTradeStonesPerPoint: 0.5,
    sectAbodeBonus: 0.02,           // per point of sect scale, per rank step
    restRecoveryFactor: 3,          // injuries heal this many times faster while resting
    innStones: 8,                   // inn stay, scaled by realm
    rumourStones: 10,               // one rumour, scaled by realm
    bountyStones: 40,               // stone bounty posted on a boss, scaled by the boss's realm
    placeDiscoveryChance: 0.12,     // chance an exploration finds a hidden place
    placeCooldownSeconds: 900,      // per place, after any action there
    placeMeditateMinutes: 10,       // minutes of cultivation gained by meditating
    searchGearChance: 0.08,
    searchArtChance: 0.05,
    offeringStones: 20,             // scaled by realm
    comprehensionLearning: 0.15,    // learning speed bonus at Comprehension 100 (neutral at 25)
    parleyBase: 0.05,
    parleyScale: 0.85,              // chance gained per full point of score (score is 0 to 100)
    parleySpiritWeight: 0.3,        // Spirit counts at this fraction of its value
    parleyStrengthPenalty: 0.25,    // chance lost when the boss is twice your power (scales up to that)
    parleyMinChance: 0.05,
    parleyMaxChance: 0.9,
    parleyGiftStones: 30,           // first successful parley with each boss, scaled by the boss's realm
    parleyCooldownSeconds: 3600,    // per boss, after any parley or bribe
    bribeStones: 60,                // scaled by the boss's realm
    studyStones: 50,
    studyMinutes: 30,
    studySpread: 60,                // the roll swings your Comprehension by up to ±30
    studyGoodAt: 35,                // total needed to learn the path names
    studyExcellentAt: 75,           // total needed to learn the rewards as well
    notorietyLockout: 50,
    notorietyGain: { righteous: 60, neutral: 50, demonic: 0 },
    eliminateMasterRatio: 3,
    eliminateRecovery: 0.15,
} as const;