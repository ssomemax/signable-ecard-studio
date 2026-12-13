import * as THREE from "three";
import * as paper from "../engine/paper.js";
import * as artHelpers from "../engine/artHelpers.js";
import * as critters from "../engine/critters.js";
import { createCardEngine } from "../engine/cardEngine.js";
import { bootCardViewer } from "./viewerApp.js";

const THEME_REGISTRY = new Map();

export function registerCardTheme(theme) {
  if (theme && theme.id) {
    THEME_REGISTRY.set(theme.id, theme);
  }
}

export function getCardTheme(id) {
  if (THEME_REGISTRY.has(id)) return THEME_REGISTRY.get(id);
  const first = THEME_REGISTRY.values().next();
  return first.done ? null : first.value;
}

window.__CARD_CORE__ = {
  THREE,
  paper,
  artHelpers,
  critters,
  createCardEngine,
  registerCardTheme,
  getCardTheme,
  bootCardViewer
};
