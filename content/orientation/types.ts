// The shape of the orientation's text. Each language has its own folder with the same screens in the same order.
// `npm test` checks that the languages match, so an edit to one is never forgotten in the other.

export const sectionIds = ["job", "safety", "tools", "materials", "language", "first-day"] as const;
export type SectionId = (typeof sectionIds)[number];
/** Sections that are written. The rest show as "Coming soon". */
export const readySections: readonly SectionId[] = ["job"];

export type PictureName =
  | "early-start" | "morning-meeting" | "house" | "office" | "factory" | "crew" | "supply-cart" | "closed-panel" | "clean-up" | "heat" | "ladder" | "team-lift" | "hearing"
  | ToolName;
export const toolNames = ["linemans-pliers", "wire-strippers", "tape-measure", "torpedo-level", "conduit-bender"] as const;
export type ToolName = (typeof toolNames)[number];

export type Choice = { text: string; why: string; best?: true };

export type Screen = { id: string; title: string; picture?: PictureName } & (
  | {
      kind: "read";
      body: string[];
      /** A short list under the text. */
      points?: string[];
      /** Words and what they mean. */
      terms?: [term: string, meaning: string][];
      /** One thing to remember, set apart from the rest. */
      remember?: string;
    }
  | { kind: "cards"; body: string[]; tools: ToolName[] }
  | { kind: "match"; body: string[]; tools: ToolName[] }
  | { kind: "situation" | "practice"; body: string[]; choices: Choice[] }
  | { kind: "recap"; points: [string, string, string] }
);

export type Section = {
  id: SectionId;
  title: string;
  /** What people will be able to recognize or do afterwards. */
  goal: string;
  minutes: number;
  screens: Screen[];
};

export type Tool = {
  name: string;
  /** Describes the shape without naming it. Used as the picture's description in the matching game. */
  looks: string;
  use: string;
  mistake: string;
};

export type Source = {
  /** Screens that rely on it. */
  screens: string[];
  says: string;
  title: string;
  url: string;
  /** How it was checked: "page" means the page itself was opened, "search" means only a search engine's copy of it. */
  read: "page" | "search";
  checked: string;
};
