import React, { useState, useEffect, useMemo, useRef, useId } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  NewspaperIcon,
  PlusIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  CheckCircleIcon,
  XCircleIcon,
  PencilSquareIcon,
  TrashIcon,
  EyeIcon,
  ArrowPathIcon,
  DocumentArrowUpIcon,
  PhotoIcon,
  CalendarIcon,
  TagIcon,
  BuildingOffice2Icon,
  Squares2X2Icon,
  ListBulletIcon,
  XMarkIcon,
  ArrowTopRightOnSquareIcon,
  DocumentTextIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronDownIcon,
  CheckIcon
} from "@heroicons/react/24/outline";
import toast from "react-hot-toast";
import newspaperService from "../../api/newspaperService";

const CATEGORY_PRESETS = [
  "Markaz News & Events",
  "Education & Guidance (تعلیم و تربیت)",
  "Social & Welfare Relief (سماجی خدمات)",
  "Statements & Press Releases (بیانات)",
  "Community & Reform (اصلاح معاشرہ)",
  "Historical & Archives (تاریخی دستاویزات)",
  "General Coverage"
];

const NEWSPAPER_PRESETS = [
  "Roznama Inquilab (انقلاب)",
  "Urdu Times (اردو ٹائمز)",
  "Roznama Rashtriya Sahara (راشٹریہ سہارا)",
  "Munsif Daily (منصف)",
  "The Siasat Daily (سیاست)",
  "Times of India",
  "The Indian Express",
  "Hindustan Times"
];

const matchesSuggestionQuery = (label, query) => {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return true;
  const hay = String(label || "").toLowerCase();
  return q.split(/\s+/).every((token) => hay.includes(token));
};

const buildMergedSuggestions = (serverList = [], fallbackItems = [], presets = []) => {
  const map = new Map();

  for (const entry of serverList || []) {
    const rawName = typeof entry === "string" ? entry : entry?.name;
    const cleaned = String(rawName || "").trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    const count = Number(entry?.count || 0);
    if (map.has(key)) {
      map.get(key).count += count;
    } else {
      map.set(key, { name: cleaned, count, source: "db" });
    }
  }

  if ((!serverList || serverList.length === 0) && Array.isArray(fallbackItems)) {
    for (const val of fallbackItems) {
      const cleaned = String(val || "").trim();
      if (!cleaned) continue;
      const key = cleaned.toLowerCase();
      if (map.has(key)) {
        map.get(key).count += 1;
      } else {
        map.set(key, { name: cleaned, count: 1, source: "db" });
      }
    }
  }

  const dbItems = Array.from(map.values()).sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name)
  );

  const presetItems = [];
  for (const preset of presets) {
    const cleaned = String(preset || "").trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (!map.has(key)) {
      const entry = { name: cleaned, count: 0, source: "preset" };
      map.set(key, entry);
      presetItems.push(entry);
    }
  }

  return [...dbItems, ...presetItems];
};

/**
 * Searchable combobox input with instant full-list dropdown on focus/click,
 * bilingual token filtering, keyboard navigation, and custom value support.
 */
const SearchableCombobox = ({
  id: propId,
  name,
  label,
  required = false,
  value = "",
  onChange,
  options = [],
  placeholder = "Select or type...",
  helperText = "",
}) => {
  const generatedId = useId();
  const inputId = propId || `combo-${generatedId}`;
  const listboxId = `${inputId}-listbox`;
  const helperId = helperText ? `${inputId}-hint` : undefined;

  const [isOpen, setIsOpen] = useState(false);
  const [isFiltering, setIsFiltering] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [openUpward, setOpenUpward] = useState(false);

  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  const trimmedValue = String(value || "").trim();

  const filteredOptions = useMemo(() => {
    if (!isFiltering || !trimmedValue) return options;
    return options.filter((opt) => matchesSuggestionQuery(opt.name, trimmedValue));
  }, [options, isFiltering, trimmedValue]);

  const hasExactMatch = useMemo(() => {
    if (!trimmedValue) return true;
    const lower = trimmedValue.toLowerCase();
    return options.some((opt) => opt.name.toLowerCase() === lower);
  }, [options, trimmedValue]);

  const showCustomOption = Boolean(trimmedValue && !hasExactMatch);

  // Combined selectable rows count (filtered suggestions + optional "+ Use custom" row)
  const totalSelectable = filteredOptions.length + (showCustomOption ? 1 : 0);

  // Close on outside click/touch
  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
        setIsFiltering(false);
        setHighlightedIndex(-1);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside, { passive: true });
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
    };
  }, [isOpen]);

  // Measure space inside scrollable modal/viewport so dropdown flips upward if constrained below
  useEffect(() => {
    if (!isOpen || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const scrollParent = containerRef.current.closest("form");
    const boundRect = scrollParent
      ? scrollParent.getBoundingClientRect()
      : { top: 0, bottom: window.innerHeight };
    const spaceBelow = Math.min(window.innerHeight, boundRect.bottom) - rect.bottom;
    const spaceAbove = rect.top - Math.max(0, boundRect.top);
    setOpenUpward(spaceBelow < 210 && spaceAbove > spaceBelow);
  }, [isOpen, filteredOptions.length]);

  // Scroll highlighted row into view on keyboard navigation
  useEffect(() => {
    if (!isOpen || highlightedIndex < 0 || !listRef.current) return;
    const activeEl = listRef.current.querySelector(`[data-option-index="${highlightedIndex}"]`);
    if (activeEl) {
      activeEl.scrollIntoView({ block: "nearest" });
    }
  }, [highlightedIndex, isOpen]);

  const openAllSuggestions = () => {
    setIsFiltering(false);
    setIsOpen(true);
    setHighlightedIndex(-1);
  };

  const handleSelectOption = (chosenName) => {
    onChange(chosenName);
    setIsOpen(false);
    setIsFiltering(false);
    setHighlightedIndex(-1);
  };

  const handleClear = (e) => {
    e.stopPropagation();
    onChange("");
    setIsFiltering(false);
    setIsOpen(true);
    setHighlightedIndex(-1);
    inputRef.current?.focus();
  };

  const handleToggleButton = () => {
    if (isOpen) {
      setIsOpen(false);
      setIsFiltering(false);
    } else {
      openAllSuggestions();
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e) => {
    if (e.nativeEvent?.isComposing) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setHighlightedIndex(totalSelectable > 0 ? 0 : -1);
      } else if (totalSelectable > 0) {
        setHighlightedIndex((prev) => (prev + 1) % totalSelectable);
      }
      return;
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setHighlightedIndex(totalSelectable > 0 ? totalSelectable - 1 : -1);
      } else if (totalSelectable > 0) {
        setHighlightedIndex((prev) => (prev - 1 + totalSelectable) % totalSelectable);
      }
      return;
    }

    if (e.key === "Enter" && isOpen) {
      e.preventDefault();
      if (highlightedIndex >= 0 && highlightedIndex < filteredOptions.length) {
        handleSelectOption(filteredOptions[highlightedIndex].name);
      } else if (showCustomOption && highlightedIndex === filteredOptions.length) {
        handleSelectOption(trimmedValue);
      } else if (isFiltering && filteredOptions.length === 1 && !showCustomOption) {
        handleSelectOption(filteredOptions[0].name);
      } else {
        setIsOpen(false);
        setIsFiltering(false);
        setHighlightedIndex(-1);
      }
      return;
    }

    if (e.key === "Escape" && isOpen) {
      e.preventDefault();
      e.stopPropagation();
      setIsOpen(false);
      setHighlightedIndex(-1);
      return;
    }

    if (e.key === "Tab" && isOpen) {
      setIsOpen(false);
      setIsFiltering(false);
      setHighlightedIndex(-1);
    }
  };

  const activeDescendantId =
    isOpen && highlightedIndex >= 0 ? `${inputId}-opt-${highlightedIndex}` : undefined;

  return (
    <div ref={containerRef} className="relative">
      <label htmlFor={inputId} className="block text-xs font-bold text-slate-700 mb-1">
        {label} {required && <span className="text-rose-500" aria-hidden="true">*</span>}
      </label>

      {helperText && (
        <p id={helperId} className="text-[11px] text-slate-400 mb-1.5">
          {helperText}
        </p>
      )}

      <div className="relative flex items-center">
        <input
          ref={inputRef}
          id={inputId}
          name={name}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-activedescendant={activeDescendantId}
          aria-describedby={helperId}
          autoComplete="off"
          required={required}
          dir="auto"
          placeholder={placeholder}
          value={value}
          onFocus={openAllSuggestions}
          onClick={() => {
            if (!isOpen) openAllSuggestions();
          }}
          onChange={(e) => {
            onChange(e.target.value);
            setIsFiltering(true);
            setIsOpen(true);
            setHighlightedIndex(-1);
          }}
          onKeyDown={handleKeyDown}
          className="w-full pl-3.5 pr-16 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-medium text-slate-800 bg-white outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition"
        />

        <div className="absolute right-1.5 flex items-center gap-0.5">
          {value && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleClear}
              style={{ minHeight: 0 }}
              aria-label={`Clear ${name}`}
              title="Clear"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
            >
              <XMarkIcon className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleToggleButton}
            style={{ minHeight: 0 }}
            aria-label={isOpen ? `Hide ${name} suggestions` : `Show ${name} suggestions`}
            title={isOpen ? "Hide list" : "Show all suggestions"}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition cursor-pointer"
          >
            <ChevronDownIcon
              className={`w-4 h-4 transition-transform duration-150 ${isOpen ? "rotate-180 text-emerald-700" : ""}`}
            />
          </button>
        </div>
      </div>

      {isOpen && (
        <div
          id={listboxId}
          ref={listRef}
          role="listbox"
          className={`absolute left-0 right-0 z-40 rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/15 overflow-hidden ${
            openUpward ? "bottom-full mb-1.5" : "top-full mt-1.5"
          }`}
        >
          <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            <span>
              {isFiltering && trimmedValue
                ? `Matches (${filteredOptions.length})`
                : `Saved & Suggested (${options.length})`}
            </span>
            {isFiltering && trimmedValue && options.length > filteredOptions.length && (
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setIsFiltering(false);
                  setHighlightedIndex(-1);
                }}
                style={{ minHeight: 0 }}
                className="text-emerald-700 hover:underline normal-case font-bold cursor-pointer"
              >
                Show all ({options.length})
              </button>
            )}
          </div>

          <div className="max-h-48 overflow-y-auto divide-y divide-slate-50 py-1">
            {filteredOptions.map((opt, idx) => {
              const isSelected = trimmedValue.toLowerCase() === opt.name.toLowerCase();
              const isHighlighted = highlightedIndex === idx;
              return (
                <button
                  key={`${opt.name}-${idx}`}
                  id={`${inputId}-opt-${idx}`}
                  data-option-index={idx}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  tabIndex={-1}
                  style={{ minHeight: 0 }}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleSelectOption(opt.name)}
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  className={`w-full px-3.5 py-2.5 text-left text-xs flex items-center justify-between gap-2 transition cursor-pointer ${
                    isHighlighted
                      ? "bg-emerald-50 text-emerald-900"
                      : isSelected
                      ? "bg-emerald-50/60 text-emerald-800 font-bold"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span dir="auto" className="truncate font-semibold flex-1">
                    {opt.name}
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    {opt.count > 0 ? (
                      <span className="px-1.5 py-0.5 rounded-md bg-emerald-100/80 text-emerald-800 text-[10px] font-bold font-mono">
                        {opt.count}
                      </span>
                    ) : (
                      <span className="px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-500 text-[10px] font-semibold">
                        Preset
                      </span>
                    )}
                    {isSelected && <CheckIcon className="w-3.5 h-3.5 text-emerald-600" />}
                  </span>
                </button>
              );
            })}

            {showCustomOption && (
              <button
                id={`${inputId}-opt-${filteredOptions.length}`}
                data-option-index={filteredOptions.length}
                type="button"
                role="option"
                aria-selected={false}
                tabIndex={-1}
                style={{ minHeight: 0 }}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleSelectOption(trimmedValue)}
                onMouseEnter={() => setHighlightedIndex(filteredOptions.length)}
                className={`w-full px-3.5 py-2.5 text-left text-xs flex items-center justify-between gap-2 transition cursor-pointer ${
                  highlightedIndex === filteredOptions.length
                    ? "bg-indigo-50 text-indigo-800"
                    : "text-indigo-700 hover:bg-indigo-50/70"
                }`}
              >
                <span className="font-bold truncate">
                  + Use new: <span dir="auto">"{trimmedValue}"</span>
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 shrink-0">
                  New
                </span>
              </button>
            )}

            {filteredOptions.length === 0 && !showCustomOption && (
              <div className="px-3.5 py-3 text-xs text-slate-400 text-center">
                No suggestions available — start typing to add.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const NewspaperClippingsManager = () => {
  const [clippings, setClippings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // 'all' | 'active' | 'inactive'
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [viewMode, setViewMode] = useState("grid"); // 'grid' | 'table'
  const [page, setPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(24);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [serverStats, setServerStats] = useState(null);
  const [serverNewspapers, setServerNewspapers] = useState([]);
  const [serverCategories, setServerCategories] = useState([]);

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClipping, setEditingClipping] = useState(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [previewClipping, setPreviewClipping] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Multi-Image Form State
  const [formData, setFormData] = useState({
    title: "",
    newspaper_name: "",
    edition_date: new Date().toISOString().split("T")[0],
    category: "Markaz News & Events",
    description: "",
    is_active: true,
    image_url: "",
    pdf_url: ""
  });
  const [imageFiles, setImageFiles] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [pdfFile, setPdfFile] = useState(null);

  const fileInputRef = useRef(null);

  const fetchClippings = async (overrides = {}) => {
    const activeSearch = overrides.search !== undefined ? overrides.search : search;
    const activePage = overrides.page !== undefined ? overrides.page : page;
    const activeLimit = overrides.limit !== undefined ? overrides.limit : itemsPerPage;
    const activeStatus = overrides.statusFilter !== undefined ? overrides.statusFilter : statusFilter;
    const activeCategory = overrides.categoryFilter !== undefined ? overrides.categoryFilter : categoryFilter;

    try {
      setLoading(true);
      const data = await newspaperService.getAdminClippings({
        search: activeSearch.trim() || undefined,
        status_filter: activeStatus,
        category: activeCategory !== "all" ? activeCategory : undefined,
        page: activePage,
        limit: activeLimit
      });
      setClippings(data.items || []);
      setTotalItems(typeof data.total === "number" ? data.total : (data.items?.length || 0));
      setTotalPages(data.pages || 1);
      if (typeof data.page === "number" && data.page !== activePage) {
        setPage(data.page);
      }
      if (typeof data.total_all === "number") {
        setServerStats({
          total: data.total_all,
          active: data.active_count ?? 0,
          inactive: data.inactive_count ?? 0,
          newspapers: data.newspapers_count ?? 0,
        });
      }
      if (Array.isArray(data.newspaper_suggestions)) {
        setServerNewspapers(data.newspaper_suggestions);
      } else {
        newspaperService.getNewspapers().then((list) => {
          if (Array.isArray(list) && list.length > 0) setServerNewspapers(list);
        }).catch(() => {});
      }
      if (Array.isArray(data.category_suggestions)) {
        setServerCategories(data.category_suggestions);
      } else {
        newspaperService.getCategories().then((list) => {
          if (Array.isArray(list) && list.length > 0) setServerCategories(list);
        }).catch(() => {});
      }
    } catch (err) {
      console.error("Error fetching clippings:", err);
      toast.error("Failed to load newspaper clippings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClippings();
  }, [statusFilter, categoryFilter, page, itemsPerPage]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (page !== 1) {
      setPage(1);
    } else {
      fetchClippings({ page: 1 });
    }
  };

  // Stats calculation (prefers true DB-wide counts from backend, falls back gracefully)
  const stats = useMemo(() => {
    if (serverStats) return serverStats;
    const total = totalItems || clippings.length;
    const active = clippings.filter((c) => c.is_active).length;
    const inactive = Math.max(0, total - active);
    const newspapers = new Set(clippings.map((c) => c.newspaper_name)).size;
    return { total, active, inactive, newspapers };
  }, [serverStats, totalItems, clippings]);

  // Merged Newspaper & Category Suggestions (DB history by usage count + presets)
  const newspaperOptions = useMemo(
    () =>
      buildMergedSuggestions(
        serverNewspapers,
        clippings.map((c) => c.newspaper_name),
        NEWSPAPER_PRESETS
      ),
    [serverNewspapers, clippings]
  );

  const categoryOptions = useMemo(
    () =>
      buildMergedSuggestions(
        serverCategories,
        clippings.map((c) => c.category),
        CATEGORY_PRESETS
      ),
    [serverCategories, clippings]
  );

  // Open Create Modal
  const openCreateModal = () => {
    setEditingClipping(null);
    setFormData({
      title: "",
      newspaper_name: "",
      edition_date: new Date().toISOString().split("T")[0],
      category: "Markaz News & Events",
      description: "",
      is_active: true,
      image_url: "",
      pdf_url: ""
    });
    setImageFiles([]);
    setExistingImages([]);
    setPdfFile(null);
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const openEditModal = (clipping) => {
    setEditingClipping(clipping);
    setFormData({
      title: clipping.title || "",
      newspaper_name: clipping.newspaper_name || "",
      edition_date: clipping.edition_date || "",
      category: clipping.category || "General",
      description: clipping.description || "",
      is_active: clipping.is_active !== false,
      image_url: clipping.image_url || "",
      pdf_url: clipping.pdf_url || ""
    });

    let currentImages = [];
    if (Array.isArray(clipping.images) && clipping.images.length > 0) {
      currentImages = clipping.images;
    } else if (typeof clipping.images === "string") {
      try {
        const parsed = JSON.parse(clipping.images);
        if (Array.isArray(parsed)) currentImages = parsed;
      } catch (e) {
        currentImages = [clipping.image_url].filter(Boolean);
      }
    } else if (clipping.image_url) {
      currentImages = [clipping.image_url];
    }

    setExistingImages(currentImages);
    setImageFiles([]);
    setPdfFile(null);
    setIsModalOpen(true);
  };

  // Handle Multi-Image Selection
  const handleImagesChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      setImageFiles((prev) => [...prev, ...files]);
    }
  };

  // Remove Selected Image File
  const handleRemoveNewImage = (index) => {
    setImageFiles((prev) => prev.filter((_, i) => i !== index));
  };

  // Remove Existing Image URL
  const handleRemoveExistingImage = (index) => {
    setExistingImages((prev) => prev.filter((_, i) => i !== index));
  };

  // Handle PDF Selection
  const handlePdfChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setPdfFile(file);
    }
  };

  // Save / Submit Form
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      toast.error("Please enter a headline / title.");
      return;
    }
    if (!formData.newspaper_name.trim()) {
      toast.error("Please enter newspaper name.");
      return;
    }
    if (imageFiles.length === 0 && existingImages.length === 0 && !formData.image_url) {
      toast.error("Please select at least one image for the newspaper clipping.");
      return;
    }

    try {
      setIsSubmitting(true);
      const submitData = new FormData();
      submitData.append("title", formData.title.trim());
      submitData.append("newspaper_name", formData.newspaper_name.trim());
      if (formData.edition_date) submitData.append("edition_date", formData.edition_date);
      submitData.append("category", formData.category.trim() || "General");
      if (formData.description) submitData.append("description", formData.description.trim());
      submitData.append("is_active", String(formData.is_active));

      // Append all new image files
      imageFiles.forEach((file) => {
        submitData.append("images", file);
      });

      // Pass remaining existing image URLs
      if (existingImages.length > 0) {
        submitData.append("images_json", JSON.stringify(existingImages));
      }

      if (pdfFile) {
        submitData.append("pdf_file", pdfFile);
      } else if (formData.pdf_url) {
        submitData.append("pdf_url", formData.pdf_url.trim());
      }

      if (editingClipping) {
        await newspaperService.updateClipping(editingClipping.id, submitData);
        toast.success("Newspaper clipping updated successfully!");
      } else {
        await newspaperService.createClipping(submitData);
        toast.success("Newspaper clipping uploaded successfully!");
      }

      setIsModalOpen(false);
      fetchClippings();
    } catch (err) {
      console.error("Save error:", err);
      toast.error(err.response?.data?.detail || "Failed to save clipping.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // 1-Click Active / Deactive Toggle
  const handleToggleActive = async (clipping) => {
    const originalStatus = clipping.is_active;
    const newStatus = !originalStatus;

    // Optimistic UI Update
    setClippings((prev) =>
      prev.map((item) => (item.id === clipping.id ? { ...item, is_active: newStatus } : item))
    );
    setServerStats((prev) =>
      prev
        ? {
            ...prev,
            active: Math.max(0, prev.active + (newStatus ? 1 : -1)),
            inactive: Math.max(0, prev.inactive + (newStatus ? -1 : 1)),
          }
        : prev
    );

    try {
      await newspaperService.toggleActiveStatus(clipping.id);
      toast.success(
        newStatus
          ? "✅ Clipping is now LIVE (Public)"
          : "🔒 Clipping is now DEACTIVATED (Hidden from Public)",
        { duration: 2500 }
      );
    } catch (err) {
      // Rollback on failure
      setClippings((prev) =>
        prev.map((item) => (item.id === clipping.id ? { ...item, is_active: originalStatus } : item))
      );
      setServerStats((prev) =>
        prev
          ? {
              ...prev,
              active: Math.max(0, prev.active + (originalStatus ? 1 : -1)),
              inactive: Math.max(0, prev.inactive + (originalStatus ? -1 : 1)),
            }
          : prev
      );
      toast.error("Failed to toggle status.");
    }
  };

  // Delete Clipping
  const handleDelete = async (id) => {
    try {
      await newspaperService.deleteClipping(id);
      setClippings((prev) => prev.filter((item) => item.id !== id));
      toast.success("Clipping deleted successfully.");
      setDeleteConfirmId(null);
      fetchClippings();
    } catch (err) {
      console.error("Delete error:", err);
      toast.error("Failed to delete clipping.");
    }
  };

  return (
    <div className="space-y-6 pb-12 font-sans text-slate-800">
      {/* ================= HEADER ================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-[#0B1120] via-[#002147] to-[#0A2540] p-6 sm:p-8 rounded-3xl text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-emerald-300 text-xs font-bold border border-white/10">
            <NewspaperIcon className="w-4 h-4" />
            <span>Press Archives Management</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">Newspaper Clippings (اخباری تراشے)</h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
            Upload, organize, and control live publication status for newspaper press cuttings and archives.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-3 shrink-0">
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm shadow-lg shadow-emerald-500/30 transition-all cursor-pointer hover:scale-105 active:scale-95"
          >
            <PlusIcon className="w-5 h-5 stroke-[2.5]" />
            <span>Add New Clipping</span>
          </button>
        </div>
      </div>

      {/* ================= METRIC STATS ================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Clippings</span>
            <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
              <NewspaperIcon className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 mt-2">{stats.total}</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">Active (Public)</span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircleIcon className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-emerald-600 mt-2">{stats.active}</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-600 uppercase tracking-wider">Drafts (Hidden)</span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <XCircleIcon className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-amber-600 mt-2">{stats.inactive}</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider">Newspapers</span>
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
              <BuildingOffice2Icon className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-indigo-600 mt-2">{stats.newspapers}</p>
        </div>
      </div>

      {/* ================= CONTROLS & FILTERS ================= */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Search bar */}
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200 w-full md:w-96">
            <MagnifyingGlassIcon className="w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search headline, newspaper, category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-transparent text-xs text-slate-800 outline-none font-medium placeholder:text-slate-400"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setPage(1);
                  fetchClippings({ search: "", page: 1 });
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                <XMarkIcon className="w-4 h-4" />
              </button>
            )}
          </form>

          {/* Filter dropdowns & view toggle */}
          <div className="flex items-center flex-wrap gap-2.5 w-full md:w-auto justify-between md:justify-end">
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 outline-none hover:border-emerald-500 cursor-pointer"
            >
              <option value="all">All Status</option>
              <option value="active">Active (Live)</option>
              <option value="inactive">Inactive (Hidden)</option>
            </select>

            {/* Category Filter */}
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 outline-none hover:border-emerald-500 cursor-pointer max-w-[180px] truncate"
            >
              <option value="all">All Categories</option>
              {categoryOptions.map((cat, i) => (
                <option key={i} value={cat.name}>{cat.name}</option>
              ))}
            </select>

            {/* Refresh */}
            <button
              onClick={() => fetchClippings()}
              className="p-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              title="Refresh"
            >
              <ArrowPathIcon className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>

            {/* View Mode */}
            <div className="flex rounded-xl bg-slate-100 p-0.5 border border-slate-200">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-1.5 rounded-lg transition ${viewMode === "grid" ? "bg-white shadow-2xs text-emerald-600 font-bold" : "text-slate-400"}`}
              >
                <Squares2X2Icon className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode("table")}
                className={`p-1.5 rounded-lg transition ${viewMode === "table" ? "bg-white shadow-2xs text-emerald-600 font-bold" : "text-slate-400"}`}
              >
                <ListBulletIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ================= CONTENT LIST / GRID ================= */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center text-slate-400">
          <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-xs font-bold uppercase tracking-wider">Loading Clippings...</p>
        </div>
      ) : clippings.length === 0 ? (
        <div className="py-20 bg-white rounded-3xl border border-slate-200 text-center p-8 space-y-4">
          <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mx-auto">
            <NewspaperIcon className="w-8 h-8 stroke-1" />
          </div>
          <h3 className="text-lg font-bold text-slate-800">No Newspaper Clippings Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {search || statusFilter !== "all" || categoryFilter !== "all"
              ? "No clippings match your current filter criteria."
              : "Start by uploading your first newspaper cutting to the digital archive."}
          </p>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#002147] text-white font-bold text-xs hover:bg-slate-900 transition"
          >
            <PlusIcon className="w-4 h-4" />
            <span>Upload Clipping</span>
          </button>
        </div>
      ) : viewMode === "grid" ? (
        /* GRID VIEW */
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {clippings.map((clipping) => (
            <div
              key={clipping.id}
              className={`bg-white rounded-2xl border transition-all duration-200 overflow-hidden shadow-2xs hover:shadow-lg flex flex-col group ${
                clipping.is_active ? "border-slate-200" : "border-amber-300 bg-amber-50/20"
              }`}
            >
              {/* Image Box */}
              <div className="relative aspect-4/3 bg-slate-100 overflow-hidden border-b border-slate-100 cursor-pointer" onClick={() => setPreviewClipping(clipping)}>
                <img
                  src={clipping.image_url}
                  alt={clipping.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  loading="lazy"
                />
                
                {/* Status Pill Badge */}
                <div className="absolute top-2.5 right-2.5">
                  <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold shadow-sm backdrop-blur-md ${
                    clipping.is_active
                      ? "bg-emerald-500/90 text-white"
                      : "bg-amber-500/90 text-white"
                  }`}>
                    {clipping.is_active ? "LIVE" : "DRAFT"}
                  </span>
                </div>

                {/* Date Badge */}
                {clipping.edition_date && (
                  <div className="absolute bottom-2.5 left-2.5 bg-slate-950/80 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-md">
                    {clipping.edition_date}
                  </div>
                )}
              </div>

              {/* Info Body */}
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                    <span className="text-emerald-700 font-extrabold truncate max-w-[140px]">{clipping.newspaper_name}</span>
                    <span className="text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md truncate max-w-[100px]">{clipping.category}</span>
                  </div>
                  <h3 className="font-bold text-slate-800 text-sm line-clamp-2 leading-snug" title={clipping.title}>
                    {clipping.title}
                  </h3>
                </div>

                {/* Action Toolbar */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  {/* 1-Click Toggle Active Switch */}
                  <label className="flex items-center gap-1.5 cursor-pointer select-none">
                    <div className="relative">
                      <input
                        type="checkbox"
                        checked={clipping.is_active}
                        onChange={() => handleToggleActive(clipping)}
                        className="sr-only"
                      />
                      <div className={`w-9 h-5 rounded-full transition-colors ${clipping.is_active ? "bg-emerald-500" : "bg-slate-300"}`} />
                      <div className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform ${clipping.is_active ? "translate-x-4" : ""}`} />
                    </div>
                    <span className="text-[11px] font-bold text-slate-600">{clipping.is_active ? "Live" : "Hidden"}</span>
                  </label>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setPreviewClipping(clipping)}
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition"
                      title="View High-Res"
                    >
                      <EyeIcon className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => openEditModal(clipping)}
                      className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 transition"
                      title="Edit"
                    >
                      <PencilSquareIcon className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeleteConfirmId(clipping.id)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 transition"
                      title="Delete"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* TABLE VIEW */
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Preview</th>
                  <th className="py-3 px-4">Headline / Title</th>
                  <th className="py-3 px-4">Newspaper</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Publish Date</th>
                  <th className="py-3 px-4 text-center">Status (Control)</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {clippings.map((clipping) => (
                  <tr key={clipping.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-2.5 px-4">
                      <img
                        src={clipping.image_url}
                        alt={clipping.title}
                        onClick={() => setPreviewClipping(clipping)}
                        className="w-12 h-12 object-cover rounded-lg border border-slate-200 cursor-pointer hover:scale-105 transition"
                      />
                    </td>
                    <td className="py-2.5 px-4 font-bold text-slate-900 max-w-xs truncate">
                      {clipping.title}
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-emerald-700">{clipping.newspaper_name}</td>
                    <td className="py-2.5 px-4">
                      <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md font-medium">{clipping.category}</span>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-slate-500">{clipping.edition_date || "—"}</td>
                    <td className="py-2.5 px-4 text-center">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                        <div className="relative">
                          <input
                            type="checkbox"
                            checked={clipping.is_active}
                            onChange={() => handleToggleActive(clipping)}
                            className="sr-only"
                          />
                          <div className={`w-8 h-4.5 rounded-full transition-colors ${clipping.is_active ? "bg-emerald-500" : "bg-slate-300"}`} />
                          <div className={`absolute top-0.5 left-0.5 w-3.5 h-3.5 bg-white rounded-full transition-transform ${clipping.is_active ? "translate-x-3.5" : ""}`} />
                        </div>
                        <span className={`text-[10px] font-extrabold ${clipping.is_active ? "text-emerald-700" : "text-slate-400"}`}>
                          {clipping.is_active ? "Active" : "Inactive"}
                        </span>
                      </label>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => setPreviewClipping(clipping)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 transition"
                          title="Preview"
                        >
                          <EyeIcon className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => openEditModal(clipping)}
                          className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 transition"
                          title="Edit"
                        >
                          <PencilSquareIcon className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteConfirmId(clipping.id)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 transition"
                          title="Delete"
                        >
                          <TrashIcon className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= PAGINATION BAR ================= */}
      {!loading && totalItems > 0 && (
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 text-xs text-slate-600 font-medium">
            <span>
              Showing{" "}
              <strong className="text-slate-900">
                {(page - 1) * itemsPerPage + 1}–{Math.min(page * itemsPerPage, totalItems)}
              </strong>{" "}
              of <strong className="text-slate-900">{totalItems}</strong> clippings
            </span>

            <select
              value={itemsPerPage}
              onChange={(e) => {
                setItemsPerPage(Number(e.target.value));
                setPage(1);
              }}
              aria-label="Clippings per page"
              className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 outline-none hover:border-emerald-500 cursor-pointer"
            >
              <option value={24}>24 / page</option>
              <option value={50}>50 / page</option>
              <option value={100}>100 / page</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => {
                setPage((p) => Math.max(1, p - 1));
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
            >
              <ChevronLeftIcon className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <span className="text-xs font-bold text-slate-600 px-2">
              Page <span className="text-emerald-700">{page}</span> / {totalPages}
            </span>

            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => {
                setPage((p) => Math.min(totalPages, p + 1));
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
            >
              <span>Next</span>
              <ChevronRightIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ================= CREATE / EDIT MODAL ================= */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-8"
            >
              <div className="flex items-center justify-between p-6 border-b border-slate-100 bg-slate-50/50">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
                    <NewspaperIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">
                      {editingClipping ? "Edit Newspaper Clipping" : "Upload Newspaper Clipping"}
                    </h3>
                    <p className="text-xs text-slate-500">Provide press release details & high-res image</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition"
                >
                  <XMarkIcon className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
                {/* Headline / Title */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Headline / Title (سرخی یا عنوان) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Markaz Dawah Educational Conference Report"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 outline-none focus:border-emerald-500 transition"
                  />
                </div>

                {/* Newspaper & Date Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                  <SearchableCombobox
                    name="newspaper_name"
                    label="Newspaper Name (اخبار کا نام)"
                    required
                    value={formData.newspaper_name}
                    onChange={(val) => setFormData((prev) => ({ ...prev, newspaper_name: val }))}
                    options={newspaperOptions}
                    placeholder="Select or type (e.g. Roznama Inquilab)"
                    helperText="Click to pick saved/preset newspapers or type to filter"
                  />

                  <div>
                    <label htmlFor="clipping-edition-date" className="block text-xs font-bold text-slate-700 mb-1">
                      Edition / Publish Date (اشاعت کی تاریخ)
                    </label>
                    <p className="text-[11px] text-slate-400 mb-1.5">Publish date of the clipping</p>
                    <input
                      id="clipping-edition-date"
                      name="edition_date"
                      type="date"
                      value={formData.edition_date}
                      onChange={(e) => setFormData((prev) => ({ ...prev, edition_date: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-medium text-slate-800 outline-none focus:border-emerald-500 transition"
                    />
                  </div>
                </div>

                {/* Category & Status */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <SearchableCombobox
                    name="category"
                    label="Category (زمرہ)"
                    value={formData.category}
                    onChange={(val) => setFormData((prev) => ({ ...prev, category: val }))}
                    options={categoryOptions}
                    placeholder="Select or enter category"
                  />

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Publish Control (پبلک کنٹرول)
                    </label>
                    <div className="flex items-center gap-3 mt-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.is_active}
                          onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                          className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                        />
                        <span className="text-xs font-bold text-slate-700">
                          {formData.is_active ? "🟢 Live (Visible on Public Website)" : "🔴 Draft (Hidden from Public)"}
                        </span>
                      </label>
                    </div>
                  </div>
                </div>

                {/* Multiple Images Upload Box */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Clipping Images / Pages (اخباری کٹنگ کی تصاویر) <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[11px] font-bold text-emerald-700">
                      {existingImages.length + imageFiles.length} image{existingImages.length + imageFiles.length !== 1 ? "s" : ""} selected
                    </span>
                  </div>

                  {/* Previews Grid */}
                  {(existingImages.length > 0 || imageFiles.length > 0) && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3 p-3 bg-slate-50 rounded-2xl border border-slate-200/80">
                      {/* Existing Images */}
                      {existingImages.map((url, idx) => (
                        <div key={`existing-${idx}`} className="relative aspect-4/3 rounded-xl overflow-hidden border border-slate-200 bg-white group shadow-2xs">
                          <img src={url} alt={`Existing ${idx}`} className="w-full h-full object-cover" />
                          {idx === 0 && (
                            <span className="absolute top-1.5 left-1.5 bg-emerald-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded shadow-xs">
                              COVER
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveExistingImage(idx)}
                            className="absolute top-1.5 right-1.5 p-1 bg-rose-600/90 text-white rounded-md opacity-90 hover:opacity-100 hover:scale-110 transition cursor-pointer"
                            title="Remove"
                          >
                            <XMarkIcon className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}

                      {/* New Image Files */}
                      {imageFiles.map((file, idx) => (
                        <div key={`new-${idx}`} className="relative aspect-4/3 rounded-xl overflow-hidden border border-emerald-300 bg-white group shadow-2xs">
                          <img src={URL.createObjectURL(file)} alt={`New ${idx}`} className="w-full h-full object-cover" />
                          {existingImages.length === 0 && idx === 0 && (
                            <span className="absolute top-1.5 left-1.5 bg-emerald-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded shadow-xs">
                              COVER
                            </span>
                          )}
                          <span className="absolute bottom-1.5 left-1.5 bg-slate-900/80 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                            NEW
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveNewImage(idx)}
                            className="absolute top-1.5 right-1.5 p-1 bg-rose-600/90 text-white rounded-md opacity-90 hover:opacity-100 hover:scale-110 transition cursor-pointer"
                            title="Remove"
                          >
                            <XMarkIcon className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Dropzone Button */}
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-slate-200 hover:border-emerald-500 rounded-2xl p-4 text-center cursor-pointer transition bg-slate-50 hover:bg-emerald-50/30 flex flex-col items-center justify-center space-y-1.5"
                  >
                    <div className="p-2.5 rounded-full bg-emerald-100 text-emerald-700">
                      <PhotoIcon className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-bold text-slate-700">
                      {existingImages.length + imageFiles.length > 0 ? "+ Click to add more images / pages" : "Click to upload one or multiple clipping images"}
                    </p>
                    <p className="text-[11px] text-slate-400">Select multiple JPG, PNG, or WebP files together</p>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleImagesChange}
                    className="hidden"
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Summary / Description (خلاصہ یا تفصیل)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Short summary of the newspaper report..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 outline-none focus:border-emerald-500 transition"
                  />
                </div>

                {/* PDF Document Attachment (Optional) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Optional PDF Document (پی ڈی ایف دستاویز)
                  </label>
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={handlePdfChange}
                    className="block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200"
                  />
                  {formData.pdf_url && !pdfFile && (
                    <p className="text-[11px] text-emerald-600 mt-1">Existing PDF attached.</p>
                  )}
                </div>

                {/* Footer Buttons */}
                <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs hover:bg-slate-200 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-6 py-2.5 rounded-xl bg-[#002147] text-white font-bold text-xs hover:bg-slate-900 shadow-md transition disabled:opacity-50 flex items-center gap-2"
                  >
                    {isSubmitting && <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                    <span>{editingClipping ? "Update Clipping" : "Upload & Save"}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ================= LIGHTBOX PREVIEW MODAL ================= */}
      <AnimatePresence>
        {previewClipping && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white w-full max-w-4xl rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
            >
              {/* Preview Header */}
              <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">{previewClipping.title}</h3>
                  <p className="text-xs text-slate-500">
                    {previewClipping.newspaper_name} • {previewClipping.edition_date || "N/A"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={previewClipping.image_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold hover:bg-emerald-100 transition"
                  >
                    <ArrowTopRightOnSquareIcon className="w-4 h-4" />
                    <span>Open Full HD</span>
                  </a>
                  <button
                    onClick={() => setPreviewClipping(null)}
                    className="p-1.5 text-slate-400 hover:text-slate-600 rounded-full"
                  >
                    <XMarkIcon className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Preview Image */}
              <div className="flex-1 overflow-auto p-4 bg-slate-900 flex items-center justify-center">
                <img
                  src={previewClipping.image_url}
                  alt={previewClipping.title}
                  className="max-h-[70vh] object-contain rounded-lg shadow-lg"
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ================= DELETE CONFIRMATION MODAL ================= */}
      <AnimatePresence>
        {deleteConfirmId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white max-w-md w-full p-6 rounded-3xl shadow-2xl space-y-4 text-center border border-slate-200"
            >
              <div className="w-14 h-14 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center mx-auto">
                <TrashIcon className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Delete Newspaper Clipping?</h3>
              <p className="text-xs text-slate-500">
                Are you sure you want to delete this clipping? This action is permanent and cannot be undone.
              </p>
              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => setDeleteConfirmId(null)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs hover:bg-slate-200 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDelete(deleteConfirmId)}
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white font-bold text-xs hover:bg-rose-700 transition shadow-sm"
                >
                  Confirm Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default NewspaperClippingsManager;
