import { defineConfig } from "tsup";

// Unbundled: an app that only reads or draws a finished chart (chartView, the wheels) never loads the
// modules that import astronomy-engine. check:package verifies it.
export default defineConfig({
  entry: ["src/**/*.{ts,tsx}"],
  format: "esm",
  bundle: false,
  dts: true,
  target: "es2022",
});
