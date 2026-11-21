"use client";

import { createContext, useContext } from "react";

export const BrochureActionContext = createContext(null);

export function useBrochureAction() {
  return useContext(BrochureActionContext);
}
