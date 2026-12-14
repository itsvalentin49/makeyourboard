
export type Point = { x: number; y: number };

export type Jack = Point & {
    direction: Point;
    ownerId?: number;
};

export type Obstacle = {
    id?: number;
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
};

export type CableSegment = {
    a: Point;
    b: Point;
};

const GAP = 6;
const CORNER = 5;
const EPS = 1e-6;
const TURN_COST = 12;
const CROSSING_COST = 16;
const MIN_JACK_LEAD = 0.1;

export function cableSegments(
    points: Point[]
): CableSegment[] {
    return points.slice(1).map((b, i) => ({
        a: points[i],
        b,
    }));
}

const same = (a: Point, b: Point) =>
    Math.abs(a.x - b.x) < EPS &&
    Math.abs(a.y - b.y) < EPS;

const dist = (a: Point, b: Point) =>
    Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

function isOrthogonal(a: Point, b: Point) {
    return (
        Math.abs(a.x - b.x) < EPS ||
        Math.abs(a.y - b.y) < EPS
    );
}

function inside(p: Point, b: Obstacle) {
    return (
        p.x > b.minX + EPS &&
        p.x < b.maxX - EPS &&
        p.y > b.minY + EPS &&
        p.y < b.maxY - EPS
    );
}

/* =========================================================
   OBSTACLE COLLISIONS
   ========================================================= */

function clear(
    a: Point,
    b: Point,
    boxes: Obstacle[]
) {
    if (!isOrthogonal(a, b)) return false;

    return !boxes.some(o => {
        if (Math.abs(a.x - b.x) < EPS) {
            return (
                a.x > o.minX + EPS &&
                a.x < o.maxX - EPS &&
                Math.max(a.y, b.y) > o.minY + EPS &&
                Math.min(a.y, b.y) < o.maxY - EPS
            );
        }

        return (
            a.y > o.minY + EPS &&
            a.y < o.maxY - EPS &&
            Math.max(a.x, b.x) > o.minX + EPS &&
            Math.min(a.x, b.x) < o.maxX - EPS
        );
    });
}

/* =========================================================
   EXISTING CABLE COLLISIONS
   ========================================================= */

function cableClear(
    a: Point,
    b: Point,
    used: CableSegment[]
) {
    if (!isOrthogonal(a, b)) return false;

    const horizontal =
        Math.abs(a.y - b.y) < EPS;

    return used.every(({ a: c, b: d }) => {
        const otherHorizontal =
            Math.abs(c.y - d.y) < EPS;

        const lo = Math.min;
        const hi = Math.max;

        if (horizontal === otherHorizontal) {
            const gap = horizontal
                ? Math.abs(a.y - c.y)
                : Math.abs(a.x - c.x);

            const [p, q, r, s] = horizontal
                ? [a.x, b.x, c.x, d.x]
                : [a.y, b.y, c.y, d.y];

            return (
                gap >= GAP - EPS ||
                hi(p, q) < lo(r, s) - EPS ||
                hi(r, s) < lo(p, q) - EPS
            );
        }

        const h = horizontal
            ? { a, b }
            : { a: c, b: d };

        const v = horizontal
            ? { a: c, b: d }
            : { a, b };

        const x = v.a.x;
        const y = h.a.y;

        if (
            x < lo(h.a.x, h.b.x) - EPS ||
            x > hi(h.a.x, h.b.x) + EPS ||
            y < lo(v.a.y, v.b.y) - EPS ||
            y > hi(v.a.y, v.b.y) + EPS
        ) {
            return true;
        }

        const margin = horizontal
            ? Math.min(
                Math.abs(y - c.y),
                Math.abs(y - d.y)
            )
            : Math.min(
                Math.abs(x - c.x),
                Math.abs(x - d.x)
            );

        return margin >= CORNER + EPS;
    });
}

function crossingCount(
    a: Point,
    b: Point,
    used: CableSegment[]
): number {
    if (same(a, b)) return 0;

    const horizontal =
        Math.abs(a.y - b.y) < EPS;

    let count = 0;

    for (const { a: c, b: d } of used) {
        if (
            horizontal ===
            (Math.abs(c.y - d.y) < EPS)
        ) {
            continue;
        }

        const h = horizontal
            ? { a, b }
            : { a: c, b: d };

        const v = horizontal
            ? { a: c, b: d }
            : { a, b };

        const p = {
            x: v.a.x,
            y: h.a.y,
        };

        if (
            p.x < Math.min(h.a.x, h.b.x) - EPS ||
            p.x > Math.max(h.a.x, h.b.x) + EPS ||
            p.y < Math.min(v.a.y, v.b.y) - EPS ||
            p.y > Math.max(v.a.y, v.b.y) + EPS
        ) {
            continue;
        }

        count += same(p, a) || same(p, b)
            ? 0.5
            : 1;
    }

    return count;
}

function nearCable(
    p: Point,
    used: CableSegment[]
) {
    return used.some(({ a, b }) => {
        const x = Math.max(
            Math.min(a.x, b.x),
            Math.min(p.x, Math.max(a.x, b.x))
        );

        const y = Math.max(
            Math.min(a.y, b.y),
            Math.min(p.y, Math.max(a.y, b.y))
        );

        return (
            Math.hypot(p.x - x, p.y - y) <
            CORNER + EPS
        );
    });
}

/* =========================================================
   JACK DIRECTIONS AND ESCAPE DISTANCES
   ========================================================= */

function axisDirection(j: Jack): Point {
    const d = j.direction;

    if (Math.abs(d.x) >= Math.abs(d.y)) {
        return {
            x: d.x >= 0 ? 1 : -1,
            y: 0,
        };
    }

    return {
        x: 0,
        y: d.y >= 0 ? 1 : -1,
    };
}

function stub(
    j: Jack,
    length: number
): Point {
    const d = axisDirection(j);

    return {
        x: j.x + d.x * length,
        y: j.y + d.y * length,
    };
}

/**
 * The route must start OUTSIDE its own obstacle.
 * This distance depends on the actual padding.
 */
function escapeDistance(
    jack: Jack,
    boxes: Obstacle[]
): number {
    const owner = boxes.find(
        box =>
            jack.ownerId !== undefined &&
            box.id === jack.ownerId
    );

    if (!owner) return 0;

    const d = axisDirection(jack);

    let distance = 0;

    if (d.x > 0) {
        distance = owner.maxX - jack.x;
    } else if (d.x < 0) {
        distance = jack.x - owner.minX;
    } else if (d.y > 0) {
        distance = owner.maxY - jack.y;
    } else {
        distance = jack.y - owner.minY;
    }

    return Math.max(0, distance);
}

/* =========================================================
   SIMPLIFY ORTHOGONAL ROUTES
   ========================================================= */

function simplify(points: Point[]): Point[] {
    const out: Point[] = [];

    for (const p of points) {
        if (
            out.length &&
            same(out[out.length - 1], p)
        ) {
            continue;
        }

        while (out.length >= 2) {
            const a = out[out.length - 2];
            const b = out[out.length - 1];

            const straight =
                Math.abs(
                    dist(a, b) +
                    dist(b, p) -
                    dist(a, p)
                ) < EPS;

            const aligned =
                (
                    Math.abs(a.x - b.x) < EPS &&
                    Math.abs(b.x - p.x) < EPS
                ) ||
                (
                    Math.abs(a.y - b.y) < EPS &&
                    Math.abs(b.y - p.y) < EPS
                );

            if (straight && aligned) {
                out.pop();
            } else {
                break;
            }
        }

        out.push(p);
    }

    return out;
}

/* =========================================================
   RECTILINEAR PATHFINDING
   ========================================================= */

function search(
    start: Point,
    end: Point,
    boxes: Obstacle[],
    fromDir: Point,
    toDir: Point,
    used: CableSegment[]
): Point[] | null {
    const xs = [
        ...new Set([
            start.x,
            end.x,
            ...boxes.flatMap(b => [
                b.minX,
                b.maxX,
                b.minX - GAP,
                b.maxX + GAP,
            ]),
            ...used.flatMap(({ a, b }) => [
                a.x - GAP,
                a.x + GAP,
                b.x - GAP,
                b.x + GAP,
            ]),
        ]),
    ].sort((a, b) => a - b);

    const ys = [
        ...new Set([
            start.y,
            end.y,
            ...boxes.flatMap(b => [
                b.minY,
                b.maxY,
                b.minY - GAP,
                b.maxY + GAP,
            ]),
            ...used.flatMap(({ a, b }) => [
                a.y - GAP,
                a.y + GAP,
                b.y - GAP,
                b.y + GAP,
            ]),
        ]),
    ].sort((a, b) => a - b);

    const w = xs.length;
    const h = ys.length;

    const nodes = ys.flatMap(y =>
        xs.map(x => ({ x, y }))
    );

    const valid = nodes.map(
        p => !boxes.some(b => inside(p, b))
    );

    const s =
        ys.indexOf(start.y) * w +
        xs.indexOf(start.x);

    const t =
        ys.indexOf(end.y) * w +
        xs.indexOf(end.x);

    if (!valid[s] || !valid[t]) {
        return null;
    }

    if (s === t) return [start];

    const initial = fromDir.x ? 0 : 1;
    const startKey = s * 2 + initial;

    const costs = new Map<number, number>([
        [startKey, 0],
    ]);

    const parents = new Map<number, number>();
    const open = new Set<number>([startKey]);

    while (open.size) {
        let best = -1;
        let score = Infinity;

        for (const k of open) {
            const f =
                costs.get(k)! +
                dist(
                    nodes[Math.floor(k / 2)],
                    end
                );

            if (f < score) {
                best = k;
                score = f;
            }
        }

        open.delete(best);

        const i = Math.floor(best / 2);
        const axis = best % 2;
        const p = nodes[i];

        if (i === t) {
            const route: Point[] = [];
            let k: number | undefined = best;

            while (k !== undefined) {
                route.push(
                    nodes[Math.floor(k / 2)]
                );

                k = parents.get(k);
            }

            return route.reverse();
        }

        const x = i % w;
        const y = Math.floor(i / w);

        for (const [dx, dy] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
        ]) {
            const nx = x + dx;
            const ny = y + dy;

            if (
                nx < 0 ||
                nx >= w ||
                ny < 0 ||
                ny >= h
            ) {
                continue;
            }

            const j = ny * w + nx;
            const q = nodes[j];

            if (
                !valid[j] ||
                !clear(p, q, boxes) ||
                !cableClear(p, q, used)
            ) {
                continue;
            }

            if (
                i === s &&
                dx * fromDir.x +
                dy * fromDir.y <
                -EPS
            ) {
                continue;
            }

            if (
                j === t &&
                dx * toDir.x +
                dy * toDir.y >
                EPS
            ) {
                continue;
            }

            const nextAxis = dx ? 0 : 1;
            const key = j * 2 + nextAxis;

            if (
                axis !== nextAxis &&
                nearCable(p, used)
            ) {
                continue;
            }

            if (
                j === t &&
                nextAxis !== (toDir.x ? 0 : 1) &&
                nearCable(q, used)
            ) {
                continue;
            }

            const cost =
                costs.get(best)! +
                dist(p, q) +
                (axis === nextAxis ? 0 : TURN_COST) +
                CROSSING_COST *
                crossingCount(p, q, used);

            if (
                cost <
                (costs.get(key) ?? Infinity)
            ) {
                costs.set(key, cost);
                parents.set(key, best);
                open.add(key);
            }
        }
    }

    return null;
}

/* =========================================================
   MAIN ROUTER
   ========================================================= */

function routeThroughClearLane(
    from: Jack,
    to: Jack,
    boxes: Obstacle[],
    fromOthers: Obstacle[],
    toOthers: Obstacle[],
    fromMinimum: number,
    toMinimum: number
): Point[] | null {
    const fromDir = axisDirection(from);
    const toDir = axisDirection(to);
    const xs = boxes.flatMap(box => [box.minX - GAP, box.maxX + GAP, box.minX, box.maxX]);
    const ys = boxes.flatMap(box => [box.minY - GAP, box.maxY + GAP, box.minY, box.maxY]);

    for (const [extraFrom, extraTo] of [[1, 1], [0, 1], [1, 0], [0, 0]]) {
        const a = stub(from, Math.max(MIN_JACK_LEAD, fromMinimum + extraFrom));
        const b = stub(to, Math.max(MIN_JACK_LEAD, toMinimum + extraTo));
        if (!clear(from, a, fromOthers) || !clear(to, b, toOthers)) continue;

        const routes = [
            ...[a.x, b.x, ...xs].map(x => [a, { x, y: a.y }, { x, y: b.y }, b]),
            ...[a.y, b.y, ...ys].map(y => [a, { x: a.x, y }, { x: b.x, y }, b]),
        ];

        let best: Point[] | null = null;
        let bestCost = Infinity;
        for (const route of routes) {
            const legs = cableSegments(route).filter(({ a, b }) => !same(a, b));
            if (legs.some(({ a, b }) => !clear(a, b, boxes))) continue;

            const first = legs[0];
            const last = legs[legs.length - 1];
            if (first && (first.b.x - first.a.x) * fromDir.x + (first.b.y - first.a.y) * fromDir.y < -EPS) continue;
            if (last && (last.b.x - last.a.x) * toDir.x + (last.b.y - last.a.y) * toDir.y > EPS) continue;

            const points = simplify([from, ...route, to]);
            const segments = cableSegments(points);
            if (!segments.length || segments.some(({ a, b }, i) =>
                !isOrthogonal(a, b) || (i > 0 && isOrthogonal(segments[i - 1].a, b))
            )) continue;

            const cost = segments.reduce((total, { a, b }) => total + dist(a, b), 0) +
                TURN_COST * (segments.length - 1);
            if (cost < bestCost) {
                best = points;
                bestCost = cost;
            }
        }
        if (best) return best;
    }
    return null;
}

export function routeBetweenPedals(
    from: Jack,
    to: Jack,
    boxes: Obstacle[],
    used: CableSegment[]
): Point[] | null {
    const start = axisDirection(from).x ? from : to;
    const end = start === from ? to : from;
    const startDir = axisDirection(start);
    const endDir = axisDirection(end);
    if (!startDir.x || (endDir.x && endDir.x === startDir.x)) return null;

    const startBox = boxes.find(box => box.id !== undefined && box.id === start.ownerId);
    const endBox = boxes.find(box => box.id !== undefined && box.id === end.ownerId);
    if (!startBox || !endBox) return null;

    const right = startDir.x > 0;
    const near = right ? startBox.maxX : startBox.minX;
    const far = right ? endBox.minX : endBox.maxX;
    if ((far - near) * startDir.x < EPS) return null;
    if (Math.max(startBox.minY, endBox.minY) >= Math.min(startBox.maxY, endBox.maxY)) return null;

    const x = (near + far) / 2;
    if ((x - start.x) * startDir.x < MIN_JACK_LEAD) return null;
    const firstTurn = { x, y: start.y };
    let points: Point[];

    if (endDir.x) {
        if ((x - end.x) * endDir.x < MIN_JACK_LEAD) return null;
        points = simplify([start, firstTurn, { x, y: end.y }, end]);
    } else {
        const lead = Math.max(13, escapeDistance(end, boxes) + 3);
        const endTurn = stub(end, lead);
        if ((endTurn.y - start.y) * endDir.y <= EPS) return null;
        points = simplify([start, firstTurn, { x, y: endTurn.y }, endTurn, end]);
    }

    if (start !== from) points.reverse();

    const segments = cableSegments(points);
    if (segments.some(({ a, b }, i) => {
        const obstacles = boxes.filter(box =>
            !(i === 0 && box.id === from.ownerId) &&
            !(i === segments.length - 1 && box.id === to.ownerId)
        );
        return !clear(a, b, obstacles) || !cableClear(a, b, used);
    }) || points.slice(1, -1).some(point => nearCable(point, used))) return null;

    return points;
}

export function routeTopSignalLane(
    from: Jack,
    to: Jack,
    boxes: Obstacle[],
    used: CableSegment[],
    offset: number
): Point[] | null {
    if (axisDirection(from).y !== -1 || axisDirection(to).y !== -1 ||
        Math.abs(from.x - to.x) < EPS) return null;

    const y = Math.min(
        from.y - Math.max(13, escapeDistance(from, boxes) + 3),
        to.y - Math.max(13, escapeDistance(to, boxes) + 3)
    ) - offset;
    const a = { x: from.x, y };
    const b = { x: to.x, y };
    const fromOthers = boxes.filter(box => box.id === undefined || box.id !== from.ownerId);
    const toOthers = boxes.filter(box => box.id === undefined || box.id !== to.ownerId);

    if (
        !clear(from, a, fromOthers) || !clear(a, b, boxes) || !clear(b, to, toOthers) ||
        !cableClear(from, a, used) || !cableClear(a, b, used) || !cableClear(b, to, used) ||
        nearCable(a, used) || nearCable(b, used)
    ) return null;

    return [from, a, b, to];
}

function centerRouteInGaps(
    points: Point[],
    boxes: Obstacle[],
    fromOthers: Obstacle[],
    toOthers: Obstacle[],
    used: CableSegment[],
    preferredFrom: number,
    preferredTo: number
): Point[] {
    const route = [...points];
    const last = route.length - 1;
    const minimumFrom = Math.min(preferredFrom, dist(route[0], route[1]));
    const minimumTo = Math.min(preferredTo, dist(route[last - 1], route[last]));

    for (let i = 1; i < last - 1; i++) {
        const a = route[i];
        const b = route[i + 1];
        const vertical = Math.abs(a.x - b.x) < EPS;
        const axis = vertical ? "x" : "y";
        const along = vertical ? "y" : "x";
        const coordinate = a[axis];
        const start = Math.min(a[along], b[along]);
        const end = Math.max(a[along], b[along]);
        let lower = -Infinity;
        let upper = Infinity;

        for (const box of boxes) {
            const alongMin = vertical ? box.minY : box.minX;
            const alongMax = vertical ? box.maxY : box.maxX;
            if (alongMax <= start + EPS || alongMin >= end - EPS) continue;

            const min = vertical ? box.minX : box.minY;
            const max = vertical ? box.maxX : box.maxY;
            if (max <= coordinate + EPS) lower = Math.max(lower, max);
            if (min >= coordinate - EPS) upper = Math.min(upper, min);
        }

        if (!Number.isFinite(lower) || !Number.isFinite(upper)) continue;

        const middle = (lower + upper) / 2;
        const candidates = [middle];
        let lowerCable = lower;
        let upperCable = upper;

        for (const segment of used) {
            const position = segment.a[axis];
            if (Math.abs(position - segment.b[axis]) >= EPS ||
                Math.max(segment.a[along], segment.b[along]) <= start + EPS ||
                Math.min(segment.a[along], segment.b[along]) >= end - EPS) continue;
            if (position < coordinate) lowerCable = Math.max(lowerCable, position + GAP);
            if (position > coordinate) upperCable = Math.min(upperCable, position - GAP);
        }

        if (lowerCable < upperCable) candidates.push((lowerCable + upperCable) / 2);

        const prev = route[i - 1];
        const next = route[i + 2];
        for (const position of candidates) {
            if (Math.abs(position - coordinate) < EPS ||
                Math.abs(position - middle) >= Math.abs(coordinate - middle) - EPS) continue;

            // Keep both turns and the directions of the two adjoining runs.
            if ((a[axis] - prev[axis]) * (position - prev[axis]) <= EPS ||
                (next[axis] - b[axis]) * (next[axis] - position) <= EPS) continue;

            const movedA = { ...a, [axis]: position };
            const movedB = { ...b, [axis]: position };
            if ((i === 1 && dist(prev, movedA) < minimumFrom - EPS) ||
                (i + 2 === last && dist(movedB, next) < minimumTo - EPS)) continue;

            if (!clear(prev, movedA, i === 1 ? fromOthers : boxes) ||
                !clear(movedA, movedB, boxes) ||
                !clear(movedB, next, i + 2 === last ? toOthers : boxes) ||
                !cableClear(prev, movedA, used) || !cableClear(movedA, movedB, used) ||
                !cableClear(movedB, next, used) || nearCable(movedA, used) || nearCable(movedB, used)) continue;

            route[i] = movedA;
            route[i + 1] = movedB;
            break;
        }
    }

    return route;
}

export function routeSignalCable(
    from: Jack,
    to: Jack,
    boxes: Obstacle[],
    used: CableSegment[] = []
): Point[] | null {
    if (
        ![from.x, from.y, to.x, to.y].every(Number.isFinite) ||
        boxes.some(box =>
            ![box.minX, box.maxX, box.minY, box.maxY].every(Number.isFinite)
        )
    ) {
        return null;
    }

    const fromDir = axisDirection(from);
    const toDir = axisDirection(to);

    // Leads can end on the obstacle boundary when space is tight.
    const fromMinimum = escapeDistance(
        from,
        boxes
    );

    const toMinimum = escapeDistance(
        to,
        boxes
    );

    const fromOthers = boxes.filter(o => o.id === undefined || o.id !== from.ownerId);
    const toOthers = boxes.filter(o => o.id === undefined || o.id !== to.ownerId);
    // Leave enough straight cable to distinguish nearby connectors.
    const preferredFrom = Math.max(fromMinimum + 3, fromDir.y ? 13 : 10);
    const preferredTo = Math.max(toMinimum + 3, toDir.y ? 13 : 10);
    const leadPairs = [
        [preferredFrom, preferredTo],
        [fromMinimum + 3, preferredTo],
        [preferredFrom, toMinimum + 3],
        ...[
            [3, 3], [1, 1], [0, 0], [3, 0], [0, 3],
            [5, 5], [13, 13], [25, 25], [5, 0], [0, 5], [13, 0], [0, 13], [25, 0], [0, 25],
        ].map(([fromExtra, toExtra]) => [fromMinimum + fromExtra, toMinimum + toExtra]),
    ];
    const seenLeads = new Set<string>();

    for (const [fromLength, toLength] of leadPairs) {
        const key = `${fromLength}:${toLength}`;
        if (seenLeads.has(key)) continue;
        seenLeads.add(key);

        const a = stub(from, Math.max(MIN_JACK_LEAD, fromLength));
        const b = stub(to, Math.max(MIN_JACK_LEAD, toLength));

        if (
            !clear(from, a, fromOthers) ||
            !clear(to, b, toOthers) ||
            !cableClear(from, a, used) ||
            !cableClear(to, b, used) ||
            nearCable(a, used) ||
            nearCable(b, used)
        ) {
            continue;
        }

        const route = search(
            a,
            b,
            boxes,
            fromDir,
            toDir,
            used
        );

        if (!route) continue;

        const points = simplify([
            from,
            ...route,
            to,
        ]);

        const segments = cableSegments(points);

        if (
            !segments.length ||
            segments.some(({ a, b }, i) =>
                !cableClear(a, b, used) ||
                // Simplification already removed straight continuations.
                // Consecutive segments on the same axis reverse direction.
                (i > 0 && isOrthogonal(segments[i - 1].a, b))
            ) ||
            points.slice(1, -1).some(p => nearCable(p, used))
        ) {
            continue;
        }

        return centerRouteInGaps(points, boxes, fromOthers, toOthers, used, preferredFrom, preferredTo);
    }

    if (used.length) return null;
    const fallback = routeThroughClearLane(from, to, boxes, fromOthers, toOthers, fromMinimum, toMinimum);
    return fallback && centerRouteInGaps(fallback, boxes, fromOthers, toOthers, used, preferredFrom, preferredTo);
}

export function orthogonalCablePath(points: Point[]): string {
    return points.map(({ x, y }, i) =>
        `${i === 0 ? "M" : "L"} ${x} ${y}`
    ).join(" ");
}
