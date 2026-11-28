"use client";

import { createContext, useContext } from "react";
import { SERVER_PREFS, useMotionPrefs, type MotionPrefs } from "./useMotionPrefs";

const MotionContext = createContext<MotionPrefs>(SERVER_PREFS);

export function MotionProvider({ children }: { children: React.ReactNode }) {
  const prefs = useMotionPrefs();
  return <MotionContext.Provider value={prefs}>{children}</MotionContext.Provider>;
}

export function useMotion(): MotionPrefs {
  return useContext(MotionContext);
}
