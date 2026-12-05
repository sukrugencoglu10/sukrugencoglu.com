"use client";

import { useRef, useState } from "react";
import { pushToDataLayer } from "@/lib/gtm";
import type { DonusumContent } from "@/lib/donusum-content";

const WORK_DAYS = 22;

type Field = {
  key: "people" | "hoursPerDay" | "hourlyCost" | "automation" | "budget";
  min: number;
  max: number;
  step: number;
};

const FIELDS: Field[] = [
  { key: "people", min: 1, max: 50, step: 1 },
  { key: "hoursPerDay", min: 0.5, max: 8, step: 0.5 },
  { key: "hourlyCost", min: 100, max: 2000, step: 25 },
  { key: "automation", min: 10, max: 100, step: 5 },
  { key: "budget", min: 10000, max: 1000000, step: 5000 },
];

export default function RoiCalculator({
  t,
  lang,
}: {
  t: DonusumContent["roi"];
  lang: "tr" | "en";
}) {
  const [values, setValues] = useState({
    people: 3,
    hoursPerDay: 1.5,
    hourlyCost: 300,
    automation: 70,
    budget: 150000,
  });
  const tracked = useRef(false);

  const nf = new Intl.NumberFormat(lang === "tr" ? "tr-TR" : "en-US", {
    maximumFractionDigits: 0,
  });
  const nf1 = new Intl.NumberFormat(lang === "tr" ? "tr-TR" : "en-US", {
    maximumFractionDigits: 1,
  });

  const monthlyHours =
    values.people * values.hoursPerDay * WORK_DAYS * (values.automation / 100);
  const monthlySaving = monthlyHours * values.hourlyCost;
  const yearlySaving = monthlySaving * 12;
  const payback = monthlySaving > 0 ? values.budget / monthlySaving : 0;

  // Yazarken yalnızca üst sınır ve negatif değer engellenir; alt sınır blur'da uygulanır.
  const update = (key: Field["key"], raw: string, enforceMin = false) => {
    const field = FIELDS.find((f) => f.key === key)!;
    const n = Number(raw);
    if (Number.isNaN(n)) return;
    const clamped = Math.min(field.max, Math.max(enforceMin ? field.min : 0, n));
    setValues((v) => ({ ...v, [key]: clamped }));
    if (!tracked.current) {
      tracked.current = true;
      pushToDataLayer("roi_calculator_used", { page_section: "dijital_donusum" });
    }
  };

  const results = [
    { label: t.monthlyHours, value: `${nf.format(monthlyHours)} ${t.hoursUnit}` },
    { label: t.monthlySaving, value: `₺${nf.format(monthlySaving)}` },
    { label: t.yearlySaving, value: `₺${nf.format(yearlySaving)}`, accent: true },
    { label: t.payback, value: `${nf1.format(payback)} ${t.months}` },
  ];

  return (
    <div className="grid lg:grid-cols-[1.1fr_1fr] gap-6 lg:gap-10 bg-white rounded-2xl border border-border shadow-card p-5 sm:p-8">
      <div className="flex flex-col gap-5">
        {FIELDS.map((f) => (
          <label key={f.key} className="flex flex-col gap-2">
            <span className="flex items-center justify-between gap-3 text-sm font-semibold text-ink">
              {t[f.key]}
              <input
                type="number"
                inputMode="decimal"
                min={f.min}
                max={f.max}
                step={f.step}
                value={values[f.key]}
                onChange={(e) => update(f.key, e.target.value)}
                onBlur={(e) => update(f.key, e.target.value, true)}
                className="w-28 rounded-lg border border-border bg-surface-secondary px-2.5 py-1.5 text-right text-sm font-bold text-ink focus:border-orange focus:outline-none"
                aria-label={t[f.key]}
              />
            </span>
            <input
              type="range"
              min={f.min}
              max={f.max}
              step={f.step}
              value={values[f.key]}
              onChange={(e) => update(f.key, e.target.value)}
              className="w-full accent-orange"
              aria-hidden="true"
              tabIndex={-1}
            />
          </label>
        ))}
      </div>

      <div className="flex flex-col justify-between gap-5 rounded-xl bg-ink text-white p-5 sm:p-6">
        <dl className="grid grid-cols-2 gap-4">
          {results.map((r) => (
            <div
              key={r.label}
              className={`rounded-lg p-3 sm:p-4 ${r.accent ? "bg-orange" : "bg-white/10"}`}
            >
              <dt className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-white/80 mb-1">
                {r.label}
              </dt>
              <dd className="text-xl sm:text-2xl font-extrabold tabular-nums leading-tight">
                {r.value}
              </dd>
            </div>
          ))}
        </dl>
        <p className="text-xs text-white/70 leading-relaxed">{t.note}</p>
      </div>
    </div>
  );
}
