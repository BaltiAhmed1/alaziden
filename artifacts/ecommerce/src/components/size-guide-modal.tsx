import { useState } from "react";
import { X, Ruler } from "lucide-react";

const SIZE_ROWS_CM = [
  { size: "XS", chest: "82–86", waist: "64–68", hips: "88–92" },
  { size: "S", chest: "86–90", waist: "68–72", hips: "92–96" },
  { size: "M", chest: "90–96", waist: "72–78", hips: "96–102" },
  { size: "L", chest: "96–102", waist: "78–84", hips: "102–108" },
  { size: "XL", chest: "102–108", waist: "84–90", hips: "108–114" },
  { size: "XXL", chest: "108–114", waist: "90–96", hips: "114–120" },
];

const SIZE_ROWS_IN = [
  { size: "XS", chest: "32–34", waist: "25–27", hips: "34.5–36" },
  { size: "S", chest: "34–35.5", waist: "27–28.5", hips: "36–38" },
  { size: "M", chest: "35.5–38", waist: "28.5–31", hips: "38–40" },
  { size: "L", chest: "38–40", waist: "31–33", hips: "40–42.5" },
  { size: "XL", chest: "40–42.5", waist: "33–35.5", hips: "42.5–45" },
  { size: "XXL", chest: "42.5–45", waist: "35.5–38", hips: "45–47" },
];

export function SizeGuideModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [unit, setUnit] = useState<"cm" | "in">("cm");
  if (!open) return null;
  const rows = unit === "cm" ? SIZE_ROWS_CM : SIZE_ROWS_IN;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#252525]/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Size Guide"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[#EDE6D8] border border-[#252525]/20 p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-[#252525]/15 pb-4 mb-5">
          <div>
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-[#172B22] font-medium mb-1">
              <Ruler className="h-3.5 w-3.5" /> Measurement Chart
            </div>
            <h2 className="font-serif text-3xl text-[#252525]">Size Guide</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[#252525]/70 hover:text-[#172B22] cursor-pointer"
            aria-label="Close size guide"
          >
            <X className="h-5 w-5" strokeWidth={1.5} />
          </button>
        </div>

        <div className="flex items-center justify-between mb-4">
          <p className="text-xs text-[#5f5a52]">
            All garments follow European tailored sizing. Between sizes? We recommend sizing up for a relaxed drape.
          </p>
          <div className="inline-flex border border-[#252525]/20 shrink-0 ml-3">
            <button
              type="button"
              onClick={() => setUnit("cm")}
              className={`px-3 py-1 text-[11px] uppercase tracking-[0.12em] cursor-pointer transition-colors ${
                unit === "cm"
                  ? "bg-[#172B22] text-[#EDE6D8]"
                  : "bg-transparent text-[#252525]"
              }`}
            >
              cm
            </button>
            <button
              type="button"
              onClick={() => setUnit("in")}
              className={`px-3 py-1 text-[11px] uppercase tracking-[0.12em] cursor-pointer transition-colors ${
                unit === "in"
                  ? "bg-[#172B22] text-[#EDE6D8]"
                  : "bg-transparent text-[#252525]"
              }`}
            >
              in
            </button>
          </div>
        </div>

        <div className="overflow-x-auto border border-[#252525]/15 bg-[#F4EFE5]">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#252525]/15 bg-[#E2D9C8]/60 text-[10px] uppercase tracking-[0.18em] text-[#252525]">
                <th className="py-3 px-4 font-medium">Size</th>
                <th className="py-3 px-4 font-medium">Chest ({unit})</th>
                <th className="py-3 px-4 font-medium">Waist ({unit})</th>
                <th className="py-3 px-4 font-medium">Hips ({unit})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#252525]/10">
              {rows.map((r) => (
                <tr key={r.size} className="hover:bg-[#EDE6D8]/70 transition-colors">
                  <td className="py-3 px-4 font-medium text-[#172B22]">{r.size}</td>
                  <td className="py-3 px-4 text-[#252525]/85">{r.chest}</td>
                  <td className="py-3 px-4 text-[#252525]/85">{r.waist}</td>
                  <td className="py-3 px-4 text-[#252525]/85">{r.hips}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-[11px] text-[#5f5a52]">
          Need personal sizing advice? Contact our concierge at +216 25 162 071.
        </p>
      </div>
    </div>
  );
}
