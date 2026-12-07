export const CATEGORY_COLORS = [
  { name: "Ochre", value: "#B07D2A" },
  { name: "Clay", value: "#A8553B" },
  { name: "Sage", value: "#5F7355" },
  { name: "Slate", value: "#566A70" },
  { name: "Plum", value: "#7B4B60" },
  { name: "Sand", value: "#B99A63" },
] as const;

export const DEFAULT_CATEGORIES = [
  { name: "Food", color: "#B07D2A", sortOrder: 0 },
  { name: "Transport", color: "#566A70", sortOrder: 1 },
  { name: "Shopping", color: "#5F7355", sortOrder: 2 },
  { name: "Bills", color: "#A8553B", sortOrder: 3 },
  { name: "Travel", color: "#7B4B60", sortOrder: 4 },
  { name: "Entertainment", color: "#B99A63", sortOrder: 5 },
];

export function colorFor(value: string | null | undefined): string {
  return value && /^#[0-9a-fA-F]{6}$/.test(value) ? value : "#B07D2A";
}
