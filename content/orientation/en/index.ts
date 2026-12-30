import type { Section, SectionId } from "../types";
import { job } from "./job";

export { scenes } from "./pictures";
export { tools } from "./tools";
/** Add each new section here, and to `readySections` in types.ts. */
export const sections: Partial<Record<SectionId, Section>> = { job };
