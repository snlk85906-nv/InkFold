import React, { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, ArrowRight, Sparkles } from "lucide-react";
import { useCategories } from "@/hooks/useCategories";
import { cn } from "@/lib/utils";

interface MegaMenuProps {
  isOpen: boolean;
  onClose: () => void;
  className?: string;
}

export interface StationeryCategoryNav {
  slug: string;
  name: string;
  accent: string;
  subcategories: { name: string; slug: string }[];
}

export const STATIONERY_CATEGORIES: StationeryCategoryNav[] = [
  {
    slug: "pens-writing",
    name: "Pens & Writing",
    accent: "#4F46E5",
    subcategories: [
      { name: "Gel Pens", slug: "gel-pens" },
      { name: "Ballpoint", slug: "ballpoint" },
      { name: "Fountain Pens", slug: "fountain-pens" },
      { name: "Markers", slug: "markers" },
      { name: "Refills & Ink", slug: "refills-ink" },
    ],
  },
  {
    slug: "notebooks-journals",
    name: "Notebooks & Journals",
    accent: "#F97066",
    subcategories: [
      { name: "Dotted / Bullet", slug: "dotted-bullet" },
      { name: "Ruled Notebooks", slug: "ruled-notebooks" },
      { name: "Planners & Diaries", slug: "planners-diaries" },
      { name: "Hardcover Journals", slug: "hardcover-journals" },
      { name: "Pocket Notebooks", slug: "pocket-notebooks" },
    ],
  },
  {
    slug: "art-craft",
    name: "Art & Craft",
    accent: "#A78BFA",
    subcategories: [
      { name: "Sketchbooks", slug: "sketchbooks" },
      { name: "Watercolors", slug: "watercolors" },
      { name: "Brush Pens", slug: "brush-pens" },
      { name: "Craft Paper", slug: "craft-paper" },
      { name: "Kids' Art", slug: "kids-art" },
    ],
  },
  {
    slug: "paper-pads",
    name: "Paper & Pads",
    accent: "#FDE68A",
    subcategories: [
      { name: "Sticky Notes", slug: "sticky-notes" },
      { name: "Notepads", slug: "notepads" },
      { name: "Loose Leaf", slug: "loose-leaf" },
      { name: "Index Cards", slug: "index-cards" },
      { name: "Printing Paper", slug: "printing-paper" },
    ],
  },
  {
    slug: "office-essentials",
    name: "Office Essentials",
    accent: "#12B76A",
    subcategories: [
      { name: "Staplers & Clips", slug: "staplers-clips" },
      { name: "Desk Folders", slug: "desk-folders" },
      { name: "Calculators", slug: "calculators" },
      { name: "Correction Tape", slug: "correction-tape" },
    ],
  },
  {
    slug: "school-supplies",
    name: "School Supplies",
    accent: "#38BDF8",
    subcategories: [
      { name: "Geometry Boxes", slug: "geometry-boxes" },
      { name: "Pencil Cases", slug: "pencil-cases" },
      { name: "Rulers & Erasers", slug: "rulers-erasers" },
      { name: "Color Pencils", slug: "color-pencils" },
    ],
  },
  {
    slug: "desk-organization",
    name: "Desk Organization",
    accent: "#FB7185",
    subcategories: [
      { name: "Pen Stands", slug: "pen-stands" },
      { name: "Document Trays", slug: "document-trays" },
      { name: "Cable Tidies", slug: "cable-tidies" },
      { name: "Desk Mats", slug: "desk-mats" },
    ],
  },
  {
    slug: "gift-sets",
    name: "Gift Sets",
    accent: "#F59E0B",
    subcategories: [
      { name: "Study Kits", slug: "study-kits" },
      { name: "Executive Pen Sets", slug: "executive-pens" },
      { name: "Journal Hampers", slug: "journal-hampers" },
      { name: "Calligraphy Kits", slug: "calligraphy-kits" },
    ],
  },
];

export const CATEGORY_ACCENT_MAP: Record<string, string> = {
  "pens-writing": "#4F46E5",
  "notebooks-journals": "#F97066",
  "art-craft": "#A78BFA",
  "paper-pads": "#FDE68A",
  "office-essentials": "#12B76A",
  "school-supplies": "#38BDF8",
  "desk-organization": "#FB7185",
  "gift-sets": "#F59E0B",
};

export const MegaMenu: React.FC<MegaMenuProps> = ({ isOpen, onClose, className }) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const { data: dbCategories = [] } = useCategories();

  // Close on outside click or Escape key
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Merge database categories with PRD §6.1 stationery categories
  const categoriesToDisplay: StationeryCategoryNav[] = STATIONERY_CATEGORIES.map((statCat) => {
    const dbCat = dbCategories.find(
      (c) => c.slug === statCat.slug || c.name.toLowerCase() === statCat.name.toLowerCase()
    );
    return {
      ...statCat,
      name: dbCat?.name || statCat.name,
      slug: dbCat?.slug || statCat.slug,
      accent: CATEGORY_ACCENT_MAP[statCat.slug] || statCat.accent,
    };
  });

  // Split into 4 main columns for the first 4, and next 4
  const primaryCols = categoriesToDisplay.slice(0, 4);
  const secondaryCols = categoriesToDisplay.slice(4, 8);

  return (
    <div
      ref={menuRef}
      role="region"
      aria-label="Stationery Category Navigation"
      className={cn(
        "absolute left-0 top-full mt-2 w-[900px] xl:w-[960px] max-w-[calc(100vw-4rem)] rounded-[var(--radius-card,16px)] border border-[var(--color-border,#E8E6DD)] bg-white/98 backdrop-blur-xl shadow-[var(--shadow-card)] z-50 overflow-hidden",
        "before:absolute before:-top-3 before:left-0 before:right-0 before:h-3 before:content-['']",
        "animate-in fade-in zoom-in-95 duration-150",
        className
      )}
    >
      {/* Top Header Bar */}
      <div className="flex items-center justify-between border-b border-[var(--color-border,#E8E6DD)] bg-[var(--color-paper,#FAF9F5)] px-6 py-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--color-text-secondary,#5C5C75)]">
          <Sparkles className="h-3.5 w-3.5 text-[var(--color-primary,#4F46E5)]" />
          <span>Shop Stationery by Category</span>
        </div>
        <Link
          to="/products"
          onClick={onClose}
          className="group inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary,#4F46E5)] hover:text-[var(--color-primary-dark,#3730A3)] transition"
        >
          <span>All Products ({dbCategories.length > 0 ? "8 Collections" : "Catalog"})</span>
          <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform motion-reduce:group-hover:translate-x-0" />
        </Link>
      </div>

      {/* Main Grid: 4 columns + right Promo Card (PRD §6.1 & §7.2) */}
      <div className="grid grid-cols-12 gap-6 p-6">
        {/* Category Columns (8 or 9 cols total) */}
        <div className="col-span-8 xl:col-span-9 grid grid-cols-4 gap-4">
          {primaryCols.map((cat) => (
            <div key={cat.slug} className="flex flex-col space-y-2">
              <Link
                to={`/category/${cat.slug}`}
                onClick={onClose}
                className="group flex items-center gap-1.5 font-heading text-sm font-semibold text-[var(--color-text,#1B1B33)] hover:text-[var(--color-primary,#4F46E5)] transition focus:outline-none focus-visible:outline-2 focus-visible:outline-[var(--color-focus,#4F46E5)]"
              >
                <span
                  className="h-2 w-2 rounded-full shrink-0 transition-transform group-hover:scale-125 motion-reduce:group-hover:scale-100"
                  style={{ backgroundColor: cat.accent }}
                  aria-hidden="true"
                />
                <span className="truncate">{cat.name}</span>
              </Link>
              <ul className="space-y-1.5 pl-3.5 border-l border-[var(--color-border,#E8E6DD)]">
                {cat.subcategories.map((sub) => (
                  <li key={sub.slug}>
                    <Link
                      to={`/category/${cat.slug}?sub=${sub.slug}`}
                      onClick={onClose}
                      className="block text-xs text-[var(--color-text-secondary,#5C5C75)] hover:text-[var(--color-primary,#4F46E5)] transition truncate focus:outline-none focus-visible:underline"
                    >
                      {sub.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* Second Row of 4 Columns */}
          {secondaryCols.map((cat) => (
            <div key={cat.slug} className="flex flex-col space-y-2 pt-3 border-t border-[var(--color-border,#E8E6DD)]">
              <Link
                to={`/category/${cat.slug}`}
                onClick={onClose}
                className="group flex items-center gap-1.5 font-heading text-sm font-semibold text-[var(--color-text,#1B1B33)] hover:text-[var(--color-primary,#4F46E5)] transition focus:outline-none focus-visible:outline-2 focus-visible:outline-[var(--color-focus,#4F46E5)]"
              >
                <span
                  className="h-2 w-2 rounded-full shrink-0 transition-transform group-hover:scale-125 motion-reduce:group-hover:scale-100"
                  style={{ backgroundColor: cat.accent }}
                  aria-hidden="true"
                />
                <span className="truncate">{cat.name}</span>
              </Link>
              <ul className="space-y-1.5 pl-3.5 border-l border-[var(--color-border,#E8E6DD)]">
                {cat.subcategories.map((sub) => (
                  <li key={sub.slug}>
                    <Link
                      to={`/category/${cat.slug}?sub=${sub.slug}`}
                      onClick={onClose}
                      className="block text-xs text-[var(--color-text-secondary,#5C5C75)] hover:text-[var(--color-primary,#4F46E5)] transition truncate focus:outline-none focus-visible:underline"
                    >
                      {sub.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Right Promo Card Slot (PRD §6.1) */}
        <div className="col-span-4 xl:col-span-3 flex flex-col justify-between rounded-[var(--radius-card,16px)] border border-[var(--color-border,#E8E6DD)] bg-[var(--color-paper,#FAF9F5)] p-4 relative washi shadow-xs">
          <div>
            <div className="inline-block px-2.5 py-0.5 rounded-full bg-[var(--color-accent,#FDE047)] text-[var(--color-text,#1B1B33)] text-[10px] font-bold uppercase tracking-wider mb-2">
              Featured Bundle
            </div>
            <h3 className="font-heading text-base font-bold text-[var(--color-text,#1B1B33)] leading-snug">
              Study Kits from ₹499
            </h3>
            <p className="text-xs text-[var(--color-text-secondary,#5C5C75)] mt-1 leading-relaxed">
              Dotted journal, pastel highlighters & smooth gel pens bundle.
            </p>
          </div>

          <div className="pt-4">
            <Link
              to="/products?tag=bundle"
              onClick={onClose}
              className="inline-flex items-center justify-center w-full rounded-[var(--radius-button,10px)] bg-[var(--color-primary,#4F46E5)] px-3 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[var(--color-primary-hover,#4338CA)] transition active:scale-98 motion-reduce:active:scale-100"
            >
              <span>Explore Study Kits</span>
              <ChevronRight className="h-3.5 w-3.5 ml-1" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MegaMenu;
