
"use client";

import { useMemo, useEffect, useRef, useState } from "react";
import type Konva from "konva";
import type { SignalConnection } from "@/types/project";
import {
  areSignalPortsCompatible,
  areSignalPortTypesCompatible,
  connectSignalPorts,
  disconnectSignalPorts,
  getConnectorPairs,
  getOrderedSignalConnections,
  makeSignalConnection,
  matchesSignalPort,
  type SignalPort,
} from "@/utils/SignalConnections";

import { Circle, Group, Path, Rect, Text } from "react-konva";

import {
  routeSignalCable,
  routeTopSignalLane,
  routeBetweenPedals,
  orthogonalCablePath,
  cableSegments,
  type CableSegment,
} from "@/utils/SignalCableRouting";

import {
  getSignalJackPositions,
  resolveConnectorPosition,
  type JackImagePlacement,
} from "@/utils/SignalJackPositions";

import {
  getAudioInputs, getAudioOutputs, getConnectorFamily, parseConnectors,
  type ConnectorType, type PedalConnector,
} from "@/utils/connectors";
import { getRecommendedSignalOrder } from "@/utils/SignalOrder";

/* =========================================================
   TYPES
   ========================================================= */

type AnyRow = Record<string, any>;

type Size = {
  w: number;
  h: number;
};

type Props = {
  pedals: AnyRow[];
  displaySizes: Record<number, Size>;
  jackImagePlacements?: Record<number, JackImagePlacement>;
  connections?: SignalConnection[];
  markerPedalIds?: number[];
  onConnectionsChange?: (connections: SignalConnection[]) => void;
  onBlockedChange?: (blocked: boolean) => void;
};

type ResolvedConnector =
  ReturnType<typeof getSignalJackPositions>[number];

type CanvasClick = Konva.KonvaEventObject<MouseEvent | TouchEvent>;

const JACK_LABEL_HEIGHT = 10;
const JACK_LABEL_GAP = 2;

function getJackLabel(connector: ResolvedConnector["connector"], expression: boolean) {
  const { channel, type } = connector;
  const channelMark =
    channel === "L" || channel === "R" ? channel : channel === "stereo" ? "S" : "";
  const text = expression ? "EXP" : type === "input" || type === "output"
    ? (type === "input" ? "In" : "Out") + (channelMark ? " " + channelMark : "")
    : connector.label.trim().replace(/\s+/g, " ");
  return { text, width: Math.max(15, text.length * 3.6 + 4) };
}

function isSideJack(jack: ResolvedConnector["jack"]) {
  return Math.abs(jack.direction.x) >= Math.abs(jack.direction.y);
}

function SignalJackMarker({
  connector, jack, label, vertical, selected, target, dimmed, expression, input, family, onSelect, onDisconnect,
}: ResolvedConnector & {
  label: ReturnType<typeof getJackLabel>;
  vertical: boolean;
  selected: boolean;
  target: boolean;
  dimmed: boolean;
  expression: boolean;
  input: boolean;
  family?: SignalPort["family"];
  onSelect?: () => void;
  onDisconnect?: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const { x, y } = jack.direction;
  const sideJack = isSideJack(jack);
  const standardAudio = connector.type === "input" || connector.type === "xlr_input" || connector.type === "output";
  const { text, width } = label;
  const height = JACK_LABEL_HEIGHT;
  const inset = 5;
  const depth = sideJack || vertical ? width : height;
  const labelDistance = inset + depth / 2;
  const labelX = sideJack ? -Math.sign(x) * labelDistance : 0;
  const labelY = sideJack ? 0 : -Math.sign(y) * labelDistance;
  const rotation = vertical ? y < 0 ? 90 : -90 : 0;

  const activate = (event: CanvasClick) => {
    event.cancelBubble = true;
    onSelect?.();
  };
  const disconnect = (event: CanvasClick) => {
    event.cancelBubble = true;
    onDisconnect?.();
  };
  const color = expression || family === "control" ? "#a855f7" :
    family === "midi" ? "#f97316" : family === "digital" ? "#0d9488" :
    !onSelect && !standardAudio && !dimmed ? "#71717a" : input ? "#2b7fff" : "#00c950";
  const radius = hovered && onSelect ? 5 : target ? 4.3 : 3.5;
  const removeX = sideJack ? -Math.sign(x) * (width + inset + 7) : 0;
  const removeY = sideJack ? 0 : -Math.sign(y) * (depth + inset + 7);

  return (
    <Group
      x={jack.x}
      y={jack.y}
      listening={Boolean(onSelect)}
      opacity={dimmed ? 0.3 : 1}
      onClick={activate}
      onTap={activate}
      onMouseDown={event => { event.cancelBubble = true; }}
      onTouchStart={event => { if (event.evt.touches.length === 1) event.cancelBubble = true; }}
      onMouseEnter={event => {
        setHovered(true);
        const container = event.target.getStage()?.container();
        if (container) container.style.cursor = "pointer";
      }}
      onMouseLeave={event => {
        setHovered(false);
        const container = event.target.getStage()?.container();
        if (container) container.style.cursor = "";
      }}
    >
      {(selected || target) && (
        <Circle
          radius={radius + 2.5}
          stroke={selected ? "#fbbf24" : "#67e8f9"}
          strokeWidth={1.8}
          listening={false}
        />
      )}
      <Group x={labelX} y={labelY} rotation={rotation}>
        <Rect
          x={-width / 2}
          y={-height / 2}
          width={width}
          height={height}
          fill={selected ? "#713f12" : target ? "#155e75" : "rgba(17, 24, 39, 0.88)"}
          cornerRadius={2}
        />
        <Text
          text={text}
          x={-width / 2}
          y={-height / 2}
          width={width}
          height={height}
          align="center"
          verticalAlign="middle"
          fill="#f8fafc"
          fontSize={6}
          fontStyle="bold"
          wrap="none"
        />
      </Group>
      <Circle
        radius={radius}
        fill={color}
        stroke="#ffffff"
        strokeWidth={1}
        hitStrokeWidth={9}
      />
      {onDisconnect && (
        <Group x={removeX} y={removeY} onClick={disconnect} onTap={disconnect}>
          <Circle radius={4.5} fill="#7f1d1d" stroke="#fecaca" strokeWidth={0.8} hitStrokeWidth={4} />
          <Text
            x={-4.5} y={-4.5} width={9} height={9}
            align="center" verticalAlign="middle"
            text="×" fontSize={8} fontStyle="bold" fill="#fff"
            listening={false}
          />
        </Group>
      )}
    </Group>
  );
}


const BOX_PADDING = 4;
const CABLE_COLOR = "#3288ff";
const STEREO_CABLE_COLOR = "#00c950";
const CABLE_WIDTH = 1.8;

/* =========================================================
   PHYSICAL PEDAL OVERLAP
   ========================================================= */

type CanvasPort = ResolvedConnector & { port?: SignalPort; expression: boolean };

type PedalJacks = {
  inputs: PedalConnector[];
  outputs: PedalConnector[];
  ports: CanvasPort[];
};

const PORT_DIRECTIONS: Partial<Record<ConnectorType, SignalPort["kind"]>> = {
  input: "input", xlr_input: "input", output: "output", send: "output", return: "input",
  direct_output: "output", balanced_output: "output", xlr_output: "output",
  headphones: "output", aux_input: "input",
  midi_input: "input", midi_output: "output", midi_thru: "output",
  spdif_input: "input", spdif_output: "output",
  control_input: "input", control_output: "output",
};

function cableEndPath(jack: CableSegment["a"], next: CableSegment["b"]) {
  const length = Math.hypot(next.x - jack.x, next.y - jack.y);
  const fraction = Math.min(1, 5 / length);
  return orthogonalCablePath([
    jack,
    { x: jack.x + (next.x - jack.x) * fraction, y: jack.y + (next.y - jack.y) * fraction },
  ]);
}

function routeConnection(
  connection: SignalConnection,
  jacksByPedal: ReadonlyMap<number, PedalJacks>,
  boxesByPadding: ReturnType<typeof getPedalBox>[][],
  used: CableSegment[],
  topLaneOffset?: number
) {
  const { from, to, fromJack, toJack } = connection;
  const fromJacks = jacksByPedal.get(from);
  const toJacks = jacksByPedal.get(to);
  if (!fromJacks || !toJacks) return null;

  const source = fromJacks.ports.find(item => item.connector.id === fromJack);
  const target = toJacks.ports.find(item => item.connector.id === toJack);
  if (!source?.port || !target?.port || source.port.kind !== "output" ||
    !areSignalPortTypesCompatible(source.port, target.port)) return null;

  const signal = {
    expression: source.expression,
    stereo: !source.expression && !source.port.family &&
      (Boolean(connection.breakoutChannel) ||
        (source.port.channel === "stereo" && target.port.channel === "stereo")),
  };

  if (topLaneOffset !== undefined) {
    for (const boxes of boxesByPadding) {
      const points = routeTopSignalLane(source.jack, target.jack, boxes, used, topLaneOffset);
      if (points) return { points, ...signal };
    }
  }

  for (const constraints of used.length ? [used, []] : [used]) {
    const tightBoxes = boxesByPadding[boxesByPadding.length - 1];
    const centered = routeBetweenPedals(source.jack, target.jack, tightBoxes, constraints);
    if (centered) return { points: centered, ...signal };

    for (const boxes of boxesByPadding) {
      const points = routeSignalCable(source.jack, target.jack, boxes, constraints);
      if (points) return { points, ...signal };
    }
  }

  return null;
}

/* =========================================================
   PEDAL OBSTACLES
   ========================================================= */

function getPedalBox(
  pedal: AnyRow,
  size: Size,
  padding = BOX_PADDING
) {
  const rotation =
    ((Number(pedal.rotation) || 0) * Math.PI) / 180;

  const cos = Math.abs(Math.cos(rotation));
  const sin = Math.abs(Math.sin(rotation));

  const rotatedW =
    size.w * cos + size.h * sin;

  const rotatedH =
    size.w * sin + size.h * cos;

  return {
    id: pedal.instanceId,

    minX:
      Number(pedal.x) -
      rotatedW / 2 -
      padding,

    maxX:
      Number(pedal.x) +
      rotatedW / 2 +
      padding,

    minY:
      Number(pedal.y) -
      rotatedH / 2 -
      padding,

    maxY:
      Number(pedal.y) +
      rotatedH / 2 +
      padding,
  };
}

/* =========================================================
   AUTOMATIC SIGNAL CABLES
   ========================================================= */

export function AutomaticSignalCables({
  pedals,
  displaySizes,
  jackImagePlacements,
  connections,
  markerPedalIds,
  onConnectionsChange,
  onBlockedChange,
}: Props) {
  const groupRef = useRef<Konva.Group>(null);
  const [selectedPort, setSelectedPort] = useState<SignalPort | null>(null);

  useEffect(() => {
    setSelectedPort(null);
  }, [connections]);

  useEffect(() => {
    if (!selectedPort) return;
    const stage = groupRef.current?.getStage();
    const cancel = () => {
      setSelectedPort(null);
      onBlockedChange?.(false);
    };
    const onCanvasClick = (event: CanvasClick) => {
      if (event.target === stage) cancel();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") cancel();
    };

    stage?.on("click.signalPort tap.signalPort", onCanvasClick);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      stage?.off(".signalPort");
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [selectedPort, onBlockedChange]);

  useEffect(() => {
    const container = groupRef.current?.getStage()?.container();
    return () => { if (container?.style.cursor === "pointer") container.style.cursor = ""; };
  }, []);

  const jacksByPedal = useMemo(() => new Map<number, PedalJacks>(
    pedals.flatMap(pedal => {
      const size = displaySizes[pedal.instanceId];
      if (!size) return [];

      const category = String(pedal.type ?? "").trim().toLowerCase();
      const expressionController =
        /^(?:volume|expression)(?:\s*[/&-]\s*(?:volume|expression))?$/.test(category) ||
        /\bdvp[45]\b/i.test(String(pedal.name ?? ""));
      const connectors = parseConnectors(pedal.connectors) ?? [];
      const ports = connectors.flatMap(connector => {
        if (getConnectorFamily(connector.type) === "power") return [];
        const types = [connector.type, ...(connector.alternateTypes ?? [])];
        const expression = connector.type !== "input" && connector.type !== "xlr_input" && connector.type !== "output" &&
          types.some(type => type === "expression_input" || type === "expression_output");
        const kind = expression ? (expressionController ? "output" : "input") : PORT_DIRECTIONS[connector.type];
        const connectorFamily = getConnectorFamily(connector.type);
        const family = !expression &&
          (connectorFamily === "midi" || connectorFamily === "digital" || connectorFamily === "control")
          ? connectorFamily : undefined;
        const port: SignalPort | undefined = kind
          ? { pedalId: pedal.instanceId, jackId: connector.id, kind, expression, family, channel: connector.channel }
          : undefined;
        return [{ connector, jack: resolveConnectorPosition(pedal, size, connector, jackImagePlacements?.[pedal.instanceId]), port, expression }];
      });

      return [[pedal.instanceId, {
        ports,
        inputs: pedal.connectors_verified === true ? getAudioInputs(connectors) : [],
        outputs: pedal.connectors_verified === true ? getAudioOutputs(connectors) : [],
      }] as const];
    })
  ), [pedals, displaySizes, jackImagePlacements]);

  const physicalConnections = useMemo(() => {
    const ordered = connections ??
      getOrderedSignalConnections(getRecommendedSignalOrder(pedals));

    return ordered.flatMap(connection => {
      if (connection.fromJack && connection.toJack) return [connection];

      const source = jacksByPedal.get(connection.from);
      const target = jacksByPedal.get(connection.to);
      const pairs = getConnectorPairs(source?.outputs ?? [], target?.inputs ?? []);

      return pairs.length
        ? pairs.map(({ from, to, breakoutChannel }) => makeSignalConnection(
          connection.from, connection.to, from.id, to.id, breakoutChannel
        ))
        : [connection];
    });
  }, [connections, jacksByPedal, pedals]);

  const boxesByPadding = useMemo(() => [BOX_PADDING, 0].map(padding =>
    pedals.flatMap(pedal => {
      const size = displaySizes[pedal.instanceId];
      if (!size) return [];
      const box = getPedalBox(pedal, size, Math.max(padding, CABLE_WIDTH / 2));
      return [box.minX, box.minY, box.maxX, box.maxY].every(Number.isFinite) ? [box] : [];
    })
  ), [pedals, displaySizes]);

  function choosePort(port: SignalPort) {
    onBlockedChange?.(false);
    if (selectedPort && areSignalPortsCompatible(selectedPort, port)) {
      const next = connectSignalPorts(physicalConnections, selectedPort, port);
      if (!routeConnection(next[0], jacksByPedal, boxesByPadding, [])) {
        onBlockedChange?.(true);
        return;
      }
      onConnectionsChange?.(next);
      setSelectedPort(null);
      return;
    }

    if (!selectedPort || (selectedPort.pedalId === port.pedalId && selectedPort.jackId === port.jackId)) {
      setSelectedPort(selectedPort ? null : port);
    }
  }

  /* =====================================================
     COMPUTE CABLE ROUTES
     ===================================================== */

  const routes = useMemo(() => {
    const used: CableSegment[] = [];

    const stereoChannels = new Map<string, Set<string>>();
    const cableChannels = physicalConnections.map(connection => {
      const source = jacksByPedal.get(connection.from)?.ports.find(item => item.connector.id === connection.fromJack);
      const target = jacksByPedal.get(connection.to)?.ports.find(item => item.connector.id === connection.toJack);
      const channel = connection.breakoutChannel ?? source?.port?.channel;
      if ((channel !== "L" && channel !== "R") || (!connection.breakoutChannel && (
        source?.connector.type !== "output" ||
        (target?.connector.type !== "input" && target?.connector.type !== "xlr_input") ||
        channel !== target.port?.channel
      ))) return null;

      const key = `${connection.from}:${connection.to}`;
      const channels = stereoChannels.get(key) ?? new Set<string>();
      channels.add(channel);
      stereoChannels.set(key, channels);
      return { key, channel };
    });

    return physicalConnections.flatMap((connection, index) => {
      const stereo = cableChannels[index];
      const offset = stereo && stereoChannels.get(stereo.key)?.size === 2
        ? (stereo.channel === "R" ? 6 : 0) : undefined;
      const route = routeConnection(connection, jacksByPedal, boxesByPadding, used, offset);
      if (!route) return [];

      const segments = cableSegments(route.points);
      used.push(...segments);
      const first = segments[0];
      const last = segments[segments.length - 1];
      return [{
        connection,
        id: connection.id,
        color: route.expression ? "#a855f7" :
          route.stereo || offset !== undefined ? STEREO_CABLE_COLOR : CABLE_COLOR,
        data: orthogonalCablePath(route.points),
        endData: `${cableEndPath(first.a, first.b)} ${cableEndPath(last.b, last.a)}`,
      }];
    });
  }, [jacksByPedal, boxesByPadding, physicalConnections]);

  /* =====================================================
     SIGNAL FLOW ANIMATION
     ===================================================== */

  const hasRoutes = routes.length > 0;

  useEffect(() => {
    if (!hasRoutes || typeof window === "undefined") {
      return;
    }

    if (
      window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches
    ) {
      return;
    }

    let frame = 0;
    let start: number | undefined;
    let last = 0;

    const tick = (now: number) => {
      start ??= now;

      if (now - last >= 32) {
        last = now;

        const nodes =
          groupRef.current?.find<Konva.Path>(
            ".signal-flow"
          ) ?? [];

        let distance = 0;

        for (const node of nodes) {
          node.dashOffset(
            distance -
            (now - start) * 0.008
          );

          distance += node.getLength();
        }

        groupRef.current
          ?.getLayer()
          ?.batchDraw();
      }

      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
    };
  }, [hasRoutes]);

  /* =====================================================
     RENDER
     ===================================================== */

  return (
    <Group
      ref={groupRef}
      listening={Boolean(onConnectionsChange)}
    >
      {routes.map(route => {
        const stroke = selectedPort && matchesSignalPort(route.connection, selectedPort)
          ? "#fbbf24" : route.color;
        return (
          <Path
            key={route.id}
            data={route.data}
            name="signal-flow"
            stroke={stroke}
            strokeWidth={CABLE_WIDTH}
            dash={[7, 5]}
            lineCap="round"
            lineJoin="miter"
            listening={false}
          />
        );
      })}
      {routes.map(route => (
        <Path
          key={`ends:${route.id}`}
          data={route.endData}
          stroke={selectedPort && matchesSignalPort(route.connection, selectedPort)
            ? "#fbbf24" : route.color}
          strokeWidth={CABLE_WIDTH}
          lineCap="round"
          listening={false}
        />
      ))}
      {Array.from(jacksByPedal)
        .filter(([pedalId]) => !markerPedalIds || markerPedalIds.includes(pedalId))
        .flatMap(([pedalId, { ports }]) => {
          const labels = ports.map(item => ({ ...item, label: getJackLabel(item.connector, item.expression) }));

          const verticalEdges = new Set<number>();
          labels.forEach(({ jack, label }, index) => {
            if (isSideJack(jack)) return;
            const edge = Math.sign(jack.direction.y);
            const overlaps = labels.slice(index + 1).some(other =>
              !isSideJack(other.jack) &&
              edge === Math.sign(other.jack.direction.y) &&
              Math.abs(jack.y - other.jack.y) < JACK_LABEL_HEIGHT + JACK_LABEL_GAP &&
              Math.abs(jack.x - other.jack.x) < (label.width + other.label.width) / 2 + JACK_LABEL_GAP
            );
            if (overlaps) verticalEdges.add(edge);
          });

          return labels.map(({ connector, jack, port, expression, label }) => {
            const vertical = !isSideJack(jack) && verticalEdges.has(Math.sign(jack.direction.y));
            const selected = selectedPort !== null && selectedPort.pedalId === pedalId && selectedPort.jackId === connector.id;
            const target = Boolean(selectedPort && port && areSignalPortsCompatible(selectedPort, port));
            const dimmed = Boolean(selectedPort && !selected && !target);
            const connected = selected && port && physicalConnections.some(connection => matchesSignalPort(connection, port));

            return (
              <SignalJackMarker
                key={`${pedalId}:${connector.id}`}
                connector={connector}
                jack={jack}
                label={label}
                vertical={vertical}
                selected={selected}
                target={target}
                dimmed={dimmed}
                input={port?.kind === "input"}
                family={port?.family}
                expression={expression}
                onSelect={port && onConnectionsChange && !dimmed ? () => choosePort(port) : undefined}
                onDisconnect={port && connected && onConnectionsChange ? () => {
                  onConnectionsChange(disconnectSignalPorts(physicalConnections, port));
                  onBlockedChange?.(false);
                  setSelectedPort(null);
                } : undefined}
              />
            );
          });
        })}

    </Group>
  );
}
