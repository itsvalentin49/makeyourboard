
"use client";

import { useState, useRef, useEffect, useLayoutEffect, useMemo } from "react";
import type { PointerEvent } from "react";

import {
    Plus,
    Trash2,
    Copy,
    ClipboardPaste,
    ChevronLeft,
    ChevronRight,
    Save,
    Cable,
    Search,
    Sun,
    Moon,
    Layers,
    Check,
    X,
} from "lucide-react";

import {
    CONNECTOR_TYPES,
    CONNECTOR_FORMATS,
    CONNECTOR_LABELS,
    createConnector,
    getConnectorPoint,
    getAudioInputs,
    getConnectorColor,
    getCompactConnectorLabel,
    getConnectorLabel,
    getDefaultConnectorFormat,
    parseConnectors,
} from "@/utils/connectors";

import type {
    PedalConnector,
    ConnectorType,
    ConnectorFormat,
    ConnectorSide,
    ConnectorChannel,
} from "@/utils/connectors";

import reviewedPedalIds from "@/utils/jackReviewPedalIds.json";
import styles from "./JackPositionEditor.module.css";

/* =========================================================
   TYPES
   ========================================================= */

export type CalibrationPedal = {
    id: string | number;
    brand: string;
    name: string;
    width: number;
    depth: number;
    image?: string | null;
    image_url?: string | null;
    photo?: string | null;
    connectors?: unknown;
    connectors_verified?: boolean;
    year?: string | null;
};

type Props = {
    pedals: CalibrationPedal[];

    onSave: (
        id: string | number,
        connectors: PedalConnector[],
        verified: boolean
    ) => Promise<void>;

    onSaveMultiple: (
        ids: (string | number)[],
        connectors: PedalConnector[],
        verified: boolean
    ) => Promise<void>;
};

const STATUS_LABELS = {
    verified: "Verified (green)",
    reviewed: "Awaiting validation (orange)",
    pending: "Not reviewed (black)",
};

type Status = keyof typeof STATUS_LABELS;
type Filter = Status | "all";
type SortOrder = "alphabetical" | "newest" | "oldest";

/* =========================================================
   CALIBRATION STATUS
   ========================================================= */

const reviewedPedals = new Set(reviewedPedalIds);

function getStatus(pedal: CalibrationPedal): Status {
    const wasReviewed = reviewedPedals.has(String(pedal.id));
    const verified = pedal.connectors_verified === true;
    const connectors = verified || wasReviewed
        ? parseConnectors(pedal.connectors)
        : null;

    if (verified && connectors) return "verified";
    return wasReviewed && connectors?.length ? "reviewed" : "pending";
}

function matchesStatusFilter(status: Status, filter: Filter) {
    return filter === "all" || status === filter;
}

function StatusFilterOptions() {
    return (
        <>
            <option value="all">All pedals</option>
            {Object.entries(STATUS_LABELS).map(([status, label]) => (
                <option key={status} value={status}>{label}</option>
            ))}
        </>
    );
}

function ConnectorStatusDot({ status }: { status: Status }) {
    const label = STATUS_LABELS[status];

    return <span className={styles.statusDot} data-status={status} role="img" aria-label={label} title={label} />;
}

/* =========================================================
   MAIN COMPONENT
   ========================================================= */

const DEFAULT_PREVIEW_ZOOM = { scale: 1, x: 0, y: 0 };

function zoomPreview(
    current: typeof DEFAULT_PREVIEW_ZOOM,
    delta: number,
    x: number,
    y: number
) {
    const scale = Math.min(4, Math.max(1, current.scale * Math.exp(-delta * 0.002)));
    if (scale === current.scale) return current;
    if (scale === 1) return DEFAULT_PREVIEW_ZOOM;

    const ratio = scale / current.scale;
    return {
        scale,
        x: x - (x - current.x) * ratio,
        y: y - (y - current.y) * ratio,
    };
}

export default function JackPositionEditor({
    pedals,
    onSave,
    onSaveMultiple,
}: Props) {
    const [query, setQuery] = useState("");
    const [filter, setFilter] = useState<Filter>("all");
    const [sortOrder, setSortOrder] = useState<SortOrder>("newest");

    const [selectedPedal, setSelectedPedal] =
        useState<CalibrationPedal | null>(null);

    const [connectors, setConnectors] =
        useState<PedalConnector[]>([]);

    const [activeId, setActiveId] =
        useState<string | null>(null);

    const [saving, setSaving] = useState(false);
    const [dirty, setDirty] = useState(false);
    const [linkInOut, setLinkInOut] = useState(false);
    const [message, setMessage] = useState("");
    const [copyFeedback, setCopyFeedback] = useState(false);
    const [pasteFeedback, setPasteFeedback] = useState(false);
    const [saveFeedback, setSaveFeedback] = useState(false);
    const [bulkFeedback, setBulkFeedback] = useState<number | null>(null);
    const [previewZoom, setPreviewZoom] = useState(DEFAULT_PREVIEW_ZOOM);

    useEffect(() => {
        if (!saveFeedback) return;
        const timer = window.setTimeout(() => setSaveFeedback(false), 1500);
        return () => window.clearTimeout(timer);
    }, [saveFeedback]);

    useEffect(() => {
        if (!copyFeedback) return;

        const timer = window.setTimeout(
            () => setCopyFeedback(false),
            1500
        );

        return () => window.clearTimeout(timer);
    }, [copyFeedback]);

    useEffect(() => {
        if (!pasteFeedback) return;

        const timer = window.setTimeout(
            () => setPasteFeedback(false),
            1500
        );

        return () => window.clearTimeout(timer);
    }, [pasteFeedback]);

    useEffect(() => {
        if (bulkFeedback === null) return;
        const timer = window.setTimeout(() => setBulkFeedback(null), 1500);
        return () => window.clearTimeout(timer);
    }, [bulkFeedback]);

    const [darkMode, setDarkMode] = useState(true);

    const [bulkOpen, setBulkOpen] = useState(false);
    const [bulkQuery, setBulkQuery] = useState("");
    const [bulkFilter, setBulkFilter] = useState<Filter>("all");
    const [bulkSameBrand, setBulkSameBrand] = useState(true);
    const [bulkSameSize, setBulkSameSize] = useState(true);

    const [bulkIds, setBulkIds] =
        useState<(string | number)[]>([]);

    useEffect(() => {
        const saved = localStorage.getItem(
            "myb-connectors-theme"
        );

        if (saved !== null) {
            setDarkMode(saved === "dark");
        }
    }, []);

    function toggleTheme() {
        const next = !darkMode;

        setDarkMode(next);

        localStorage.setItem(
            "myb-connectors-theme",
            next ? "dark" : "light"
        );
    }


    const [copiedConnectors, setCopiedConnectors] =
        useState<PedalConnector[] | null>(null);

    const previewRef = useRef<HTMLDivElement>(null);
    const viewportRef = useRef<HTMLDivElement>(null);
    const [isPanningPreview, setIsPanningPreview] = useState(false);
    const previewGesture = useRef<{
        pointerId: number;
        x: number;
        y: number;
        startedOnPedal: boolean;
        moved: boolean;
    } | null>(null);
    const hasPreview = selectedPedal !== null;

    useEffect(() => {
        const viewport = viewportRef.current;
        if (!viewport) return;

        const onWheel = (event: WheelEvent) => {
            if (!event.deltaY || event.ctrlKey || event.metaKey) return;
            event.preventDefault();

            const rect = viewport.getBoundingClientRect();
            const x = event.clientX - rect.left - rect.width / 2;
            const y = event.clientY - rect.top - rect.height / 2;
            const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rect.height : 1;
            setPreviewZoom(current => zoomPreview(current, event.deltaY * unit, x, y));
        };

        viewport.addEventListener("wheel", onWheel, { passive: false });
        return () => viewport.removeEventListener("wheel", onWheel);
    }, [hasPreview]);

    useLayoutEffect(() => {
        const preview = previewRef.current;
        if (!preview) return;

        let frame = 0;

        const arrangeLabels = () => {
            const labels = Array.from(
                preview.querySelectorAll<HTMLElement>(
                    `.${styles.markerLabel}`
                )
            );

            // Reset all offsets before measuring.
            labels.forEach(label => {
                label.style.translate = "0px 0px";
                label.style.removeProperty("--jack-label-offset");
            });

            const placed: Array<{
                left: number;
                right: number;
                top: number;
                bottom: number;
            }> = [];

            // Process labels in their physical order.
            const sorted = labels.sort((a, b) => {
                const markerA = a.parentElement?.getBoundingClientRect();
                const markerB = b.parentElement?.getBoundingClientRect();

                if (!markerA || !markerB) return 0;

                const sideA = a.dataset.side ?? "Top";
                const sideB = b.dataset.side ?? "Top";

                const priority = (side: string) =>
                    side === "Top" ? 0 :
                        side === "Down" ? 1 :
                            side === "L" ? 2 : 3;

                if (sideA !== sideB) {
                    return priority(sideA) - priority(sideB);
                }

                return sideA === "Top" || sideA === "Down"
                    ? markerA.left - markerB.left
                    : markerA.top - markerB.top;
            });

            const horizontalGap = 4 * previewZoom.scale;
            const verticalGap = 4 * previewZoom.scale;

            for (const label of sorted) {
                const rect = label.getBoundingClientRect();
                const side = label.dataset.side ?? "Top";

                for (let level = 0; level < 30; level++) {
                    let dx = 0;
                    let dy = 0;

                    const distance = level * (
                        (side === "Top" || side === "Down")
                            ? rect.height + verticalGap
                            : rect.width + horizontalGap
                    );

                    if (side === "Top") {
                        dy = -distance;
                    } else if (side === "Down") {
                        dy = distance;
                    } else if (side === "L") {
                        dx = -distance;
                    } else {
                        dx = distance;
                    }

                    const candidate = {
                        left: rect.left + dx,
                        right: rect.right + dx,
                        top: rect.top + dy,
                        bottom: rect.bottom + dy,
                    };

                    const collision = placed.some(other =>
                        candidate.left < other.right + horizontalGap &&
                        candidate.right > other.left - horizontalGap &&
                        candidate.top < other.bottom + verticalGap &&
                        candidate.bottom > other.top - verticalGap
                    );

                    if (!collision) {
                        const scale = previewZoom.scale;
                        label.style.translate = `${dx / scale}px ${dy / scale}px`;
                        label.style.setProperty("--jack-label-offset", `${distance / scale}px`);
                        placed.push(candidate);
                        break;
                    }
                }
            }
        };

        const schedule = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(arrangeLabels);
        };

        const observer = new ResizeObserver(schedule);
        observer.observe(preview);

        schedule();

        return () => {
            cancelAnimationFrame(frame);
            observer.disconnect();
        };
    }, [connectors, selectedPedal, previewZoom.scale]);

    const draggingId = useRef<string | null>(null);

    /* =========================================================
       FILTERS
       ========================================================= */

    const pedalStatuses = useMemo(
        () => new Map(pedals.map(pedal => [pedal.id, getStatus(pedal)])),
        [pedals]
    );

    const filteredPedals = pedals
        .filter(pedal => {
            const searchable =
                `${pedal.brand} ${pedal.name}`.toLowerCase();

            const matchesQuery = searchable.includes(
                query.trim().toLowerCase()
            );

            const matchesFilter =
                matchesStatusFilter(pedalStatuses.get(pedal.id) ?? "pending", filter);

            return matchesQuery && matchesFilter;
        })
        .sort((a, b) => {
            const alphabetical =
                a.brand.localeCompare(b.brand) ||
                a.name.localeCompare(b.name);

            if (sortOrder === "alphabetical") {
                return alphabetical;
            }

            const dateA = a.year ?? "";
            const dateB = b.year ?? "";

            // Products without a date always appear last.
            if (!dateA && !dateB) return alphabetical;
            if (!dateA) return 1;
            if (!dateB) return -1;

            const difference = dateA.localeCompare(dateB);

            return (
                sortOrder === "newest"
                    ? -difference
                    : difference
            ) || alphabetical;
        });

    const selectedIndex = filteredPedals.findIndex(
        pedal => pedal.id === selectedPedal?.id
    );

    const activeConnector = connectors.find(
        connector => connector.id === activeId
    );

    /* =========================================================
       SELECT PEDAL
       ========================================================= */

    function loadPedal(pedal: CalibrationPedal) {
        const data = parseConnectors(pedal.connectors) ?? [];

        setSelectedPedal(pedal);
        setPreviewZoom(DEFAULT_PREVIEW_ZOOM);
        setSaveFeedback(false);
        setBulkFeedback(null);
        setConnectors(structuredClone(data));
        setActiveId(data[0]?.id ?? null);
        setDirty(false);
        setMessage("");
        setLinkInOut(false);
    }

    function selectPedal(pedal: CalibrationPedal) {
        if (saving) return;

        if (
            dirty &&
            !window.confirm("Discard unsaved changes?")
        ) {
            return;
        }

        loadPedal(pedal);
    }

    function navigate(direction: number) {
        const next = filteredPedals[selectedIndex + direction];

        if (next) {
            selectPedal(next);
        }
    }

    /* =========================================================
       UPDATE CONNECTOR
       ========================================================= */

    function updateConnector(
        id: string,
        changes: Partial<PedalConnector>
    ) {
        setConnectors(previous => {
            const current = previous.find(
                connector => connector.id === id
            );

            if (!current) return previous;

            const updated: PedalConnector = {
                ...current,
                ...changes,
            };

            if (
                changes.type !== undefined ||
                changes.channel !== undefined ||
                changes.loop !== undefined ||
                changes.alternateTypes !== undefined
            ) {
                updated.alternateTypes = [
                    ...new Set(updated.alternateTypes ?? []),
                ].filter(type =>
                    type !== updated.type &&
                    CONNECTOR_LABELS[type] !== CONNECTOR_LABELS[updated.type]
                );

                updated.label = getConnectorLabel(
                    updated.type,
                    updated.channel,
                    updated.loop,
                    updated.alternateTypes
                );
            }

            const inputs = getAudioInputs(previous);

            const outputs = previous.filter(
                connector => connector.type === "output"
            );

            const linkedConnector =
                inputs.includes(current)
                    ? outputs[0]
                    : current.type === "output"
                        ? inputs[0]
                        : undefined;

            const canLink =
                linkInOut &&
                (
                    changes.position !== undefined ||
                    changes.side !== undefined
                ) &&
                updated.type === current.type &&
                updated.channel === "mono" &&
                linkedConnector?.channel === "mono" &&
                inputs.length === 1 &&
                outputs.length === 1;

            return previous.map(connector => {
                if (connector.id === id) {
                    return updated;
                }

                if (
                    canLink &&
                    linkedConnector &&
                    connector.id === linkedConnector.id
                ) {
                    // Mono : jacks latéraux opposés.
                    if (updated.side === "L" || updated.side === "R") {
                        return {
                            ...connector,
                            side: updated.side === "L" ? "R" as const : "L" as const,
                            position: updated.position,
                        };
                    }

                    // Top Mono : jacks symétriques.
                    if (updated.side === "Top" || updated.side === "Down") {
                        return {
                            ...connector,
                            side: updated.side,
                            position: Math.round(
                                (100 - updated.position) * 10
                            ) / 10,
                        };
                    }
                }

                return connector;
            });
        });

        setDirty(true);
    }

    /* =========================================================
       ADD CONNECTOR
       ========================================================= */

    function addConnector(
        type: ConnectorType = "input",
        side: ConnectorSide = "Top",
        position = 50,
        channel: ConnectorChannel | null = null
    ) {
        const connector = createConnector(
            type,
            side,
            position,
            channel
        );

        setConnectors(previous => [
            ...previous,
            connector,
        ]);

        setActiveId(connector.id);
        setDirty(true);

    }

    function duplicateConnector(connector: PedalConnector) {
        if (saving) return;

        const copy = { ...structuredClone(connector), id: crypto.randomUUID() };
        setConnectors(previous => {
            const index = previous.findIndex(item => item.id === connector.id);
            if (index === -1) return previous;

            return [...previous.slice(0, index + 1), copy, ...previous.slice(index + 1)];
        });
        setActiveId(copy.id);
        setDirty(true);
    }

    /* =========================================================
       DELETE CONNECTOR
       ========================================================= */

    function deleteConnector(id: string) {
        setConnectors(previous =>
            previous.filter(connector => connector.id !== id)
        );

        if (activeId === id) {
            setActiveId(null);
        }

        setDirty(true);

    }


    /* =========================================================
       QUICK PRESETS
       ========================================================= */

    function applyPreset(
        preset: "mono" | "stereo" | "top" | "top_stereo"
    ) {
        let next: PedalConnector[] = [];

        switch (preset) {
            case "mono":
                next = [
                    createConnector("input", "R", 50, "mono"),
                    createConnector("output", "L", 50, "mono"),
                ];
                break;

            case "stereo":
                next = [
                    createConnector("input", "R", 65, "L"),
                    createConnector("input", "R", 35, "R"),
                    createConnector("output", "L", 65, "L"),
                    createConnector("output", "L", 35, "R"),
                ];
                break;

            case "top":
                next = [
                    createConnector("input", "Top", 80, "mono"),
                    createConnector("output", "Top", 20, "mono"),
                ];
                break;

            case "top_stereo":
                next = [
                    createConnector("output", "Top", 10, "R"),
                    createConnector("output", "Top", 30, "L"),
                    createConnector("power_input", "Top", 50, null),
                    createConnector("input", "Top", 70, "R"),
                    createConnector("input", "Top", 90, "L"),
                ];
                break;
        }

        if (preset !== "top_stereo") {
            next.push(
                createConnector("power_input", "Top", 50, null)
            );
        }

        setLinkInOut(preset === "mono");

        setConnectors(next);
        setActiveId(next[0]?.id ?? null);
        setDirty(true);
    }

    /* =========================================================
       POINTER POSITION
       ========================================================= */

    function getPointerPosition(
        clientX: number,
        clientY: number
    ): {
        side: ConnectorSide;
        position: number;
    } | null {
        const element = previewRef.current;

        if (!element) return null;

        const rect = element.getBoundingClientRect();

        if (!rect.width || !rect.height) return null;

        const x = Math.max(
            0,
            Math.min(1, (clientX - rect.left) / rect.width)
        );

        const y = Math.max(
            0,
            Math.min(1, (clientY - rect.top) / rect.height)
        );

        const distances: {
            side: ConnectorSide;
            distance: number;
        }[] = [
                { side: "L", distance: x * rect.width },
                { side: "R", distance: (1 - x) * rect.width },
                { side: "Top", distance: y * rect.height },
                { side: "Down", distance: (1 - y) * rect.height },
            ];

        distances.sort((a, b) => a.distance - b.distance);

        const side = distances[0].side;

        const position =
            side === "L" || side === "R" ? y : x;

        return {
            side,
            position: Math.round(position * 1000) / 10,
        };
    }

    /* =========================================================
       PLACE CONNECTOR
       ========================================================= */

    function handlePreviewPointerDown(event: PointerEvent<HTMLDivElement>) {
        if (!event.isPrimary || event.button !== 0 || previewGesture.current) return;

        previewGesture.current = {
            pointerId: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            startedOnPedal: previewRef.current?.contains(event.target as Node) ?? false,
            moved: false,
        };
        event.currentTarget.setPointerCapture(event.pointerId);
    }

    function handlePreviewPointerMove(event: PointerEvent<HTMLDivElement>) {
        const gesture = previewGesture.current;
        if (!gesture || gesture.pointerId !== event.pointerId) return;

        const dx = event.clientX - gesture.x;
        const dy = event.clientY - gesture.y;
        if (!gesture.moved && Math.hypot(dx, dy) < 4) return;

        if (!gesture.moved) {
            gesture.moved = true;
            setIsPanningPreview(true);
        }
        gesture.x = event.clientX;
        gesture.y = event.clientY;
        setPreviewZoom(current => ({ ...current, x: current.x + dx, y: current.y + dy }));
    }

    function handlePreviewPointerEnd(event: PointerEvent<HTMLDivElement>) {
        const gesture = previewGesture.current;
        if (!gesture || gesture.pointerId !== event.pointerId) return;

        previewGesture.current = null;
        setIsPanningPreview(false);
        if (event.type !== "pointerup" || gesture.moved || !gesture.startedOnPedal || !activeId || saving) return;

        const point = getPointerPosition(gesture.x, gesture.y);
        if (point) updateConnector(activeId, point);
    }

    /* =========================================================
       DRAG CONNECTOR
       ========================================================= */

    function handleDragStart(
        event: PointerEvent<HTMLButtonElement>,
        id: string
    ) {
        if (saving) return;

        event.stopPropagation();

        setActiveId(id);
        draggingId.current = id;

        event.currentTarget.setPointerCapture(
            event.pointerId
        );
    }

    function handleDragMove(
        event: PointerEvent<HTMLButtonElement>
    ) {
        if (!draggingId.current || saving) return;

        const point = getPointerPosition(
            event.clientX,
            event.clientY
        );

        if (point) {
            updateConnector(draggingId.current, point);
        }
    }

    function handleDragEnd(
        event: PointerEvent<HTMLButtonElement>
    ) {
        draggingId.current = null;

        if (
            event.currentTarget.hasPointerCapture(
                event.pointerId
            )
        ) {
            event.currentTarget.releasePointerCapture(
                event.pointerId
            );
        }
    }

    /* =========================================================
       COPY / PASTE
       ========================================================= */

    async function copyConnectors() {
        setCopiedConnectors(
            structuredClone(connectors)
        );

        setMessage("");

        try {
            await navigator.clipboard.writeText(
                JSON.stringify(connectors, null, 2)
            );
        } catch {
            // Internal clipboard fallback
        }

        setCopyFeedback(true);
    }

    async function pasteConnectors() {
        if (saving) return;

        let data = copiedConnectors;

        try {
            const text = await navigator.clipboard.readText();

            data = parseConnectors(text) ?? data;
        } catch {
            // Internal clipboard fallback
        }

        if (data === null) {
            setMessage("No valid connectors to paste.");
            return;
        }

        if (
            connectors.length > 0 &&
            !window.confirm("Replace current connectors?")
        ) {
            return;
        }

        const next = structuredClone(data).map(
            connector => ({
                ...connector,
                id: crypto.randomUUID(),
            })
        );

        setLinkInOut(false);
        setConnectors(next);
        setActiveId(next[0]?.id ?? null);
        setDirty(true);
        setMessage("");
        setPasteFeedback(true);
    }

    /* =========================================================
       SAVE
       ========================================================= */

    async function saveConnectors(next = false) {
        if (!selectedPedal || saving) return;

        setSaving(true);
        setSaveFeedback(false);
        setMessage("");

        const nextPedal =
            filteredPedals[selectedIndex + 1];

        try {
            await onSave(
                selectedPedal.id,
                connectors,
                true
            );

            setDirty(false);

            if (next && nextPedal) {
                loadPedal(nextPedal);
            }

            setSaveFeedback(true);
        } catch (error) {
            console.error(error);
            setMessage("Unable to save connectors.");
        } finally {
            setSaving(false);
        }
    }


    /* =========================================================
       BULK CALIBRATION
       ========================================================= */

    const bulkCandidates = (bulkOpen ? pedals : []).filter(pedal => {
        if (!selectedPedal) return false;

        if (pedal.id === selectedPedal.id) {
            return false;
        }

        const searchable =
            `${pedal.brand} ${pedal.name}`.toLowerCase();

        if (
            !searchable.includes(
                bulkQuery.trim().toLowerCase()
            )
        ) {
            return false;
        }

        if (
            bulkSameBrand &&
            pedal.brand !== selectedPedal.brand
        ) {
            return false;
        }

        if (
            bulkSameSize &&
            (
                Number(pedal.width) !== Number(selectedPedal.width) ||
                Number(pedal.depth) !== Number(selectedPedal.depth)
            )
        ) {
            return false;
        }

        return true;
    }).map(pedal => ({ pedal, status: pedalStatuses.get(pedal.id) ?? "pending" }))
        .filter(({ status }) => matchesStatusFilter(status, bulkFilter))
        .sort((a, b) => Number(a.status === "verified") - Number(b.status === "verified"))
        .map(({ pedal }) => pedal);

    function openBulkEditor() {
        if (!selectedPedal || !connectors.length || saving) {
            return;
        }

        if (parseConnectors(connectors) === null) {
            setMessage("Invalid connector configuration.");
            return;
        }

        setBulkQuery("");
        setBulkFilter("all");
        setBulkSameBrand(true);
        setBulkSameSize(true);
        setBulkIds([]);
        setMessage("");
        setBulkFeedback(null);
        setBulkOpen(true);
    }

    function toggleBulkPedal(id: string | number) {
        setBulkIds(previous =>
            previous.includes(id)
                ? previous.filter(value => value !== id)
                : previous.length < 100
                    ? [...previous, id]
                    : previous
        );
    }

    function selectAllBulkPedals() {
        setBulkIds(
            bulkCandidates
                .slice(0, 100)
                .map(pedal => pedal.id)
        );
    }

    async function applyBulkConnectors() {
        if (!bulkIds.length || !selectedPedal || saving) {
            return;
        }



        setSaving(true);

        try {
            // Include the currently edited pedal.
            const idsToSave = [
                selectedPedal.id,
                ...bulkIds.filter(id => id !== selectedPedal.id),
            ];

            await onSaveMultiple(
                idsToSave,
                connectors,
                true
            );

            // The current pedal is now saved and verified.
            setSelectedPedal(previous =>
                previous
                    ? {
                        ...previous,
                        connectors: structuredClone(connectors),
                        connectors_verified: true,
                    }
                    : previous
            );

            setDirty(false);

            setBulkFeedback(idsToSave.length);

            setBulkOpen(false);
            setBulkIds([]);
        } catch (error) {
            console.error(error);

            window.alert(
                error instanceof Error
                    ? error.message
                    : "Unable to update pedals."
            );
        } finally {
            setSaving(false);
        }
    }


    /* =========================================================
       IMAGE
       ========================================================= */

    const image =
        selectedPedal?.image ||
        selectedPedal?.image_url ||
        selectedPedal?.photo ||
        null;

    const ratio =
        selectedPedal &&
            selectedPedal.width > 0 &&
            selectedPedal.depth > 0
            ? selectedPedal.width / selectedPedal.depth
            : 0.55;

    const previewWidth = Math.min(
        420,
        340 * ratio
    );

    /* =========================================================
       RENDER
       ========================================================= */

    return (
        <div
            className={styles.root}
            data-theme={darkMode ? "dark" : "light"}
        >
            <header className={styles.header}>
                <div className={styles.heading}>
                    <Cable size={24} />
                    <h1>Jack Position Editor</h1>
                </div>

                <button
                    type="button"
                    className={styles.themeButton}
                    onClick={toggleTheme}
                    title={darkMode ? "Light mode" : "Dark mode"}
                    aria-label={darkMode ? "Light mode" : "Dark mode"}
                >
                    {darkMode ? <Sun size={19} /> : <Moon size={19} />}
                </button>

                <span className={styles.counter}>
                    {[...pedalStatuses.values()].filter(status => status === "verified").length}
                    {" / "}
                    {pedals.length} verified
                </span>
            </header>

            <div className={styles.layout}>

                {/* PRODUCT LIBRARY */}

                <aside className={styles.library}>
                    <div className={styles.search}>
                        <Search size={18} />

                        <input
                            value={query}
                            placeholder="Search brand or product..."
                            onChange={event =>
                                setQuery(event.target.value)
                            }
                        />
                    </div>

                    <select
                        className={styles.select}
                        aria-label="Verification status"
                        value={filter}
                        onChange={event =>
                            setFilter(event.target.value as Filter)
                        }
                    >
                        <StatusFilterOptions />
                    </select>

                    <select
                        className={styles.select}
                        aria-label="Sort pedals"
                        value={sortOrder}
                        onChange={event =>
                            setSortOrder(event.target.value as SortOrder)
                        }
                    >
                        <option value="newest">Newest first</option>
                        <option value="alphabetical">Alphabetical (A–Z)</option>
                        <option value="oldest">Oldest first</option>
                    </select>

                    <p className={styles.resultCount} role="status">
                        {filteredPedals.length} {filteredPedals.length === 1 ? "result" : "results"}
                    </p>

                    <div className={styles.productList}>
                        {filteredPedals.map(pedal => (
                            <button
                                key={pedal.id}
                                type="button"
                                disabled={saving}
                                className={styles.productButton}
                                data-active={
                                    selectedPedal?.id === pedal.id
                                }
                                onClick={() => selectPedal(pedal)}
                            >
                                <span className={styles.productText}>
                                    <small>{pedal.brand}</small>
                                    <strong>{pedal.name}</strong>
                                </span>

                                <ConnectorStatusDot status={pedalStatuses.get(pedal.id) ?? "pending"} />
                            </button>
                        ))}
                    </div>
                </aside>

                {/* MAIN EDITOR */}

                {!selectedPedal ? (
                    <div className={styles.empty}>
                        Select a pedal to start calibration.
                    </div>
                ) : (
                    <main className={styles.workspace}>

                        {/* PRODUCT TITLE */}

                        <div className={styles.productHeader}>
                            <div>
                                <small>{selectedPedal.brand}</small>
                                <h2>{selectedPedal.name}</h2>

                                <span>
                                    {selectedPedal.width} ×{" "}
                                    {selectedPedal.depth} mm
                                </span>
                            </div>
                            <div className={styles.navigation}>
                                <button
                                    type="button"
                                    disabled={selectedIndex <= 0 || saving}
                                    onClick={() => navigate(-1)}
                                    aria-label="Previous pedal"
                                >
                                    <ChevronLeft size={20} />
                                </button>

                                <button
                                    type="button"
                                    disabled={
                                        selectedIndex >= filteredPedals.length - 1 ||
                                        saving
                                    }
                                    onClick={() => navigate(1)}
                                    aria-label="Next pedal"
                                >
                                    <ChevronRight size={20} />
                                </button>
                            </div>
                        </div>

                        <div className={styles.editorGrid}>

                            {/* PEDAL PREVIEW */}

                            <section className={styles.previewPanel}>
                                <h3>Connector positions</h3>

                                <div
                                    ref={viewportRef}
                                    className={styles.previewArea}
                                    data-panning={isPanningPreview}
                                    onPointerDown={handlePreviewPointerDown}
                                    onPointerMove={handlePreviewPointerMove}
                                    onPointerUp={handlePreviewPointerEnd}
                                    onPointerCancel={handlePreviewPointerEnd}
                                    onLostPointerCapture={handlePreviewPointerEnd}
                                >
                                    <div
                                        ref={previewRef}
                                        className={styles.pedalPreview}
                                        style={{
                                            width: `min(${previewWidth}px, calc(100cqh * ${ratio}))`,
                                            maxWidth: "100%",
                                            aspectRatio: ratio,
                                            transform: previewZoom === DEFAULT_PREVIEW_ZOOM ? undefined :
                                                `translate(${previewZoom.x}px, ${previewZoom.y}px) scale(${previewZoom.scale})`,
                                        }}
                                    >
                                        {image ? (
                                            <img
                                                src={image}
                                                alt={selectedPedal.name}
                                                draggable={false}
                                            />
                                        ) : (
                                            <div className={styles.placeholder}>
                                                {selectedPedal.name}
                                            </div>
                                        )}

                                        {connectors.map(connector => {
                                            const point =
                                                getConnectorPoint(connector);
                                            const label = connector.type === "headphones"
                                                ? connector.label.replace(/^Phones Stereo(?= \/|$)/, "Phones")
                                                : connector.label;

                                            return (
                                                <button
                                                    key={connector.id}
                                                    type="button"
                                                    className={styles.marker}
                                                    data-active={
                                                        activeId === connector.id
                                                    }
                                                    style={{
                                                        left: `${point.x * 100}%`,
                                                        top: `${point.y * 100}%`,
                                                        background: getConnectorColor(
                                                            connector.type
                                                        ),
                                                    }}
                                                    title={label}
                                                    aria-label={label}
                                                    onPointerDown={event =>
                                                        handleDragStart(
                                                            event,
                                                            connector.id
                                                        )
                                                    }
                                                    onPointerMove={handleDragMove}
                                                    onPointerUp={handleDragEnd}
                                                    onPointerCancel={handleDragEnd}
                                                    onClick={() =>
                                                        setActiveId(connector.id)
                                                    }
                                                >
                                                    <span
                                                        className={styles.markerLabel}
                                                        data-side={connector.side}
                                                    >
                                                        {connector.side === "Top" || connector.side === "Down"
                                                            ? getCompactConnectorLabel(label)
                                                            : label}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                <h3>Quick presets</h3>

                                <div className={styles.presets}>
                                    <button
                                        disabled={saving}
                                        onClick={() => applyPreset("mono")}
                                    >
                                        Mono
                                    </button>

                                    <button
                                        disabled={saving}
                                        onClick={() => applyPreset("stereo")}
                                    >
                                        Stereo
                                    </button>

                                    <button
                                        disabled={saving}
                                        onClick={() => applyPreset("top")}
                                    >
                                        Top Mono
                                    </button>

                                    <button
                                        disabled={saving}
                                        onClick={() => applyPreset("top_stereo")}
                                    >
                                        Top Stereo
                                    </button>
                                </div>
                            </section>

                            {/* CONNECTOR SETTINGS */}

                            <section className={styles.settingsPanel}>

                                <div className={styles.sectionHeader}>
                                    <h3>
                                        Connectors ({connectors.length})
                                    </h3>

                                    <div className={styles.connectorHeaderActions}>
                                        <label className={styles.linkToggle}>
                                            <input
                                                type="checkbox"
                                                checked={linkInOut}
                                                disabled={
                                                    saving ||
                                                    getAudioInputs(connectors).length !== 1 ||
                                                    connectors.filter(c => c.type === "output").length !== 1 ||
                                                    !connectors.some(c => c.type === "input" && c.channel === "mono") ||
                                                    !connectors.some(c => c.type === "output" && c.channel === "mono")
                                                }
                                                onChange={event =>
                                                    setLinkInOut(event.target.checked)
                                                }
                                            />

                                            Link In/Out
                                        </label>

                                        <button
                                            className={styles.addButton}
                                            disabled={saving}
                                            onClick={() => addConnector()}
                                        >
                                            <Plus size={16} />
                                            Add
                                        </button>
                                    </div>
                                </div>

                                <div className={styles.connectorList}>
                                    {connectors.map(connector => (
                                        <div
                                            key={connector.id}
                                            className={styles.connectorRow}
                                            data-active={
                                                activeId === connector.id
                                            }
                                        >
                                            <button
                                                className={styles.connectorSelect}
                                                onClick={() =>
                                                    setActiveId(connector.id)
                                                }
                                            >
                                                <span
                                                    className={styles.connectorDot}
                                                    style={{
                                                        background: getConnectorColor(
                                                            connector.type
                                                        ),
                                                    }}
                                                />

                                                <strong>{connector.label}</strong>

                                                <small>
                                                    {connector.format
                                                        .replace(/_(635|35)(?=_|$)/g, (_, size) =>
                                                            size === "635" ? " 6.35" : " 3.5"
                                                        )
                                                        .replaceAll("_", " ")}
                                                </small>
                                            </button>

                                            <button
                                                type="button"
                                                className={styles.duplicateButton}
                                                disabled={saving}
                                                aria-label="Duplicate connector"
                                                title="Duplicate connector"
                                                onClick={() => duplicateConnector(connector)}
                                            >
                                                <Copy size={16} />
                                            </button>

                                            <button
                                                className={styles.deleteButton}
                                                disabled={saving}
                                                aria-label="Delete connector"
                                                onClick={() =>
                                                    deleteConnector(connector.id)
                                                }
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    ))}
                                </div>

                                {/* ACTIVE CONNECTOR */}

                                {activeConnector && (
                                    <fieldset
                                        className={styles.properties}
                                        disabled={saving}
                                    >
                                        <h3>Edit connector</h3>



                                        <label>
                                            Function

                                            <select
                                                value={activeConnector.type}
                                                onChange={event => {
                                                    const type =
                                                        event.target.value as ConnectorType;

                                                    updateConnector(
                                                        activeConnector.id,
                                                        {
                                                            type,
                                                            label: getConnectorLabel(
                                                                type,
                                                                type === "power_input" || type === "power_output"
                                                                    ? null
                                                                    : activeConnector.channel,
                                                                activeConnector.loop
                                                            ),
                                                            format:
                                                                activeConnector.channel === "stereo" &&
                                                                    getDefaultConnectorFormat(type) === "TS_635"
                                                                    ? "TRS_635"
                                                                    : getDefaultConnectorFormat(type),

                                                            side:
                                                                type === "power_input" || type === "power_output"
                                                                    ? "Top"
                                                                    : activeConnector.side,
                                                            channel:
                                                                type === "power_input" || type === "power_output"
                                                                    ? null
                                                                    : activeConnector.channel,
                                                        }
                                                    );
                                                }}
                                            >
                                                {CONNECTOR_TYPES
                                                    .filter(type =>
                                                        type !== "balanced_output" &&
                                                        type !== "other" ||
                                                        type === activeConnector.type
                                                    )
                                                    .filter(type =>
                                                        type !== "expression_output" ||
                                                        activeConnector.type === "expression_output"
                                                    )
                                                    .filter(type =>
                                                        type !== "expression_input" ||
                                                        activeConnector.type !== "expression_output"
                                                    )
                                                    .map(type => (
                                                        <option key={type} value={type}>
                                                            {CONNECTOR_LABELS[type]}
                                                        </option>
                                                    ))}
                                            </select>
                                        </label>

                                        <label>
                                            Physical format

                                            <select
                                                value={activeConnector.format}
                                                onChange={event =>
                                                    updateConnector(
                                                        activeConnector.id,
                                                        {
                                                            format:
                                                                event.target.value as ConnectorFormat,
                                                        }
                                                    )
                                                }
                                            >
                                                {CONNECTOR_FORMATS.map(format => (
                                                    <option
                                                        key={format}
                                                        value={format}
                                                    >
                                                        {format}
                                                    </option>
                                                ))}
                                            </select>
                                        </label>

                                        <div className={styles.additionalFunctions}>
                                            <span className={styles.additionalFunctionsLabel}>
                                                Additional functions
                                            </span>

                                            <div className={styles.additionalFunctionsRow}>
                                                {(activeConnector.alternateTypes ?? []).map(type => (
                                                    <button
                                                        key={type}
                                                        type="button"
                                                        className={styles.functionChip}
                                                        disabled={saving}
                                                        title={`Remove ${CONNECTOR_LABELS[type]}`}
                                                        onClick={() =>
                                                            updateConnector(activeConnector.id, {
                                                                alternateTypes:
                                                                    (activeConnector.alternateTypes ?? [])
                                                                        .filter(item => item !== type),
                                                            })
                                                        }
                                                    >
                                                        {CONNECTOR_LABELS[type]}
                                                        <X size={12} />
                                                    </button>
                                                ))}

                                                <select
                                                    className={styles.addFunctionSelect}
                                                    aria-label="Add additional function"
                                                    value=""
                                                    disabled={saving}
                                                    onChange={event => {
                                                        if (!event.target.value) return;

                                                        const type =
                                                            event.target.value as ConnectorType;

                                                        updateConnector(activeConnector.id, {
                                                            alternateTypes: [
                                                                ...(activeConnector.alternateTypes ?? []),
                                                                type,
                                                            ],
                                                        });
                                                    }}
                                                >
                                                    <option value="">
                                                        + Add function
                                                    </option>

                                                    {CONNECTOR_TYPES
                                                        .filter(type =>
                                                            type !== "balanced_output" &&
                                                            type !== "other" &&
                                                            type !== "expression_output" &&
                                                            type !== activeConnector.type &&
                                                            CONNECTOR_LABELS[type] !==
                                                            CONNECTOR_LABELS[activeConnector.type] &&
                                                            !(activeConnector.alternateTypes ?? [])
                                                                .some(item =>
                                                                    CONNECTOR_LABELS[item] ===
                                                                    CONNECTOR_LABELS[type]
                                                                )
                                                        )
                                                        .map(type => (
                                                            <option key={type} value={type}>
                                                                {CONNECTOR_LABELS[type]}
                                                            </option>
                                                        ))}
                                                </select>
                                            </div>
                                        </div>

                                        <label>
                                            Channel

                                            <select
                                                value={activeConnector.channel ?? ""}
                                                onChange={event => {
                                                    const channel = (
                                                        event.target.value || null
                                                    ) as ConnectorChannel | null;

                                                    updateConnector(
                                                        activeConnector.id,
                                                        {
                                                            channel,
                                                            label: getConnectorLabel(
                                                                activeConnector.type,
                                                                channel,
                                                                activeConnector.loop
                                                            ),
                                                            ...(channel === "stereo" &&
                                                                activeConnector.format === "TS_635"
                                                                ? { format: "TRS_635" as const }
                                                                : {}),
                                                        }
                                                    );
                                                }}
                                            >
                                                <option value="">Not applicable</option>
                                                <option value="mono">Mono</option>
                                                <option value="L">Left</option>
                                                <option value="R">Right</option>
                                                <option value="stereo">Stereo</option>
                                            </select>
                                        </label>

                                        <label>
                                            Side

                                            <select
                                                value={activeConnector.side}
                                                onChange={event =>
                                                    updateConnector(
                                                        activeConnector.id,
                                                        {
                                                            side:
                                                                event.target.value as ConnectorSide,
                                                        }
                                                    )
                                                }
                                            >
                                                <option value="L">Left</option>
                                                <option value="R">Right</option>
                                                <option value="Top">Top</option>
                                                <option value="Down">Bottom</option>
                                            </select>
                                        </label>

                                        <label>
                                            Position


                                            <input
                                                type="range"
                                                min={0}
                                                max={100}
                                                step={0.1}
                                                value={activeConnector.position}
                                                onChange={event =>
                                                    updateConnector(
                                                        activeConnector.id,
                                                        {
                                                            position: Number(
                                                                event.target.value
                                                            ),
                                                        }
                                                    )
                                                }
                                            />
                                        </label>

                                    </fieldset>
                                )}
                                <footer className={styles.footer}>
                                    <div className={styles.footerLeft}>
                                        <button
                                            type="button"
                                            className={styles.secondaryButton}
                                            disabled={saving || connectors.length === 0}
                                            onClick={openBulkEditor}
                                            data-success={bulkFeedback !== null}
                                        >
                                            {bulkFeedback !== null ? <Check size={16} /> : <Layers size={16} />}
                                            <span aria-live="polite">
                                                {bulkFeedback !== null ? `Applied to ${bulkFeedback} pedals` : "Apply to multiple pedals"}
                                            </span>
                                        </button>

                                        <button
                                            type="button"
                                            className={styles.secondaryButton}
                                            data-success={copyFeedback}
                                            onClick={copyConnectors}
                                        >
                                            {copyFeedback ? (
                                                <Check size={16} />
                                            ) : (
                                                <Copy size={16} />
                                            )}

                                            {copyFeedback ? "Copied" : "Copy"}
                                        </button>

                                        <button
                                            type="button"
                                            className={styles.secondaryButton}
                                            data-success={pasteFeedback}
                                            disabled={saving}
                                            onClick={pasteConnectors}
                                        >
                                            {pasteFeedback ? (
                                                <Check size={16} />
                                            ) : (
                                                <ClipboardPaste size={16} />
                                            )}

                                            {pasteFeedback ? "Pasted" : "Paste"}
                                        </button>
                                    </div>

                                    <div className={styles.footerRight}>
                                        <button
                                            type="button"
                                            className={styles.primaryButton}
                                            data-success={saveFeedback}
                                            disabled={saving}
                                            onClick={() => saveConnectors(true)}
                                        >
                                            {saveFeedback ? <Check size={16} /> : <Save size={16} />}
                                            <span aria-live="polite">{saving ? "Saving..." : saveFeedback ? "Saved" : "Save"}</span>
                                            {!saveFeedback && <ChevronRight size={16} />}
                                        </button>
                                    </div>
                                </footer>
                            </section>
                        </div>

                        {/* FOOTER */}



                        {message && (
                            <p className={styles.message} role="status">
                                {message}
                            </p>
                        )}
                    </main>

                )}
            </div>

            {bulkOpen && selectedPedal && (
                <div className={styles.bulkOverlay}>
                    <section
                        className={styles.bulkModal}
                        role="dialog"
                        aria-modal="true"
                        aria-label="Apply to multiple pedals"
                    >
                        <header className={styles.bulkHeader}>
                            <div>
                                <h2>Apply to multiple pedals</h2>
                                <p>
                                    Source: {selectedPedal.brand}{" "}
                                    {selectedPedal.name}
                                    {" · "}
                                    {connectors.length} connectors
                                </p>
                            </div>

                            <button
                                type="button"
                                className={styles.themeButton}
                                disabled={saving}
                                onClick={() => setBulkOpen(false)}
                                aria-label="Close"
                            >
                                <X size={20} />
                            </button>
                        </header>

                        <div className={styles.search}>
                            <Search size={18} />

                            <input
                                value={bulkQuery}
                                placeholder="Search pedals..."
                                disabled={saving}
                                onChange={event =>
                                    setBulkQuery(event.target.value)
                                }
                            />
                        </div>

                        <div className={styles.bulkFilters}>
                            <select
                                className={styles.select}
                                aria-label="Verification status"
                                value={bulkFilter}
                                disabled={saving}
                                onChange={event => setBulkFilter(event.target.value as Filter)}
                            >
                                <StatusFilterOptions />
                            </select>

                            <label className={styles.verified}>
                                <input
                                    type="checkbox"
                                    checked={bulkSameBrand}
                                    disabled={saving}
                                    onChange={event =>
                                        setBulkSameBrand(event.target.checked)
                                    }
                                />
                                Same brand
                            </label>

                            <label className={styles.verified}>
                                <input
                                    type="checkbox"
                                    checked={bulkSameSize}
                                    disabled={saving}
                                    onChange={event =>
                                        setBulkSameSize(event.target.checked)
                                    }
                                />
                                Same dimensions
                            </label>
                        </div>

                        <div className={styles.bulkActions}>
                            <span>
                                {bulkIds.length} selected ·{" "}
                                {bulkCandidates.length} matches
                            </span>

                            <button
                                type="button"
                                className={styles.secondaryButton}
                                disabled={saving}
                                onClick={selectAllBulkPedals}
                            >
                                Select all (max. 100)
                            </button>

                            <button
                                type="button"
                                className={styles.secondaryButton}
                                disabled={saving}
                                onClick={() => setBulkIds([])}
                            >
                                Clear
                            </button>
                        </div>

                        <div className={styles.bulkList}>
                            {bulkCandidates.map(pedal => (
                                <label
                                    key={pedal.id}
                                    className={styles.bulkRow}
                                    data-selected={bulkIds.includes(pedal.id)}
                                >
                                    <input
                                        type="checkbox"
                                        disabled={
                                            saving ||
                                            (
                                                bulkIds.length >= 100 &&
                                                !bulkIds.includes(pedal.id)
                                            )
                                        }
                                        checked={bulkIds.includes(pedal.id)}
                                        onChange={() =>
                                            toggleBulkPedal(pedal.id)
                                        }
                                    />

                                    <img
                                        src={
                                            pedal.image ||
                                            pedal.image_url ||
                                            pedal.photo ||
                                            undefined
                                        }
                                        alt=""
                                        loading="lazy"
                                    />

                                    <span className={styles.productText}>
                                        <small>{pedal.brand}</small>

                                        <strong>{pedal.name}</strong>

                                        <small>
                                            {pedal.width} × {pedal.depth} mm
                                        </small>
                                    </span>

                                    <ConnectorStatusDot status={pedalStatuses.get(pedal.id) ?? "pending"} />
                                </label>
                            ))}

                            {bulkCandidates.length === 0 && (
                                <p className={styles.hint}>
                                    No matching pedals.
                                </p>
                            )}
                        </div>

                        <footer className={styles.bulkFooter}>


                            <button
                                type="button"
                                className={styles.secondaryButton}
                                disabled={saving}
                                onClick={() => setBulkOpen(false)}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className={styles.primaryButton}
                                disabled={saving || bulkIds.length === 0}
                                onClick={applyBulkConnectors}
                            >
                                {saving
                                    ? "Saving..."
                                    : `Apply to ${bulkIds.length} pedals`}
                            </button>
                        </footer>
                    </section>
                </div>
            )}
        </div>
    );
}

