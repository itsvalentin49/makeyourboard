import {
    gearKey,
    type GearEntry,
} from "@/utils/gearCatalog";



/* =========================================================
   NORMALIZATION
   ========================================================= */

function normalize(value: unknown): string {
    return String(value ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
}

/* =========================================================
   FEATURED PEDALS

   Format:
   Brand|Model

   Multiple model names can be separated with ";"
   to support different database naming conventions.
   ========================================================= */

export const FEATURED_PEDALS: Record<string, string[]> = {

    "A/B Box": [
        "Boss|AB-2 2-Way Selector",
        "MXR|A/B Box | M196",
        "JHS Pedals|Mini A/B",
    ],

    "ABY Switcher": [
        "Lehle|Little Dual II",
        "Orange|Amp Detonator",
        "Morley|ABY",
        "Electro-Harmonix|Switchblade Pro",
        "JHS Pedals|Active A/B/Y",
    ],

    "Acoustic": [
        "LR Baggs|Venue DI",
        "TC Electronic|BodyRez",
    ],

    "Acoustic Simulator": [
        "Boss|AC-3 Acoustic Simulator",
        "Mooer|Acoustikar",
    ],

    "Amp Simulator": [
        "Strymon|Iridium",
        "Universal Audio|Dream '65 Reverb-Amp",
        "Universal Audio|Ruby '63 Top Boost Amp",
        "Boss|IR-2 Amp & Cabinet",
        "Walrus Audio|Mako ACS1 MK2",
        "Line 6|HX Stomp Black",
        "DSM & Humboldt|Simplifier MK-II",
        "Neural DSP|Nano Cortex",
        "Friedman|IR-X",
        "Tone King|Imperial",
        "TC Electronic|Combo Deluxe 65' Preamp",
        "Hotone|Ampero II Stomp",

    ],

    "Audio Interface": [
        "Line 6|HX Stomp Black",
        "Universal Audio|OX Stomp Dynamic Speaker Emulator",
    ],

    "Bit Crusher": [
        "Meris|Ottobit Jr",
        "Electro-Harmonix|Mainframe",
        "Mooer|LoFi Machine",
        "Old Blood Noise Endeavors|BL-44 Reverse",
    ],

    "Boost": [
        "Xotic|EP Booster",
        "Electro-Harmonix|LPB-1",
        "JHS Pedals|Prestige",
        "Fulltone|Fat-Boost FB-3",
        "EarthQuaker Devices|Arrows V2",
        "ZVEX|Super Hard-On",
        "Boss|BP-1W Booster/Preamp",
        "Friedman|Buxom Boost",
        "Seymour Duncan|Pickup Booster",
        "Suhr|Koko Boost",
        "Orange|Two Stroke",
    ],

    "Buffer": [
        "Empress Effects|Buffer",
        "TC Electronic|Bonafide",
        "JHS Pedals|Little Black Buffer",
        "Suhr|Buffer",
        "Lehle|Sunday Driver",
        "Xotic|Super Clean Buffer",
    ],

    "Cab Simulator": [
        "Two Notes|Torpedo C.A.B. M",
        "Universal Audio|OX Stomp Dynamic Speaker Emulator",
        "Strymon|Iridium",
        "Boss|IR-200 Amp & IR Cabinet",
        "Mooer|Radar",
        "TC Electronic|Impulse",
    ],

    "Chorus": [
        "Boss|CE-2W Chorus",
        "Electro-Harmonix|Small Clone",
        "MXR|Analog Chorus | M234",
        "TC Electronic|Corona Chorus+",
        "Walrus Audio|Julia V2",
        "JHS Pedals|3 Series Chorus",
        "Strymon|Ola",
        "EarthQuaker Devices|Sea Machine V3",
        "Chase Bliss|Warped Vinyl HiFi",
        "JAM Pedals|Waterfall",
        "Diamond|Vibrato",
        "Source Audio|Gemini Chorus",
        "Keeley|Seafoam Plus",
        "Mooer|Ensemble King",
        "PastFx|Chorus Ensemble",
        "Fender|Bubbler Chorus",
    ],

    "Compressor": [
        "Keeley|Compressor Plus",
        "Boss|CP-1X Compressor",
        "Xotic|SP Compressor",
        "Origin Effects|Cali76 FET Compressor",
        "Wampler|Ego Compressor",
        "TC Electronic|HyperGravity",
        "JHS Pedals|Pulp 'N' Peel V4",
        "Electro-Harmonix|Tone Corset",
        "Diamond|Compressor",
        "JAM Pedals|Dyna-ssoR",
        "Strymon|Compadre",
        "Suhr|Koji Comp",
        "Seymour Duncan|Studio Bass Compressor",
        "Darkglass|Hyper Luminal",
        "Mooer|Yellow Comp",
    ],

    "Delay": [
        "Boss|DD-8 Digital Delay",
        "Boss|DM-2W Delay",
        "MXR|Carbon Copy | M169",
        "Strymon|Timeline",
        "Strymon|El Capistan V2",
        "Electro-Harmonix|Deluxe Memory Man",
        "TC Electronic|Flashback 2",
        "Line 6|DL4 MKII",
        "Eventide|TimeFactor",
        "Source Audio|Nemesis",
        "Catalinbread|Belle Epoch Tape Echo",
        "Keeley|Halo",
        "JHS Pedals|Lucky Cat",
        "Ibanez|AD9 Analog Delay",
        "JAM Pedals|Delay Llama MK3",
    ],

    "DI": [
        "Tech 21|SansAmp Bass Driver DI V2",
        "Darkglass|Microtubes B7K Ultra V2",
        "BSS|AR-133 Active DI",
        "Ampeg|SCR-DI",
    ],

    "Distortion": [
        "ProCo|Rat 2",
        "Boss|DS-1 Distortion",
        "Friedman|BE-OD",
        "Wampler|Pinnacle Deluxe V2",
        "JHS Pedals|Angry Charlie V3",
        "Suhr|Riot",
        "Fulltone|OCD v2",
        "EarthQuaker Devices|Acapulco Gold V2",
        "TC Electronic|Dark Matter",
        "Keeley|Filaments",
        "Catalinbread|Dirty Little Secret",
        "Kernom|Ridge",
    ],

    "Doubler": [
        "Strymon|Deco V2",
        "Keeley|30ms Double Tracker",
        "Boss|DD-8 Digital Delay",
    ],

    "Drum Machine": [
        "Mooer|Micro Drummer",
    ],

    "Enhancer": [
        "BBE|Sonic Stomp",
        "Boss|BP-1W Booster/Preamp",
        "Xotic|EP Booster",
    ],

    "Envelope Filter": [
        "Electro-Harmonix|Q-Tron Plus",
        "MXR|Bass Envelope Filter | M82",
        "Source Audio|Spectrum Intelligent Filter",
        "EarthQuaker Devices|Spatial Delivery V3",
        "Boss|AW-3 Dynamic Wah",
        "Keeley|Neutrino V2",
        "DOD|Envelope Filter 440",
    ],

    "EQ": [
        "Boss|GE-7 Graphic Equalizer",
        "Empress Effects|ParaEq MKII Deluxe",
        "EarthQuaker Devices|Tone Job V2",
        "JHS Pedals|Haunting Mids",
        "Wampler|EQuator",
        "Orange|Two Stroke",
    ],

    "Expression": [
        "Boss|EV-30 Expression",
        "Dunlop|Volume (X) 8 Pedal | DVP5",
        "Lehle|Dual Expression",
    ],

    "Filter": [
        "Source Audio|Spectrum Intelligent Filter",
        "Electro-Harmonix|Q-Tron Plus",
        "EarthQuaker Devices|Spatial Delivery V3",
        "DOD|Envelope Filter 440",
        "Death by Audio|Evil Filter",
        "Meris|Enzo",
    ],

    "Flanger": [
        "Boss|BF-3 Flanger",
        "Electro-Harmonix|Deluxe Electric Mistress",
        "TC Electronic|Vortex",
        "Strymon|Orbit",
        "Source Audio|Mercury",
        "Walrus Audio|Polychrome",
        "JAM Pedals|Ripple",
        "Mooer|E-Lady",
        "PastFx|Elastic Mattress Flanger",
    ],

    "Footswitch": [
        "Boss|FS-5U",
        "Boss|FS-7",
        "Boss|FS-6",
        "Orange|FS-1",
        "DigiTech|FS3X",
    ],

    "Fuzz": [
        "Electro-Harmonix|Big Muff Pi Nano",
        "ZVEX|Fuzz Factory",
        "EarthQuaker Devices|Hizumitas",
        "JHS Pedals|Muffuletta",
        "Death by Audio|Fuzz War",
        "Walrus Audio|Eons",
        "Keeley|Fuzz Bender",
        "Wampler|Velvet Fuzz",
        "Analog Man|Sun Face",
        "DOD|Carcosa Fuzz",
        "Collision Devices|Black Hole Symmetry",
        "Kernom|Moho",
    ],

    "Limiter": [
        "Boss|LMB-3 Bass Limiter",
        "Darkglass|Hyper Luminal",
    ],

    "Line Selector": [
        "Boss|LS-2 Line Selector",
        "Lehle|D.Loop SGoS",
        "Electro-Harmonix|Tri Parallel Mixer",
        "JHS Pedals|Switchback",
        "Old Blood Noise Endeavors|Signal Blender",
        "One Control|Mosquito Blender",
    ],

    "Lo-Fi": [
        "Chase Bliss|Generation Loss MKII",
        "Strymon|Deco V2",
        "Red Panda|Tensor",
        "Old Blood Noise Endeavors|BL-44 Reverse",
    ],

    "Loop Switcher": [
        "Boss|ES-8 Effects Switcher",
        "Carl Martin|Octa-Switch",
    ],

    "Looper": [
        "Boss|RC-5 Loop Station",
        "Boss|RC-1 Loop Station",
        "Electro-Harmonix|720 Stereo Looper",
        "Pigtronix|Infinity 3",
        "Line 6|DL4 MKII",
        "Chase Bliss|Blooper",
        "DigiTech|JamMan Solo XT",
        "Mooer|Micro Looper",
    ],

    "MIDI Controller": [
        "Morningstar|MC6 Pro",
        "Morningstar|MC8",
        "Boss|ES-8 Effects Switcher",
        "Hotone|Ampero Control",
        "Source Audio|Neuro Hub",
    ],

    "MIDI Switcher": [
        "Morningstar|ML5",
    ],

    "Multi-FX": [
        "Line 6|HX Stomp Black",
        "Boss|GT-1000CORE Guitar Effects Processor",
        "Boss|ME-90 Multi-FX",
        "Neural DSP|Quad Cortex",
        "Fractal Audio|FM3",
        "Zoom|MS-50G",
        "TC Electronic|Plethora X5",
        "Hotone|Ampero II Stomp",
        "Mooer|GE300",
        "NUX|MG-30",
        "Valeton|GP-200",
        "Fender|Tone Master Pro",
        "Strymon|Mobius",
        "Source Audio|Collider",
    ],

    "Noise Gate": [
        "Boss|NS-2 Noise Suppressor",
        "Boss|NS-1X Noise Suppressor",
        "ISP Technologies|Decimator II",
        "Fortin|Zuul",
        "TC Electronic|Sentry",
        "Electro-Harmonix|Silencer",
        "Horizon Devices|Precision Drive",
        "Mooer|Noise Killer",
    ],

    "Octaver": [
        "Boss|OC-5 Octave",
        "Electro-Harmonix|POG 2 Octaver",
        "Electro-Harmonix|Nano POG",
        "TC Electronic|Sub N Up",
        "MXR|Bass Octave Deluxe | M288",
        "EarthQuaker Devices|Tentacle V2",
        "DigiTech|Drop",
        "Mooer|Pure Octave",
    ],

    "Overdrive": [
        "Boss|SD-1 Super Overdrive",
        "Ibanez|TS9 Tube Screamer",
        "Fulltone|OCD v2",
        "JHS Pedals|Morning Glory V4",
        "Electro-Harmonix|Soul Food",
        "Nobels|ODR-1 Overdrive",
        "Wampler|Tumnus V2",
        "Analog Man|King of Tone",
        "EarthQuaker Devices|Plumes",
        "Origin Effects|Halcyon Green Overdrive",
        "Xotic|BB Preamp V1.5",
        "JAM Pedals|TubeDreamer",
        "Keeley|Oxblood Overdrive",
        "Warm Audio|Centavo Gold",
        "Kernom|Ridge",
    ],

    "Phaser": [
        "Boss|PH-3 Phase Shifter",
        "Walrus Audio|Lillian",
        "EarthQuaker Devices|Grand Orbiter V3",
        "JAM Pedals|Ripple",
        "Source Audio|Lunar Phaser",
        "Keeley|Bubble Tron",
        "Fender|Lost Highway Phaser",
        "Strymon|Zelzah",
        "Mooer|Ninety Orange",
    ],

    "Pitch": [
        "DigiTech|Whammy 5",
        "DigiTech|Drop",
        "Electro-Harmonix|Pitch Fork",
        "Boss|PS-6 Harmonist",
        "Eventide|PitchFactor",
        "Meris|Hedra",
        "EarthQuaker Devices|Rainbow Machine V2",
        "Red Panda|Tensor",
        "Chase Bliss|Thermae",
        "Mooer|Pitch Box",
    ],

    "Power Amp": [
        "Electro-Harmonix|44 Magnum",
        "Seymour Duncan|PowerStage 200",
        "Blackstar|Dept. 10 AMPED 1",
        "Harley Benton|Custom Line Thunder 99",
    ],

    "Preamp": [
        "Tech 21|SansAmp Bass Driver DI V2",
        "Boss|BP-1W Booster/Preamp",
        "Darkglass|Microtubes B7K Ultra V2",
        "JHS Pedals|Colour Box V2",
        "Xotic|BB Preamp V1.5",
        "Friedman|BE-OD",
        "Origin Effects|BassRig Super Vintage",
        "Ampeg|SCR-DI",
        "Two Notes|Le Clean",
        "Universal Audio|Dream '65 Reverb-Amp",
        "Kingsley|Page",
        "Strymon|Iridium",
    ],

    "Reverb": [
        "Strymon|BigSky",
        "Strymon|Cloudburst",
        "Boss|RV-6 Reverb",
        "Electro-Harmonix|Oceans 11 Reverb",
        "TC Electronic|Hall of Fame 2",
        "EarthQuaker Devices|Afterneath V3",
        "Walrus Audio|Slö",
        "Eventide|Space",
        "Source Audio|Ventris",
        "Universal Audio|Golden Reverberator",
        "Keeley|Caverns V2",
        "JHS Pedals|3 Series Reverb",
        "Neunaber|Immerse Reverberator Mk II",
        "Electro-Harmonix|Holy Grail Nano",
        "Anasounds|Element",
        "Meris|Mercury 7",
        "Catalinbread|Topanga"
    ],

    "Ring Modulator": [
        "Electro-Harmonix|Ring Thing",
        "DOD|Gonkulator",
        "Red Panda|Radius",
    ],

    "Rotary": [
        "Strymon|Lex V2",
        "Electro-Harmonix|Lester G",
        "Boss|RT-20 Rotary Sound",
        "DigiTech|Ventura Vibe",
        "Keeley|Rotary",
    ],

    "Slicer": [
        "Boss|SL-2 Slicer",
        "Boss|SL-20 Slicer Twin",
        "Chase Bliss|MOOD MKII",
    ],

    "Sustainer": [
        "Electro-Harmonix|Freeze Sound Retainer",
        "Boss|CS-3 Compression Sustainer",
        "Keeley|Compressor Plus",
    ],

    "Swell": [
        "Boss|SG-1 Slow Gear",
        "Electro-Harmonix|Attack Decay",
        "Mooer|Slow Engine",
    ],

    "Switcher": [
        "Boss|LS-2 Line Selector",
        "Lehle|Little Dual II",
        "Carl Martin|Octa-Switch",
    ],

    "Synth": [
        "Boss|SY-1 Synthesizer",
        "Electro-Harmonix|Synth9 Synthesizer Machine",
        "Meris|Enzo",
        "Source Audio|C4 Synth",
        "EarthQuaker Devices|Data Corrupter",
        "Pigtronix|Mothership 2",
        "Keeley|Synth-1",
    ],

    "Tap Tempo": [
        "Boss|FS-5U",
        "JHS Pedals|Tap Tempo Red",
        "MXR|Tap Tempo | M199",
    ],

    "Tremolo": [
        "Boss|TR-2 Tremolo",
        "Strymon|Flint V2",
        "Electro-Harmonix|Nano Pulsar",
        "EarthQuaker Devices|Hummingbird V4",
        "JHS Pedals|Tidewater",
        "JAM Pedals|Harmonious Monk MK2",
        "Keeley|Hydra",
        "Source Audio|Vertigo Tremolo",
        "Fender|Tre-Verb",
        "Suhr|Jack Rabbit",
        "Diamond|Tremolo",
        "Chase Bliss|Gravitas",
    ],

    "Tuner": [
        "Boss|TU-3 Chromatic Tuner",
        "TC Electronic|PolyTune 3",
        "Peterson|StroboStomp HD",
        "Korg|Pitchblack X",
        "Walrus Audio|Canvas Tuner",
    ],

    "Uni-Vibe": [
        "Dunlop|Uni-Vibe | UV1",
        "JAM Pedals|RetroVibe MK4",
        "JHS Pedals|Unicorn V2",
        "Strymon|Ultraviolet",
        "DryBell|Vibe Machine V-3",
        "Voodoo Lab|Micro Vibe",
    ],

    "Utility": [
        "Boss|LS-2 Line Selector",
        "JHS Pedals|Little Black Amp Box",
        "Old Blood Noise Endeavors|Signal Blender",
        "Electro-Harmonix|Tri Parallel Mixer",
        "Lehle|Sunday Driver",
        "Empress Effects|Buffer",
    ],

    "Vibrato": [
        "Boss|VB-2W Vibrato",
        "Walrus Audio|Julia V2",
        "Chase Bliss|Warped Vinyl HiFi",
        "EarthQuaker Devices|Aqueduct",
        "Diamond|Vibrato",
        "JAM Pedals|Waterfall",
        "JHS Pedals|3 Series Chorus",
    ],

    "Vocal": [
        "Boss|VE-500 Vocal Performer",
        "Boss|VE-22 Vocal Processor",
        "Electro-Harmonix|Voice Box",
    ],

    "Volume": [
        "Boss|FV-500H Volume",
        "Dunlop|Volume (X) 8 Pedal | DVP5",
        "Lehle|Mono Volume S",
        "Hotone|Soul Press II",
    ],

    "Wah": [
        "Morley|Bad Horsie Wah",
        "Fulltone|Clyde Deluxe Wah",
        "JAM Pedals|Wahcko",
        "Boss|PW-3 Wah Pedal",
        "Ibanez|WH10V3 Wah Pedal",
    ],

    "Wireless System": [
        "Boss|WL-50",
        "Line 6|Relay G10S",
        "NUX|B-8",
    ],

    "Whammy": [
        "DigiTech|Whammy 5",
        "DigiTech|Whammy DT",
        "Electro-Harmonix|Pitch Fork",
        "Eventide|PitchFactor",
    ],
};

/* =========================================================
   BRAND ALIASES
   ========================================================= */

const BRAND_ALIASES: Record<string, string> = {
    ehx: "electroharmonix",
    procosound: "proco",
    jhs: "jhspedals",
    eqd: "earthquakerdevices",
    ua: "universalaudio",
    obne: "oldbloodnoiseendeavors",
    tce: "tcelectronic",
    mxrjimdunlop: "mxr",
    morningstar: "morningstarengineering",
};

function normalizeBrand(value: unknown): string {
    const brand = normalize(value);
    return BRAND_ALIASES[brand] ?? brand;
}

/* =========================================================
   TYPE ALIASES
   ========================================================= */

const TYPE_ALIASES: Record<string, string> = {
    abbox: "abbox",
    abybox: "abyswitcher",
    abyswitcher: "abyswitcher",
    pitchshifter: "pitch",
    multi: "multifx",
    multieffects: "multifx",
    univibe: "univibe",
};

function normalizeType(value: unknown): string {
    const type = normalize(value);
    return TYPE_ALIASES[type] ?? type;
}

/* =========================================================
   PRODUCTION STATUS

   Unknown or missing statuses are excluded.
   ========================================================= */

export function isActiveRecommendation(
    entry: GearEntry
): boolean {
    const status = normalize(entry.item.status);

    return [
        "active",
        "inproduction",
        "production",
    ].includes(status);
}

/* =========================================================
   FEATURED INDEX
   ========================================================= */

const featuredIndex = new Map<string, Set<string>>();

for (const [type, references] of Object.entries(
    FEATURED_PEDALS
)) {
    const keys = new Set<string>();

    for (const reference of references.slice(0, 20)) {
        const [brand, models] = reference.split("|");

        if (!brand || !models) continue;

        for (const model of models.split(";")) {
            keys.add(
                `${normalizeBrand(brand)}:${normalize(model)}`
            );
        }
    }

    featuredIndex.set(
        normalizeType(type),
        keys
    );
}

/* =========================================================
   FEATURED MATCHING
   ========================================================= */

export function isFeaturedPedal(
    entry: GearEntry,
    type: string
): boolean {
    const featured = featuredIndex.get(
        normalizeType(type)
    );

    if (!featured) return false;

    const key =
        `${normalizeBrand(entry.brand)}:` +
        normalize(entry.item.name);

    return featured.has(key);
}

/* =========================================================
   STABLE RANDOM ORDER
   ========================================================= */

function hash(value: string): number {
    let result = 2166136261;

    for (let i = 0; i < value.length; i++) {
        result ^= value.charCodeAt(i);
        result = Math.imul(result, 16777619);
    }

    return result >>> 0;
}

function randomOrder(
    entries: GearEntry[],
    seed: string
): GearEntry[] {
    return entries
        .map(entry => ({
            entry,
            score: hash(`${seed}:${gearKey(entry)}`),
        }))
        .sort((a, b) =>
            a.score - b.score ||
            gearKey(a.entry).localeCompare(gearKey(b.entry))
        )
        .map(({ entry }) => entry);
}

/* =========================================================
   RECOMMENDATION ENGINE
   ========================================================= */

export function getOtherBrandRecommendations(
    catalog: GearEntry[],
    selected: GearEntry,
    primaryType: string,
    sessionSeed: string
): GearEntry[] {
    if (!primaryType) return [];

    const selectedKey = gearKey(selected);
    const selectedBrand = normalizeBrand(selected.brand);
    const selectedType = normalizeType(primaryType);

    /* Only eligible pedals. */

    const candidates = catalog.filter(entry => {
        const brand = normalizeBrand(entry.brand);

        return (
            entry.kind === "pedals" &&
            gearKey(entry) !== selectedKey &&
            Boolean(brand) &&
            brand !== selectedBrand &&
            isActiveRecommendation(entry) &&
            entry.tags.some(
                tag => normalizeType(tag) === selectedType
            )
        );
    });

    /* Separate featured and discovery products. */

    const featured: GearEntry[] = [];
    const discovery: GearEntry[] = [];

    for (const entry of candidates) {
        if (isFeaturedPedal(entry, primaryType)) {
            featured.push(entry);
        } else {
            discovery.push(entry);
        }
    }

    /* Stable random order within each group. */

    const seed =
        `${sessionSeed}:${selectedKey}:${selectedType}`;

    const ordered = [
        ...randomOrder(
            featured,
            `${seed}:featured`
        ),
        ...randomOrder(
            discovery,
            `${seed}:discovery`
        ),
    ];

    /* Keep only one pedal per brand.
       Featured products always have priority. */

    const seenProducts = new Set<string>();

    const recommendations: GearEntry[] = [];

    for (const entry of ordered) {
        const key = gearKey(entry);

        if (seenProducts.has(key)) {
            continue;
        }

        seenProducts.add(key);
        recommendations.push(entry);
    }

    return recommendations;
}