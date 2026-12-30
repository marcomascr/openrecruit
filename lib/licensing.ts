import { text, type Locale } from "./text";

/**
 * Where each state sends people who want an electrician license. Checked December 2026.
 *
 * kind "state":      the state licenses or certifies individual electricians.
 * kind "contractor": the state license is mainly for contractors; cities and counties may license workers.
 * kind "local":      there is no statewide electrician license; cities and counties decide.
 */
type Licensing = { name: string; kind: "state" | "contractor" | "local"; agency: string; url: string };

export const licensing = {
  AL: { name: "Alabama", kind: "state", agency: "the Alabama Board of Electrical Contractors", url: "https://aecb.alabama.gov/" },
  AK: { name: "Alaska", kind: "state", agency: "the Alaska Department of Labor and Workforce Development", url: "https://labor.alaska.gov/lss/mihome.htm" },
  AZ: { name: "Arizona", kind: "contractor", agency: "the Arizona Registrar of Contractors", url: "https://roc.az.gov/get-a-license-checklist" },
  AR: { name: "Arkansas", kind: "state", agency: "the Arkansas Department of Labor and Licensing", url: "https://labor.arkansas.gov/online_services/electricians/" },
  CA: { name: "California", kind: "state", agency: "the California Department of Industrial Relations", url: "https://www.dir.ca.gov/dlse/ecu/electricaltrade.html" },
  CO: { name: "Colorado", kind: "state", agency: "the Colorado Electrical Board", url: "https://dpo.colorado.gov/Electrical" },
  CT: { name: "Connecticut", kind: "state", agency: "the Connecticut Department of Consumer Protection", url: "https://portal.ct.gov/dcp/license-services-division/all-license-applications/electrical-license" },
  DE: { name: "Delaware", kind: "state", agency: "the Delaware Board of Electrical Examiners", url: "https://dpr.delaware.gov/boards/electrician/" },
  DC: { name: "District of Columbia", kind: "state", agency: "the DC Board of Industrial Trades", url: "https://dlcp.dc.gov/page/board-industrial-trades-0" },
  FL: { name: "Florida", kind: "contractor", agency: "the Florida Department of Business and Professional Regulation", url: "https://www2.myfloridalicense.com/electrical-contractors/" },
  GA: { name: "Georgia", kind: "contractor", agency: "the Georgia Secretary of State", url: "https://sos.ga.gov/how-to-guide/how-guide-electrical-contractors" },
  HI: { name: "Hawaii", kind: "state", agency: "the Hawaii Board of Electricians and Plumbers", url: "https://cca.hawaii.gov/pvl/boards/electrician/" },
  ID: { name: "Idaho", kind: "state", agency: "the Idaho Electrical Board", url: "https://dopl.idaho.gov/ele/" },
  IL: { name: "Illinois", kind: "local", agency: "the U.S. Department of Labor’s license finder", url: "https://www.careeronestop.org/Toolkit/Training/find-licenses.aspx?keyword=electrician&location=Illinois" },
  IN: { name: "Indiana", kind: "local", agency: "the U.S. Department of Labor’s license finder", url: "https://www.careeronestop.org/Toolkit/Training/find-licenses.aspx?keyword=electrician&location=Indiana" },
  IA: { name: "Iowa", kind: "state", agency: "the Iowa Department of Inspections, Appeals, and Licensing", url: "https://dial.iowa.gov/licenses/building/electrical-licensing" },
  KS: { name: "Kansas", kind: "local", agency: "the U.S. Department of Labor’s license finder", url: "https://www.careeronestop.org/Toolkit/Training/find-licenses.aspx?keyword=electrician&location=Kansas" },
  KY: { name: "Kentucky", kind: "state", agency: "the Kentucky Department of Housing, Buildings and Construction", url: "https://dhbc.ky.gov/HBCOnline/home" },
  LA: { name: "Louisiana", kind: "contractor", agency: "the Louisiana State Licensing Board for Contractors", url: "https://lslbc.gov/" },
  ME: { name: "Maine", kind: "state", agency: "the Maine Electricians’ Examining Board", url: "https://www.maine.gov/pfr/professionallicensing/professions/electricians/licensing" },
  MD: { name: "Maryland", kind: "state", agency: "the Maryland State Board of Electricians", url: "https://labor.maryland.gov/license/elec/" },
  MA: { name: "Massachusetts", kind: "state", agency: "the Massachusetts Board of State Examiners of Electricians", url: "https://www.mass.gov/orgs/board-of-state-examiners-of-electricians" },
  MI: { name: "Michigan", kind: "state", agency: "the Michigan Bureau of Construction Codes", url: "https://www.michigan.gov/lara/bureau-list/bcc/forms/licensing" },
  MN: { name: "Minnesota", kind: "state", agency: "the Minnesota Department of Labor and Industry", url: "https://www.dli.mn.gov/workers/electricians-and-electrical-installers" },
  MS: { name: "Mississippi", kind: "contractor", agency: "the Mississippi State Board of Contractors", url: "https://www.msboc.us/" },
  MO: { name: "Missouri", kind: "contractor", agency: "the Missouri Office of Statewide Electrical Contractors", url: "https://pr.mo.gov/electricalcontractors.asp" },
  MT: { name: "Montana", kind: "state", agency: "the Montana Electrical Board", url: "https://boards.bsd.dli.mt.gov/electrical/" },
  NE: { name: "Nebraska", kind: "state", agency: "the Nebraska State Electrical Division", url: "https://electrical.nebraska.gov/" },
  NV: { name: "Nevada", kind: "contractor", agency: "the Nevada State Contractors Board", url: "https://www.nvcontractorsboard.com/" },
  NH: { name: "New Hampshire", kind: "state", agency: "the New Hampshire Electricians’ Board", url: "https://www.oplc.nh.gov/find-board/electricians-board/electricians-applications" },
  NJ: { name: "New Jersey", kind: "state", agency: "the New Jersey Board of Examiners of Electrical Contractors", url: "https://www.njconsumeraffairs.gov/elec/pages/applications.aspx" },
  NM: { name: "New Mexico", kind: "state", agency: "the New Mexico Construction Industries Division", url: "https://www.rld.nm.gov/construction-industries/" },
  NY: { name: "New York", kind: "local", agency: "the U.S. Department of Labor’s license finder", url: "https://www.careeronestop.org/Toolkit/Training/find-licenses.aspx?keyword=electrician&location=New%20York" },
  NC: { name: "North Carolina", kind: "contractor", agency: "the North Carolina State Board of Examiners of Electrical Contractors", url: "https://www.ncbeec.org/" },
  ND: { name: "North Dakota", kind: "state", agency: "the North Dakota State Electrical Board", url: "https://www.ndseb.com/" },
  OH: { name: "Ohio", kind: "contractor", agency: "the Ohio Construction Industry Licensing Board", url: "https://com.ohio.gov/divisions-and-programs/industrial-compliance/boards/ohio-construction-industry-licensing-board/contractors-and-contracting-companies/ocilb-examination-application" },
  OK: { name: "Oklahoma", kind: "state", agency: "the Oklahoma Construction Industries Board", url: "https://oklahoma.gov/cib.html" },
  OR: { name: "Oregon", kind: "state", agency: "the Oregon Building Codes Division", url: "https://www.oregon.gov/bcd/licensing/Pages/index.aspx" },
  PA: { name: "Pennsylvania", kind: "local", agency: "the U.S. Department of Labor’s license finder", url: "https://www.careeronestop.org/Toolkit/Training/find-licenses.aspx?keyword=electrician&location=Pennsylvania" },
  RI: { name: "Rhode Island", kind: "state", agency: "the Rhode Island Department of Labor and Training", url: "https://dlt.ri.gov/regulation-and-safety/professional-regulation" },
  SC: { name: "South Carolina", kind: "contractor", agency: "the South Carolina Department of Labor, Licensing and Regulation", url: "https://llr.sc.gov/res/reselectric.aspx" },
  SD: { name: "South Dakota", kind: "state", agency: "the South Dakota Electrical Commission", url: "https://dlr.sd.gov/electrical/default.aspx" },
  TN: { name: "Tennessee", kind: "contractor", agency: "the Tennessee Board for Licensing Contractors", url: "https://www.tn.gov/commerce/regboards/contractors/license/get/lle.html" },
  TX: { name: "Texas", kind: "state", agency: "the Texas Department of Licensing and Regulation", url: "https://www.tdlr.texas.gov/electricians/" },
  UT: { name: "Utah", kind: "state", agency: "the Utah Division of Professional Licensing", url: "https://commerce.utah.gov/dopl/electrical/" },
  VT: { name: "Vermont", kind: "state", agency: "the Vermont Division of Fire Safety", url: "https://firesafety.vermont.gov/licensing/electrical/board" },
  VA: { name: "Virginia", kind: "state", agency: "the Virginia Department of Professional and Occupational Regulation", url: "https://www.dpor.virginia.gov/Boards/Tradesmen" },
  WA: { name: "Washington", kind: "state", agency: "the Washington State Department of Labor & Industries", url: "https://www.lni.wa.gov/licensing-permits/electrical/electrical-licensing-exams-education/electrician" },
  WV: { name: "West Virginia", kind: "state", agency: "the West Virginia State Fire Marshal", url: "https://firemarshal.wv.gov/fm-divisions/regulatory-licensing" },
  WI: { name: "Wisconsin", kind: "state", agency: "the Wisconsin Department of Safety and Professional Services", url: "https://dsps.wi.gov/Pages/Professions/JourneymanElectrician/Default.aspx" },
  WY: { name: "Wyoming", kind: "state", agency: "the Wyoming State Fire Marshal’s electrical safety division", url: "https://wsfm.wyo.gov/electrical-safety" },
} as const satisfies Record<string, Licensing>;

export type StateCode = keyof typeof licensing;

export const isStateCode = (value: string): value is StateCode => Object.hasOwn(licensing, value);

export const states = Object.entries(licensing).map(([code, { name }]) => ({ code, name }));

export const licenseGuidance = ({ name, kind }: Licensing, locale: Locale = "en") => text[locale].guidance[kind](name);
