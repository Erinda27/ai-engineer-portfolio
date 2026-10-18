import { createVitestConfig } from "@portfolio/config/vitest";
export default createVitestConfig({ root: import.meta.url, environment: "node" });
