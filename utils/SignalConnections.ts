import type { SignalConnection } from "@/types/project";
import type { ConnectorChannel, PedalConnector } from "./connectors";

export type SignalPort = {
    pedalId: number;
    jackId: string;
    kind: "input" | "output";
    expression?: boolean;
    channel?: ConnectorChannel | null;
    family?: "midi" | "digital" | "control";
};

export function areSignalPortTypesCompatible(first: SignalPort, second: SignalPort): boolean {
    return first.pedalId !== second.pedalId &&
        first.kind !== second.kind &&
        Boolean(first.expression) === Boolean(second.expression) &&
        first.family === second.family;
}

export function areSignalPortsCompatible(first: SignalPort, second: SignalPort): boolean {
    if (!areSignalPortTypesCompatible(first, second)) return false;
    if (first.expression || first.family) return true;

    const [source, target] = first.kind === "output" ? [first, second] : [second, first];
    if (target.channel === "R") return source.channel === "R";
    if (target.channel === "L") return source.channel !== "R";
    return true;
}

export function makeSignalConnection(
    from: number, to: number, fromJack?: string, toJack?: string,
    breakoutChannel?: SignalConnection["breakoutChannel"]
): SignalConnection {
    return fromJack && toJack
        ? {
            id: JSON.stringify([from, fromJack, to, toJack]), from, to, fromJack, toJack,
            ...(breakoutChannel && { breakoutChannel }),
        }
        : { id: `${from}:${to}`, from, to };
}

export function matchesSignalPort(connection: SignalConnection, port: SignalPort): boolean {
    const output = port.kind === "output";
    const pedalId = output ? connection.from : connection.to;
    const jackId = output ? connection.fromJack : connection.toJack;
    return pedalId === port.pedalId && (jackId === port.jackId || (jackId === undefined && !port.expression && !port.family));
}

function isOtherBreakoutBranch(first: SignalConnection, second: SignalConnection): boolean {
    return Boolean(first.breakoutChannel && second.breakoutChannel &&
        first.breakoutChannel !== second.breakoutChannel &&
        first.from === second.from && first.to === second.to &&
        ((first.fromJack === second.fromJack) !== (first.toJack === second.toJack)));
}

export function disconnectSignalPorts(
    connections: readonly SignalConnection[], ...ports: SignalPort[]
): SignalConnection[] {
    const removed = connections.filter(connection => ports.some(port => matchesSignalPort(connection, port)));
    return connections.filter(connection =>
        !removed.some(other => other === connection || isOtherBreakoutBranch(other, connection))
    );
}

type ConnectorPair = {
    from: PedalConnector;
    to: PedalConnector;
    breakoutChannel?: SignalConnection["breakoutChannel"];
};

const stereoJackFormats = new Set(["TRS_635", "TRS_35"]);
const monoJackFormats = new Set(["TS_635", "TS_35"]);

export function getConnectorPairs(
    outputs: readonly PedalConnector[], inputs: readonly PedalConnector[]
): ConnectorPair[] {
    const outL = outputs.find(port => port.channel === "L");
    const outR = outputs.find(port => port.channel === "R");
    const inL = inputs.find(port => port.channel === "L");
    const inR = inputs.find(port => port.channel === "R");
    const outStereo = outputs.find(port => port.channel === "stereo");
    const inStereo = inputs.find(port => port.channel === "stereo");

    if (outL && outR && inL && inR) {
        return [{ from: outL, to: inL }, { from: outR, to: inR }];
    }
    if (outStereo && inStereo) return [{ from: outStereo, to: inStereo }];

    if (outStereo && stereoJackFormats.has(outStereo.format) &&
        inL && inR && monoJackFormats.has(inL.format) && inL.format === inR.format) {
        return [
            { from: outStereo, to: inL, breakoutChannel: "L" },
            { from: outStereo, to: inR, breakoutChannel: "R" },
        ];
    }
    if (inStereo && stereoJackFormats.has(inStereo.format) &&
        outL && outR && monoJackFormats.has(outL.format) && outL.format === outR.format) {
        return [
            { from: outL, to: inStereo, breakoutChannel: "L" },
            { from: outR, to: inStereo, breakoutChannel: "R" },
        ];
    }

    const monoOutputs = outputs.filter(port => port.channel === "mono" || port.channel === null);
    const monoInputs = inputs.filter(port => port.channel === "mono" || port.channel === null);
    for (const from of [...monoOutputs, outL, outStereo, outR]) {
        if (!from) continue;
        const to = monoInputs.find(port => port.format === from.format) ?? monoInputs[0] ??
            (from.channel === "R" ? inR : inL) ?? inStereo;
        if (to) return [{ from, to }];
    }

    return [];
}

export function connectSignalPorts(
    connections: readonly SignalConnection[], first: SignalPort, second: SignalPort
): SignalConnection[] {
    if (!areSignalPortsCompatible(first, second)) {
        return [...connections];
    }

    const [source, target] = first.kind === "output" ? [first, second] : [second, first];
    // Route the new cable first so existing cables can find alternate lanes.
    return [
        makeSignalConnection(source.pedalId, target.pedalId, source.jackId, target.jackId),
        ...disconnectSignalPorts(connections, source, target),
    ];
}

export function getOrderedSignalConnections(order: readonly number[]): SignalConnection[] {
    return order.slice(1).map((to, index) => makeSignalConnection(order[index], to));
}

export function readSignalPath(value: unknown): SignalConnection[] | undefined {
    if (!Array.isArray(value)) return undefined;

    const connections: SignalConnection[] = [];
    for (const item of value) {
        if (!item || typeof item !== "object") continue;
        const { from, to, fromJack, toJack, breakoutChannel } = item as Partial<Record<keyof SignalConnection, unknown>>;
        const legacy = fromJack === undefined && toJack === undefined;
        if (
            typeof from !== "number" ||
            typeof to !== "number" ||
            !Number.isSafeInteger(from) ||
            !Number.isSafeInteger(to) ||
            from === to ||
            (!legacy && (typeof fromJack !== "string" || !fromJack ||
                typeof toJack !== "string" || !toJack))
        ) {
            continue;
        }

        const channel = breakoutChannel === "L" || breakoutChannel === "R" ? breakoutChannel : undefined;
        const connection = makeSignalConnection(
            from, to, fromJack as string | undefined, toJack as string | undefined, channel
        );
        if (connections.some(existing => !isOtherBreakoutBranch(existing, connection) && (
            (existing.from === from && (!existing.fromJack || !connection.fromJack || existing.fromJack === fromJack)) ||
            (existing.to === to && (!existing.toJack || !connection.toJack || existing.toJack === toJack))
        ))) continue;

        connections.push(connection);
    }

    return connections;
}
