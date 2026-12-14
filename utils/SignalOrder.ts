import type { AnyRow } from "@/types/project";

const EXCLUDED_TYPES = new Set([
    "power",
    "power supply",
    "expression",
    "volume",
    "volume/expression",
    "expression/volume",
    "footswitch",
    "tap tempo",
    "midi controller",
    "midi switcher",
    "accessory",
    "audio interface",
    "drum machine",
    "utility",
    "a/b box",
    "aby switcher",
    "line selector",
    "loop switcher",
    "switcher",
]);


const SIGNAL_PRIORITY: Record<string, number> = {
    /* INPUT */
    "Wireless System": 10,
    Tuner: 20,
    Buffer: 30,

    /* DYNAMICS */
    Compressor: 40,
    Limiter: 41,
    Sustainer: 42,

    /* FILTER / PITCH */
    Wah: 50,
    "Envelope Filter": 51,
    Filter: 52,
    Octaver: 53,
    Pitch: 54,
    Whammy: 55,
    Synth: 56,

    /* GAIN */
    Fuzz: 60,
    Boost: 61,
    Overdrive: 62,
    Distortion: 63,
    "Noise Gate": 64,

    /* PREAMP / EQ */
    Preamp: 70,
    Equalizer: 71,
    EQ: 71,
    Enhancer: 72,
    Acoustic: 73,
    "Acoustic Simulator": 74,

    /* MULTI EFFECT */
    "Multi-FX": 80,

    /* MODULATION */
    Chorus: 90,
    Flanger: 91,
    Phaser: 92,
    "Uni-Vibe": 93,
    Vibe: 93,
    Doubler: 94,
    "Ring Modulator": 95,
    "Bit Crusher": 96,
    "Lo-Fi": 97,

    /* MOVEMENT */
    Vibrato: 100,
    Rotary: 101,
    Tremolo: 102,
    Slicer: 103,
    Swell: 104,

    /* TIME */
    Delay: 110,
    Reverb: 120,

    /* OUTPUT */
    Looper: 130,
    "Amp Simulator": 140,
    "Power Amp": 141,
    "Cab Simulator": 142,
    Vocal: 144,
};

export function isSignalDI(pedal: AnyRow): boolean {
    const name = `${pedal.type ?? ""} ${pedal.name ?? ""}`;
    return /(?:^|[\s/-])(?:d\.?i\.?|direct (?:box|injection))(?=$|[\s/-])/i.test(name);
}

export function getRecommendedSignalOrder(pedals: readonly AnyRow[]): number[] {
    return pedals
        .filter(pedal => Number.isSafeInteger(pedal?.instanceId) && !EXCLUDED_TYPES.has(
            String(pedal.type ?? "").trim().toLowerCase().replace(/\s*\/\s*/g, "/")
        ))
        .map(pedal => ({
            id: pedal.instanceId,
            priority: isSignalDI(pedal)
                ? Infinity
                : SIGNAL_PRIORITY[String(pedal.type ?? "").trim()] ?? 500,
        }))
        .sort((a, b) => a.priority === b.priority ? 0 : a.priority - b.priority)
        .map(pedal => pedal.id);
}

export function getBoardSignalOrder(pedals: readonly AnyRow[], order: readonly number[]): number[] {
    const recommended = getRecommendedSignalOrder(pedals);
    const ranks = new Map(recommended.map((id, index) => [id, index]));
    const diIds = new Set(pedals.filter(isSignalDI).map(pedal => pedal.instanceId));
    const savedIds = [...new Set(order)].filter(id => ranks.has(id));
    const savedSet = new Set(savedIds);
    const effects = savedIds.filter(id => !diIds.has(id));
    const directBoxes = savedIds.filter(id => diIds.has(id));

    for (const id of recommended) {
        const group = diIds.has(id) ? directBoxes : effects;
        if (savedSet.has(id)) continue;

        const rank = ranks.get(id)!;
        const insertAt = group.findIndex(existing => ranks.get(existing)! > rank);
        group.splice(insertAt === -1 ? group.length : insertAt, 0, id);
    }

    return [...effects, ...directBoxes];
}
