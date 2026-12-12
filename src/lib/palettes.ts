// Color palettes offered in Settings > Colors.
// The full light + dark token sets live in src/app/globals.css under :root[data-palette="…"].
// Swatches here are the brief's source colors, shown in the picker only.

export type PaletteId = "volt" | "butter" | "glacier" | "matcha" | "apricot";

export interface PaletteOption {
  id: PaletteId;
  name: string;
  mood: string;
  swatches: {
    canvas: string;
    dark: string;
    primary: string;
    secondary: string;
    success: string;
    priority: string;
  };
}

export const DEFAULT_PALETTE: PaletteId = "volt";

export const PALETTES: PaletteOption[] = [
  {
    id: "volt",
    name: "Volt & Iris",
    mood: "Energetic, high contrast",
    swatches: { canvas: "#F4F5F7", dark: "#111315", primary: "#D9F95F", secondary: "#C8BFFF", success: "#10B981", priority: "#F97316" },
  },
  {
    id: "butter",
    name: "Butter & Periwinkle",
    mood: "Calm, warm, low stress",
    swatches: { canvas: "#F7F6F2", dark: "#141619", primary: "#FDE68A", secondary: "#B8C7FF", success: "#2E7D5B", priority: "#E05A47" },
  },
  {
    id: "glacier",
    name: "Glacier Mint & Orchid",
    mood: "Fresh, light, cool",
    swatches: { canvas: "#F2F5F7", dark: "#12171A", primary: "#A7F3D0", secondary: "#E2C6FF", success: "#0D9488", priority: "#F43F5E" },
  },
  {
    id: "matcha",
    name: "Matcha & Clay",
    mood: "Grounded, low stimulation",
    swatches: { canvas: "#F5F3EE", dark: "#1C1B19", primary: "#D4E09B", secondary: "#E8C5B0", success: "#4A6B4E", priority: "#C85A32" },
  },
  {
    id: "apricot",
    name: "Apricot & Slate Blue",
    mood: "Sharp, functional, clear",
    swatches: { canvas: "#F3F3F1", dark: "#161616", primary: "#FFD0A6", secondary: "#C5D5E4", success: "#2563EB", priority: "#EA580C" },
  },
];

export function isPaletteId(value: unknown): value is PaletteId {
  return PALETTES.some((p) => p.id === value);
}
