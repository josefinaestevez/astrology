"use client";

import { useState } from "react";
import { chartView, DEFAULT_SETTINGS, type NatalChart } from "@josefinaestevez/astrology";
import { ChartWheel } from "@josefinaestevez/astrology/react";

export function SwitchableWheel({ chart }: { chart: NatalChart }) {
  const [wholeSign, setWholeSign] = useState(false);
  const view = chartView(chart, { ...DEFAULT_SETTINGS, houseSystem: wholeSign ? "whole-sign" : "placidus" });
  return (
    <>
      <button type="button" onClick={() => setWholeSign(!wholeSign)}>
        Switch houses
      </button>
      <ChartWheel chart={view} label="Birth chart" width={400} />
    </>
  );
}
