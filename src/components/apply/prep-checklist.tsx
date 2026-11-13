"use client";

import { Check, RotateCcw } from "lucide-react";
import { cn } from "@/lib/format";
import { prepStore, useList } from "@/lib/lists";

interface Item {
  id: string;
  title: string;
  hint: string;
}

/** What the YC application asks for, grouped the way the form is. Progress is saved in this browser. */
export const PREP: { group: string; items: Item[] }[] = [
  {
    group: "Founders",
    items: [
      {
        id: "team-profiles",
        title: "Add every co-founder",
        hint: "Each founder gets an email to fill in their own profile: background, past work and things they've built.",
      },
      {
        id: "team-video",
        title: "Record a 1-minute founder video",
        hint: "All founders on camera, talking plainly about what you're building. A phone recording is fine. Skip the script.",
      },
      {
        id: "team-story",
        title: "Explain how you work together",
        hint: "How long you've known each other, who writes the code, and whether everyone is full-time.",
      },
    ],
  },
  {
    group: "Company",
    items: [
      {
        id: "co-oneliner",
        title: "Write a one-line description",
        hint: "50 characters or fewer. Say what it is and who it's for, in plain words.",
      },
      {
        id: "co-what",
        title: "Describe what you're making",
        hint: "A few sentences a smart outsider would get on the first read. No buzzwords.",
      },
      {
        id: "co-demo",
        title: "Show the product",
        hint: "A short demo video and a link to try it, even if it's rough. Seeing it beats reading about it.",
      },
    ],
  },
  {
    group: "Progress",
    items: [
      {
        id: "pr-stage",
        title: "Know exactly where you are",
        hint: "How long you've been working on it, what's live today, and how many people use it.",
      },
      {
        id: "pr-numbers",
        title: "Pull your real numbers",
        hint: "Users, revenue and growth, each with its time period. Honest small numbers beat projections.",
      },
      {
        id: "pr-stack",
        title: "List your tech stack",
        hint: "What you build with, including any AI models or tools the product depends on.",
      },
    ],
  },
  {
    group: "Idea",
    items: [
      {
        id: "id-why",
        title: "Say why this idea, and why you",
        hint: "What you know about this problem that most people don't, and how you came to know it.",
      },
      {
        id: "id-competitors",
        title: "Name your competitors",
        hint: "Who else is doing this, and what you understand that they don't.",
      },
      {
        id: "id-money",
        title: "Explain how you'll make money",
        hint: "Who pays, roughly how much, and how big this could get if it works.",
      },
    ],
  },
  {
    group: "Equity",
    items: [
      {
        id: "eq-split",
        title: "Agree on the equity split",
        hint: "Settle who owns what between the founders before you apply.",
      },
      {
        id: "eq-entity",
        title: "Note any company or funding",
        hint: "Whether you've incorporated, and where, plus any money raised. You don't need to incorporate to apply.",
      },
    ],
  },
  {
    group: "Submit",
    items: [
      {
        id: "sb-review",
        title: "Get a cold read",
        hint: "Ask a founder friend to read it with no context, then cut anything vague.",
      },
      {
        id: "sb-submit",
        title: "Submit before 8pm PT on deadline day",
        hint: "Earlier is better. YC emails a copy of your application when it's in; check spam if you don't see it.",
      },
      {
        id: "sb-interview",
        title: "Be ready for a 10-minute interview",
        hint: "A Zoom call with every founder and 2–3 YC partners. Know your product and numbers cold.",
      },
    ],
  },
];

const TOTAL = PREP.reduce((n, g) => n + g.items.length, 0);
const IDS = new Set(PREP.flatMap((g) => g.items.map((i) => i.id)));

export function PrepChecklist() {
  const done = useList(prepStore).filter((id) => IDS.has(id));
  const count = done.length;
  const pct = Math.round((count / TOTAL) * 100);

  return (
    <div>
      <div className="mb-5 flex items-center gap-4">
        <div
          role="progressbar"
          aria-label="Application checklist"
          aria-valuemin={0}
          aria-valuemax={TOTAL}
          aria-valuenow={count}
          className="h-2 flex-1 overflow-hidden rounded-full bg-raised shadow-[inset_0_0_0_1px_var(--line)]"
        >
          <div className="h-full rounded-full bg-brand transition-[width] duration-300" style={{ width: `${pct}%` }} />
        </div>
        <span className="tabular shrink-0 text-[13px] font-medium text-ink-2">
          {count === TOTAL ? "All set. Go apply." : `${count} of ${TOTAL} ready`}
        </span>
        {count > 0 && (
          <button
            type="button"
            onClick={() => prepStore.clear()}
            className="flex shrink-0 items-center gap-1 text-[12.5px] font-medium text-muted hover:text-ink"
          >
            <RotateCcw className="size-3.5" /> Reset
          </button>
        )}
      </div>

      <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
        {PREP.map(({ group, items }) => (
          <fieldset key={group} className="min-w-0">
            <legend className="mb-2 text-[12px] font-semibold tracking-wide text-muted uppercase">{group}</legend>
            <ul className="flex flex-col gap-1">
              {items.map((item) => {
                const on = done.includes(item.id);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      onClick={() => prepStore.toggle(item.id)}
                      className="group flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-raised"
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md transition-colors",
                          on ? "bg-brand text-white" : "bg-raised shadow-[inset_0_0_0_1.5px_var(--line-strong)] group-hover:shadow-[inset_0_0_0_1.5px_var(--brand)]",
                        )}
                      >
                        {on && <Check className="size-3.5" strokeWidth={3} />}
                      </span>
                      <span className="min-w-0">
                        <span className={cn("block text-[14px] font-medium", on ? "text-muted line-through decoration-line-strong" : "text-ink")}>
                          {item.title}
                        </span>
                        <span className="mt-0.5 block text-[13px] leading-relaxed text-ink-2">{item.hint}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        ))}
      </div>
    </div>
  );
}
