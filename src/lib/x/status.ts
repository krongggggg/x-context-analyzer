import { createServerFn } from "@tanstack/react-start";
import { isGrokAvailable } from "./pipeline";

export const getAnalyzerStatus = createServerFn({ method: "GET" }).handler(
  async () => {
    return { grokAvailable: isGrokAvailable() };
  },
);
