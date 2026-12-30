"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getApplicant } from "@/lib/applicants";
import { requireAdmin } from "@/lib/auth";
import { hostKey, hostsVideo, interviewLink } from "@/lib/interviews";

type InterviewResult = { ok: boolean; message?: string; path?: string; until?: string; host?: string };

/** The private link for one candidate. `start` also lets the Mac app in as the interviewer. */
export async function openInterview(id: number, how: { spanish: boolean; fresh?: boolean; start?: boolean }): Promise<InterviewResult> {
  await requireAdmin();
  if (!hostsVideo) return { ok: false, message: "Video interviews don’t work on this test copy of the website." };
  const person = Number.isSafeInteger(id) ? (await getApplicant(getCloudflareContext().env.DB, id))?.current : null;
  if (!person) return { ok: false, message: "This candidate no longer exists." };
  try {
    const { token, until } = await interviewLink(person, how.spanish === true, how.fresh === true);
    // After the #, so it is never sent to a server or kept in its logs.
    const host = how.start === true ? `/interview/${token}/host#${await hostKey(token)}` : undefined;
    return { ok: true, path: `/interview/${token}`, until, host };
  } catch (error) {
    console.error("Opening a video interview failed:", error);
    return { ok: false, message: "The video interview couldn’t be set up. Try again in a minute." };
  }
}
