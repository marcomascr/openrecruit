import type { SectionId, Source } from "./types";

/**
 * Where each safety statement comes from. Not shown word for word to visitors, but linked at the end of the section.
 * Most osha.gov and bls.gov pages refused direct downloads on the date below, so those were only read through a search engine.
 * Open each "search" link and compare it before approving the section.
 */
export const sources: Partial<Record<SectionId, Source[]>> = {
  job: [
    {
      screens: ["meeting"],
      says: "Employers must teach each employee to recognize and avoid unsafe conditions.",
      title: "29 CFR 1926.21, Safety training and education",
      url: "https://www.ecfr.gov/current/title-29/section-1926.21",
      read: "page",
      checked: "2026-12-24",
    },
    {
      screens: ["helpers-stop", "situation-panel"],
      says: "Employers can’t let employees work close enough to touch a live circuit unless it is shut off and grounded, or guarded.",
      title: "29 CFR 1926.416, Electrical: general requirements",
      url: "https://www.ecfr.gov/current/title-29/section-1926.416",
      read: "page",
      checked: "2026-12-24",
    },
    {
      screens: ["hard-heights"],
      says: "Fall protection is required at 6 feet or more above a lower level on an open side or edge. Other parts of the rule cover other situations.",
      title: "29 CFR 1926.501, Duty to have fall protection",
      url: "https://www.ecfr.gov/current/title-29/section-1926.501",
      read: "page",
      checked: "2026-12-24",
    },
    {
      screens: ["hard-heights"],
      says: "Employers must train each employee who uses ladders.",
      title: "29 CFR 1926.1060, Ladder training requirements",
      url: "https://www.ecfr.gov/current/title-29/section-1926.1060",
      read: "page",
      checked: "2026-12-24",
    },
    {
      screens: ["hard-heat"],
      says: "New workers should get used to heat gradually, over 7 to 14 days, starting with no more than 20% of the usual time.",
      title: "NIOSH, Heat stress: acclimatization",
      url: "https://www.cdc.gov/niosh/heat-stress/recommendations/acclimatization.html",
      read: "page",
      checked: "2026-12-24",
    },
    {
      screens: ["hard-heat"],
      says: "Drink 1 cup of water every 15 to 20 minutes during moderate work in the heat.",
      title: "NIOSH, Heat stress: recommendations",
      url: "https://www.cdc.gov/niosh/heat-stress/recommendations/index.html",
      read: "page",
      checked: "2026-12-24",
    },
    {
      screens: ["hard-heat"],
      says: "Confusion, slurred speech and passing out are signs of heat stroke. Call 911, stay with the person, move them somewhere cool, and cool them quickly with water.",
      title: "NIOSH, Heat-related illnesses",
      url: "https://www.cdc.gov/niosh/heat-stress/about/illnesses.html",
      read: "page",
      checked: "2026-12-24",
    },
    {
      screens: ["hard-heat"],
      says: "Follow the 20% rule for new workers. Drink at least 1 cup of cool water every 20 minutes. Slurred speech, odd behavior and passing out are emergencies: call 911, cool the worker, and stay with them.",
      title: "OSHA 4199, Prevent heat illness at work (PDF)",
      url: "https://www.osha.gov/sites/default/files/publications/OSHA4199.pdf",
      read: "page",
      checked: "2026-12-24",
    },
    {
      screens: ["hard-lifting", "situation-lift"],
      says: "Use two or more people, or equipment, for loads over 50 pounds. Awkward positions lower that number.",
      title: "OSHA, Electrical contractors: heavy lifting",
      url: "https://www.osha.gov/etools/electrical-contractors/materials-handling/heavy",
      read: "search",
      checked: "2026-12-24",
    },
    {
      screens: ["middle", "end", "helpers-do", "hard-body"],
      says: "Helpers move supplies, clean, and keep parts in order. Most wear protective gear and stand for much of the day, often around noise and in tight spaces.",
      title: "O*NET, Helpers: Electricians",
      url: "https://www.onetonline.org/link/summary/47-3013.00",
      read: "page",
      checked: "2026-12-24",
    },
    {
      screens: ["residential", "commercial", "industrial", "hard-heights"],
      says: "Electricians work in homes, businesses and factories, sometimes at great heights and in tight spaces.",
      title: "U.S. Bureau of Labor Statistics, Electricians",
      url: "https://www.bls.gov/ooh/construction-and-extraction/electricians.htm",
      read: "search",
      checked: "2026-12-24",
    },
  ],
};
