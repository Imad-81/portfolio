"use client";

import { useState } from "react";
import {
  GITHUB_CONTRIBUTIONS,
  type ContributionDay,
  type ContributionLevel,
} from "@/src/content/github-contributions";

const LEVEL_COLORS: Record<ContributionLevel, string> = {
  0: "bg-[#EBEDF0]",
  1: "bg-[#9BE9A8]",
  2: "bg-[#40C463]",
  3: "bg-[#30A14E]",
  4: "bg-[#216E39]",
};

export function GithubContributionGraph() {
  const [hovered, setHovered] = useState<ContributionDay | null>(null);
  const { totalContributions, weeks, username } = GITHUB_CONTRIBUTIONS;

  return (
    <div className="w-full rounded-[12px] border border-[#0A0A0A]/12 bg-[#0A0A0A]/[0.025] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#737373]">
          GitHub Activity · @{username}
        </span>
        <span className="tnum text-[12px] font-medium text-[#0A0A0A]">
          {hovered
            ? `${hovered[1]} contribution${hovered[1] === 1 ? "" : "s"} on ${hovered[0]}`
            : `${totalContributions.toLocaleString()} contributions`}
        </span>
      </div>

      {/* 53-week × 7-day monochrome grid */}
      <div
        className="mt-3 grid gap-[2.5px] sm:gap-[3px]"
        style={{
          gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))`,
        }}
        onMouseLeave={() => setHovered(null)}
        role="img"
        aria-label={`GitHub contribution graph for ${username} showing ${totalContributions} contributions`}
      >
        {weeks.map((week, wIdx) => (
          <div key={wIdx} className="grid grid-rows-7 gap-[2.5px] sm:gap-[3px]">
            {week.map((day) => (
              <span
                key={day[0]}
                onMouseEnter={() => setHovered(day)}
                title={`${day[1]} contribution${day[1] === 1 ? "" : "s"} on ${day[0]}`}
                className={`aspect-square w-full rounded-[1.5px] transition-transform duration-150 hover:scale-125 ${LEVEL_COLORS[day[2]]}`}
              />
            ))}
          </div>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between text-[11px] text-[#737373]">
        <span>Last 12 months</span>
        <div className="flex items-center gap-1.5">
          <span>Less</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span
              key={lvl}
              className={`h-2.5 w-2.5 rounded-[1.5px] ${LEVEL_COLORS[lvl]}`}
            />
          ))}
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
