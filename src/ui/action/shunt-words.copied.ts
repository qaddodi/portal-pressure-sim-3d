// Copied from the 2D app at b3058ef3 (stage-hover.js, main.js shunt hint). Kept here since 28 Nov 2026: edit this file directly.
// @ts-nocheck
export const SHUNT_WORDS = {
  "none": "No vessel on the other side of the circulation to connect this one to.",
  "canceled": "Shunt canceled.",
  "tapTarget": "Tap a glowing vein to connect it to.",
  "clickTarget": "Click a glowing vein to connect it to.",
  "l1a": "A portal branch to a ",
  "l1b": "hepatic vein",
  "l1c": " makes a TIPS.",
  "l2a": "A portal branch to the ",
  "l2b": "IVC",
  "l2c": " below the hepatic veins makes a DIPS.",
  "l3a": "The splenic vein to the ",
  "l3b": "left renal vein",
  "l3c": " makes a distal splenorenal shunt (DSRS).",
  "tipsOnly": "Place the TIPS",
  "clickThe": "Click the ",
  "tapThe": "Tap the ",
  "tipsEnd": " where the stent should end. Glowing vessels are valid targets.",
  "esc": "Esc cancels.",
  "title": "Make a shunt",
  "cancel": "Cancel"
};
export const SHUNT_CREATED = (label: string): string => `${label} created.`;
