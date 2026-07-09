"use client";

import {
  useCallback,
  useState,
  type DragEvent,
  type ReactNode,
} from "react";

export type ChartPanelId =
  | "brake"
  | "throttle"
  | "brake-live"
  | "throttle-live";

interface PanelDef {
  id: ChartPanelId;
  title: string;
  live?: boolean;
  render: () => ReactNode;
}

interface Props {
  panels: PanelDef[];
}

const DEFAULT_ORDER: ChartPanelId[] = [
  "brake",
  "throttle",
  "brake-live",
  "throttle-live",
];

export function ChartWorkspace({ panels }: Props) {
  const [order, setOrder] = useState<ChartPanelId[]>(() => {
    const ids = panels.map((p) => p.id);
    return [
      ...DEFAULT_ORDER.filter((id) => ids.includes(id)),
      ...ids.filter((id) => !DEFAULT_ORDER.includes(id)),
    ];
  });
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [draggingId, setDraggingId] = useState<ChartPanelId | null>(null);
  const [overId, setOverId] = useState<ChartPanelId | null>(null);

  const byId = new Map(panels.map((p) => [p.id, p]));
  const ordered = order
    .map((id) => byId.get(id))
    .filter((p): p is PanelDef => Boolean(p));

  const toggleCollapsed = useCallback((id: ChartPanelId) => {
    setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const move = useCallback((fromId: ChartPanelId, toId: ChartPanelId) => {
    if (fromId === toId) return;
    setOrder((prev) => {
      const next = [...prev];
      const from = next.indexOf(fromId);
      const to = next.indexOf(toId);
      if (from < 0 || to < 0) return prev;
      next.splice(from, 1);
      next.splice(to, 0, fromId);
      return next;
    });
  }, []);

  const onDragStart = (id: ChartPanelId) => (event: DragEvent) => {
    setDraggingId(id);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", id);
  };

  const onDragOver = (id: ChartPanelId) => (event: DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (overId !== id) setOverId(id);
  };

  const onDrop = (id: ChartPanelId) => (event: DragEvent) => {
    event.preventDefault();
    const from =
      (event.dataTransfer.getData("text/plain") as ChartPanelId) || draggingId;
    if (from) move(from, id);
    setDraggingId(null);
    setOverId(null);
  };

  const onDragEnd = () => {
    setDraggingId(null);
    setOverId(null);
  };

  return (
    <div className="chart-workspace">
      <div className="chart-workspace-hint muted">
        Drag panels to reorder · collapse any you don’t need
      </div>
      <div className="chart-workspace-grid">
        {ordered.map((panel) => {
          const isCollapsed = Boolean(collapsed[panel.id]);
          const isDragging = draggingId === panel.id;
          const isOver = overId === panel.id && draggingId !== panel.id;

          return (
            <article
              key={panel.id}
              className={[
                "chart-shell",
                panel.live ? "chart-shell-live" : "",
                isCollapsed ? "chart-shell-collapsed" : "",
                isDragging ? "chart-shell-dragging" : "",
                isOver ? "chart-shell-over" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              draggable
              onDragStart={onDragStart(panel.id)}
              onDragOver={onDragOver(panel.id)}
              onDrop={onDrop(panel.id)}
              onDragEnd={onDragEnd}
            >
              <header className="chart-shell-header">
                <button
                  type="button"
                  className="drag-handle"
                  aria-label={`Drag ${panel.title}`}
                  title="Drag to reorder"
                >
                  ⋮⋮
                </button>
                <h2>{panel.title}</h2>
                {panel.live && <span className="live-badge">Live window</span>}
                <div className="chart-shell-actions">
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={isCollapsed ? "Expand panel" : "Minimize panel"}
                    title={isCollapsed ? "Expand" : "Minimize"}
                    onClick={() => toggleCollapsed(panel.id)}
                  >
                    {isCollapsed ? "+" : "−"}
                  </button>
                </div>
              </header>
              {!isCollapsed && (
                <div className="chart-shell-body">{panel.render()}</div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
