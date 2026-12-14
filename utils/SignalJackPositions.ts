
import {
    parseConnectors,
    getAudioInputs,
    getAudioOutputs,
    getRotatedConnectorPoint,
    type PedalConnector,
} from "./connectors";

import type { Jack } from "./SignalCableRouting";

type AnyRow = Record<string, any>;

type Size = {
    w: number;
    h: number;
};

export type JackImagePlacement = {
    x: number;
    y: number;
    width: number;
    height: number;
    naturalWidth: number;
    naturalHeight: number;
};

type JackKind = "input" | "output";

/* =========================================================
   SUPABASE CONNECTORS
   ========================================================= */

export function getPedalConnectors(
    pedal: AnyRow
): PedalConnector[] {
    if (pedal.connectors_verified !== true) {
        return [];
    }

    return parseConnectors(pedal.connectors) ?? [];
}

/* =========================================================
   AUDIO CONNECTORS
   ========================================================= */

export function getSignalConnectors(
    pedal: AnyRow,
    kind: JackKind
): PedalConnector[] {
    const connectors = getPedalConnectors(pedal);

    return kind === "input"
        ? getAudioInputs(connectors)
        : getAudioOutputs(connectors);
}

/* =========================================================
   CONNECTOR POSITION
   ========================================================= */

export function resolveConnectorPosition(
    pedal: AnyRow,
    size: Size,
    connector: PedalConnector,
    image?: JackImagePlacement
): Jack {
    const rotation = Number(pedal.rotation) || 0;
    let centerX = Number(pedal.x);
    let centerY = Number(pedal.y);
    let width = size.w;
    let height = size.h;

    if (image && image.naturalWidth > 0 && image.naturalHeight > 0) {
        // The editor places markers on a centered preview with object-fit: contain.
        // Map that frame onto the bitmap that PedalImage drew around the enclosure.
        const previewScale = Math.min(size.w / image.naturalWidth, size.h / image.naturalHeight);
        width = size.w / (image.naturalWidth * previewScale) * image.width;
        height = size.h / (image.naturalHeight * previewScale) * image.height;

        const offsetX = image.x + image.width / 2;
        const offsetY = image.y + image.height / 2;
        const angle = rotation * Math.PI / 180;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        centerX += offsetX * cos - offsetY * sin;
        centerY += offsetX * sin + offsetY * cos;
    }

    const geometry = getRotatedConnectorPoint(connector, centerX, centerY, width, height, rotation);

    const clean = (value: number) =>
        Math.abs(value) < 1e-8 ? 0 : value;

    return {
        x: geometry.x,
        y: geometry.y,

        direction: {
            x: clean(geometry.directionX),
            y: clean(geometry.directionY),
        },

        ownerId: pedal.instanceId,
    };
}

/* =========================================================
   ALL AUDIO JACK POSITIONS
   ========================================================= */

export function getSignalJackPositions(
    pedal: AnyRow,
    size: Size,
    kind: JackKind
) {
    return getSignalConnectors(pedal, kind).map(
        connector => ({
            connector,
            jack: resolveConnectorPosition(
                pedal,
                size,
                connector
            ),
        })
    );
}

/* =========================================================
   MAIN AUDIO JACK
   ========================================================= */

export function getSignalJackPosition(
    pedal: AnyRow,
    size: Size,
    kind: JackKind
): Jack | null {
    const connectors = getSignalConnectors(
        pedal,
        kind
    );

    const connector =
        connectors.find(c => c.channel === "mono") ??
        connectors.find(c => c.channel === "L") ??
        connectors.find(c => c.channel === "stereo");

    if (!connector) {
        return null;
    }

    return resolveConnectorPosition(
        pedal,
        size,
        connector
    );
}
