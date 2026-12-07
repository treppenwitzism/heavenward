const files = import.meta.glob<string>("../assets/icons/**/*.png", {
  eager: true,
  query: "?url",
  import: "default",
});

export type IconGroup =
  | "tabs" | "elements" | "stats" | "weapons" | "items" | "slots" | "commands"
  | "gear" | "arts" | "techniques" | "sects" | "ranks" | "events" | "raids"
  | "realms" | "roots" | "bones" | "regions" | "arrows";

export function iconUrl(group: IconGroup, id: string): string | undefined {
  return files[`../assets/icons/${group}/${id}.png`];
}