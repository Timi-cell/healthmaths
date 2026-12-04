"use client";
import { useEffect, useRef, useState } from "react";
import type { WhatsNewEntry } from "@/lib/whats-new";
import Icon from "./Icon";

type Props = {
  open: boolean;
  onClose: () => void;
  entries: WhatsNewEntry[];
  unreadIds: string[];
  openedIds: string[];
  unreadCount: number;
  onRead: (id: string) => void;
  onReadAll: () => void;
  onClearAll: () => void;
  onExplore: (formulaId: string) => void;
};

export default function WhatsNewDialog({
  open,
  onClose,
  entries,
  unreadIds,
  openedIds,
  unreadCount,
  onRead,
  onReadAll,
  onClearAll,
  onExplore,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [expandedMonths, setExpandedMonths] = useState<string[]>([]);
  const [expandedUpdates, setExpandedUpdates] = useState<string[]>([]);

  const grouped = (() => {
    const map = new Map<string, { key: string; label: string; sort: number; entries: WhatsNewEntry[] }>();
    for (const entry of entries) {
      const parsed = entry.date ? new Date(entry.date) : null;
      const valid = parsed && !Number.isNaN(parsed.getTime());
      const label = valid
        ? parsed!.toLocaleDateString("en-US", { month: "long", year: "numeric" })
        : "Updates";
      const sort = valid ? parsed!.getFullYear() * 100 + parsed!.getMonth() : -1;
      if (!map.has(label)) map.set(label, { key: label, label, sort, entries: [] });
      map.get(label)!.entries.push(entry);
    }
    const groups = Array.from(map.values()).sort((a, b) => b.sort - a.sort);
    if (groups.length && expandedMonths.length === 0) {
      // default expand newest month
    }
    return groups;
  })();

  useEffect(() => {
    if (!open) return;
    const first = grouped[0]?.label;
    setExpandedMonths(first ? [first] : []);
    setExpandedUpdates([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="whats-new-dialog"
      aria-labelledby="whats-new-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="whats-new-heading">
        <div>
          {/* <span className="eyebrow">HealthMaths updates</span> */}
          <h3 id="whats-new-title">What&apos;s New?</h3>
        </div>
        <button
          className="dialog-close"
          type="button"
          onClick={onClose}
          aria-label="Close What's New"
        >
          <Icon name="close" />
        </button>
      </div>
      {entries.length ? (
        <div className="update-list">
          {grouped.map((group) => {
            const monthExpanded = expandedMonths.includes(group.label);
            const monthId = `month-${group.label}`;
            return (
              <section className="month-group" key={group.label}>
                <button
                  className="month-toggle"
                  type="button"
                  aria-expanded={monthExpanded}
                  aria-controls={monthId}
                  onClick={() => {
                    setExpandedMonths((current) =>
                      current.includes(group.label)
                        ? current.filter((m) => m !== group.label)
                        : [...current, group.label],
                    );
                  }}
                >
                  <span className="month-title">{group.label}</span>
                  <span className="month-count">
                  {group.entries.length} {group.entries.length === 1 ? " update" : " updates"}
                </span>
                  <span className="update-chevron" aria-hidden="true" />
                </button>
                <div id={monthId} hidden={!monthExpanded}>
                  {group.entries.map((entry) => {
                    const expanded = expandedUpdates.includes(entry.id);
                    const unread = unreadIds.includes(entry.id);
                    const opened = openedIds.includes(entry.id);
                    const contentId = `whats-new-content-${entry.id}`;

                    return (
                      <article
                        className={`update-card ${unread ? "is-unread" : "is-read"}${expanded ? " is-open" : ""}`}
                        key={entry.id}
                      >
                        <button
                          className="update-accordion-toggle"
                          type="button"
                          aria-expanded={expanded}
                          aria-controls={contentId}
                          onClick={() => {
                            if (expanded) {
                              setExpandedUpdates((current) =>
                                current.filter((id) => id !== entry.id),
                              );
                            } else {
                              setExpandedUpdates((current) =>
                                current.includes(entry.id)
                                  ? current
                                  : [...current, entry.id],
                              );
                              onRead(entry.id);
                            }
                          }}
                        >
                          <span className="update-accordion-title">
                            <strong>{entry.title}</strong>
                            <span className="update-status">
                              {opened ? "Opened" : unread ? "New" : "Read"}
                            </span>
                          </span>
                          <span className="update-chevron" aria-hidden="true" />
                        </button>
                        <div id={contentId} className="update-content" hidden={!expanded}>
                          {entry.body.map((paragraph, index) => (
                            <p key={`${entry.id}-${index}`}>{paragraph}</p>
                          ))}
                          {entry.action && (
                            <button
                              className="btn update-card-action"
                              type="button"
                              onClick={() => onExplore(entry.action!.formulaId)}
                            >
                              {entry.action.label}
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="updates-empty">
          <span className="updates-empty-icon" aria-hidden="true">✦</span>
          <h4>No new updates yet</h4>
          <p>
            New formulas and features will appear here when they are
            released.
          </p>
        </div>
      )}
      {entries.length > 0 && (
        <p className="updates-persistence">
          Updates remain here until you "Clear all".
        </p>
      )}
      {/* <section className="update-prompt" aria-label="Keep HealthMaths updated">
        <b>Keep HealthMaths up to date</b>
        <p>
          Connect to the internet and reopen the app to get the latest
          HealthMaths updates.
        </p>
      </section> */}
      <div className="whats-new-actions">
        <button
          className="btn"
          type="button"
          onClick={onReadAll}
          disabled={!unreadCount}
        >
          Read all
        </button>
        <button
          className="btn danger-outline"
          type="button"
          onClick={onClearAll}
          disabled={!entries.length}
        >
          Clear all
        </button>
      </div>
    </dialog>
  );
}
