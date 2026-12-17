import type { KeyboardEvent } from "react";
import type { ClassId, ClassVideoCollection } from "../data/videoSlides";

type ClassTabsProps = {
  collections: ClassVideoCollection[];
  activeClassId: ClassId;
  disabled?: boolean;
  onSelectClass: (id: ClassId) => void;
};

export function ClassTabs({
  collections,
  activeClassId,
  disabled = false,
  onSelectClass,
}: ClassTabsProps) {
  const handleKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    if (disabled) return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      const next = collections[(index + 1) % collections.length];
      if (next) onSelectClass(next.id);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      const prev =
        collections[(index - 1 + collections.length) % collections.length];
      if (prev) onSelectClass(prev.id);
    }
  };

  return (
    <div
      role="tablist"
      aria-label="Separadores das turmas"
      className="grid w-full grid-cols-4 gap-1 rounded-xl border border-white/10 bg-[#162026] p-1 sm:gap-1.5"
    >
      {collections.map((collection, index) => {
        const isSelected = collection.id === activeClassId;
        return (
          <button
            key={collection.id}
            id={`tab-${collection.id}`}
            type="button"
            role="tab"
            aria-label={collection.label}
            aria-selected={isSelected}
            aria-controls="class-video-panel"
            tabIndex={isSelected ? 0 : -1}
            disabled={disabled}
            onClick={() => onSelectClass(collection.id)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={`inline-flex h-10 items-center justify-center gap-1 rounded-lg px-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22D3EE] disabled:cursor-not-allowed disabled:opacity-50 sm:gap-1.5 sm:px-2 sm:text-sm ${
              isSelected
                ? "bg-[#0891B2] text-white shadow-sm"
                : "text-white/70 hover:bg-white/6 hover:text-white"
            }`}
          >
            <span className="hidden truncate sm:inline">{collection.label}</span>
            <span className="truncate sm:hidden">{collection.shortLabel}</span>
            <span
              aria-hidden="true"
              className={`font-mono text-[11px] tabular-nums ${
                isSelected ? "text-white/85" : "text-white/40"
              }`}
            >
              {collection.slides.length}
            </span>
          </button>
        );
      })}
    </div>
  );
}
