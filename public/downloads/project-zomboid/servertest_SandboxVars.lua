-- Project Zomboid Build 42 sandbox settings (VERSION = 6).
-- Core values follow the default Apocalypse-style settings from PZwiki.
-- Options left out of this short file keep their default values.
-- Edit only while the server is stopped. Keep commas and VERSION = 6.

SandboxVars = {
    VERSION = 6,

    -- Zombie amount preset: 1 = Insane, 2 = Very High, 3 = High, 4 = Normal, 5 = Low, 6 = None
    Zombies = 4,
    Distribution = 1,
    ZombieVoronoiNoise = true,
    ZombieRespawn = 4,
    ZombieMigrate = true,

    -- Day length: 3 = 1 hour, 4 = 1.5 hours, 5 = 2 hours
    DayLength = 4,
    StartYear = 1,
    StartMonth = 7,
    StartDay = 9,
    StartTime = 2,
    DayNightCycle = 1,
    ClimateCycle = 1,
    FogCycle = 1,

    -- Utilities: 1 = Instant, 2 = 0-30 days (water) or 14-30 days (power), 9 = Disabled
    WaterShut = 2,
    ElecShut = 2,
    AlarmDecay = 2,
    WaterShutModifier = 14,
    ElecShutModifier = 14,
    AlarmDecayModifier = 14,

    -- Loot multipliers (0 = none, 4 = maximum). Lower values mean rarer loot.
    FoodLootNew = 0.8,
    LiteratureLootNew = 0.6,
    SkillBookLoot = 0.6,
    RecipeResourceLoot = 0.6,
    MedicalLootNew = 0.6,
    SurvivalGearsLootNew = 0.6,
    CannedFoodLootNew = 0.6,
    WeaponLootNew = 0.6,
    RangedWeaponLootNew = 1.2,
    AmmoLootNew = 0.6,
    MechanicsLootNew = 0.6,
    OtherLootNew = 0.8,
    ClothingLootNew = 0.6,
    ContainerLootNew = 0.6,
    KeyLootNew = 0.4,
    MediaLootNew = 0.6,
    MementoLootNew = 0.6,
    CookwareLootNew = 0.6,
    MaterialLootNew = 0.6,
    FarmingLootNew = 0.6,
    ToolLootNew = 0.6,
    RemoveStoryLoot = false,
    RemoveZombieLoot = false,

    -- Loot respawn: 0 hours = never
    HoursForLootRespawn = 0,
    MaxItemsForLootRespawn = 5,
    ConstructionPreventsLootRespawn = true,

    StarterKit = false,
    Helicopter = 2,
    MetaEvent = 2,
    MultiHitZombies = false,

    CarSpawnRate = 3,
    CarGasConsumption = 1.0,
    DamageToPlayerFromHitByACar = 1,

    Map = {
        AllowMiniMap = false,
        AllowWorldMap = true,
        MapAllKnown = false,
        MapNeedsLight = true,
    },

    ZombieLore = {
        -- 1 = Sprinters, 2 = Fast Shamblers, 3 = Shamblers, 4 = Random
        Speed = 4,
        SprinterPercentage = 0,
        -- 1 = Superhuman, 2 = Normal, 3 = Weak, 4 = Random
        Strength = 2,
        -- 1 = Tough, 2 = Normal, 3 = Fragile, 4 = Random
        Toughness = 4,
        -- 1 = Blood and Saliva, 2 = Saliva Only, 3 = Everyone's Infected, 4 = None
        Transmission = 1,
        -- 1 = Instant ... 5 = 2-3 Days ... 7 = Never
        Mortality = 5,
        Reanimate = 3,
        Cognition = 3,
        Memory = 2,
        Sight = 5,
        Hearing = 5,
    },

    ZombieConfig = {
        PopulationMultiplier = 0.65,
        PopulationStartMultiplier = 1.0,
        PopulationPeakMultiplier = 1.5,
        PopulationPeakDay = 28,
        RespawnHours = 0.0,
        RespawnUnseenHours = 0.0,
        RespawnMultiplier = 0.0,
        RedistributeHours = 12.0,
        RallyGroupSize = 20,
        ZombiesCountBeforeDelete = 300,
    },

    MultiplierConfig = {
        Global = 1.0,
        GlobalToggle = true,
    },
}
