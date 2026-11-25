import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Search,
  X,
  Loader2,
  Tag,
  ArrowRight,
  CornerDownLeft,
  Clock,
  Trash2,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { useDebounce } from "@/hooks/useDebounce";
import { useSearchProducts } from "@/hooks/useProducts";
import { useCategories } from "@/hooks/useCategories";
import { useLabel } from "@/hooks/useLabel";
import { PriceDisplay } from "@/components/common/PriceDisplay";
import { ImageWithFallback } from "@/components/common/ImageWithFallback";
import { cn } from "@/lib/utils";

const RECENT_SEARCHES_STORAGE_KEY = "cervicalpro_recent_searches";
const MAX_RECENT_SEARCHES = 8;

const POPULAR_SEARCHES = [
  "Dotted Journals",
  "Gel Pens",
  "Fountain Pens",
  "Sketchbooks",
  "Sticky Notes",
];

interface SearchBarProps {
  className?: string;
  isMobileDrawer?: boolean;
  onNavigate?: () => void;
  onExpandedChange?: (expanded: boolean) => void;
  placeholder?: string;
  alwaysExpanded?: boolean;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  className,
  isMobileDrawer = false,
  onNavigate,
  onExpandedChange,
  placeholder,
  alwaysExpanded = false,
}) => {
  const defaultPlaceholder = "Search pens, notebooks, sketchbooks...";
  const effectivePlaceholder = placeholder || defaultPlaceholder;
  const [isExpanded, setIsExpanded] = useState(alwaysExpanded);
  const [isMobileModalOpen, setIsMobileModalOpen] = useState(false);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [query, setQuery] = useState("");
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  // Notify parent of desktop search expand/collapse
  useEffect(() => {
    onExpandedChange?.(isExpanded);
  }, [isExpanded, onExpandedChange]);

  // Handle Escape key to dismiss desktop search dropdown or mobile modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isMobileModalOpen) {
          setIsMobileModalOpen(false);
        } else if (isExpanded) {
          setIsExpanded(false);
          setIsInputFocused(false);
        }
      }
    };

    if (isExpanded || isMobileModalOpen) {
      window.addEventListener("keydown", handleKeyDown);
      return () => window.removeEventListener("keydown", handleKeyDown);
    }
  }, [isExpanded, isMobileModalOpen]);


  const inputRef = useRef<HTMLInputElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  // Load recent searches from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(RECENT_SEARCHES_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setRecentSearches(parsed.slice(0, MAX_RECENT_SEARCHES));
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const saveRecentSearch = useCallback((searchTerm: string) => {
    const trimmed = searchTerm.trim();
    if (!trimmed) return;

    setRecentSearches((prev) => {
      const filtered = prev.filter((item) => item.toLowerCase() !== trimmed.toLowerCase());
      const updated = [trimmed, ...filtered].slice(0, MAX_RECENT_SEARCHES);
      try {
        localStorage.setItem(RECENT_SEARCHES_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  }, []);

  const removeRecentSearch = useCallback((searchTerm: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setRecentSearches((prev) => {
      const updated = prev.filter((item) => item !== searchTerm);
      try {
        localStorage.setItem(RECENT_SEARCHES_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  }, []);

  const clearRecentSearches = useCallback((e?: React.MouseEvent) => {
    e?.stopPropagation();
    setRecentSearches([]);
    try {
      localStorage.removeItem(RECENT_SEARCHES_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const debouncedQuery = useDebounce(query.trim(), 300);
  const noResultsText = useLabel("search_no_results", { query: debouncedQuery });
  const isQueryValid = debouncedQuery.length >= 2;

  // Search products via query hook
  const { data: searchResultData, isLoading: isSearching } = useSearchProducts(
    debouncedQuery,
    undefined,
    1,
    "featured",
    5
  );

  const searchResults = searchResultData?.products || [];
  const totalCount = searchResultData?.totalCount ?? searchResults.length;

  // Fetch categories to suggest category matching
  const { data: allCategories = [] } = useCategories();

  // Filter up to 2 matching category suggestions
  const categorySuggestions = isQueryValid
    ? allCategories
        .filter((cat) => cat.name.toLowerCase().includes(debouncedQuery.toLowerCase()))
        .slice(0, 2)
    : [];

  // Focus input on expand
  useEffect(() => {
    if (isExpanded) {
      inputRef.current?.focus();
    }
  }, [isExpanded]);

  // Focus mobile input on modal open
  useEffect(() => {
    if (isMobileModalOpen) {
      setTimeout(() => {
        mobileInputRef.current?.focus();
      }, 50);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobileModalOpen]);

  // Click outside to collapse desktop search
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node) &&
        isExpanded &&
        !query
      ) {
        setIsExpanded(false);
        setIsInputFocused(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsExpanded(false);
        setIsInputFocused(false);
        setIsMobileModalOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isExpanded, query]);

  const executeSearch = useCallback(
    (searchKeyword: string) => {
      const trimmed = searchKeyword.trim();
      if (!trimmed) return;

      saveRecentSearch(trimmed);
      const destination = `/search?q=${encodeURIComponent(trimmed)}`;
      setIsExpanded(false);
      setIsInputFocused(false);
      setIsMobileModalOpen(false);
      onNavigate?.();
      navigate(destination);
    },
    [saveRecentSearch, navigate, onNavigate]
  );

  const handleSearchSubmit = useCallback(
    (e?: React.FormEvent) => {
      if (e) e.preventDefault();
      executeSearch(query);
    },
    [query, executeSearch]
  );

  const handleClear = () => {
    setQuery("");
    inputRef.current?.focus();
    mobileInputRef.current?.focus();
  };

  const handleResultClick = () => {
    if (query.trim()) {
      saveRecentSearch(query.trim());
    }
    setIsExpanded(false);
    setIsInputFocused(false);
    setIsMobileModalOpen(false);
    setQuery("");
    onNavigate?.();
  };

  const showDropdown = isExpanded && (isInputFocused || query.length > 0);

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      {/* ─── DESKTOP INLINE SEARCH ─── */}
      <div className="hidden sm:flex items-center">
        {!isExpanded && !alwaysExpanded ? (
          <button
            type="button"
            onClick={() => {
              setIsExpanded(true);
              setIsInputFocused(true);
            }}
            aria-label="Open search bar"
            className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full text-[var(--color-text,#1B1B33)] hover:bg-[var(--color-paper,#FAF9F5)] hover:text-[var(--color-primary,#4F46E5)] transition-colors cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-[var(--color-focus,#4F46E5)]"
          >
            <Search className="h-5 w-5" />
          </button>
        ) : (
          <form
            onSubmit={handleSearchSubmit}
            className="relative flex items-center w-64 md:w-72 lg:w-96 transition-all duration-300 ease-out"
          >
            <Search className="absolute left-3.5 h-4 w-4 text-[var(--color-text-secondary,#5C5C75)] pointer-events-none" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => setIsInputFocused(true)}
              placeholder={effectivePlaceholder}
              aria-label="Search pens, notebooks, sketchbooks..."
              className="w-full rounded-[var(--radius-pill,999px)] border border-[var(--color-border-strong,#CFCBBE)] bg-[var(--color-paper,#FAF9F5)] py-2 pl-9.5 pr-14 text-xs sm:text-sm font-medium text-[var(--color-text,#1B1B33)] placeholder:text-[var(--color-text-secondary,#5C5C75)]/70 focus:bg-white focus:border-transparent focus:outline-2 focus:outline-[var(--color-focus,#4F46E5)] focus:outline-offset-2 transition-all shadow-xs"
            />
            <div className="absolute right-2.5 flex items-center gap-1">
              {query && (
                <button
                  type="button"
                  onClick={handleClear}
                  aria-label="Clear search query"
                  className="rounded-full p-1 text-[var(--color-text-secondary,#5C5C75)] hover:text-[var(--color-text,#1B1B33)] hover:bg-[var(--color-surface-muted,#F3F2EC)] transition cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
              {alwaysExpanded ? (
                <button
                  type="submit"
                  aria-label="Submit search"
                  className="rounded-full p-1 text-[var(--color-text-secondary,#5C5C75)] hover:text-[var(--color-primary,#4F46E5)] transition cursor-pointer"
                >
                  <Search className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (query) {
                      handleSearchSubmit();
                    } else {
                      setIsExpanded(false);
                      setIsInputFocused(false);
                    }
                  }}
                  className="rounded-full p-1 text-[var(--color-text-secondary,#5C5C75)] hover:text-[var(--color-text,#1B1B33)] transition cursor-pointer"
                >
                  {query ? (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--color-primary,#4F46E5)] text-white shadow-xs">
                      <ArrowRight className="h-3 w-3" />
                    </span>
                  ) : (
                    <X className="h-3.5 w-3.5" />
                  )}
                </button>
              )}
            </div>
          </form>
        )}
      </div>

      {/* ─── MOBILE SEARCH TRIGGER ─── */}
      <button
        type="button"
        onClick={() => setIsMobileModalOpen(true)}
        aria-label="Open search dialog"
        className="flex sm:hidden h-9 w-9 items-center justify-center rounded-full text-[var(--color-text,#1B1B33)] hover:bg-[var(--color-paper,#FAF9F5)] focus:outline-none transition-colors"
      >
        <Search className="h-4.5 w-4.5" />
      </button>


      {/* ─── DESKTOP INSTANT RESULTS & RECENT SEARCHES DROPDOWN ─── */}
      {showDropdown && (
        <div className="hidden sm:block absolute right-0 top-full mt-2 w-96 rounded-2xl border border-slate-200/80 bg-white/98 backdrop-blur-md shadow-2xl shadow-slate-900/10 z-50 overflow-hidden animate-dropdown-enter origin-top-right">
          {/* A. If Query is empty: Show Recent Searches & Popular Searches */}
          {!query.trim() ? (
            <div className="p-4 space-y-4 max-h-[420px] overflow-y-auto">
              {recentSearches.length > 0 && (
                <div>
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-2">
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
                      <span>Recent Searches</span>
                    </div>
                    <button
                      type="button"
                      onClick={clearRecentSearches}
                      className="text-[10px] font-bold text-[var(--color-text-muted)] hover:text-[var(--color-danger)] transition"
                    >
                      Clear All
                    </button>
                  </div>
                  <div className="space-y-1">
                    {recentSearches.map((item) => (
                      <div
                        key={item}
                        onClick={() => executeSearch(item)}
                        className="flex items-center justify-between rounded-[var(--radius-card)] px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-[var(--color-bg-secondary)] hover:text-[var(--color-primary-dark)] cursor-pointer group transition"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <Clock className="h-3 w-3 text-[var(--color-text-muted)] shrink-0" />
                          <span className="truncate">{item}</span>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => removeRecentSearch(item, e)}
                          title="Remove from history"
                          className="p-1 text-[var(--color-text-muted)] hover:text-slate-700 opacity-0 group-hover:opacity-100 transition"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-2.5">
                  <TrendingUp className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                  <span>Popular Searches</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {POPULAR_SEARCHES.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => executeSearch(term)}
                      className="rounded-[var(--radius-badge)] border border-slate-200 bg-[var(--color-bg-secondary)] px-3 py-1 text-xs font-medium text-slate-700 hover:bg-[var(--color-primary)]/10 hover:border-[var(--color-primary)]/30 hover:text-[var(--color-primary-dark)] transition cursor-pointer shadow-2xs"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : isSearching ? (
            /* B. Searching Indicator */
            <div className="flex items-center justify-center gap-2 py-8 text-xs text-[var(--color-text-muted)]">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--color-primary)]" />
              <span>Searching catalog...</span>
            </div>
          ) : (
            /* C. Matching Results */
            <div className="divide-y divide-slate-100 max-h-[460px] overflow-y-auto">
              {/* Category Suggestions */}
              {categorySuggestions.length > 0 && (
                <div className="p-3 bg-[var(--color-bg-secondary)]/70">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-1.5 px-2">
                    Matching Categories
                  </div>
                  <div className="space-y-1">
                    {categorySuggestions.map((cat) => (
                      <Link
                        key={cat.id}
                        to={`/category/${cat.slug}`}
                        onClick={handleResultClick}
                        className="flex items-center justify-between rounded-[var(--radius-button)] px-2 py-1.5 text-xs font-semibold text-slate-700 hover:bg-white hover:text-[var(--color-primary)] transition group shadow-2xs"
                      >
                        <div className="flex items-center gap-1.5">
                          <Tag className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                          <span>In {cat.name}</span>
                        </div>
                        <ArrowRight className="h-3 w-3 text-[var(--color-text-muted)] group-hover:translate-x-0.5 transition-transform" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Product Results */}
              <div className="p-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-1.5 px-2 pt-1">
                  Product Suggestions {searchResults.length > 0 && `(${searchResults.length})`}
                </div>
                {searchResults.length === 0 ? (
                  <div className="py-6 text-center text-xs text-[var(--color-text-secondary)]">
                    {noResultsText}
                  </div>
                ) : (
                  <div className="space-y-1">
                    {searchResults.map((product) => (
                      <Link
                        key={product.id}
                        to={`/products/${product.slug}`}
                        onClick={handleResultClick}
                        className="flex items-center gap-3 rounded-[var(--radius-card)] p-2 hover:bg-[var(--color-bg-secondary)] transition group"
                      >
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-[var(--radius-button)] bg-[var(--color-bg-secondary)] border border-slate-100">
                          <ImageWithFallback
                            src={product.primary_image}
                            alt={product.name}
                            aspectRatio="square"
                            className="h-full w-full object-cover group-hover:scale-105 transition"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-bold text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)] transition truncate">
                            {product.name}
                          </h4>
                          {product.category_name && (
                            <span className="text-[10px] text-[var(--color-text-muted)]">
                              {product.category_name}
                            </span>
                          )}
                          <div className="mt-0.5">
                            <PriceDisplay
                              price={product.base_price}
                              compareAtPrice={product.compare_at_price}
                              size="xs"
                            />
                          </div>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-[var(--color-primary)] transition opacity-0 group-hover:opacity-100" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* View All Footer */}
              <button
                type="button"
                onClick={() => handleSearchSubmit()}
                className="w-full flex items-center justify-center gap-1.5 bg-[var(--color-bg-secondary)] hover:bg-[var(--color-primary)]/10 hover:text-[var(--color-primary-dark)] py-2.5 px-4 text-xs font-bold text-slate-700 transition cursor-pointer"
              >
                <span>View all results for &ldquo;{debouncedQuery}&rdquo;</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* ─── MOBILE FULL-SCREEN SEARCH OVERLAY ─── */}
      {isMobileModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Search Modal"
          className="fixed inset-0 z-modal bg-white flex flex-col animate-fade-in"
        >
          {/* Top Bar with Input & Dismiss */}
          <div className="flex items-center gap-2 border-b border-slate-200 p-4 bg-white">
            <form onSubmit={handleSearchSubmit} className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-text-muted)]" />
              <input
                ref={mobileInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={effectivePlaceholder}
                aria-label="Search input"
                className="w-full rounded-full border border-slate-200 bg-[var(--color-bg-secondary)] py-2.5 pl-10 pr-9 text-sm font-medium text-[var(--color-text-primary)] focus:border-[var(--color-primary)] focus:bg-white focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={handleClear}
                  aria-label="Clear search input"
                  className="absolute right-3 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center text-[var(--color-text-muted)] hover:text-slate-600 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </form>
            <button
              type="button"
              onClick={() => setIsMobileModalOpen(false)}
              aria-label="Close search overlay"
              className="min-h-[44px] px-3 py-2 text-sm font-bold text-slate-600 hover:text-[var(--color-text-primary)] focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] rounded-[var(--radius-button)]"
            >
              Cancel
            </button>

          </div>

          {/* Instant Search Results Container */}
          <div className="flex-1 overflow-y-auto p-4">
            {query.trim().length === 0 ? (
              <div className="space-y-6 pt-2">
                {/* Recent Searches */}
                {recentSearches.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-3">
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
                        <span>Recent Searches</span>
                      </div>
                      <button
                        type="button"
                        onClick={clearRecentSearches}
                        className="text-xs font-bold text-[var(--color-text-muted)] hover:text-[var(--color-danger)]"
                      >
                        Clear All
                      </button>
                    </div>
                    <div className="space-y-1">
                      {recentSearches.map((item) => (
                        <div
                          key={item}
                          onClick={() => executeSearch(item)}
                          className="flex items-center justify-between rounded-[var(--radius-card)] bg-[var(--color-bg-secondary)] p-3 text-sm font-medium text-slate-800"
                        >
                          <div className="flex items-center gap-2 truncate">
                            <Clock className="h-4 w-4 text-[var(--color-text-muted)] shrink-0" />
                            <span className="truncate">{item}</span>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => removeRecentSearch(item, e)}
                            className="p-1 text-[var(--color-text-muted)] hover:text-slate-700"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Popular Searches */}
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-3">
                    <TrendingUp className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                    <span>Popular Searches</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {POPULAR_SEARCHES.map((keyword) => (
                      <button
                        key={keyword}
                        type="button"
                        onClick={() => executeSearch(keyword)}
                        className="rounded-[var(--radius-badge)] border border-slate-200 bg-[var(--color-bg-secondary)] px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-[var(--color-bg-tertiary)] active:scale-95"
                      >
                        {keyword}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : isSearching ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3 text-[var(--color-text-muted)]">
                <Loader2 className="h-6 w-6 animate-spin text-[var(--color-primary)]" />
                <span className="text-xs">Searching store...</span>
              </div>
            ) : isQueryValid ? (
              <div className="space-y-4">
                {/* Categories */}
                {categorySuggestions.length > 0 && (
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-2">
                      Matching Categories
                    </div>
                    <div className="space-y-2">
                      {categorySuggestions.map((cat) => (
                        <Link
                          key={cat.id}
                          to={`/category/${cat.slug}`}
                          onClick={handleResultClick}
                          className="flex items-center justify-between rounded-[var(--radius-card)] bg-[var(--color-bg-secondary)] p-3 text-sm font-semibold text-slate-800"
                        >
                          <div className="flex items-center gap-2">
                            <Tag className="h-4 w-4 text-[var(--color-primary)]" />
                            <span>{cat.name}</span>
                          </div>
                          <ArrowRight className="h-4 w-4 text-[var(--color-text-muted)]" />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {/* Products */}
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-2">
                    Product Matches ({searchResults.length})
                  </div>
                  {searchResults.length === 0 ? (
                    <div className="rounded-[var(--radius-card)] bg-[var(--color-bg-secondary)] py-12 text-center text-xs text-[var(--color-text-secondary)]">
                      {noResultsText}
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {searchResults.map((product) => (
                        <Link
                          key={product.id}
                          to={`/products/${product.slug}`}
                          onClick={handleResultClick}
                          className="flex items-center gap-3 py-3"
                        >
                          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-[var(--radius-button)] bg-[var(--color-bg-secondary)]">
                            <ImageWithFallback
                              src={product.primary_image}
                              alt={product.name}
                              aspectRatio="square"
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="text-xs font-bold text-[var(--color-text-primary)] line-clamp-1">
                              {product.name}
                            </h4>
                            <div className="mt-1">
                              <PriceDisplay
                                price={product.base_price}
                                compareAtPrice={product.compare_at_price}
                                size="xs"
                              />
                            </div>
                          </div>
                          <ArrowRight className="h-4 w-4 text-[var(--color-text-muted)]" />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                {/* View All Button */}
                <button
                  type="button"
                  onClick={() => handleSearchSubmit()}
                  className="btn btn-primary rounded-[var(--radius-button)] w-full py-3 text-xs uppercase tracking-wider font-bold mt-4"
                >
                  <span>See all results for &ldquo;{debouncedQuery}&rdquo;</span>
                  <CornerDownLeft className="h-4 w-4" />
                </button>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
};

export default SearchBar;
