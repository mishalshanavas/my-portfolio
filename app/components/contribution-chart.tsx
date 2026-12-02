"use client";

import { useEffect, useRef, useState } from "react";

interface ContributionChartProps {
  data: { date: string; count: number }[];
}

const LEVEL_COLORS = [
  "var(--chart-0)",
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
];
const LEVEL_LABELS = ["0", "1–2", "3–5", "6–10", "11+"];

export function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function getLevel(count: number): number {
  if (count === 0) return 0;
  if (count <= 2) return 1;
  if (count <= 5) return 2;
  if (count <= 10) return 3;
  return 4;
}

function formatTooltip(date: Date, count: number): string {
  const label = date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  if (count === 0) return `No contributions on ${label}`;
  return `${count} contribution${count === 1 ? "" : "s"} on ${label}`;
}

export default function ContributionChart({ data }: ContributionChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [maxWeeks, setMaxWeeks] = useState<number>(0);
  // On narrow screens only ~17 of 52 weeks would fit. There, show the full
  // year in a horizontally scrollable region (day labels stay pinned) rather
  // than silently trimming most of it.
  const [scrollable, setScrollable] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const CELL = 13, GAP = 3, DAY_LABEL_WIDTH = 26;
    const calc = (width: number) => {
      const available = width - DAY_LABEL_WIDTH;
      return Math.max(1, Math.floor((available + GAP) / (CELL + GAP)));
    };
    const update = (width: number) => {
      setMaxWeeks(calc(width));
      setScrollable(width < 560);
    };
    update(el.clientWidth);
    const ro = new ResizeObserver((entries) => {
      update(entries[0].contentRect.width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Build a map of date string -> count
  const dataMap = new Map(data.map((d) => [d.date, d.count]));

  // Show exactly 365 calendar days, padding only the first visual week.
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const start = new Date(today);
  start.setDate(start.getDate() - 364);

  // Build array of all days
  const days: { date: Date; count: number }[] = [];
  const cursor = new Date(start);
  while (cursor <= today) {
    const key = dateKey(cursor);
    days.push({ date: new Date(cursor), count: dataMap.get(key) ?? 0 });
    cursor.setDate(cursor.getDate() + 1);
  }

  // Group into weeks (columns of 7)
  const paddedDays: ({ date: Date; count: number } | null)[] = [
    ...Array.from({ length: start.getDay() }, () => null),
    ...days,
  ];
  const weeks: (typeof paddedDays)[] = [];
  for (let i = 0; i < paddedDays.length; i += 7) {
    weeks.push(paddedDays.slice(i, i + 7));
  }

  // Month labels: track which week each month starts
  const monthLabels: (string | null)[] = weeks.map((week) => {
    for (const day of week) {
      if (day?.date.getDate() === 1) {
        return day.date.toLocaleString("en-US", { month: "short" });
      }
    }
    return null;
  });

  // Trim to only as many weeks as fit — drop oldest from start. In the
  // scrollable (small-screen) layout, every week is rendered instead.
  const visibleWeeks = scrollable ? weeks : weeks.slice(-maxWeeks);
  const visibleMonthLabels = scrollable ? monthLabels : monthLabels.slice(-maxWeeks);

  const visibleDays = visibleWeeks.flatMap((week) => week.filter((day) => day !== null));
  const totalContributions = visibleDays.reduce((sum, d) => sum + d.count, 0);
  const firstVisibleDate = visibleDays[0]?.date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  // Array.prototype.at needs Safari 15.4+; index instead.
  const lastVisibleDate = visibleDays[visibleDays.length - 1]?.date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  return (
    <div className="w-full" ref={containerRef} role="group" aria-label={`${totalContributions} GitHub contributions shown from ${firstVisibleDate ?? "the past year"} to ${lastVisibleDate ?? "today"}`}>
      {maxWeeks === 0 ? (
        <div className="w-full overflow-hidden" aria-hidden>
          {/* skeleton month label row */}
          <div className="flex mb-1" style={{ paddingLeft: 26 }}>
            {Array.from({ length: 53 }).map((_, i) => (
              <div key={i} style={{ width: 13, marginRight: 3, flexShrink: 0, height: 10 }} />
            ))}
          </div>
          <div className="flex">
            {/* day label placeholder */}
            <div style={{ width: 22, marginRight: 4, flexShrink: 0 }} />
            {/* skeleton cell columns — overflow clipped to container width */}
            <div className="flex" style={{ gap: 3 }}>
              {Array.from({ length: 53 }).map((_, wi) => (
                <div key={wi} className="flex flex-col" style={{ gap: 3 }}>
                  {Array.from({ length: 7 }).map((_, di) => (
                    <div
                      key={di}
                      className="animate-pulse bg-gray-200 dark:bg-gray-800"
                      style={{ width: 13, height: 13, borderRadius: 2, flexShrink: 0 }}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : <div className="relative">
        {/* CELL=13px, GAP=3px → col-slot=16px; day-label-col=22px + gap(4) = paddingLeft 26 */}
        <div
          className={scrollable ? "overflow-x-auto pb-1" : undefined}
          {...(scrollable
            ? {
                role: "region",
                "aria-label": "Contribution calendar for the past year. Scroll horizontally to view all weeks.",
                tabIndex: 0,
              }
            : {})}
          style={{ paddingBottom: 2 }}
        >
          {/* Month labels */}
          <div className="flex mb-1" style={{ paddingLeft: scrollable ? 30 : 26 }}>
            {visibleWeeks.map((_, wi) => (
              <div
                key={wi}
                className="text-[11px] text-gray-500 dark:text-gray-400"
                style={{ width: 13, marginRight: 3, flexShrink: 0 }}
              >
                {visibleMonthLabels[wi] ?? ""}
              </div>
            ))}
          </div>

          {/* Grid: day labels + week columns */}
          <div className="flex">
            {/* Day-of-week labels: single chars M/W/F; pinned while scrolling */}
            <div
              className={`flex flex-col ${scrollable ? "sticky left-0 z-10" : ""}`}
              style={{
                width: 22,
                marginRight: scrollable ? 0 : 4,
                paddingRight: scrollable ? 8 : 0,
                gap: 3,
                flexShrink: 0,
                backgroundColor: scrollable ? "var(--background)" : undefined,
              }}
            >
              {["", "M", "", "W", "", "F", ""].map((label, i) => (
                <div
                  key={i}
                  className="text-[11px] text-gray-500 dark:text-gray-400 flex items-center justify-end"
                  style={{ height: 13 }}
                >
                  {label}
                </div>
              ))}
            </div>

            {/* Week columns */}
            <div className="flex" style={{ gap: 3 }}>
              {visibleWeeks.map((week, wi) => (
                <div key={wi} className="flex flex-col" style={{ gap: 3, flexShrink: 0 }}>
                  {week.map((day, di) => day ? (
                    <span
                      key={di}
                      role="img"
                      tabIndex={0}
                      aria-label={formatTooltip(day.date, day.count)}
                      title={formatTooltip(day.date, day.count)}
                      className="cursor-default focus-visible:outline-2 focus-visible:outline-offset-1"
                      style={{
                        width: 13,
                        height: 13,
                        borderRadius: 2,
                        backgroundColor: LEVEL_COLORS[getLevel(day.count)],
                        flexShrink: 0,
                      }}
                    />
                  ) : <span key={di} aria-hidden="true" style={{ width: 13, height: 13 }} />)}
                </div>
              ))}
            </div>
          </div>

        </div>
        {scrollable ? (
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-[linear-gradient(to_left,var(--background),transparent)]" />
        ) : null}
      </div>}

      {/* Footer outside scroll — never clips */}
      <div className="flex items-center justify-between mt-3">
        <div className="flex items-center" style={{ gap: 3 }}>
          {LEVEL_COLORS.map((color, i) => (
            <span
              key={i}
              role="img"
              aria-label={`${LEVEL_LABELS[i]} contributions`}
              style={{ width: 13, height: 13, borderRadius: 2, backgroundColor: color }}
            />
          ))}
        </div>
        <span className="text-[11px] text-gray-500 dark:text-gray-400">
          Issues, merge requests, pushes, and comments.
        </span>
      </div>
    </div>
  );
}
