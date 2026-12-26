"use client";

import { createContext, useContext } from "react";
import { vi, type Texts } from "./vi";

/** See `InLanguage`. */
export const TextsContext = createContext<Texts>(vi);

/** The texts of the app in the language of whoever looks at it. */
export const useTexts = (): Texts => useContext(TextsContext);
