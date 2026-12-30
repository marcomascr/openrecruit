import type { Metadata } from "next";
import { PictureGrid } from "@/components/orientation/PictureGrid";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Orientation pictures" };

/** Every orientation picture with its name, for checking. Only admins can open it, and nothing links to it. */
export default async function Pictures() {
  await requireAdmin();
  return (
    <div className="px-4 pt-5 pb-16 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-[-0.03em]">Orientation pictures</h1>
      <p className="mt-1 text-muted">Each one is a file in components/orientation/pictures. Replace a file to swap in a photo.</p>
      <PictureGrid />
    </div>
  );
}
