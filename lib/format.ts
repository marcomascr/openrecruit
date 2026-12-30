const zone = "America/New_York";
const day = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: zone });
const moment = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: zone });

export const formatDay = (iso: string) => day.format(new Date(iso));
export const formatMoment = (iso: string) => `${moment.format(new Date(iso))} ET`;
export const formatMiles = (miles: number) => (miles < 1 ? "Under 1 mile" : Math.round(miles) === 1 ? "1 mile" : `${Math.round(miles)} miles`);
export const formatYears = (years: number) => (years === 1 ? "1 year" : `${years} years`);
/** Today where the business is, such as 2027-01-15. */
export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: zone }).format(new Date());
/** A saved day, such as "Jan 15, 2027". Days have no time zone, so they are read as UTC. */
export const formatDate = (date: string) => new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(date));
