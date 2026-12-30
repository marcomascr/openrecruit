"use client";

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="min-h-10 cursor-pointer border border-black bg-black px-5 text-sm font-medium text-white transition-colors hover:bg-white hover:text-black">
      Print or save as PDF
    </button>
  );
}
