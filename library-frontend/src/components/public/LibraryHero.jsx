import React, { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronRightIcon,
  ChevronLeftIcon,
  XMarkIcon,
  ShareIcon,
  ArrowsPointingOutIcon,
} from "@heroicons/react/24/solid";
import galleryService from "../../api/galleryService";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD ? "" : "http://127.0.0.1:8000");

const resolveImageUrl = (value) => {
  if (!value) return "";
  if (value.startsWith("http://") || value.startsWith("https://")) return value;
  const path = String(value);
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${cleanPath}`;
};

const cleanMediaTitle = (
  title,
  fallback = "مرکز اہل حدیث کوکن کی تصویری جھلکیاں"
) => {
  if (!title || typeof title !== "string") return fallback;
  const trimmed = title.trim();
  if (!trimmed) return fallback;
  const lower = trimmed.toLowerCase();
  if (
    lower.includes("whatsapp image") ||
    lower.includes("img_") ||
    lower.includes("dsc_") ||
    lower.includes("screenshot") ||
    /^[\d\s_\-().]+$/.test(trimmed) ||
    /^(img|vid|pxl|wa|fb_img|photo)[\s_\-\d().]*$/i.test(trimmed)
  ) {
    return fallback;
  }
  return trimmed;
};

const DEFAULT_SLIDES = [
  {
    id: "slide-1",
    image:
      "https://pub-65d224b0d4124762b53348a845b82a92.r2.dev/booknest/gallery/b21046f60e5725a1_ماہانہ_اجتماع_اکتوبر_2024.jpg",
    fallback_image:
      "/static/images/0a33c541-b2d5-4315-aed3-04753bc5198a_download28.jpeg",
    badge: "ماہانہ اجتماعات",
    subtitle: "بیت السلام کھیڈ",
    title:
      "مرکز اہل حدیث کوکن: سالانہ تعلیمی و تربیتی سیمینار کی تصویری جھلکیاں",
    description:
      "مسجد اہل حدیث، بیت السلام کمپلیکس کھیڈ میں منعقدہ عظیم الشان علمی کانفرنس",
  },
  {
    id: "slide-2",
    image:
      "https://pub-65d224b0d4124762b53348a845b82a92.r2.dev/booknest/gallery/e0b4f92f24480861_تربیتی_کیمپ_نومبر_2023___02.jpg",
    fallback_image:
      "/static/images/7b6e2da0-4181-408c-b1d7-88bac463416f_books.jpeg",
    badge: "ساتواں تربیتی کیمپ",
    subtitle: "نومبر 2023",
    title: "ساتواں سالانہ تعلیمی و تربیتی کیمپ",
    description: "مرکز الدعوۃ الاسلامیۃ والخیریہ، کھیڈ - رتناگری",
  },
  {
    id: "slide-3",
    image:
      "https://pub-65d224b0d4124762b53348a845b82a92.r2.dev/booknest/gallery/f425526af93a53d5_چھٹا_تربیتی_کیمپ__اکتوبر_2022.jpg",
    fallback_image:
      "/static/images/97cd6c8e-b3a3-4ba9-9d07-5d86aabc152b.jpeg",
    badge: "چھٹا تربیتی کیمپ",
    subtitle: "اکتوبر 2022",
    title: "چھٹا سالانہ تربیتی کیمپ",
    description: "بیت السلام کمپلیکس، کھیڈ - رتناگری",
  },
  {
    id: "slide-4",
    image:
      "https://pub-65d224b0d4124762b53348a845b82a92.r2.dev/booknest/gallery/add2116884a2b160_پیغام_لئے_ا_یا_ہے_تسلیم_ورضا_کا.jpg",
    fallback_image:
      "/static/images/0a33c541-b2d5-4315-aed3-04753bc5198a_download28.jpeg",
    badge: "کلام انور یوسفی",
    subtitle: "علمی انتخاب",
    title: "کلام انور یوسفی — علمی و ادبی انتخاب",
    description: "مرکز اہل حدیث کوکن",
  },
];

const resolveSafeText = (value, fallback = "") => {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "string") return value.trim() || fallback;
  if (typeof value === "number") return String(value);
  if (typeof value === "object") {
    const candidate =
      value.ur || value.ar || value.en || value.name || value.title || value.text;
    if (typeof candidate === "string" && candidate.trim()) return candidate.trim();
    for (const key of Object.keys(value)) {
      if (typeof value[key] === "string" && value[key].trim()) {
        return value[key].trim();
      }
    }
    return fallback;
  }
  return fallback;
};

const resolveAlbumTitle = (item, albumMap) => {
  const album = item?.album_id ? albumMap.get(item.album_id) : null;
  const candidates = [
    album?.title_ur,
    album?.title?.ur,
    item?.album_title_ur,
    typeof item?.album_title === "object" ? item.album_title?.ur : item?.album_title,
    album?.title_ar,
    album?.title?.ar,
    typeof item?.album_title === "object" ? item.album_title?.ar : null,
    album?.title_en,
    album?.title?.en,
    typeof item?.album_title === "object" ? item.album_title?.en : null,
  ];
  for (const val of candidates) {
    if (typeof val === "string") {
      const trimmed = val.trim();
      if (trimmed && trimmed.toLowerCase() !== "album") {
        return trimmed;
      }
    }
  }
  return "عمومی تصاویر";
};

const extractYearFromText = (text) => {
  if (!text || typeof text !== "string") return "";
  const match = text.match(/\b(19\d{2}|20\d{2})\b/);
  return match ? match[1] : "";
};

const isGeneralAlbumId = (id) => String(id || "").trim().toLowerCase() === "general";

const LibraryHero = () => {
  const [galleryItems, setGalleryItems] = useState([]);
  const [galleryAlbums, setGalleryAlbums] = useState([]);
  const [selectedAlbumId, setSelectedAlbumId] = useState("all");
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [isPaused, setIsPaused] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    Promise.allSettled([
      galleryService.getPublicGallery(),
      galleryService.getHomeFeaturedGallery(24),
    ]).then(([pubRes, homeRes]) => {
      if (!mounted) return;
      const rawAlbums =
        pubRes.status === "fulfilled" && Array.isArray(pubRes.value?.albums)
          ? pubRes.value.albums
          : [];

      // Keep named albums first (by sort_order), default "general" (عمومی تصاویر) last
      const albumsList = [...rawAlbums].sort((a, b) => {
        const aGen = isGeneralAlbumId(a?.id) ? 1 : 0;
        const bGen = isGeneralAlbumId(b?.id) ? 1 : 0;
        if (aGen !== bGen) return aGen - bGen;
        const aSort = Number.isFinite(Number(a?.sort_order)) ? Number(a.sort_order) : 9999;
        const bSort = Number.isFinite(Number(b?.sort_order)) ? Number(b.sort_order) : 9999;
        if (aSort !== bSort) return aSort - bSort;
        return String(a?.id || "").localeCompare(String(b?.id || ""));
      });

      const pubItems =
        pubRes.status === "fulfilled"
          ? Array.isArray(pubRes.value?.items)
            ? pubRes.value.items
            : Array.isArray(pubRes.value)
            ? pubRes.value
            : []
          : [];
      const homeItems =
        homeRes.status === "fulfilled"
          ? Array.isArray(homeRes.value?.items)
            ? homeRes.value.items
            : Array.isArray(homeRes.value)
            ? homeRes.value
            : []
          : [];

      const albumOrderMap = new Map();
      albumsList.forEach((alb, idx) => {
        if (alb?.id) {
          albumOrderMap.set(alb.id, {
            orderIndex: idx,
            sortOrder: Number.isFinite(Number(alb.sort_order)) ? Number(alb.sort_order) : idx,
          });
        }
      });

      const merged = [...pubItems, ...homeItems].filter(
        (it) =>
          it &&
          it.image_url &&
          it.item_type !== "moon" &&
          it.item_type !== "jumah" &&
          it.item_type !== "calendar"
      );

      // Deduplicate by image_url (preferring entries with richer metadata)
      const seen = new Set();
      const unique = [];
      for (const item of merged) {
        const key = item.image_url || item.id;
        if (!seen.has(key)) {
          seen.add(key);
          unique.push(item);
        }
      }

      // Strictly group and sort pictures by Album order (named albums first, general last)
      unique.sort((a, b) => {
        const aGen = isGeneralAlbumId(a.album_id) ? 1 : 0;
        const bGen = isGeneralAlbumId(b.album_id) ? 1 : 0;
        if (aGen !== bGen) return aGen - bGen;

        const aMeta = albumOrderMap.get(a.album_id);
        const bMeta = albumOrderMap.get(b.album_id);
        const aAlbumSort = aMeta ? aMeta.sortOrder : Number(a.album_sort_order ?? 9999);
        const bAlbumSort = bMeta ? bMeta.sortOrder : Number(b.album_sort_order ?? 9999);
        if (aAlbumSort !== bAlbumSort) return aAlbumSort - bAlbumSort;

        const aAlbumIdx = aMeta ? aMeta.orderIndex : 9999;
        const bAlbumIdx = bMeta ? bMeta.orderIndex : 9999;
        if (aAlbumIdx !== bAlbumIdx) return aAlbumIdx - bAlbumIdx;

        const aAlbumId = String(a.album_id || "");
        const bAlbumId = String(b.album_id || "");
        if (aAlbumId !== bAlbumId) return aAlbumId.localeCompare(bAlbumId);

        const aItemSort = Number(a.sort_order ?? 0);
        const bItemSort = Number(b.sort_order ?? 0);
        if (aItemSort !== bItemSort) return aItemSort - bItemSort;

        const aTime = a.created_at ? Date.parse(a.created_at) || 0 : 0;
        const bTime = b.created_at ? Date.parse(b.created_at) || 0 : 0;
        return bTime - aTime;
      });

      setGalleryAlbums(albumsList);
      if (unique.length > 0) {
        setGalleryItems(unique);
      }
    });

    return () => {
      mounted = false;
    };
  }, []);

  const albumMap = useMemo(() => {
    const map = new Map();
    for (const alb of galleryAlbums) {
      if (alb?.id) map.set(alb.id, alb);
    }
    return map;
  }, [galleryAlbums]);

  // Albums that actually have displayable photos (for the quick album selector strip)
  const albumPills = useMemo(() => {
    if (!galleryItems.length) return [];
    const counts = new Map();
    for (const item of galleryItems) {
      if (item.album_id) {
        counts.set(item.album_id, (counts.get(item.album_id) || 0) + 1);
      }
    }
    const list = [];
    const included = new Set();
    for (const alb of galleryAlbums) {
      const cnt = counts.get(alb.id) || 0;
      if (cnt > 0) {
        included.add(alb.id);
        list.push({
          id: alb.id,
          label: resolveAlbumTitle({ album_id: alb.id }, albumMap),
          count: cnt,
        });
      }
    }
    for (const [aid, cnt] of counts.entries()) {
      if (!included.has(aid) && cnt > 0) {
        const sample = galleryItems.find((it) => it.album_id === aid);
        list.push({
          id: aid,
          label: resolveAlbumTitle(sample, albumMap),
          count: cnt,
        });
      }
    }
    return list;
  }, [galleryAlbums, galleryItems, albumMap]);

  const filteredGalleryItems = useMemo(() => {
    if (selectedAlbumId === "all") return galleryItems;
    return galleryItems.filter((item) => item.album_id === selectedAlbumId);
  }, [galleryItems, selectedAlbumId]);

  const slides = useMemo(() => {
    if (filteredGalleryItems && filteredGalleryItems.length > 0) {
      return filteredGalleryItems.map((item, index) => {
        const albumTitle = resolveAlbumTitle(item, albumMap);
        const albumObj = item?.album_id ? albumMap.get(item.album_id) : null;
        const rawTitle = resolveSafeText(
          item.title,
          albumTitle || "مرکز اہل حدیث کوکن کی تصویری جھلکیاں"
        );
        const rawDesc = resolveSafeText(
          item.caption,
          resolveSafeText(albumObj?.description, "مرکز اہل حدیث کوکن کی تصویری جھلکیاں")
        );
        const titleYear = extractYearFromText(albumTitle);
        const subtitle = resolveSafeText(
          item.event_date || titleYear || item.year || albumObj?.year,
          "بیت السلام کھیڈ"
        );

        return {
          id: `gallery-${item.id || index}`,
          albumId: item.album_id || "",
          image: resolveImageUrl(item.image_url),
          fallback_image:
            DEFAULT_SLIDES[index % DEFAULT_SLIDES.length].fallback_image,
          badge: albumTitle,
          subtitle,
          title: cleanMediaTitle(
            rawTitle,
            albumTitle || "مرکز اہل حدیث کوکن کی تصویری جھلکیاں"
          ),
          description: rawDesc,
        };
      });
    }
    return DEFAULT_SLIDES;
  }, [filteredGalleryItems, albumMap]);

  useEffect(() => {
    setActiveSlideIndex(0);
    setLightboxIndex(null);
  }, [selectedAlbumId]);

  const currentSlide = slides[activeSlideIndex % slides.length] || slides[0];

  // Continuous auto-scroll through ALL gallery images
  useEffect(() => {
    if (slides.length <= 1 || isPaused || lightboxIndex !== null) return;
    const interval = setInterval(() => {
      setActiveSlideIndex((prev) => (prev + 1) % slides.length);
    }, 3800);
    return () => clearInterval(interval);
  }, [slides.length, isPaused, lightboxIndex]);

  // Keyboard navigation in Lightbox
  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setLightboxIndex(null);
      if (e.key === "ArrowLeft") {
        setLightboxIndex((prev) => (prev + 1) % slides.length);
      }
      if (e.key === "ArrowRight") {
        setLightboxIndex((prev) => (prev - 1 + slides.length) % slides.length);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxIndex, slides.length]);

  const handleNextSlide = () => {
    setActiveSlideIndex((prev) => (prev + 1) % slides.length);
  };

  const handlePrevSlide = () => {
    setActiveSlideIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  // Compute the 4 visible scrolling cards starting from activeSlideIndex (used on mobile)
  const visibleStripSlides = useMemo(() => {
    const count = Math.min(4, slides.length);
    const list = [];
    for (let i = 0; i < count; i++) {
      const idx = (activeSlideIndex + i) % slides.length;
      list.push({ slide: slides[idx], index: idx });
    }
    return list;
  }, [slides, activeSlideIndex]);

  // Compute symmetrical desktop side cards (2 right + 2 left around the center spotlight)
  const { rightSideSlides, leftSideSlides } = useMemo(() => {
    const len = slides.length;
    if (len <= 1) return { rightSideSlides: [], leftSideSlides: [] };

    const curIdx = activeSlideIndex % len;
    const neighbors = [];
    const seen = new Set([curIdx]);
    const offsets = len >= 5 ? [1, 2, -1, -2] : [1, 2, 3, 4];

    for (const off of offsets) {
      const idx = (curIdx + off + len) % len;
      if (!seen.has(idx)) {
        seen.add(idx);
        neighbors.push({ slide: slides[idx], index: idx });
      }
      if (neighbors.length === 4) break;
    }

    if (neighbors.length === 1) {
      return { rightSideSlides: neighbors, leftSideSlides: [] };
    }
    if (neighbors.length === 2) {
      return { rightSideSlides: [neighbors[0]], leftSideSlides: [neighbors[1]] };
    }
    if (neighbors.length === 3) {
      return { rightSideSlides: neighbors.slice(0, 2), leftSideSlides: neighbors.slice(2, 3) };
    }
    return {
      rightSideSlides: neighbors.slice(0, 2),
      leftSideSlides: neighbors.slice(2, 4),
    };
  }, [slides, activeSlideIndex]);

  const activeLightboxSlide =
    lightboxIndex !== null ? slides[lightboxIndex % slides.length] : null;

  return (
    <div
      className="w-full"
      dir="rtl"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* ================= FULL-WIDTH AUTO-SCROLLING GALLERY CARD ================= */}
      <div className="rounded-[20px] border-[1.5px] border-[#C8DDD2] bg-white shadow-[0_10px_25px_-5px_rgba(15,61,46,0.07),0_4px_10px_-2px_rgba(15,61,46,0.04)] overflow-hidden">
        {/* Light Mint-Pearl Header */}
        <div className="bg-gradient-to-r from-[#E6F2EC] to-[#F3F8F5] border-b-2 border-[#C5A059] px-3.5 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className="text-sm sm:text-base font-extrabold text-[#0F3D2E]"
              style={{ fontFamily: "'Noto Naskh Arabic', sans-serif" }}
            >
              🖼️ نگارخانہ — مرکز کی دعوتی و تعلیمی سرگرمیوں کی تصویری جھلکیاں
            </span>
            <span className="text-[10px] sm:text-[11px] bg-white text-[#165B43] border border-[#C5A059] px-2.5 py-0.5 rounded-full font-bold">
              🔄 تمام تصاویر آٹو اسکرول ({activeSlideIndex + 1}/{slides.length})
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden md:inline-block text-[11px] font-bold text-[#0F3D2E] bg-white/80 px-2.5 py-1 rounded-lg border border-[#C8DDD2]">
              🔍 کسی بھی تصویر پر کلک کر کے ایک ایک تصویر بڑی دیکھیں
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handlePrevSlide}
                className="px-2.5 py-1 rounded-lg text-xs font-bold bg-white text-[#0F3D2E] border border-[#0F3D2E]/25 hover:bg-[#165B43] hover:text-white active:bg-[#165B43] active:text-white transition cursor-pointer"
                title="پچھلی تصویر"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={handleNextSlide}
                className="px-2.5 py-1 rounded-lg text-xs font-bold bg-white text-[#0F3D2E] border border-[#0F3D2E]/25 hover:bg-[#165B43] hover:text-white active:bg-[#165B43] active:text-white transition cursor-pointer"
                title="اگلی تصویر"
              >
                ›
              </button>
            </div>
            <button
              type="button"
              onClick={() => navigate("/gallery")}
              className="px-3 py-1 rounded-full text-xs font-bold bg-white text-[#0F3D2E] border border-[#0F3D2E]/25 hover:bg-[#165B43] hover:text-white active:bg-[#165B43] active:text-white transition cursor-pointer"
            >
              مکمل نگارخانہ ←
            </button>
          </div>
        </div>

        {/* Album Selector Strip (Named Albums First, General Album Last) */}
        {albumPills.length > 0 && (
          <div className="bg-[#F3F8F5]/75 border-b border-[#DCECE4] px-3.5 sm:px-5 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedAlbumId("all")}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold transition cursor-pointer border ${
                selectedAlbumId === "all"
                  ? "bg-[#165B43] text-white border-[#165B43] shadow-2xs"
                  : "bg-white text-[#0F3D2E] border-[#DCECE4] hover:bg-[#165B43] hover:text-white hover:border-[#165B43]"
              }`}
              style={{ fontFamily: "'Noto Naskh Arabic', sans-serif" }}
            >
              <span>تمام البمز</span>
              <span className="text-[10px] opacity-85 font-mono">({galleryItems.length})</span>
            </button>

            {albumPills.map((alb) => {
              const isSelected = selectedAlbumId === alb.id;
              return (
                <button
                  key={alb.id}
                  type="button"
                  onClick={() => setSelectedAlbumId(alb.id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold transition cursor-pointer border whitespace-nowrap ${
                    isSelected
                      ? "bg-[#165B43] text-white border-[#165B43] shadow-2xs"
                      : "bg-white text-[#0F3D2E] border-[#DCECE4] hover:bg-[#165B43] hover:text-white hover:border-[#165B43]"
                  }`}
                  style={{ fontFamily: "'Noto Naskh Arabic', sans-serif" }}
                >
                  <span>{alb.label}</span>
                  <span className="text-[10px] opacity-80 font-mono">({alb.count})</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Continuous Scrolling Gallery Body */}
        <div className="p-3.5 sm:p-4 bg-gradient-to-b from-white to-[#F3F8F5]/40">
          {/* ================= DESKTOP / LAPTOP LAYOUT 1: SYMMETRICAL 3 + 6 + 3 CENTER SPOTLIGHT ================= */}
          <div className="hidden lg:grid lg:grid-cols-12 gap-4 items-stretch lg:h-[370px] xl:h-[410px]">
            {/* RIGHT COLUMN (3 Cols in RTL): 2 Stacked Side Cards */}
            {rightSideSlides.length > 0 && (
              <div className="lg:col-span-3 flex flex-col gap-3 min-h-0 h-full">
                {rightSideSlides.map(({ slide, index }) => (
                  <div
                    key={`desk-r-${slide.id}-${index}`}
                    onClick={() => setActiveSlideIndex(index)}
                    className="flex-1 min-h-0 rounded-xl overflow-hidden bg-white border border-[#C8DDD2] hover:border-[#165B43] hover:shadow-md transition-all duration-200 flex flex-col cursor-pointer group shadow-2xs"
                  >
                    <div className="relative flex-1 min-h-0 w-full bg-[#EAF3EE] overflow-hidden">
                      <img
                        src={slide.image}
                        alt={slide.title}
                        className="absolute inset-0 w-full h-full object-cover object-center block transition-transform duration-500 group-hover:scale-105"
                        style={{ width: "100%", height: "100%" }}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = slide.fallback_image;
                        }}
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveSlideIndex(index);
                          setLightboxIndex(index);
                        }}
                        className="absolute top-1.5 left-1.5 bg-black/75 hover:bg-[#165B43] text-white text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1 transition cursor-pointer"
                        style={{ minHeight: 0 }}
                        title="بڑی تصویر دیکھیں"
                      >
                        🔍 دیکھیں
                      </button>
                      <span className="absolute bottom-1.5 right-1.5 bg-white/95 text-[#0F3D2E] border border-[#C5A059] text-[10px] font-bold px-1.5 py-0.5 rounded-md font-mono">
                        {index + 1}/{slides.length}
                      </span>
                    </div>
                    <div className="px-2.5 py-1.5 bg-white border-t border-[#DCECE4] text-center shrink-0">
                      <div
                        className="text-[11px] font-extrabold text-[#0F3D2E] truncate"
                        style={{ fontFamily: "'Noto Naskh Arabic', sans-serif" }}
                        title={slide.badge || slide.title}
                      >
                        {slide.badge || slide.title}
                      </div>
                      <div className="text-[10px] text-slate-500 truncate">
                        {slide.subtitle}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* CENTER SPOTLIGHT (6 Cols when both sides exist — Zero text overlapping the image!) */}
            <div
              onClick={() => setLightboxIndex(activeSlideIndex % slides.length)}
              className={`${
                rightSideSlides.length > 0 && leftSideSlides.length > 0
                  ? "lg:col-span-6"
                  : rightSideSlides.length > 0 || leftSideSlides.length > 0
                  ? "lg:col-span-9"
                  : "lg:col-span-12"
              } min-h-0 h-full rounded-2xl overflow-hidden border-2 border-[#C5A059] bg-white shadow-md cursor-pointer group flex flex-col`}
            >
              {/* Full Clear Image Stage (No text or overlay hiding photo content) */}
              <div className="relative flex-1 min-h-0 w-full bg-gradient-to-b from-[#0F3D2E] to-[#09241B] overflow-hidden">
                <img
                  src={currentSlide.image}
                  alt={currentSlide.title}
                  className="absolute inset-0 w-full h-full object-contain object-center block transition-transform duration-500 group-hover:scale-[1.02]"
                  style={{ width: "100%", height: "100%" }}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = currentSlide.fallback_image;
                  }}
                />
              </div>

              {/* Clean Caption & Controls Footer BELOW the photo */}
              <div className="px-4 py-2.5 bg-[#F3F8F5] border-t border-[#C5A059]/45 flex items-center justify-between gap-3 shrink-0">
                <div className="min-w-0 flex-1">
                  <div
                    className="text-xs sm:text-sm font-extrabold text-[#0F3D2E] truncate"
                    style={{ fontFamily: "'Noto Naskh Arabic', sans-serif" }}
                    title={currentSlide.badge}
                  >
                    📸 {currentSlide.badge}
                  </div>
                  <div
                    className="text-[11px] font-semibold text-[#165B43] truncate mt-0.5"
                    style={{ fontFamily: "'Noto Naskh Arabic', sans-serif" }}
                    title={currentSlide.title}
                  >
                    {currentSlide.title && currentSlide.title !== currentSlide.badge
                      ? currentSlide.title
                      : currentSlide.subtitle}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] font-bold font-mono bg-white text-[#0F3D2E] border border-[#C5A059] px-2.5 py-1 rounded-full">
                    {(activeSlideIndex % slides.length) + 1}/{slides.length}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-[#165B43] text-white px-3 py-1 rounded-full shadow-2xs group-hover:bg-[#0F3D2E] transition">
                    <ArrowsPointingOutIcon className="w-3.5 h-3.5 text-[#DFC286]" />
                    <span>بڑی تصویر</span>
                  </span>
                </div>
              </div>
            </div>

            {/* LEFT COLUMN (3 Cols in RTL): 2 Stacked Side Cards */}
            {leftSideSlides.length > 0 && (
              <div className="lg:col-span-3 flex flex-col gap-3 min-h-0 h-full">
                {leftSideSlides.map(({ slide, index }) => (
                  <div
                    key={`desk-l-${slide.id}-${index}`}
                    onClick={() => setActiveSlideIndex(index)}
                    className="flex-1 min-h-0 rounded-xl overflow-hidden bg-white border border-[#C8DDD2] hover:border-[#165B43] hover:shadow-md transition-all duration-200 flex flex-col cursor-pointer group shadow-2xs"
                  >
                    <div className="relative flex-1 min-h-0 w-full bg-[#EAF3EE] overflow-hidden">
                      <img
                        src={slide.image}
                        alt={slide.title}
                        className="absolute inset-0 w-full h-full object-cover object-center block transition-transform duration-500 group-hover:scale-105"
                        style={{ width: "100%", height: "100%" }}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = slide.fallback_image;
                        }}
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveSlideIndex(index);
                          setLightboxIndex(index);
                        }}
                        className="absolute top-1.5 left-1.5 bg-black/75 hover:bg-[#165B43] text-white text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1 transition cursor-pointer"
                        style={{ minHeight: 0 }}
                        title="بڑی تصویر دیکھیں"
                      >
                        🔍 دیکھیں
                      </button>
                      <span className="absolute bottom-1.5 right-1.5 bg-white/95 text-[#0F3D2E] border border-[#C5A059] text-[10px] font-bold px-1.5 py-0.5 rounded-md font-mono">
                        {index + 1}/{slides.length}
                      </span>
                    </div>
                    <div className="px-2.5 py-1.5 bg-white border-t border-[#DCECE4] text-center shrink-0">
                      <div
                        className="text-[11px] font-extrabold text-[#0F3D2E] truncate"
                        style={{ fontFamily: "'Noto Naskh Arabic', sans-serif" }}
                        title={slide.badge || slide.title}
                      >
                        {slide.badge || slide.title}
                      </div>
                      <div className="text-[10px] text-slate-500 truncate">
                        {slide.subtitle}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ================= MOBILE & TABLET LAYOUT (< 1024px — Preserved as requested) ================= */}
          <div className="lg:hidden grid grid-cols-1 gap-4 items-stretch">
            {/* Main Active Preview - Click opens Lightbox */}
            <div
              onClick={() => setLightboxIndex(activeSlideIndex % slides.length)}
              className="relative rounded-xl overflow-hidden min-h-[210px] sm:min-h-[235px] flex items-end border-2 border-[#C5A059] shadow-md cursor-pointer group bg-[#0F3D2E]"
            >
              <img
                src={currentSlide.image}
                alt={currentSlide.title}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                style={{ width: "100%", height: "100%" }}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = currentSlide.fallback_image;
                }}
              />
              <div className="absolute top-3 left-3 z-10 bg-[#0F3D2E]/90 text-white border border-[#C5A059] text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-xs">
                <ArrowsPointingOutIcon className="w-3 h-3 text-[#C5A059]" />
                <span>
                  کلک کریں: بڑی تصویر دیکھیں ({(activeSlideIndex % slides.length) + 1}/
                  {slides.length})
                </span>
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent p-4 flex flex-col justify-end text-white">
                <span className="inline-block w-fit text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#165B43] text-white mb-1">
                  📸 {currentSlide.badge}
                  {currentSlide.badge && !currentSlide.badge.includes("مرکز")
                    ? " • مرکز الدعوۃ الاسلامیہ والخیریہ"
                    : ""}
                </span>
                <h3
                  className="text-sm sm:text-base font-extrabold text-white leading-snug line-clamp-2"
                  style={{ fontFamily: "'Noto Naskh Arabic', sans-serif" }}
                >
                  {currentSlide.title}
                </h3>
              </div>
            </div>

            {/* 2x2 Mobile Gallery Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-stretch">
              {visibleStripSlides.map(({ slide, index }, i) => {
                const isFirst = i === 0;
                return (
                  <div
                    key={`${slide.id}-${index}`}
                    onClick={() => {
                      setActiveSlideIndex(index);
                      setLightboxIndex(index);
                    }}
                    className={`rounded-xl overflow-hidden bg-white shadow-xs flex flex-col justify-between cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-md group ${
                      isFirst
                        ? "border-2 border-[#165B43]"
                        : "border border-[#C8DDD2]"
                    }`}
                  >
                    <div className="relative h-32 sm:h-36 bg-slate-100 overflow-hidden">
                      <img
                        src={slide.image}
                        alt={slide.title}
                        className="absolute inset-0 w-full h-full object-cover block transition-transform duration-500 group-hover:scale-105"
                        style={{ width: "100%", height: "100%" }}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = slide.fallback_image;
                        }}
                      />
                      <span className="absolute top-1.5 left-1.5 bg-black/75 text-white text-[9px] font-bold px-1.5 py-0.5 rounded flex items-center gap-1">
                        🔍 دیکھیں
                      </span>
                      <span className="absolute bottom-1.5 right-1.5 bg-white/90 text-[#0F3D2E] border border-[#C5A059] text-[9px] font-bold px-1.5 py-0.5 rounded">
                        {index + 1}/{slides.length}
                      </span>
                    </div>
                    <div
                      className={`p-2 text-center ${
                        isFirst ? "bg-[#F3F8F5]" : "bg-white"
                      }`}
                    >
                      <div
                        className="text-[11px] font-extrabold text-[#0F3D2E] truncate"
                        style={{ fontFamily: "'Noto Naskh Arabic', sans-serif" }}
                      >
                        {slide.badge || slide.title}
                      </div>
                      <div className="text-[9.5px] text-slate-500 truncate mt-0.5">
                        {slide.subtitle || slide.title}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ================= FULLSCREEN SINGLE-IMAGE LIGHTBOX MODAL (1-BY-1 VIEWER) ================= */}
      {activeLightboxSlide && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center p-2 sm:p-5 bg-slate-950/90 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => setLightboxIndex(null)}
          dir="rtl"
        >
          <div
            className="relative max-w-4xl w-full bg-slate-900 rounded-3xl overflow-hidden shadow-2xl border border-[#C5A059]/40"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Bar inside Lightbox */}
            <div className="flex items-center justify-between px-4 py-3 bg-slate-950 border-b border-white/10 text-white">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-[#165B43] text-white text-xs font-bold">
                  {activeLightboxSlide.badge}
                </span>
                <span className="text-xs text-[#C5A059] font-mono font-bold">
                  تصویر {(lightboxIndex % slides.length) + 1} از {slides.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                className="w-8 h-8 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-rose-600 transition cursor-pointer"
                title="بند کریں"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            {/* High-Res Image Display with Left/Right 1-by-1 Navigation Buttons */}
            <div className="relative min-h-[45vh] max-h-[72vh] flex items-center justify-center bg-black select-none">
              <img
                src={activeLightboxSlide.image}
                alt={activeLightboxSlide.title}
                className="max-h-[72vh] w-auto max-w-full object-contain"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = activeLightboxSlide.fallback_image;
                }}
              />

              {/* Previous Image Button (Right side in RTL) */}
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex(
                    (prev) => (prev - 1 + slides.length) % slides.length
                  )
                }
                className="absolute top-1/2 -translate-y-1/2 right-3 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#0F3D2E]/85 hover:bg-[#165B43] text-white border border-[#C5A059] flex items-center justify-center shadow-lg transition cursor-pointer"
                title="پچھلی تصویر"
              >
                <ChevronRightIcon className="w-6 h-6" />
              </button>

              {/* Next Image Button (Left side in RTL) */}
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex((prev) => (prev + 1) % slides.length)
                }
                className="absolute top-1/2 -translate-y-1/2 left-3 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#0F3D2E]/85 hover:bg-[#165B43] text-white border border-[#C5A059] flex items-center justify-center shadow-lg transition cursor-pointer"
                title="اگلی تصویر"
              >
                <ChevronLeftIcon className="w-6 h-6" />
              </button>
            </div>

            {/* Lightbox Footer Bar */}
            <div className="p-4 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-white/10">
              <div className="space-y-1">
                <h4
                  className="text-sm sm:text-base font-bold text-white"
                  style={{ fontFamily: "'Noto Naskh Arabic', sans-serif" }}
                >
                  {activeLightboxSlide.title}
                </h4>
                {activeLightboxSlide.description && (
                  <p className="text-xs text-slate-300 line-clamp-2">
                    {activeLightboxSlide.description}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex(
                      (prev) => (prev - 1 + slides.length) % slides.length
                    )
                  }
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-[#165B43] text-white text-xs font-bold transition cursor-pointer"
                >
                  ‹ پچھلی تصویر
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex((prev) => (prev + 1) % slides.length)
                  }
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-[#165B43] text-white text-xs font-bold transition cursor-pointer"
                >
                  اگلی تصویر ›
                </button>
                <a
                  href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                    `📸 *${activeLightboxSlide.title}*\n\n🌐 مرکز اہل حدیث کوکن:\nhttps://www.ahlehadeeskokan.com/gallery`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
                >
                  <ShareIcon className="w-3.5 h-3.5" />
                  <span>واٹس ایپ</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LibraryHero;
