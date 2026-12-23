import { computeNatalChart, getTransits } from "@josefinaestevez/astrology";
import { SwitchableWheel } from "./switchable-wheel";

const birth = {
  birthDate: "1990-03-25",
  birthTime: "03:30",
  timezone: "Europe/Berlin",
  lat: 52.52,
  lon: 13.405,
};

/** Calculates on the server; only the finished chart goes to the browser. */
export default function Page() {
  const { transits } = getTransits(birth, new Date("2026-01-01T12:00:00Z"));
  return (
    <main>
      <SwitchableWheel chart={computeNatalChart(birth)} />
      <ul>
        {transits.map(({ id }) => (
          <li key={id}>{id}</li>
        ))}
      </ul>
    </main>
  );
}
