import type { ClassDef } from "../types";

export default function Legend({ classes }: { classes: ClassDef[] }) {
  return (
    <div className="pointer-events-none absolute bottom-6 left-3 z-10 rounded-lg border border-gray-200 bg-white/95 p-3 text-xs shadow-md backdrop-blur">
      <div className="mb-1 font-semibold text-gray-700">Predicted class</div>
      <ul className="space-y-1">
        {classes.map((c) => (
          <li key={c.index} className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full" style={{ background: c.color }} />
            <span className="text-gray-600">{c.name}</span>
          </li>
        ))}
      </ul>
      <div className="mt-2 border-t border-gray-100 pt-1.5 text-[11px] leading-tight text-gray-400">
        Dot opacity reflects confidence
        <br />
        (faint = low, solid = high).
      </div>
    </div>
  );
}
