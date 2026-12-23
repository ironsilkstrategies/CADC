/**
 * CADC Orbit Site — Full orbit-native shell
 * v2.00 — complete architectural rebuild
 *
 * Mobile:  white surface, centered orbit, bottom-sheet content panels
 * Desktop: deep-space dark viewport, particle field, split-panel layout
 *          left 40% orbit | right 60% content materialization
 *
 * Interaction model:
 *   Stage 0 → logo assembly animation (1.2s)
 *   Stage 1 → Main orbit  (6 program nodes)
 *   Stage 2 → Program orbit (sub-area nodes)
 *   Stage 3 → Content panel
 *   Back navigation collapses through stages
 */

"use client";

import { useState, useEffect, useRef, useCallback, useMemo, Suspense, createContext, useContext } from "react";
import { DEFAULT_CONTENT, DEFAULT_SITE_TEXT, DEFAULT_PROGRAM_TAGLINES, fetchContent, fetchContentEs, type SiteContent } from "@/lib/cms";
import { EditableText, AdminModeIndicator } from "@/components/InlineEditBar";
import SpanishLayer from "@/components/SpanishLayer";
import Link from "next/link";
import { createPortal } from "react-dom";
import { headStartCenters } from "@/lib/locations";
import { useRouter, useSearchParams } from "next/navigation";

// ─── #8 Spanish / English translation map ────────────────────────────────────
type Lang = "en" | "es";

const ES: Record<string, string> = {
  // ── Navigation & UI ──────────────────────────────────────────────────────
  "Home": "Inicio",
  "Back": "Regresar",
  "Call": "Llamar",
  "Search programs, services, counties...": "Buscar programas, servicios, condados...",
  "About CADC": "Acerca de CADC",
  "Contact & Locations": "Contacto y Ubicaciones",
  "Programs & Services": "Programas y Servicios",
  "Find Services by County": "Buscar Servicios por Condado",
  "Tap a program node to explore": "Toque un nodo para explorar",
  "programs available": "programas disponibles",
  "All Counties": "Todos los Condados",
  "View all services": "Ver todos los servicios",
  "Not sure where to start?": "¿No sabe por dónde empezar?",
  "Find My Benefits →": "Encontrar Mis Beneficios →",
  "Find My Benefits": "Encontrar Mis Beneficios",
  "Get Help": "Obtener Ayuda",
  "Apply": "Aplicar",
  "Find a Location": "Encontrar Ubicación",
  "Schedule a Ride": "Programar un Viaje",
  "Apply for Head Start": "Aplicar para Head Start",
  "Tap to Explore Your County": "Toque para Explorar su Condado",
  // ── Programs ──────────────────────────────────────────────────────────────
  "Head Start": "Head Start",
  "Early Head Start": "Early Head Start",
  "Red River Transit": "Tránsito Red River",
  "Red River Transportation": "Transporte Red River",
  "Weatherization": "Climatización",
  "Senior Nutrition": "Nutrición para Adultos Mayores",
  "VITA Free Tax Help": "Ayuda Gratuita con Impuestos VITA",
  "Community Market": "Mercado Comunitario",
  "Employment & Workforce": "Empleo y Fuerza Laboral",
  "Board & Leadership": "Junta Directiva y Liderazgo",
  "Advantage Home Delivered Meals": "Comidas a Domicilio Advantage",
  // ── Head Start critical path ───────────────────────────────────────────────
  "Who Qualifies": "¿Quién Califica?",
  "How to Apply": "Cómo Aplicar",
  "Express Interest": "Expresar Interés",
  "Is my child eligible?": "¿Mi hijo califica?",
  "Children from birth to age 5": "Niños desde el nacimiento hasta los 5 años",
  "Free early education": "Educación temprana gratuita",
  "Apply through ChildPlus": "Aplicar a través de ChildPlus",
  "Find a center near you": "Encontrar un centro cerca de usted",
  "Enrollment open": "Inscripción abierta",
  "Call to apply": "Llame para aplicar",
  // ── Screener critical path ────────────────────────────────────────────────
  "Answer 6 quick questions and we'll show you which CADC programs you may qualify for.": "Responda 6 preguntas rápidas y le mostraremos los programas de CADC para los que podría calificar.",
  "Your county": "Su condado",
  "Select county": "Seleccionar condado",
  "Household size": "Tamaño del hogar",
  "Approximate annual household income": "Ingresos anuales aproximados del hogar",
  "Children in your household?": "¿Niños en su hogar?",
  "Anyone in household age 60 or older?": "¿Alguien en el hogar mayor de 60 años?",
  "Do you own or rent your home?": "¿Es dueño o renta su hogar?",
  "See My Results →": "Ver Mis Resultados →",
  "Based on your answers, you may qualify for:": "Según sus respuestas, puede calificar para:",
  // ── Transit critical path ──────────────────────────────────────────────────
  "Schedule a ride": "Programar un viaje",
  "Request a Ride": "Solicitar un Viaje",
  "Your name": "Su nombre",
  "Phone number": "Número de teléfono",
  "Pickup address": "Dirección de recogida",
  "Destination": "Destino",
  "Where are you going?": "¿A dónde va?",
  "Accessibility needs": "Necesidades de accesibilidad",
  "Submit Ride Request →": "Enviar Solicitud de Viaje →",
  "Spanish-speaking staff available": "Personal de habla hispana disponible",
  // ── Alert / emergency ─────────────────────────────────────────────────────
  "Service Alert": "Alerta de Servicio",
  "Office closed": "Oficina cerrada",
  "Emergency": "Emergencia",
  // ── Common CTA ────────────────────────────────────────────────────────────
  "Apply Now": "Aplicar Ahora",
  "View Menu": "Ver Menú",
  "See Schedule": "Ver Horario",
  "Learn More": "Saber Más",
  "Contact Us": "Contáctenos",
  "Call CADC": "Llamar a CADC",
  "Call Now": "Llamar Ahora",
  "Submit": "Enviar",
  "Sending…": "Enviando…",
  "Full name": "Nombre completo",
  "First and last name": "Nombre y apellido",
  "Select": "Seleccionar",
  "Select range": "Seleccionar rango",
  "Optional": "Opcional",
  // ── Footer ────────────────────────────────────────────────────────────────
  "Reducing poverty in communities by empowering people": "Reduciendo la pobreza en las comunidades empoderando a las personas",
  "Helping People. Changing Lives.": "Ayudando a las personas. Cambiando vidas.",
  "Serving": "Sirviendo",
  "counties across Southwest Oklahoma": "condados en el suroeste de Oklahoma",
  "Get Help": "Obtener Ayuda",
  "Careers": "Empleos",
  "Transparency": "Transparencia",
  "Privacy": "Privacidad",
  "Your information is kept private": "Su información se mantiene privada",
};

function t(key: string, lang: Lang): string {
  return lang === "es" ? (ES[key] ?? key) : key;
}

// ─── Design tokens ────────────────────────────────────────────────────────────

const T = {
  blue:        "#0101FF",
  blueDark:    "#0000B8",
  blueLight:   "#E4E4FF",
  maroon:      "#CC0000",
  maroonDark:  "#8B0000",
  void:        "#F8F9FF",
  ghost:       "#F8F9FF",
  surface:     "#ffffff",
  border:      "#e5e7eb",
  textPrimary: "#111827",
  textMuted:   "#374151",
};

// ─── Program icon images (replaces emoji on program-level orbit nodes) ────────
// Each value is the public path to the individual icon PNG.
// Sub-area nodes still use emoji — only top-level program nodes use these.
const PROGRAM_ICONS: Record<string, string> = {
  "head-start":        "/images/icons/head-start.png",
  "transit":           "/images/icons/transit.png",
  "weatherization":    "/images/icons/weatherization.png",
  "senior-meals":      "/images/icons/senior-nutrition.png",
  "tax-help":          "/images/icons/vita.png",
  "community-market":  "/images/icons/community-market.png",
  "employment":        "/images/icons/employment.png",
  "board":             "/images/icons/board-leadership.png",
  "advantage":         "/images/icons/advantage.png",
};

// ─── All program content ──────────────────────────────────────────────────────

interface SubArea {
  id: string;
  label: string;
  shortLabel: string;
  icon: string;
  content: React.ReactNode;
}

interface ProgramData {
  slug: string;
  name: string;
  shortName: string;
  icon: string;
  color: string;
  tagline: string;
  subAreas: SubArea[];
}

// ─── useIsDesktop hook (hoisted — used by MealCalendarPanel and main component) ─

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    setIsDesktop(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);
  return isDesktop;
}

// ─── Live content (Vercel KV via /api/cms) ────────────────────────────────────
// Directors edit at /admin. Falls back to DEFAULT_CONTENT / hardcoded data.
// ─── CMS + Language context ───────────────────────────────────────────────────
// CmsContext always holds the active content — English or Spanish depending on lang.
// LangProvider manages the toggle, fetches esContent on first switch, and feeds
// the correct SiteContent into CmsContext so every useCms() consumer gets
// the right language automatically with no changes needed in leaf components.

interface LangCtx {
  lang: Lang;
  setLang: (l: Lang) => void;
  esLoading: boolean;
  esError: boolean;   // true = spanishToggle on but no KV translation exists yet
}

const LangContext = createContext<LangCtx>({ lang: "en", setLang: () => {}, esLoading: false, esError: false });
export function useLang() { return useContext(LangContext); }

const CmsContext = createContext<SiteContent>(DEFAULT_CONTENT);
export function useCms() { return useContext(CmsContext); }

export function useProgramTagline(slug: string): string {
  const { programTaglines } = useCms();
  return (programTaglines ?? DEFAULT_PROGRAM_TAGLINES)[slug] ?? DEFAULT_PROGRAM_TAGLINES[slug] ?? "";
}
function ProgramTagline({ slug, style }: { slug: string; style?: React.CSSProperties }) {
  return <span style={style}>{useProgramTagline(slug)}</span>;
}

// Single provider wraps both contexts so they share state.
// Children see CmsContext automatically updated to Spanish when lang === "es".
export function LangCmsProvider({ children }: { children: React.ReactNode }) {
  const [enContent, setEnContent] = useState<SiteContent>(DEFAULT_CONTENT);
  const [esContent, setEsContent] = useState<SiteContent | null>(null);
  const [lang, setLangState] = useState<Lang>("en");
  const [esLoading, setEsLoading] = useState(false);
  const [esError, setEsError] = useState(false);
  const [esFetched, setEsFetched] = useState(false);

  // Remember the visitor's language across page navigations (/about, /contact).
  useEffect(() => {
    try {
      if (localStorage.getItem("cadc_lang") === "es") setLang("es");
    } catch { /* private mode — ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load English content on mount and on tab focus
  useEffect(() => { fetchContent().then(setEnContent); }, []);
  useEffect(() => {
    function onFocus() { fetchContent().then(setEnContent); }
    window.addEventListener("visibilitychange", onFocus);
    window.addEventListener("focus", onFocus);
    return () => { window.removeEventListener("visibilitychange", onFocus); window.removeEventListener("focus", onFocus); };
  }, []);

  async function setLang(l: Lang) {
    if (l === "es" && !esFetched) {
      setEsLoading(true);
      try {
        const data = await fetchContentEs();
        if (data) { setEsContent(data); setEsError(false); }
        else setEsError(true);
      } catch { setEsError(true); }
      finally { setEsLoading(false); setEsFetched(true); }
    }
    setLangState(l);
    try { localStorage.setItem("cadc_lang", l); } catch { /* ignore */ }
  }

  // Active content: Spanish when available and selected, English otherwise
  const activeContent = lang === "es" && esContent ? esContent : enContent;

  return (
    <LangContext.Provider value={{ lang, setLang, esLoading, esError }}>
      <CmsContext.Provider value={activeContent}>
        <SpanishLayer
          active={lang === "es"}
          extra={(esContent as (SiteContent & { uiStrings?: Record<string, string> }) | null)?.uiStrings}
        />
        {children}
      </CmsContext.Provider>
    </LangContext.Provider>
  );
}

// Keep individual exports for pages that use them separately (about, contact)
export function CmsProvider({ children }: { children: React.ReactNode }) {
  const [content, setContent] = useState<SiteContent>(DEFAULT_CONTENT);
  useEffect(() => { fetchContent().then(setContent); }, []);
  useEffect(() => {
    function onFocus() { fetchContent().then(setContent); }
    window.addEventListener("visibilitychange", onFocus);
    window.addEventListener("focus", onFocus);
    return () => { window.removeEventListener("visibilitychange", onFocus); window.removeEventListener("focus", onFocus); };
  }, []);
  return <CmsContext.Provider value={content}>{children}</CmsContext.Provider>;
}
export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  const setLang = (l: Lang) => setLangState(l);
  return <LangContext.Provider value={{ lang, setLang, esLoading: false, esError: false }}>{children}</LangContext.Provider>;
}


// ─── Stat tracking helpers ────────────────────────────────────────────────────
function trackStat(type: "program" | "county" | "search" | "visit", key?: string) {
  fetch("/api/cms/stats", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type, key }),
  }).catch(() => {}); // fire-and-forget, never throws
}

// ─── Senior Nutrition Menu Data ───────────────────────────────────────────────
// To update: change month, year, and meals object only. Keys are YYYY-MM-DD.

const OCTOBER_MENU_DATA = {
  month: "October", year: 2026,
  note: "8 oz milk served daily at all congregate sites",
  meals: {
    "2026-10-01": { headline: "Ham & Pinto Beans", full: ["Ham & Pinto Beans", "Zucchini/Tomatoes", "Spinach", "Cornbread", "Lemon Pie"] },
    "2026-10-02": { headline: "Sloppy Joes on Bun", full: ["Sloppy Joes on Bun", "Potato Salad", "Baked Beans", "Banana Pudding"] },
    "2026-10-05": { headline: "Ranch Chicken", full: ["Ranch Chicken", "Tossed Salad", "Mexican Corn", "Tortilla Chips", "Rocky Road Pudding"] },
    "2026-10-06": { headline: "Fish on Bun", full: ["Fish on Bun", "Coleslaw", "Potato Wedges", "Cornbread", "Cake"] },
    "2026-10-07": { headline: "Baked Chicken", full: ["Baked Chicken", "Sweet Potato Casserole", "Spinach", "Sliced Bread", "Jell-O w/ Fruit"] },
    "2026-10-08": { headline: "Chef Salad", full: ["Chef Salad", "Diced Peaches", "Crackers", "Cinnamon Roll"] },
    "2026-10-09": { headline: "Meatloaf", full: ["Meatloaf", "Mashed Potatoes w/ Gravy", "Cooked Cabbage", "Roll", "Harvest Bar"] },
    "2026-10-12": { headline: "Chicken Pot Pie", full: ["Chicken Pot Pie", "Harvard Beets", "Fruit Salad"] },
    "2026-10-13": { headline: "Cheeseburger on Bun", full: ["Cheeseburger on Bun", "Pea Salad", "Baked Beans", "Frosted Brownie"] },
    "2026-10-14": { headline: "Scalloped Chicken w/ Gravy", full: ["Scalloped Chicken w/ Gravy", "Sweet Potatoes", "Green Beans", "Dinner Roll"] },
    "2026-10-15": { headline: "Hobo Beans", full: ["Hobo Beans", "Tomato Spoon Relish", "Spinach", "Cornbread", "Crisp"] },
    "2026-10-16": { headline: "Smothered Pork Chop", full: ["Smothered Pork Chop", "Mashed Potatoes w/ Gravy", "California Mix", "Sliced Bread", "Bread Pudding"] },
    "2026-10-19": { headline: "Chicken & Dumplings", full: ["Chicken & Dumplings", "Broccoli", "Carrots", "Dinner Roll", "Spice Cake"] },
    "2026-10-20": { headline: "Loaded Baked Potato", full: ["Loaded Baked Potato", "Vegetable Soup", "Fruit", "Sliced Bread", "Mock Pecan Pie"] },
    "2026-10-21": { headline: "Meatballs w/ Spaghetti", full: ["Meatballs w/ Spaghetti", "Corn", "Green Beans", "Garlic Bread", "Jell-O w/ Fruit"] },
    "2026-10-22": { headline: "Creamy Tacos", full: ["Creamy Tacos", "Tossed Salad", "Peaches", "Tortilla Chips", "2 Cookies"] },
    "2026-10-23": { headline: "Chicken Fried Steak", full: ["Chicken Fried Steak", "Mashed Potatoes w/ Gravy", "Black-Eyed Peas", "Dinner Roll", "Applesauce"] },
    "2026-10-26": { headline: "Beef Stew", full: ["Beef Stew", "Harvard Beets", "Crackers", "Cake w/ Frosting"] },
    "2026-10-27": { headline: "Chicken Tenders", full: ["Chicken Tenders", "Mashed Potatoes w/ Gravy", "Broccoli/Cauliflower", "Sliced Bread", "Butterscotch Pan Pie"] },
    "2026-10-28": { headline: "Egg Omelet", full: ["Egg Omelet", "Hash Brown", "Tomato Spoon Relish", "Biscuit w/ Gravy", "Orange Jell-O"] },
    "2026-10-29": { headline: "Brown Beans w/ Ham", full: ["Brown Beans w/ Ham", "Spinach", "Oven Potatoes", "Cornbread", "Crisp"] },
    "2026-10-30": { headline: "Ribette", full: ["Ribette", "Scalloped Potatoes", "Green Beans", "Dinner Roll", "Cookie Bar"] },
  } as Record<string, { headline: string; full: string[] }>,
};

// November 2026 menu — from CADC "11 November Menu 2026" (closed Nov 11 Veterans Day, Nov 26–27 Thanksgiving)
const NOVEMBER_MENU_DATA: typeof OCTOBER_MENU_DATA = {
  month: "November", year: 2026,
  note: "8 oz milk served daily at all congregate sites · Closed Nov 11 (Veterans Day) and Nov 26–27 (Thanksgiving)",
  meals: {
    "2026-11-02": { headline: "Roasted Ham", full: ["Roasted Ham", "Sweet Potatoes", "Brussel Sprouts", "Cornbread", "Spiced Apples"] },
    "2026-11-03": { headline: "Chicken Salad on Croissant (Curbside Pickup)", full: ["Chicken Salad on Croissant", "Broccoli Soup", "Pickled Beets", "Cookie"] },
    "2026-11-04": { headline: "Fry Bread Stack w/ Taco Meat & Beans", full: ["Fry Bread Stack w/ Taco Meat & Beans", "Fiesta Corn/Chips", "Cherry Fruit Crisp"] },
    "2026-11-05": { headline: "Roast Turkey w/ Gravy", full: ["Roast Turkey w/ Gravy", "Mashed Potatoes", "Peas & Carrots", "Dinner Roll", "Gingerbread"] },
    "2026-11-06": { headline: "Southwest Stew", full: ["Southwest Stew", "Coleslaw", "Cornbread", "Jell-O w/ Fruit"] },
    "2026-11-09": { headline: "Chili Dog on Bun", full: ["Chili Dog on Bun", "Tots & Cheese", "Coleslaw", "Cookies"] },
    "2026-11-10": { headline: "Chicken Casserole", full: ["Chicken Casserole", "Refried Beans", "Stewed Tomatoes", "Bread", "Jell-O w/ Fruit"] },
    "2026-11-12": { headline: "Beans w/ Ham", full: ["Beans w/ Ham", "Spinach", "Oven Browned Potatoes", "Cornbread", "Cobbler"] },
    "2026-11-13": { headline: "Salisbury Steak w/ Gravy", full: ["Salisbury Steak w/ Gravy", "Mashed Potatoes", "Black-Eyed Peas", "Dinner Roll", "Sweet Potato Pie"] },
    "2026-11-16": { headline: "King Ranch Chicken", full: ["King Ranch Chicken", "Tossed Salad", "Mexican Corn", "Taco Chips", "Pudding"] },
    "2026-11-17": { headline: "Fried Fish", full: ["Fried Fish", "Coleslaw", "Potato Wedges", "Hush Puppies", "Cake"] },
    "2026-11-18": { headline: "Baked Chicken", full: ["Baked Chicken", "Sweet Potato", "Spinach", "Dinner Roll", "Jell-O w/ Fruit"] },
    "2026-11-19": { headline: "Chef Salad", full: ["Chef Salad", "Diced Peaches", "Crackers", "Cinnamon Roll"] },
    "2026-11-20": { headline: "Meatloaf", full: ["Meatloaf", "Mashed Potatoes/Gravy", "Cooked Cabbage", "Bread", "Harvest Bar"] },
    "2026-11-23": { headline: "Chicken Pot Pie", full: ["Chicken Pot Pie", "Harvard Beets", "Fruit Salad"] },
    "2026-11-24": { headline: "Cheeseburger on Bun", full: ["Cheeseburger on Bun", "Pea Salad", "Baked Beans", "Frosted Brownie"] },
    "2026-11-25": { headline: "Hobo Beans", full: ["Hobo Beans", "Tomato Spoon Relish", "Spinach", "Cornbread", "Crisp"] },
    "2026-11-30": { headline: "Chicken & Dumplings", full: ["Chicken & Dumplings", "Broccoli", "Carrots", "Dinner Roll", "Cake"] },
  },
};

const DECEMBER_MENU_DATA: typeof OCTOBER_MENU_DATA = {
  month: "December", year: 2026,
  note: "8 oz milk served daily at all congregate sites · Closed Dec 18 (menu meeting), Dec 25 (Christmas Day) and Jan 1 (New Year's Day)",
  meals: {
    "2026-12-01": { headline: "Loaded Baked Potato w/ Ham", full: ["Loaded Baked Potato w/ Ham", "Vegetable Soup", "Fruit", "Dinner Roll", "Pecan Pie"] },
    "2026-12-02": { headline: "Meatballs w/ Spaghetti", full: ["Meatballs w/ Spaghetti", "Corn", "Green Beans", "Garlic Bread", "Jell-O w/ Fruit"] },
    "2026-12-03": { headline: "Creamy Tacos", full: ["Creamy Tacos", "Chips", "Tossed Salad", "Peaches", "Cookie"] },
    "2026-12-04": { headline: "Chicken Fried Steak", full: ["Chicken Fried Steak", "Mashed Potatoes w/ Gravy", "Black-Eyed Peas", "Sliced Bread", "Rosy Applesauce"] },
    "2026-12-07": { headline: "Beef Stew", full: ["Beef Stew", "Pickled Beets", "Crackers", "Pumpkin Cake"] },
    "2026-12-08": { headline: "Chicken Tenders", full: ["Chicken Tenders", "Mashed Potatoes w/ Gravy", "Broccoli/Cauliflower", "Sliced Bread", "Butterscotch Pan Pie"] },
    "2026-12-09": { headline: "Breakfast Casserole", full: ["Breakfast Casserole", "Hash Browns", "Tomato Spoon Relish", "Biscuit w/ Gravy", "Orange Jell-O"] },
    "2026-12-10": { headline: "Beans w/ Ham", full: ["Beans w/ Ham", "Spinach", "Oven Browned Potatoes", "Cornbread", "Apple Crisp"] },
    "2026-12-11": { headline: "BBQ Ribette", full: ["BBQ Ribette", "Scalloped Potatoes", "Italian Green Beans", "Cornbread", "Peanut Butter Bar"] },
    "2026-12-14": { headline: "Chicken Salad on Croissant", full: ["Chicken Salad on Croissant", "Broccoli Soup", "Pickled Beets", "Pumpkin Cookie"] },
    "2026-12-15": { headline: "Roasted Ham", full: ["Roasted Ham", "Sweet Potato", "Brussel Sprouts", "Dinner Roll", "Spiced Apples"] },
    "2026-12-16": { headline: "Fry Bread Taco Stack", full: ["Fry Bread / Taco Meat Stack", "Fiesta Corn", "Fruit Crisp or Pie"] },
    "2026-12-17": { headline: "Roast Turkey w/ Gravy", full: ["Roast Turkey w/ Gravy", "Mashed Potatoes", "Peas & Carrots", "Sliced Bread", "Gingerbread"] },
    "2026-12-21": { headline: "Chili Dog on Bun", full: ["Chili Dog on Bun", "Tots & Cheese", "Baked Beans", "Cookies"] },
    "2026-12-22": { headline: "Chicken Casserole", full: ["Chicken Casserole", "Green Beans", "Stewed Tomatoes", "Sliced Bread", "Jell-O w/ Fruit"] },
    "2026-12-23": { headline: "Pulled Pork w/ Gravy", full: ["Pulled Pork w/ Gravy", "Mashed Potatoes", "Carrots", "Sliced Bread", "Cake"] },
    "2026-12-24": { headline: "Participant's Choice", full: ["Participant's Choice"] },
    "2026-12-28": { headline: "King Ranch Chicken", full: ["King Ranch Chicken", "Tossed Salad", "Corn Relish", "Taco Chips", "Rocky Road Pudding"] },
    "2026-12-29": { headline: "Fried Fish", full: ["Fried Fish", "Coleslaw", "Potato Wedges", "Hush Puppies", "Simply Super Cake"] },
    "2026-12-30": { headline: "Baked Chicken", full: ["Baked Chicken", "Sweet Potato", "Turnip Greens", "Dinner Roll", "Jell-O w/ Fruit"] },
    "2026-12-31": { headline: "Chef Salad w/ Ham", full: ["Chef Salad w/ Ham", "Diced Peaches", "Crackers", "Cinnamon Roll"] },
  } as Record<string, { headline: string; full: string[] }>,
};

// January 2027 menu — from CADC "1-January 2027" (Laura Vardell, Dec 23). Checked day by day against the calendar.
// No meal Jan 1 (New Year's Day; not on the menu). Jan 29 is Cook's Choice.
const JANUARY_MENU_DATA: typeof OCTOBER_MENU_DATA = {
  month: "January", year: 2027,
  note: "8 oz milk served daily at all congregate sites · Closed Jan 1 (New Year's Day) · Jan 29 is Cook's Choice",
  meals: {
    "2027-01-04": { headline: "Chicken Tortilla Soup", full: ["Chicken Tortilla Soup", "Tossed Salad", "Applesauce", "Tortilla Chips", "Cookies"] },
    "2027-01-05": { headline: "Western Sandwich on Bun", full: ["Western Sandwich on Bun", "Hominy Casserole", "Green Beans", "Rocky Road Pudding"] },
    "2027-01-06": { headline: "Spanish Noodles", full: ["Spanish Noodles", "Green Beans", "Carrots", "Dinner Roll", "Jell-O"] },
    "2027-01-07": { headline: "Roasted Ham", full: ["Roasted Ham", "Broccoli Casserole", "Stewed Tomatoes", "Dinner Roll", "Apple Crisp"] },
    "2027-01-08": { headline: "Chicken Fried Steak", full: ["Chicken Fried Steak", "Mashed Potatoes w/ Gravy", "Brussel Sprouts", "Sliced Bread", "Strawberry Cake"] },
    "2027-01-11": { headline: "Chicken Parmesan", full: ["Chicken Parmesan", "Noodles", "Tossed Salad", "California Mix", "Garlic Bread", "Cake"] },
    "2027-01-12": { headline: "Beef Stew", full: ["Beef Stew", "Coleslaw", "Crackers", "Cinnamon Roll"] },
    "2027-01-13": { headline: "Pulled Pork w/ Gravy", full: ["Pulled Pork w/ Gravy", "Mashed Potatoes", "Green Beans", "Sliced Bread", "Spiced Apples"] },
    "2027-01-14": { headline: "Beans w/ Ham", full: ["Beans w/ Ham", "Greens", "Tomato Spoon Relish", "Cornbread", "Peach Crumble"] },
    "2027-01-15": { headline: "Meatloaf", full: ["Meatloaf", "Scalloped Potatoes", "Cooked Cabbage", "Dinner Roll", "Jell-O"] },
    "2027-01-18": { headline: "Cheeseburger on Bun", full: ["Cheeseburger on Bun", "Baked Beans", "Fruit Cup", "Peanut Butter Cookies"] },
    "2027-01-19": { headline: "Chicken Alfredo on Noodles", full: ["Chicken Alfredo on Noodles", "Carrots", "Broccoli", "Garlic Bread", "Jell-O"] },
    "2027-01-20": { headline: "Smoked Sausage", full: ["Smoked Sausage", "Mushroom Potatoes", "Italian Green Beans", "Cornbread", "Spice Cake"] },
    "2027-01-21": { headline: "Fry Bread Taco Meat", full: ["Fry Bread / Taco Meat", "Beans", "Southwest Corn", "Fry Bread", "Lemon Delite"] },
    "2027-01-22": { headline: "Smothered Pork Chops", full: ["Smothered Pork Chops", "Mashed Potatoes w/ Gravy", "English Peas", "Dinner Roll", "Chocolate Pan Pie"] },
    "2027-01-25": { headline: "Goulash", full: ["Goulash", "Tossed Salad", "Corn", "Garlic Bread", "Fruit Salad"] },
    "2027-01-26": { headline: "Sliced Turkey on Hoagie Bun", full: ["Sliced Turkey on Hoagie Bun", "Tomato Soup", "Peaches", "Oatmeal Raisin Cookies"] },
    "2027-01-27": { headline: "Chicken Pot Pie w/ Crust or Biscuit", full: ["Chicken Pot Pie w/ Crust or Biscuit", "Pickled Beets", "Frosted Brownie"] },
    "2027-01-28": { headline: "White Beans", full: ["White Beans", "Oven Browned Potatoes", "Greens", "Cornbread", "Cobbler"] },
    "2027-01-29": { headline: "Cook's Choice", full: ["Cook's Choice"] },
  } as Record<string, { headline: string; full: string[] }>,
};

// Built-in menu follows the calendar: the newest month that has started.
const MENU_DATA = [OCTOBER_MENU_DATA, NOVEMBER_MENU_DATA, DECEMBER_MENU_DATA, JANUARY_MENU_DATA].reduce((cur, m) => {
  const start = new Date(m.year, ["January","February","March","April","May","June","July","August","September","October","November","December"].indexOf(m.month), 1);
  return start <= new Date() ? m : cur;
}, OCTOBER_MENU_DATA);

// ─── Community Market Schedule Data ──────────────────────────────────────────
// To update: change month, year, and stops object only. Keys are YYYY-MM-DD.
// Each day can have multiple stops.

const OCTOBER_MARKET_DATA = {
  month: "October", year: 2026,
  note: "Extended hours this month! Please help us share this schedule at churches, senior centers, and local businesses.",
  transportation: "Need a ride to the market? Call or text 580-374-5518",
  stops: {
    "2026-10-01": [{ time: "11:30 a.m.–2 p.m.", location: "Lawton — Pleasant Valley Community Senior Center, 1130 SW Monroe Ave." }, { time: "2:30–6 p.m.", location: "Lawton — Benjamin O. Davis Highrise, 620 SW E Ave." }],
    "2026-10-02": [{ time: "11:30 a.m.–5:30 p.m.", location: "Corn — Main & Oklahoma" }],
    "2026-10-05": [{ time: "11 a.m.–6 p.m.", location: "Geronimo — 100 Main St. (Senior Citizen Center)" }],
    "2026-10-06": [{ time: "11:30 a.m.–5:30 p.m.", location: "Mt. View — 106 OK-115" }],
    "2026-10-07": [{ time: "11 a.m.–6 p.m.", location: "Cache — City Park, South 8th" }],
    "2026-10-08": [{ time: "12–5 p.m.", location: "Erick — 103 W. 2nd St." }],
    "2026-10-09": [{ time: "11 a.m.–2 p.m.", location: "Eldorado — 700 Block of W. A St." }, { time: "2:30–6 p.m.", location: "Olustee — 100 W. 4th" }],
    "2026-10-12": [{ time: "11 a.m.–6 p.m.", location: "Temple — 122 S. Commercial Ave." }],
    "2026-10-13": [{ time: "11:30 a.m.–5:30 p.m.", location: "Mt. View — 106 OK-115" }],
    "2026-10-14": [{ time: "11:30 a.m.–2 p.m.", location: "Burns Flat — 228 Hwy 44" }, { time: "2:30–5:30 p.m.", location: "Sentinel — 210 East Main" }],
    "2026-10-15": [{ time: "11:30 a.m.–2 p.m.", location: "Lawton — Pleasant Valley Community Senior Center, 1130 SW Monroe Ave." }, { time: "2:30–6 p.m.", location: "Lawton — Benjamin O. Davis Highrise, 620 SW E Ave." }],
    "2026-10-16": [{ time: "11:30 a.m.–5:30 p.m.", location: "Corn — Main & Oklahoma" }],
    "2026-10-19": [{ time: "11 a.m.–6 p.m.", location: "Blair — 100 West Main (across from City Hall)" }],
    "2026-10-20": [{ time: "11:30 a.m.–5:30 p.m.", location: "Mt. View — 106 OK-115" }],
    "2026-10-21": [{ time: "11 a.m.–6 p.m.", location: "Cache — City Park, South 8th" }],
    "2026-10-22": [{ time: "12–5 p.m.", location: "Erick — 103 W. 2nd St." }],
    "2026-10-23": [{ time: "11 a.m.–2 p.m.", location: "Eldorado — 700 Block of W. A St." }, { time: "2:30–6 p.m.", location: "Olustee — 100 W. 4th" }],
    "2026-10-26": [{ time: "11 a.m.–6 p.m.", location: "Temple — 122 S. Commercial Ave." }],
    "2026-10-27": [{ time: "11:30 a.m.–5:30 p.m.", location: "Mt. View — 106 OK-115" }],
    "2026-10-28": [{ time: "11:30 a.m.–2 p.m.", location: "Burns Flat — 228 Hwy 44" }, { time: "2:30–5:30 p.m.", location: "Sentinel — 210 East Main" }],
    "2026-10-29": [{ time: "11:30 a.m.–2 p.m.", location: "Lawton — Valley Community Senior Living, 1130 SW Monroe Ave." }, { time: "2:30–6 p.m.", location: "Lawton — Benjamin O. Davis Highrise, 620 SW E Ave." }],
    "2026-10-30": [{ time: "11:30 a.m.–5:30 p.m.", location: "Corn — Main & Oklahoma" }],
  } as Record<string, { time: string; location: string }[]>,
};

// November 2026 Community Market — from Scott Fraley's "November Community Market Schedule" (no market Nov 11, 26, 27)
const NOVEMBER_MARKET_DATA: typeof OCTOBER_MARKET_DATA = {
  month: "November", year: 2026,
  note: "No market Nov 11 (Veterans Day) or Nov 26–27 (Thanksgiving). Please help us share this schedule at churches, senior centers, and local businesses.",
  transportation: "Need a ride to the market? Call or text 580-374-5518",
  stops: {
    "2026-11-02": [{ time: "11 a.m.–6 p.m.", location: "Temple — 122 S. Commercial Ave." }],
    "2026-11-03": [{ time: "11:30 a.m.–5:30 p.m.", location: "Mt. View — 106 OK-115" }],
    "2026-11-04": [{ time: "11:30 a.m.–5:30 p.m.", location: "Sentinel — 210 East Main" }],
    "2026-11-05": [{ time: "11:30 a.m.–1:30 p.m.", location: "Lawton — Valley Community Senior Living, 1130 SW Monroe Ave." }, { time: "3–6 p.m.", location: "Lawton — Benjamin O. Davis Highrise, 620 SW E Ave." }],
    "2026-11-06": [{ time: "11 a.m.–6 p.m.", location: "Olustee — 100 W. 4th" }],
    "2026-11-09": [{ time: "11 a.m.–6 p.m.", location: "Temple — 122 S. Commercial Ave." }],
    "2026-11-10": [{ time: "11 a.m.–6 p.m.", location: "Geronimo — 100 Main St. (Senior Citizen Center)" }],
    "2026-11-12": [{ time: "11:30 a.m.–5:30 p.m.", location: "Corn — Main & Oklahoma" }],
    "2026-11-13": [{ time: "11 a.m.–6 p.m.", location: "Duke" }],
    "2026-11-16": [{ time: "11 a.m.–6 p.m.", location: "Temple — 122 S. Commercial Ave." }],
    "2026-11-17": [{ time: "11:30 a.m.–5:30 p.m.", location: "Mt. View — 106 OK-115" }],
    "2026-11-18": [{ time: "11:30 a.m.–5:30 p.m.", location: "Corn — Main & Oklahoma" }],
    "2026-11-19": [{ time: "11:30 a.m.–1:30 p.m.", location: "Lawton — Benjamin O. Davis Highrise, 620 SW E Ave." }, { time: "2:30–6 p.m.", location: "Indiahoma — 900 Show Place Blvd. (east of the Town Hall office)" }],
    "2026-11-20": [{ time: "11 a.m.–6 p.m.", location: "Olustee — 100 W. 4th" }],
    "2026-11-23": [{ time: "11 a.m.–6 p.m.", location: "Temple — 122 S. Commercial Ave." }],
    "2026-11-24": [{ time: "11 a.m.–6 p.m.", location: "Geronimo — 100 Main St. (Senior Citizen Center)" }],
    "2026-11-25": [{ time: "11:30 a.m.–5:30 p.m.", location: "Sentinel — 210 East Main" }],
    "2026-11-30": [{ time: "11 a.m.–6 p.m.", location: "Temple — 122 S. Commercial Ave." }],
  } as Record<string, { time: string; location: string }[]>,
};

const DECEMBER_MARKET_DATA: typeof OCTOBER_MARKET_DATA = {
  month: "December", year: 2026,
  note: "Extended hours throughout December! No market Dec 24–25 (holiday). Open to the public — EBT/SNAP, cash, credit and debit cards accepted. Please help us share this schedule at churches, senior centers, and local businesses.",
  transportation: "Need a ride to the market? Call or text 580-374-5518",
  stops: {
    "2026-12-01": [{ time: "11:30 a.m.–5:30 p.m.", location: "Corn — Main & Oklahoma" }],
    "2026-12-02": [{ time: "11 a.m.–2 p.m.", location: "Geronimo — 100 Main St. (Senior Citizen Center)" }, { time: "3–6 p.m.", location: "Lawton — Benjamin O. Davis Highrise, 620 SW E Ave." }],
    "2026-12-03": [{ time: "11 a.m.–6 p.m.", location: "Indiahoma — 900 Showplace Blvd." }],
    "2026-12-04": [{ time: "11 a.m.–6 p.m.", location: "Duke — 113 2nd St." }],
    "2026-12-07": [{ time: "9 a.m.–4 p.m.", location: "Temple — 122 S. Commercial Ave." }],
    "2026-12-08": [{ time: "11:30 a.m.–5:30 p.m.", location: "Sentinel — 210 East Main" }],
    "2026-12-09": [{ time: "11:30 a.m.–5:30 p.m.", location: "Mt. View — 106 OK-115" }],
    "2026-12-10": [{ time: "11 a.m.–6 p.m.", location: "Indiahoma — 900 Showplace Blvd." }],
    "2026-12-11": [{ time: "11 a.m.–6 p.m.", location: "Olustee — 105 W. 4th" }],
    "2026-12-14": [{ time: "11 a.m.–6 p.m.", location: "Temple — 122 S. Commercial Ave." }],
    "2026-12-15": [{ time: "11:30 a.m.–5:30 p.m.", location: "Corn — Main & Oklahoma" }],
    "2026-12-16": [{ time: "11 a.m.–6 p.m.", location: "Geronimo — 100 Main St. (Senior Citizen Center)" }],
    "2026-12-17": [{ time: "11 a.m.–6 p.m.", location: "Indiahoma — 900 Showplace Blvd." }],
    "2026-12-18": [{ time: "11 a.m.–6 p.m.", location: "Duke — 113 2nd St." }],
    "2026-12-21": [{ time: "11 a.m.–6 p.m.", location: "Temple — 122 S. Commercial Ave." }],
    "2026-12-22": [{ time: "11:30 a.m.–5:30 p.m.", location: "Sentinel — 210 East Main" }],
    "2026-12-23": [{ time: "11 a.m.–6 p.m.", location: "Olustee — 105 W. 4th" }],
    "2026-12-28": [{ time: "11 a.m.–6 p.m.", location: "Temple — 122 S. Commercial Ave." }],
    "2026-12-29": [{ time: "11:30 a.m.–5:30 p.m.", location: "Corn — Main & Oklahoma" }],
    "2026-12-30": [{ time: "11:30 a.m.–5:30 p.m.", location: "Mt. View — 106 OK-115" }],
    "2026-12-31": [{ time: "9 a.m.–4 p.m. (New Year's Eve hours)", location: "Indiahoma — 900 Showplace Blvd." }],
  } as Record<string, { time: string; location: string }[]>,
};

// January 2027 Community Market — from Scott Fraley's "Community Market Schedule- January 2027" (Dec 16)
// and the attached "January Community Market.pdf". No market Jan 1 (holiday). Checked stop by stop against the flyer.
const JANUARY_MARKET_DATA: typeof OCTOBER_MARKET_DATA = {
  month: "January", year: 2027,
  note: "Extended hours throughout January! No market Jan 1 (New Year's Day holiday). Open to the public — EBT/SNAP, cash, credit and debit cards accepted. Please help us share this schedule at churches, senior centers, and local businesses.",
  transportation: "Need a ride to the market? Call or text 580-374-5518",
  stops: {
    "2027-01-04": [{ time: "11 a.m.–6 p.m.", location: "Temple — 122 S. Commercial Ave. (across from CADC)" }],
    "2027-01-05": [{ time: "11:30 a.m.–5:30 p.m.", location: "Sentinel — 210 East Main" }],
    "2027-01-06": [{ time: "11 a.m.–6 p.m.", location: "Geronimo — 100 Main St. (Senior Citizen Center)" }],
    "2027-01-07": [{ time: "11 a.m.–6 p.m.", location: "Indiahoma — 900 Showplace Blvd. (City Hall parking lot)" }],
    "2027-01-08": [{ time: "11:30 a.m.–5:30 p.m.", location: "Ft. Cobb — 124 Main" }],
    "2027-01-11": [{ time: "11 a.m.–6 p.m.", location: "Temple — 122 S. Commercial Ave. (across from CADC)" }],
    "2027-01-12": [{ time: "11:30 a.m.–5:30 p.m.", location: "Corn — Main & Oklahoma" }],
    "2027-01-13": [{ time: "11 a.m.–6 p.m.", location: "Eldorado — City Hall, 500 OK-6" }],
    "2027-01-14": [{ time: "11:30 a.m.–5:30 p.m.", location: "Mt. View — 106 OK-115" }],
    "2027-01-15": [{ time: "11 a.m.–6 p.m.", location: "Duke — 113 2nd St. (Community Hall parking lot)" }],
    "2027-01-18": [{ time: "11 a.m.–6 p.m.", location: "Temple — 122 S. Commercial Ave. (across from CADC)" }],
    "2027-01-19": [{ time: "11:30 a.m.–5:30 p.m.", location: "Sentinel — 210 East Main" }],
    "2027-01-20": [{ time: "11 a.m.–6 p.m.", location: "Olustee — 105 W. 4th (City Hall parking lot)" }],
    "2027-01-21": [{ time: "11 a.m.–6 p.m.", location: "Indiahoma — 900 Showplace Blvd. (City Hall parking lot)" }],
    "2027-01-22": [{ time: "11:30 a.m.–5:30 p.m.", location: "Ft. Cobb — 124 Main" }],
    "2027-01-25": [{ time: "11 a.m.–6 p.m.", location: "Temple — 122 S. Commercial Ave. (across from CADC)" }],
    "2027-01-26": [{ time: "11:30 a.m.–5:30 p.m.", location: "Corn — Main & Oklahoma" }],
    "2027-01-28": [{ time: "11:30 a.m.–5:30 p.m.", location: "Mt. View — 106 OK-115" }],
    "2027-01-29": [{ time: "11 a.m.–6 p.m.", location: "Duke — 113 2nd St. (Community Hall parking lot)" }],
  } as Record<string, { time: string; location: string }[]>,
};

// Built-in Market schedule follows the calendar: the newest month that has started.
const MARKET_SCHEDULE_DATA = [OCTOBER_MARKET_DATA, NOVEMBER_MARKET_DATA, DECEMBER_MARKET_DATA, JANUARY_MARKET_DATA].reduce((cur, m) => {
  const start = new Date(m.year, ["January","February","March","April","May","June","July","August","September","October","November","December"].indexOf(m.month), 1);
  return start <= new Date() ? m : cur;
}, OCTOBER_MARKET_DATA);

// Pick the newer of the admin-saved schedule and the built-in one, so a stale saved
// month never hides a newer built-in schedule (and a newer admin upload still wins).
const MONTHS_ORDER = ["January","February","March","April","May","June","July","August","September","October","November","December"];
function newerSchedule<T extends { month: string; year: number }>(saved: T | undefined | null, builtIn: T): T {
  if (!saved) return builtIn;
  const rank = (x: { month: string; year: number }) => x.year * 12 + MONTHS_ORDER.indexOf(x.month);
  return rank(saved) >= rank(builtIn) ? saved : builtIn;
}

function generateMealICS(data: typeof MENU_DATA = MENU_DATA): string {
  const { month, year, meals } = data;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CADC//Senior Nutrition Menu//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:CADC Senior Meals — ${month} ${year}`,
    "X-WR-CALDESC:CADC Senior Nutrition congregate meal menu",
  ];
  Object.entries(meals).forEach(([date, meal]) => {
    const d = date.replace(/-/g, "");
    lines.push(
      "BEGIN:VEVENT",
      `DTSTART;VALUE=DATE:${d}`,
      `DTEND;VALUE=DATE:${d}`,
      `SUMMARY:🍽️ CADC Meal: ${meal.headline}`,
      `DESCRIPTION:${meal.full.join("\\n")}\\n\\nCADC Senior Nutrition | 580-335-5588 | cadcok.org`,
      `LOCATION:CADC Senior Meal Sites — Frederick\\, Ringling\\, Cache\\, Temple\\, Walters\\, Ryan`,
      "END:VEVENT"
    );
  });
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

function generateMarketICS(data: typeof MARKET_SCHEDULE_DATA = MARKET_SCHEDULE_DATA): string {
  const { month, year, stops } = data;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CADC//Community Market Schedule//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:CADC Community Market — ${month} ${year}`,
    "X-WR-CALDESC:CADC Community Market stop schedule",
  ];
  Object.entries(stops).forEach(([date, dayStops]) => {
    const d = date.replace(/-/g, "");
    dayStops.forEach(stop => {
      const [start, end] = stop.time.split("–");
      const toTime = (t: string, base: string) => {
        const clean = t?.trim() || base.trim();
        const [h, m] = clean.replace(/[ap]m/i,"").split(":").map(Number);
        const isPM = clean.toLowerCase().includes("p") || (h !== 12 && h < 8);
        return `${String(isPM ? (h === 12 ? 12 : h + 12) : (h === 12 ? 0 : h)).padStart(2,"0")}${String(m||0).padStart(2,"0")}00`;
      };
      lines.push(
        "BEGIN:VEVENT",
        `DTSTART:${d}T${toTime(start, "09")}`,
        `DTEND:${d}T${toTime(end||start, "11")}`,
        `SUMMARY:🛒 CADC Market: ${stop.location}`,
        `DESCRIPTION:CADC Community Market stop\\nTime: ${stop.time}\\nLocation: ${stop.location}\\n\\nNeed a ride? Call/text 580-374-5518\\ncadcok.org`,
        `LOCATION:${stop.location}\\, Southwest Oklahoma`,
        "END:VEVENT"
      );
    });
  });
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

function downloadICS(content: string, filename: string) {
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

// ─── Market Schedule Component ────────────────────────────────────────────────

// Renders modals on document.body so position:fixed is relative to the viewport,
// not a transformed/animated ancestor (which made popups open off-screen on phones).
function ModalPortal({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);
  if (!mounted) return null;
  return createPortal(children, document.body);
}

function MarketSchedule({ dark }: { dark: boolean }) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const cms = useCms();
  const { month, year, note, stops } = newerSchedule(cms.marketSchedule, MARKET_SCHEDULE_DATA);

  const firstDay = new Date(year, new Date(`${month} 1, ${year}`).getMonth(), 1);
  const lastDay = new Date(year, firstDay.getMonth() + 1, 0);
  const startOffset = firstDay.getDay();
  const totalDays = lastDay.getDate();

  const cells: (number | null)[] = [
    ...Array(startOffset).fill(null),
    ...Array.from({ length: totalDays }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const weeks: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  const monthNum = String(firstDay.getMonth() + 1).padStart(2, "0");
  function dateKey(day: number) {
    return `${year}-${monthNum}-${String(day).padStart(2, "0")}`;
  }

  const isWeekend = (dow: number) => dow === 0 || dow === 6;

  const c = {
    headerBg: T.blue,
    cellHasMeal: dark ? "rgba(1,1,255,0.15)" : "#EEF0FF",
    cellHasMealBorder: T.blue,
    dayNumMeal: dark ? "white" : "#111827",
    headline: dark ? "rgba(255,255,255,0.85)" : "#111827",
    weekend: dark ? "rgba(255,255,255,0.02)" : "#fafafa",
    weekendText: dark ? "rgba(255,255,255,0.15)" : "#d1d5db",
    cellBg: dark ? "rgba(255,255,255,0.04)" : "#ffffff",
    cellBorder: dark ? "rgba(255,255,255,0.08)" : "#e5e7eb",
    border: dark ? "rgba(1,1,255,0.2)" : "#C7C7FF",
    bg: dark ? "rgba(1,1,255,0.08)" : "#F0F0FF",
    dayLabel: dark ? "rgba(255,255,255,0.75)" : "#374151",
    dayNum: dark ? "rgba(255,255,255,0.5)" : "#4B5563",
    note: dark ? "rgba(255,255,255,0.35)" : "#4B5563",
    modalBg: dark ? "#00001A" : "#ffffff",
    modalBorder: T.blue,
    modalTitle: dark ? "white" : "#111827",
    modalItem: dark ? "rgba(255,255,255,0.75)" : "#374151",
    overlay: "rgba(0,0,0,0.72)",
  };

  const selectedStops = selectedDate ? stops[selectedDate] : null;
  const selectedDayNum = selectedDate ? parseInt(selectedDate.split("-")[2]) : null;

  return (
    <div style={{ position: "relative" }}>
      <div style={{ background: c.headerBg, borderRadius: "10px 10px 0 0", padding: "10px 14px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ color: "white", fontWeight: 800, fontSize: 13, letterSpacing: "0.05em" }}>{month} {year}</span>
        <span style={{ color: "rgba(255,255,255,0.85)", fontSize: 13, fontWeight: 600 }}>Tap a day to see stops</span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", background: c.bg, borderLeft: `1px solid ${c.border}`, borderRight: `1px solid ${c.border}` }}>
        {["Su","Mo","Tu","We","Th","Fr","Sa"].map(d => (
          <div key={d} style={{ textAlign: "center", padding: "8px 2px", fontSize: 13, fontWeight: 700, color: c.dayLabel, textTransform: "uppercase", letterSpacing: "0.04em" }}>{d}</div>
        ))}
      </div>

      <div style={{ border: `1px solid ${c.border}`, borderTop: "none", borderRadius: "0 0 10px 10px", overflow: "hidden" }}>
        {weeks.map((week, wi) => (
          <div key={wi} style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", borderTop: wi === 0 ? "none" : `1px solid ${c.cellBorder}` }}>
            {week.map((day, di) => {
              const weekend = isWeekend(di);
              const key = day ? dateKey(day) : null;
              const hasStop = key ? !!stops[key] : false;
              const dayStops = key ? stops[key] : null;

              return (
                <div
                  key={di}
                  onClick={() => hasStop && key && setSelectedDate(key)}
                  style={{
                    minHeight: 70,
                    background: !day ? "transparent" : weekend ? c.weekend : hasStop ? c.cellHasMeal : c.cellBg,
                    borderLeft: di > 0 ? `1px solid ${c.cellBorder}` : "none",
                    borderTop: hasStop ? `2px solid ${c.cellHasMealBorder}` : "2px solid transparent",
                    cursor: hasStop ? "pointer" : "default",
                    padding: "5px 5px 4px",
                    display: "flex", flexDirection: "column", gap: 2,
                  }}
                >
                  {day && (
                    <>
                      <span style={{ fontSize: 14, fontWeight: 800, color: hasStop ? c.dayNumMeal : weekend ? c.weekendText : c.dayNum, lineHeight: 1 }}>{day}</span>
                      {dayStops && (
                        <span style={{ fontSize: 13, fontWeight: 700, color: c.headline, lineHeight: 1.3 }}>
                          {dayStops.map(s => s.location.split("—")[0].trim()).join(", ")}
                        </span>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>


      {selectedDate && selectedStops && selectedDayNum && (
        <ModalPortal>
        <div
          onClick={() => setSelectedDate(null)}
          style={{ position: "fixed", inset: 0, zIndex: 1000, background: c.overlay, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{ background: c.modalBg, border: `2px solid ${c.modalBorder}`, borderRadius: 16, padding: 24, maxWidth: 320, width: "100%", boxShadow: "0 24px 64px rgba(0,0,0,0.5)" }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <div>
                <p style={{ color: T.blue, fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", margin: "0 0 4px" }}>
                  {month} {selectedDayNum}, {year}
                </p>
                <h4 style={{ color: c.modalTitle, fontWeight: 800, fontSize: 16, margin: 0 }}>Market Stops Today</h4>
              </div>
              <button onClick={() => setSelectedDate(null)} style={{ background: "none", border: "none", cursor: "pointer", color: c.note, fontSize: 20, lineHeight: 1, padding: 4 }} aria-label="Close">×</button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {selectedStops.map((stop, i) => (
                <div key={i} style={{ padding: "10px 14px", background: dark ? "rgba(1,1,255,0.12)" : "#EEF0FF", borderRadius: 10, borderLeft: `3px solid ${T.blue}` }}>
                  <p style={{ color: T.blue, fontSize: 13, fontWeight: 700, margin: "0 0 4px", textTransform: "uppercase", letterSpacing: "0.08em" }}>{stop.time}</p>
                  <p style={{ color: c.modalTitle, fontWeight: 700, fontSize: 14, margin: 0 }}>{stop.location}</p>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 14, padding: "10px 14px", background: dark ? "rgba(255,255,255,0.05)" : "#f9fafb", borderRadius: 10 }}>
              <p style={{ color: c.note, fontSize: 13, margin: "0 0 4px" }}>Need a ride?</p>
              <a href="tel:+15803745518" style={{ color: "#0101FF", fontWeight: 700, fontSize: 13, textDecoration: "none" }}>580-374-5518</a>
            </div>
            <p style={{ color: c.note, fontSize: 13, fontStyle: "italic", margin: "10px 0 0", textAlign: "center" }}>Tap outside to close</p>
          </div>
        </div>
        </ModalPortal>
      )}
    </div>
  );
}

function MarketSchedulePanel() {
  const cms = useCms(); const md = newerSchedule(cms.marketSchedule, MARKET_SCHEDULE_DATA);
  return (
    <div className="cadc-light-content">
      {md.note && (
        <div style={{ background: "#FFF8E6", border: "2px solid #D97706", borderRadius: 12, padding: "14px 16px", marginBottom: 14 }}>
          <p style={{ fontWeight: 800, fontSize: 17, color: "#92400E", margin: "0 0 4px" }}>🕐 {md.month} {md.year} Schedule</p>
          <p style={{ fontSize: 16, color: "#1F2937", margin: 0, lineHeight: 1.5 }}>
            <EditableText id="marketSchedule.note" section="marketSchedule" label="Market Schedule Note" fallback={md.note}>{md.note}</EditableText>
          </p>
        </div>
      )}
      <p style={{ fontSize: 16, lineHeight: 1.6, marginBottom: 12, color: "#1F2937" }}>
        Tap any market day to see stop locations and times, or see the full list below.
      </p>
      <MarketSchedule dark={false} />
      <button
        onClick={() => downloadICS(generateMarketICS(md), `cadc-community-market-${md.month.toLowerCase()}-${md.year}.ics`)}
        aria-label={`Download ${md.month} ${md.year} market schedule as ICS file`}
        style={{ display: "inline-flex", alignItems: "center", gap: 8, marginTop: 12, marginBottom: 4, background: "#E4E4FF", border: "1px solid rgba(1,1,255,0.25)", borderRadius: 8, padding: "10px 16px", fontSize: 12, fontWeight: 700, color: "#0101FF", cursor: "pointer", letterSpacing: "0.04em" }}
      >
        📅 Save Schedule to Calendar (.ics)
      </button>
      <p style={{ fontSize: 13, color: "#4B5563", margin: "0 0 12px", fontStyle: "italic" }}>Works with Apple Calendar, Google Calendar, and Outlook</p>
      <div style={{ marginTop: 4, padding: "10px 14px", background: "#EEF0FF", borderRadius: 10 }}>
        <p style={{ fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.blue, margin: "0 0 6px" }}>Need a ride to the market?</p>
        <p style={{ fontSize: 16, color: "#1F2937", margin: "0 0 6px", lineHeight: 1.5 }}>Our support vehicle can bring you to the market if you don't have a reliable ride.</p>
        <a href="tel:+15803745518" style={{ color: "#0101FF", fontWeight: 800, fontSize: 18, textDecoration: "none" }} aria-label="Call or text for a ride at 580-374-5518">📞 Call or text 580-374-5518</a>
      </div>

      {/* Full stop list — easy to read and print */}
      <div style={{ marginTop: 18 }}>
        <p style={{ fontSize: 14, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.1em", color: T.maroon, margin: "0 0 10px" }}>All {md.month} Stops</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {Object.keys(md.stops).sort().map(date => {
            const d = new Date(date + "T12:00:00");
            return (
              <div key={date} style={{ background: "white", border: "1.5px solid #E4E4FF", borderRadius: 12, padding: "12px 14px" }}>
                <p style={{ fontWeight: 800, fontSize: 17, color: T.blue, margin: "0 0 6px" }}>
                  {d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
                </p>
                {md.stops[date].map((st, i) => {
                  const [town, place] = st.location.split(" — ");
                  return (
                    <div key={i} style={{ marginTop: i ? 8 : 0 }}>
                      <p style={{ fontWeight: 800, fontSize: 16, color: "#111827", margin: 0 }}>{town} <span style={{ fontWeight: 700, color: "#0101FF" }}>· {st.time}</span></p>
                      {place && (
                        <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place + ", " + town + ", OK")}`} target="_blank" rel="noopener noreferrer" style={{ fontSize: 15, color: "#374151" }}>{place}</a>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
        <p style={{ fontSize: 15, color: "#1F2937", marginTop: 14 }}>
          Follow us on <a href="https://www.facebook.com/WeAreCADC/" target="_blank" rel="noopener noreferrer" style={{ color: "#0101FF", fontWeight: 700 }}>Facebook</a> for schedule updates. Questions? Call Scott Fraley, Community Market Director, at <a href="tel:+15803745518" style={{ color: "#0101FF", fontWeight: 700 }}>580-374-5518</a>.
        </p>
      </div>
    </div>
  );
}



// ─── Meal Calendar Component ──────────────────────────────────────────────────

function MealCalendar({ dark }: { dark: boolean }) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const cms = useCms();
  const { month, year, note, meals } = newerSchedule(cms.seniorMenu, MENU_DATA);

  // Build calendar grid — full weeks containing the month
  const firstDay = new Date(year, new Date(`${month} 1, ${year}`).getMonth(), 1);
  const lastDay = new Date(year, firstDay.getMonth() + 1, 0);
  const startOffset = firstDay.getDay(); // 0=Sun
  const totalDays = lastDay.getDate();

  const cells: (number | null)[] = [
    ...Array(startOffset).fill(null),
    ...Array.from({ length: totalDays }, (_, i) => i + 1),
  ];
  // Pad to complete last row
  while (cells.length % 7 !== 0) cells.push(null);

  const weeks: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  const monthNum = String(firstDay.getMonth() + 1).padStart(2, "0");

  function dateKey(day: number) {
    return `${year}-${monthNum}-${String(day).padStart(2, "0")}`;
  }

  const isWeekend = (dayOfWeek: number) => dayOfWeek === 0 || dayOfWeek === 6;

  // Styles derived from dark/light context
  const c = {
    bg: dark ? "rgba(1,1,255,0.08)" : "#f4f4ff",
    border: dark ? "rgba(1,1,255,0.2)" : "#d4d4f0",
    headerBg: dark ? "rgba(1,1,255,0.25)" : "#0101FF",
    headerText: "white",
    dayLabel: dark ? "rgba(255,255,255,0.75)" : "#374151",
    cellBg: dark ? "rgba(255,255,255,0.04)" : "#ffffff",
    cellBorder: dark ? "rgba(1,1,255,0.12)" : "#e5e7eb",
    cellHasMeal: dark ? "rgba(1,1,255,0.18)" : "#eeeeff",
    cellHasMealBorder: dark ? "rgba(1,1,255,0.4)" : "#0101FF",
    dayNum: dark ? "rgba(255,255,255,0.5)" : "#4B5563",
    dayNumMeal: dark ? "white" : "#111827",
    headline: dark ? "rgba(255,255,255,0.85)" : "#111827",
    weekend: dark ? "rgba(255,255,255,0.02)" : "#fafafa",
    weekendText: dark ? "rgba(255,255,255,0.15)" : "#d1d5db",
    modalBg: dark ? "#0a0a2e" : "#ffffff",
    modalBorder: dark ? "rgba(1,1,255,0.4)" : "#0101FF",
    modalTitle: dark ? "white" : "#111827",
    modalItem: dark ? "rgba(255,255,255,0.7)" : "#374151",
    overlay: "rgba(0,0,10,0.72)",
    note: dark ? "rgba(255,255,255,0.35)" : "#4B5563",
  };

  const selectedMeal = selectedDate ? meals[selectedDate] : null;
  const selectedDayNum = selectedDate ? parseInt(selectedDate.split("-")[2]) : null;

  return (
    <div style={{ position: "relative" }}>
      <style>{`.meal-list{display:none}@media (max-width:700px){.meal-grid{display:none}.meal-list{display:block}}`}</style>

      {/* Phone layout — readable week-by-week list */}
      <div className="meal-list">
        <div style={{ background: c.headerBg, borderRadius: 10, padding: "12px 14px", display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <span style={{ color: c.headerText, fontWeight: 800, fontSize: 16 }}>{month} {year}</span>
          <span style={{ color: "rgba(255,255,255,0.85)", fontSize: 13, fontWeight: 600 }}>Mon–Fri · tap for full menu</span>
        </div>
        {weeks.map((week, wi) => {
          const days = week.map((d, di) => ({ d, di })).filter(x => x.d && meals[dateKey(x.d)]);
          if (days.length === 0) return null;
          return (
            <div key={wi} style={{ border: `1px solid ${c.border}`, borderRadius: 12, overflow: "hidden", marginBottom: 10, background: c.cellBg }}>
              {days.map(({ d, di }, i) => {
                const key = dateKey(d as number);
                const meal = meals[key];
                return (
                  <button key={key} onClick={() => setSelectedDate(key)} style={{
                    display: "flex", alignItems: "center", gap: 12, width: "100%", textAlign: "left",
                    padding: "12px 14px", background: "none", border: "none", cursor: "pointer",
                    borderTop: i === 0 ? "none" : `1px solid ${c.cellBorder}`,
                  }}>
                    <span style={{ flexShrink: 0, width: 48, textAlign: "center", background: c.cellHasMeal, borderRadius: 8, padding: "5px 0" }}>
                      <span style={{ display: "block", fontSize: 11, fontWeight: 800, color: T.blue, letterSpacing: "0.06em" }}>{["SUN","MON","TUE","WED","THU","FRI","SAT"][di]}</span>
                      <span style={{ display: "block", fontSize: 18, fontWeight: 800, color: c.dayNumMeal, lineHeight: 1.1 }}>{d}</span>
                    </span>
                    <span style={{ flex: 1, fontSize: 16, fontWeight: 700, color: c.headline, lineHeight: 1.35 }}>{meal.headline}</span>
                    <span aria-hidden="true" style={{ color: T.blue, fontSize: 18, fontWeight: 700 }}>›</span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>

      <div className="meal-grid">
      {/* Calendar header */}
      <div style={{ background: c.headerBg, borderRadius: "10px 10px 0 0", padding: "10px 14px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ color: c.headerText, fontWeight: 800, fontSize: 13, letterSpacing: "0.05em" }}>
          {month} {year}
        </span>
        <span style={{ color: "rgba(255,255,255,0.6)", fontSize: 13, fontWeight: 600 }}>Mon–Fri service</span>
      </div>

      {/* Day labels */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", background: c.bg, borderLeft: `1px solid ${c.border}`, borderRight: `1px solid ${c.border}` }}>
        {["Su","Mo","Tu","We","Th","Fr","Sa"].map(d => (
          <div key={d} style={{ textAlign: "center", padding: "8px 2px", fontSize: 12, fontWeight: 700, color: c.dayLabel, textTransform: "uppercase", letterSpacing: "0.04em" }}>{d}</div>
        ))}
      </div>

      {/* Calendar grid */}
      <div style={{ border: `1px solid ${c.border}`, borderTop: "none", borderRadius: "0 0 10px 10px", overflow: "hidden" }}>
        {weeks.map((week, wi) => (
          <div key={wi} style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", borderTop: wi === 0 ? "none" : `1px solid ${c.cellBorder}` }}>
            {week.map((day, di) => {
              const weekend = isWeekend(di);
              const key = day ? dateKey(day) : null;
              const hasMeal = key ? !!meals[key] : false;
              const meal = key ? meals[key] : null;

              return (
                <div
                  key={di}
                  onClick={() => hasMeal && key && setSelectedDate(key)}
                  style={{
                    minHeight: 66,
                    background: !day ? "transparent" : weekend ? c.weekend : hasMeal ? c.cellHasMeal : c.cellBg,
                    borderLeft: di > 0 ? `1px solid ${c.cellBorder}` : "none",
                    borderTop: hasMeal ? `2px solid ${c.cellHasMealBorder}` : "2px solid transparent",
                    cursor: hasMeal ? "pointer" : "default",
                    padding: "5px 5px 4px",
                    display: "flex", flexDirection: "column", gap: 2,
                    transition: "background 0.15s ease",
                  }}
                >
                  {day && (
                    <>
                      <span style={{ fontSize: 12, fontWeight: 800, color: hasMeal ? c.dayNumMeal : weekend ? c.weekendText : c.dayNum, lineHeight: 1 }}>{day}</span>
                      {meal && (
                        <span style={{ fontSize: 13, fontWeight: 600, color: c.headline, lineHeight: 1.3, overflowWrap: "normal", wordBreak: "normal", hyphens: "auto" }}>{meal.headline}</span>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      </div>

      {/* Note */}
      <p style={{ fontSize: 13, color: c.note, margin: "8px 0 0", fontStyle: "italic" }}>
        <EditableText id="seniorMenu.note" section="seniorMenu" label="Senior Menu Note" fallback={note}>{note}</EditableText>
      </p>

      {/* Day detail modal */}
      {selectedDate && selectedMeal && selectedDayNum && (
        <ModalPortal>
        <div
          onClick={() => setSelectedDate(null)}
          style={{
            position: "fixed", inset: 0, zIndex: 1000,
            background: c.overlay,
            display: "flex", alignItems: "center", justifyContent: "center",
            padding: 24,
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: c.modalBg,
              border: `2px solid ${c.modalBorder}`,
              borderRadius: 16,
              padding: 24,
              maxWidth: 320,
              width: "100%",
              boxShadow: "0 24px 64px rgba(0,0,0,0.5)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <div>
                <p style={{ color: dark ? "rgba(1,1,255,0.9)" : "#0101FF", fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", margin: "0 0 4px" }}>
                  {month} {selectedDayNum}, {year}
                </p>
                <h4 style={{ color: c.modalTitle, fontWeight: 800, fontSize: 17, margin: 0, fontFamily: "'Space Grotesk', sans-serif" }}>
                  {selectedMeal.headline}
                </h4>
              </div>
              <button
                onClick={() => setSelectedDate(null)}
                style={{ background: "none", border: "none", cursor: "pointer", color: c.note, fontSize: 20, lineHeight: 1, padding: 4 }}
                aria-label="Close"
              >×</button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {selectedMeal.full.map((item, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", background: dark ? "rgba(1,1,255,0.12)" : "#f0f0ff", borderRadius: 8 }}>
                  <span style={{ fontSize: 11 }}>{i === 0 ? "🍽️" : "·"}</span>
                  <span style={{ color: c.modalItem, fontSize: 13, fontWeight: i === 0 ? 700 : 400 }}>{item}</span>
                </div>
              ))}
            </div>
            <p style={{ color: c.note, fontSize: 13, fontStyle: "italic", margin: "12px 0 0", textAlign: "center" }}>Tap outside to close</p>
          </div>
        </div>
        </ModalPortal>
      )}
    </div>
  );
}

// MealCalendarPanel detects desktop (dark) vs mobile (light) context
// Senior Nutrition congregate sites — per Laura Vardell (Project Director), Aug 25 2026
const SENIOR_CENTERS = [
  {name:"Frederick",county:"Tillman County",addr:"100 E Grand, Frederick, OK 73542",phone:"580-335-7026",href:"tel:+15803357026"},
  {name:"Ringling",county:"Jefferson County",addr:"200 D St., Ringling, OK 73456",phone:"580-662-2362",href:"tel:+15806622362"},
  {name:"Cache",county:"Comanche County",addr:"416 West C Ave., Cache, OK 73527",phone:"580-429-3427",href:"tel:+15804293427"},
  {name:"Temple",county:"Cotton County",addr:"201 S Commercial, Temple, OK 73568",phone:"580-342-6944",href:"tel:+15803426944"},
  {name:"Walters",county:"Cotton County",addr:"500 E California, Walters, OK 73572",phone:"580-875-9044",href:"tel:+15808759044"},
  {name:"Ryan",county:"Jefferson County",addr:"400 Taylor St. Apt #8, Ryan, OK 73565",phone:"580-757-2412",href:"tel:+15807572412"},
];

function MealCalendarPanel() {
  const cms = useCms(); const mn = newerSchedule(cms.seniorMenu, MENU_DATA);
  return (
    <div className="cadc-light-content">
      <p style={{ fontSize: 13, lineHeight: 1.6, marginBottom: 12, color: "#374151" }}>
        Tap any day to see the full meal. Menu rotates monthly — check back for updates.
      </p>
      <MealCalendar dark={false} />
      <button
        onClick={() => downloadICS(generateMealICS(mn), `cadc-senior-meals-${mn.month.toLowerCase()}-${mn.year}.ics`)}
        aria-label={`Download ${mn.month} ${mn.year} senior meal calendar as ICS file`}
        style={{ display: "inline-flex", alignItems: "center", gap: 8, marginTop: 12, marginBottom: 4, background: "#E4E4FF", border: "1px solid rgba(1,1,255,0.25)", borderRadius: 8, padding: "10px 16px", fontSize: 12, fontWeight: 700, color: "#0101FF", cursor: "pointer", letterSpacing: "0.04em" }}
      >
        📅 Save to Calendar (.ics)
      </button>
      <p style={{ fontSize: 13, color: "#4B5563", margin: "0 0 12px", fontStyle: "italic" }}>Works with Apple Calendar, Google Calendar, and Outlook</p>
      <div style={{ margin: "6px 0 12px" }}>
        <p className="cadc-label" style={{ marginBottom: 8 }}>Where meals are served</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: 8 }}>
          {SENIOR_CENTERS.map(c => (
            <div key={c.name} style={{ background: "white", border: "1px solid #d8dcf2", borderRadius: 10, padding: "10px 12px" }}>
              <p style={{ fontSize: 15, fontWeight: 800, color: "#0101FF", margin: "0 0 2px" }}>{c.name}</p>
              <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.addr)}`} target="_blank" rel="noopener noreferrer" style={{ display: "block", fontSize: 14, color: "#1f2937", margin: "0 0 4px" }}>📍 {c.addr}</a>
              <a href={c.href} style={{ fontSize: 14, fontWeight: 700, color: "#0101FF", textDecoration: "none" }}>📞 {c.phone}</a>
            </div>
          ))}
        </div>
      </div>
      <div style={{ marginTop: 4, padding: "10px 14px", background: "#f0f0ff", borderRadius: 10 }}>
        <p style={{ fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "#CC0000", margin: "0 0 6px" }}>About our menus</p>
        <p style={{ fontSize: 12, color: "#374151", margin: 0, lineHeight: 1.6 }}>Menus are planned by a registered dietitian and reviewed quarterly by Laura Vardell and our site managers.</p>
      </div>
      <div style={{ marginTop: 10, padding: "10px 14px", background: "#f0f0ff", borderRadius: 10 }}>
        <p style={{ fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "#CC0000", margin: "0 0 6px" }}>Questions about the menu?</p>
        <a href="tel:+15803355588" style={{ color: "#0101FF", fontWeight: 700, fontSize: 13, textDecoration: "none" }} aria-label="Call CADC at 580-335-5588">580-335-5588</a>
      </div>
    </div>
  );
}

// ServiceMapPanel — uses the built-in OklahomaCountyMap
function ServiceMapPanel() {
  return (
    <div style={{ background: "white", borderRadius: 12, border: `1px solid ${T.border}`, padding: 12, margin: "12px 0" }}>
      <OklahomaCountyMap selectedCounty={null} onSelectCounty={() => {}} dark={false} />
    </div>
  );
}

// ─── Spring Physics Engine ────────────────────────────────────────────────────
// Real spring simulation: F = -k*x - d*v (Hooke's law + damping)
// Runs on requestAnimationFrame for silky 60fps motion

interface SpringState { value: number; velocity: number; target: number; }

function createSpring(value = 0): SpringState {
  return { value, velocity: 0, target: value };
}

function tickSpring(s: SpringState, stiffness = 200, damping = 26, dt = 0.016): SpringState {
  const force = -stiffness * (s.value - s.target) - damping * s.velocity;
  const velocity = s.velocity + force * dt;
  const value = s.value + velocity * dt;
  const settled = Math.abs(value - s.target) < 0.001 && Math.abs(velocity) < 0.001;
  return { value: settled ? s.target : value, velocity: settled ? 0 : velocity, target: s.target };
}

// Orbit node spring — governs scale, opacity, position offset
interface NodeSpring {
  scale: SpringState;
  opacity: SpringState;
  offsetX: SpringState;
  offsetY: SpringState;
  glow: SpringState;
}

function createNodeSpring(opacity = 0): NodeSpring {
  return {
    scale:   createSpring(0.4),
    opacity: createSpring(opacity),
    offsetX: createSpring(0),
    offsetY: createSpring(0),
    glow:    createSpring(0),
  };
}

// Particle burst on tap
interface Particle {
  id: number;
  x: number; y: number;
  vx: number; vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

function spawnParticles(cx: number, cy: number, count = 18): Particle[] {
  const colors = ["#0101FF","#4444FF","#8888FF","#CC0000","#ffffff"];
  return Array.from({length: count}, (_, i) => {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
    const speed = 120 + Math.random() * 180;
    return {
      id: i,
      x: cx, y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1,
      maxLife: 0.6 + Math.random() * 0.5,
      size: 2 + Math.random() * 3,
      color: colors[Math.floor(Math.random() * colors.length)],
    };
  });
}

// Shockwave ring on tap
interface Shockwave {
  id: number;
  x: number; y: number;
  radius: number;
  maxRadius: number;
  life: number;
  color: string;
}

function spawnShockwaves(cx: number, cy: number): Shockwave[] {
  return [
    {id:0, x:cx, y:cy, radius:0, maxRadius:120, life:1, color:"rgba(1,1,255,0.7)"},
    {id:1, x:cx, y:cy, radius:0, maxRadius:200, life:1, color:"rgba(1,1,255,0.4)"},
    {id:2, x:cx, y:cy, radius:0, maxRadius:300, life:1, color:"rgba(204,0,0,0.25)"},
  ];
}

// ─── Canvas Overlay Component ─────────────────────────────────────────────────
// Renders particles + shockwaves on a canvas overlay

function CanvasOverlay({ particles, shockwaves, width, height }: {
  particles: Particle[];
  shockwaves: Shockwave[];
  width: number;
  height: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);

    // Draw shockwaves
    shockwaves.forEach(sw => {
      if (sw.life <= 0) return;
      const progress = 1 - sw.life;
      const r = sw.maxRadius * progress;
      const alpha = sw.life * 0.8;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, r, 0, Math.PI * 2);
      ctx.strokeStyle = sw.color.replace(/[\d.]+\)$/, `${alpha})`);
      ctx.lineWidth = 2 * sw.life;
      ctx.stroke();
    });

    // Draw particles
    particles.forEach(p => {
      if (p.life <= 0) return;
      const alpha = p.life;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fillStyle = p.color.replace(")", `,${alpha})`).replace("rgb(","rgba(") || `rgba(1,1,255,${alpha})`;
      ctx.fill();
      // Glow
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life * 2.5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(1,1,255,${alpha * 0.2})`;
      ctx.fill();
    });
  }, [particles, shockwaves, width, height]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      style={{ position:"absolute", inset:0, width:"100%", height:"100%", pointerEvents:"none", zIndex:20, opacity: 0.35 }}
    />
  );
}

// ─── Spring Orbit Component ───────────────────────────────────────────────────
// Full spring-physics driven orbit with particles, shockwaves, magnetic hover

function SpringOrbit({ stage, activeProgram, availablePrograms, glowNode, popNode, beamNode, orbitTx, assembled, tapProgram, tapSubArea, isMobile = false }: {
  stage: Stage; activeProgram: ProgramData | null; availablePrograms: ProgramData[];
  glowNode: string | null; popNode: string | null; beamNode: string | null;
  orbitTx: TransitionState; assembled: boolean;
  tapProgram: (p: ProgramData) => void; tapSubArea: (a: SubArea) => void;
  isMobile?: boolean;
}) {
  const isSubLevel = stage === "program" || stage === "content";
  const { features: _gateFeats } = useCms();
  const _subAreaGates: Record<string, string> = {
    "hs-pre-enroll":      "formHeadStartPreEnroll",
    "weath-interest":     "formWeatherizationInterest",
    "vita-appointment":   "formVitaAppointment",
    "volunteer-form":     "formVolunteerInterest",
    "community-survey":   "formCommunityNeeds",
    "service-screener":   "formServiceScreener",
    "board-docs":         "boardPortal",
    "volunteer-log":      "volunteerLog",
    "volunteer-hub":      "volunteerLog",
  };
  const _filteredSubs = (activeProgram?.subAreas ?? []).filter(a => {
    const gate = _subAreaGates[a.id]; if (!gate) return true;
    return !!(_gateFeats as Record<string,boolean>)?.[gate];
  });
  const items = isSubLevel ? _filteredSubs : availablePrograms;

  // Spring states for each node (keyed by id/slug)
  const nodeSpringMap = useRef<Map<string, NodeSpring>>(new Map());
  const rafRef = useRef<number>(0);
  const [, forceUpdate] = useState(0);

  // Particle / shockwave state
  const [particles, setParticles] = useState<Particle[]>([]);
  const [shockwaves, setShockwaves] = useState<Shockwave[]>([]);

  // Orbit slow rotation angle
  const idleAngle = useRef(0);
  const lastTime = useRef(performance.now());

  // Mouse position for magnetic effect
  const mouseRef = useRef<{x:number;y:number}>({x:-9999,y:-9999});
  const containerRef = useRef<HTMLDivElement>(null);

  // Hub spring
  const hubScale = useRef(createSpring(0));
  const hubGlow = useRef(createSpring(0));
  const hubPulse = useRef(0);

  const RADIUS = isMobile ? 36 : 38;
  const SIZE = isMobile ? "min(92vw,400px)" : "min(35vw, calc(100vh - 150px), 560px)";
  const NODE_SIZE = isMobile ? 54 : 78;

  // Initialize / sync node springs when items change
  useEffect(() => {
    const newMap = new Map<string, NodeSpring>();
    items.forEach((item, i) => {
      const id = isSubLevel ? (item as SubArea).id : (item as ProgramData).slug;
      const existing = nodeSpringMap.current.get(id);
      if (existing) {
        newMap.set(id, existing);
      } else {
        newMap.set(id, createNodeSpring(0));
      }
      // Target: visible
      const spring = newMap.get(id)!;
      spring.scale.target = 1;
      spring.opacity.target = 1;
    });
    // Fade out removed nodes
    nodeSpringMap.current.forEach((spring, id) => {
      if (!newMap.has(id)) {
        spring.scale.target = 0;
        spring.opacity.target = 0;
        newMap.set(id, spring);
      }
    });
    nodeSpringMap.current = newMap;
    hubScale.current.target = 1;
    hubGlow.current.target = 1;
  }, [items.length, stage]);

  // Handle orbitTx transitions
  useEffect(() => {
    if (orbitTx === "out") {
      nodeSpringMap.current.forEach(spring => {
        spring.scale.target = 0.2;
        spring.opacity.target = 0;
        spring.offsetX.target = (Math.random() - 0.5) * 40;
        spring.offsetY.target = (Math.random() - 0.5) * 40;
      });
      hubScale.current.target = 1.3;
      hubGlow.current.target = 2;
    } else if (orbitTx === "in") {
      setTimeout(() => {
        nodeSpringMap.current.forEach((spring, _id) => {
          spring.scale.target = 1;
          spring.opacity.target = 1;
          spring.offsetX.target = 0;
          spring.offsetY.target = 0;
        });
        hubScale.current.target = 1;
        hubGlow.current.target = 1;
      }, 80);
    }
  }, [orbitTx]);

  // Handle popNode — spring burst
  useEffect(() => {
    if (!popNode) return;
    const spring = nodeSpringMap.current.get(popNode);
    if (spring) {
      spring.scale.target = 1.5;
      spring.glow.target = 1;
      setTimeout(() => {
        if (spring) { spring.scale.target = 1; spring.glow.target = 0; }
      }, 400);
    }
  }, [popNode]);

  // Main animation loop
  useEffect(() => {
    let frameId: number;

    function loop(now: number) {
      const dt = Math.min((now - lastTime.current) / 1000, 0.05);
      lastTime.current = now;

      // Idle orbit rotation disabled — nodes stay fixed, spring pop-out still active
      // idleAngle.current += dt * 0.06;

      // Hub pulse
      hubPulse.current += dt * 2.4;

      // Tick hub springs
      hubScale.current = tickSpring(hubScale.current, 180, 22, dt);
      hubGlow.current = tickSpring(hubGlow.current, 120, 18, dt);

      // Get container rect for mouse offset
      const rect = containerRef.current?.getBoundingClientRect();

      // Tick node springs + magnetic
      let needsUpdate = false;
      nodeSpringMap.current.forEach((spring, id) => {
        const idx = items.findIndex(item =>
          isSubLevel ? (item as SubArea).id === id : (item as ProgramData).slug === id
        );
        if (idx === -1) return;

        const baseAngle = (idx / items.length) * Math.PI * 2;
        const angle = baseAngle + idleAngle.current;
        const pct = RADIUS; // percent of orbit
        const cx = 50 + Math.cos(angle) * pct; // 0-100 space
        const cy = 50 + Math.sin(angle) * pct;

        // Magnetic hover
        if (rect && stage !== "entry" && stage !== "map") {
          const svgW = rect.width;
          const svgH = rect.height; // orbit is square
          const nodePixX = (cx / 100) * svgW;
          const nodePixY = (cy / 100) * svgH;
          const mx = mouseRef.current.x - rect.left;
          const my = mouseRef.current.y - rect.top;
          const dist = Math.hypot(mx - nodePixX, my - nodePixY);
          const magnetRadius = 60;
          if (dist < magnetRadius) {
            const strength = (1 - dist / magnetRadius) * 8;
            spring.offsetX.target = (mx - nodePixX) * strength / NODE_SIZE;
            spring.offsetY.target = (my - nodePixY) * strength / NODE_SIZE;
          } else {
            spring.offsetX.target = 0;
            spring.offsetY.target = 0;
          }
        }

        const prev = { ...spring };
        spring.scale   = tickSpring(spring.scale,   220, 24, dt);
        spring.opacity = tickSpring(spring.opacity,  160, 20, dt);
        spring.offsetX = tickSpring(spring.offsetX,  300, 32, dt);
        spring.offsetY = tickSpring(spring.offsetY,  300, 32, dt);
        spring.glow    = tickSpring(spring.glow,     180, 28, dt);

        if (
          Math.abs(prev.scale.value - spring.scale.value) > 0.0001 ||
          Math.abs(prev.opacity.value - spring.opacity.value) > 0.0001
        ) needsUpdate = true;
      });

      // Tick particles
      setParticles(prev => {
        const next = prev
          .map(p => ({
            ...p,
            x: p.x + p.vx * dt,
            y: p.y + p.vy * dt,
            vx: p.vx * 0.92,
            vy: p.vy * 0.92 + 60 * dt, // gravity
            life: p.life - dt / p.maxLife,
          }))
          .filter(p => p.life > 0);
        return next.length !== prev.length || next.some((p,i) => Math.abs(p.life - prev[i]?.life) > 0.001)
          ? next : prev;
      });

      // Tick shockwaves
      setShockwaves(prev => {
        const next = prev
          .map((sw, i) => ({
            ...sw,
            life: sw.life - dt / (0.5 + i * 0.15),
          }))
          .filter(sw => sw.life > 0);
        return next.length !== prev.length ? next : prev;
      });

      if (needsUpdate) forceUpdate(n => n + 1);

      frameId = requestAnimationFrame(loop);
    }

    frameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameId);
  }, [items.length, stage, orbitTx, assembled, isSubLevel]);

  // Mouse tracking
  useEffect(() => {
    function onMove(e: MouseEvent) { mouseRef.current = {x: e.clientX, y: e.clientY}; }
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  function handleNodeTap(item: ProgramData | SubArea, e: React.MouseEvent | React.TouchEvent) {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    // Spawn burst
    setParticles(prev => [...prev, ...spawnParticles(cx, cy)]);
    setShockwaves(spawnShockwaves(cx, cy));
    if (isSubLevel) tapSubArea(item as SubArea);
    else tapProgram(item as ProgramData);
  }

  const hubS = hubScale.current.value;
  const hubG = hubGlow.current.value;
  const pulseAlpha = (Math.sin(hubPulse.current) * 0.5 + 0.5) * 0.4;

  return (
    <div ref={containerRef} style={{ position:"relative", width: SIZE, aspectRatio:"1/1", margin:"0 auto" }}>

      {/* Particle/shockwave canvas */}
      <CanvasOverlay
        particles={particles}
        shockwaves={shockwaves}
        width={isMobile ? 400 : 420}
        height={isMobile ? 400 : 420}
      />

      {/* Ambient rings */}
      <div style={{
        position:"absolute", inset:"6%", borderRadius:"50%",
        border:"1px solid rgba(1,1,255,0.12)",
        boxShadow:`0 0 ${40 + hubG*20}px rgba(1,1,255,${0.06 + pulseAlpha*0.1})`,
        pointerEvents:"none",
      }}/>
      <div style={{
        position:"absolute", inset:"18%", borderRadius:"50%",
        border:`1px solid rgba(1,1,255,${0.06 + pulseAlpha * 0.15})`,
        pointerEvents:"none",
      }}/>

      {/* SVG connector lines */}
      <svg style={{position:"absolute",inset:0,width:"100%",height:"100%",overflow:"visible"}} viewBox="0 0 100 100" aria-hidden>
        {items.map((item, i) => {
          const id = isSubLevel ? (item as SubArea).id : (item as ProgramData).slug;
          const spring = nodeSpringMap.current.get(id);
          const baseAngle = (i / items.length) * Math.PI * 2;
          const angle = baseAngle + idleAngle.current;
          const x = 50 + Math.cos(angle) * RADIUS;
          const y = 50 + Math.sin(angle) * RADIUS;
          const isGlowing = id === glowNode || id === popNode;
          const opacity = spring?.opacity.value ?? 0;
          return (
            <line key={id}
              x1={50} y1={50} x2={x} y2={y}
              stroke={isGlowing ? "rgba(1,1,255,0.7)" : `rgba(1,1,255,${0.08 + pulseAlpha * 0.12})`}
              strokeWidth={isGlowing ? 1.2 : 0.5}
              strokeDasharray="2 3"
              opacity={opacity}
              style={{transition:"stroke 0.3s,stroke-width 0.3s"}}
            />
          );
        })}
      </svg>

      {/* Hub center */}
      <div style={{
        position:"absolute", left:"50%", top:"50%",
        width: isMobile ? "clamp(96px,28vw,124px)" : "clamp(110px,24%,150px)",
        aspectRatio:"1/1",
        transform:`translate(-50%,-50%) scale(${hubS})`,
        borderRadius:"50%",
        background: "#F8F9FF",
        border:`2.5px solid ${T.blue}`,
        boxShadow:`0 0 0 ${8*hubG}px rgba(1,1,255,${0.04+pulseAlpha*0.08}), 0 0 ${40*hubG}px rgba(1,1,255,${0.2+pulseAlpha*0.15}), inset 0 0 20px rgba(1,1,255,${0.05+pulseAlpha*0.05})`,
        display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:2,
        overflow:"hidden",
        transition:"transform 0s", // let spring handle it
      }}>
        {isSubLevel && activeProgram && PROGRAM_ICONS[activeProgram.slug]
          ? <img loading="lazy" decoding="async" src={PROGRAM_ICONS[activeProgram.slug]} alt={activeProgram.shortName}
              style={{width:"92%",height:"92%",objectFit:"contain",display:"block"}} />
          : isSubLevel
            ? <span style={{fontSize:"clamp(1rem,2.5vw,1.4rem)"}}>{activeProgram?.icon}</span>
            : <img loading="lazy" decoding="async" src="/images/cadc-logo.png" alt="CADC" style={{width:"88%",height:"auto",objectFit:"contain",display:"block"}} />}
        {/* Only show text label at entry stage — hide when program icon fills hub */}
        {!isSubLevel && (
          <span style={{
            color:T.blue,
            fontSize: isMobile ? "0.7rem" : "0.8rem",
            fontWeight:800, letterSpacing:"0.1em", textTransform:"uppercase",
            textAlign:"center", padding:"0 4px", lineHeight:1.2,
            opacity: orbitTx === "out" ? 0 : 1,
            transition:"opacity 0.2s ease",
          }}>CADC</span>
        )}
      </div>

      {/* Orbit nodes */}
      {items.map((item, i) => {
        const id = isSubLevel ? (item as SubArea).id : (item as ProgramData).slug;
        const label = isSubLevel ? (item as SubArea).shortLabel : (item as ProgramData).shortName;
        const icon = isSubLevel ? (item as SubArea).icon : (item as ProgramData).icon;
        const progSlug = !isSubLevel ? (item as ProgramData).slug : null;
        const customIcon = progSlug ? PROGRAM_ICONS[progSlug] : null;
        const spring = nodeSpringMap.current.get(id) ?? createNodeSpring(0);

        const baseAngle = (i / items.length) * Math.PI * 2;
        const angle = baseAngle + idleAngle.current;
        const x = 50 + Math.cos(angle) * RADIUS;
        const y = 50 + Math.sin(angle) * RADIUS;

        const sc = spring.scale.value;
        const op = spring.opacity.value;
        const ox = spring.offsetX.value;
        const oy = spring.offsetY.value;
        const glow = spring.glow.value;
        const isActive = id === popNode || id === glowNode;

        return (
          <button
            key={id}
            onClick={(e) => handleNodeTap(item, e)}
            aria-label={label}
            style={{
              position:"absolute",
              left:`${x}%`, top:`${y}%`,
              width: isMobile ? "clamp(60px,16vw,80px)" : "clamp(80px,14%,110px)",
              transform:`translate(calc(-50% + ${ox}px), calc(-50% + ${oy}px)) scale(${sc})`,
              display:"flex",flexDirection:"column",alignItems:"center",gap: isMobile?3:5,
              background:"none",border:"none",cursor:"pointer",padding:0,
              opacity: op,
              zIndex: isActive ? 10 : 1,
              transition:"none", // springs handle everything
            }}
          >
            {/* Glow ring */}
            {glow > 0.01 && (
              <div style={{
                position:"absolute",inset:`${-12*glow}px`,borderRadius:"50%",
                background:`radial-gradient(circle, rgba(1,1,255,${0.5*glow}) 0%, transparent 65%)`,
                pointerEvents:"none",
              }}/>
            )}
            {/* Node disc */}
            <div className="node-disc" style={{
              width: isMobile ? "clamp(56px,15vw,72px)" : 76,
              height: isMobile ? "clamp(56px,15vw,72px)" : 76,
              borderRadius:"50%",
              background: isActive ? "#E4E4FF" : "white",
              border:`${isActive?3:2}px solid ${T.blue}`,
              display:"flex",alignItems:"center",justifyContent:"center",
              fontSize: isMobile ? "clamp(0.85rem,4vw,1.1rem)" : "clamp(1rem,2vw,1.3rem)",
              overflow:"hidden", flexShrink:0,
              boxShadow: isActive
                ? `0 0 20px rgba(1,1,255,0.35), 0 4px 16px rgba(1,1,255,0.15)`
                : `0 3px 12px rgba(1,1,255,0.12), 0 1px 4px rgba(0,0,0,0.08)`,
              transition:"box-shadow 0.2s ease, background 0.15s ease, border-color 0.15s ease",
            }}>
              {customIcon
                ? <img loading="lazy" decoding="async" src={customIcon} alt={label}
                    style={{width:"90%",height:"90%",objectFit:"contain",display:"block"}} />
                : icon}
            </div>
            <span style={{
              color: T.blue,
              fontSize: isMobile ? "clamp(0.7rem,3.2vw,0.85rem)" : "0.9rem",
              fontWeight: isActive ? 800 : 700,
              textTransform:"uppercase", letterSpacing:"0.02em",
              textAlign:"center", lineHeight:1.2,
              maxWidth: isMobile ? "clamp(80px,24vw,110px)" : 120,
              whiteSpace: "normal",
              textShadow: "none",
              background: "rgba(255,255,255,0.92)",
              borderRadius: 6,
              padding: "1px 5px",
            }}>
              {label}
            </span>
          </button>
        );
      })}
    </div>
  );
}


// ─── Photo Registry ───────────────────────────────────────────────────────────
// UPLOAD INSTRUCTIONS:
// 1. Create folder: public/images/ in your GitHub repo
// 2. Upload each photo file, rename to match the path below
// 3. Photos go live automatically on next deploy
//
// Naming convention: /images/[program]-[description].jpg
// All paths are relative to /public/

const PHOTOS = {
  // ── Senior Nutrition ──────────────────────────────────────────────────────
  seniorNutrition: {
    kitchenStaff:        "/images/senior-kitchen-staff.JPG",
    groupDining:         "/images/senior-dining-1.JPG",
    frederickDining:     "/images/senior-dining-2.JPG",
    communityDining:     "/images/senior-dining-3.JPG",
    puzzle:              "/images/senior-dining-5.JPG",
    communityDiningWide: "/images/senior-dining-6.JPG",
    frederickWide:       "/images/senior-dining-7.JPG",
    socialGames:         "/images/senior-games-1.JPG",
    kitchenStaffWide:    "/images/senior-staff-1.JPG",
  },

  // ── Community Market ──────────────────────────────────────────────────────
  communityMarket: {
    trailerHero:         "/images/community-market-7.PNG",
    frozenMeals:         "/images/community-market-3.PNG",
    freshProduce:        "/images/community-market-7.PNG",
    dairy:               "/images/community-market-5.PNG",
    dryGoods:            "/images/community-market-9.PNG",
    frozen:              "/images/community-market-2.PNG",
    refrigeratedProduce: "/images/community-market-6.PNG",
    household:           "/images/community-market-10.PNG",
    pantry:              "/images/community-market-8.PNG",
    refrigeratedExtra:   "/images/community-market-4.PNG",
  },

  // ── Head Start ────────────────────────────────────────────────────────────
  headStart: {
    // Classroom (16)
    classroom: [
      "/images/head-start/classroom/hs-boy-nature-science.jpg",
      "/images/head-start/classroom/hs-boy-sandbox.jpg",
      "/images/head-start/classroom/hs-boys-watercolor-seeds.jpg",
      "/images/head-start/classroom/hs-enrollment-office.jpg",
      "/images/head-start/classroom/hs-girl-dramatic-play-doll.jpg",
      "/images/head-start/classroom/hs-girl-feather-art.jpg",
      "/images/head-start/classroom/hs-girl-magnifying-glass.jpg",
      "/images/head-start/classroom/hs-girl-playground-peek.jpg",
      "/images/head-start/classroom/hs-girl-swinging.jpg",
      "/images/head-start/classroom/hs-girls-magnetic-tiles.jpg",
      "/images/head-start/classroom/hs-kids-bug-observation.jpg",
      "/images/head-start/classroom/hs-kids-chef-home-living.jpg",
      "/images/head-start/classroom/hs-kids-fire-station-blocks.jpg",
      "/images/head-start/classroom/hs-kids-hand-in-hand.jpg",
      "/images/head-start/classroom/hs-kids-sensory-table-bugs.jpg",
      "/images/head-start/classroom/hs-kids-swings.jpg",
      "/images/head-start/classroom/hs-teacher-kids-art.jpg",
    ],
    // EHS — Early Head Start (4)
    ehs: [
      "/images/head-start/ehs/ehs-baby-tunnel-crawl.jpg",
      "/images/head-start/ehs/ehs-infant-tummy-time.jpg",
      "/images/head-start/ehs/ehs-toddler-outdoor-smile.jpg",
      "/images/head-start/ehs/ehs-toddler-playground-structure.jpg",
    ],
    // Community events (11)
    community: [
      "/images/head-start/community/hs-air-evac-wide.jpg",
      "/images/head-start/community/hs-community-event-outdoor.jpg",
      "/images/head-start/community/hs-community-pumpkin-booth.jpg",
      "/images/head-start/community/hs-fire-prevention-trailer.jpg",
      "/images/head-start/community/hs-firefighter-lifting-child.jpg",
      "/images/head-start/community/hs-foss-fire-hose-wide.jpg",
      "/images/head-start/community/hs-girl-fire-truck-seat.jpg",
      "/images/head-start/community/hs-girl-firefighter-hose.jpg",
      "/images/head-start/community/hs-relay-for-life.jpg",
      "/images/head-start/community/hs-volunteers-needed-flyer.jpg",
      "/images/head-start/community/hs-washita-back-to-school.jpg",
    ],
    // Parenting / Family engagement (6)
    parenting: [
      "/images/head-start/parenting/hs-fatherhood-dad-child.jpg",
      "/images/head-start/parenting/hs-fatherhood-dinner.jpg",
      "/images/head-start/parenting/hs-muffins-with-mom-wide.jpg",
      "/images/head-start/parenting/hs-nursing-home-visit.jpg",
      "/images/head-start/parenting/hs-parent-training-meeting.jpg",
      "/images/head-start/parenting/hs-parenting-expedition-flyer.jpg",
    ],
    // Staff photos (7)
    staff: [
      "/images/head-start/staff/hs-staff-training.jpg",
      "/images/head-start/staff/hs-teachers-bear-ears.jpg",
      "/images/head-start/staff/staff-allison-zavala.jpg",
      "/images/head-start/staff/staff-christy-glisson.jpg",   // ⚠️ partial selfie — flag for better photo
      "/images/head-start/staff/staff-johnna-mann.jpg",
      "/images/head-start/staff/staff-tarra-harrison.jpg",
      "/images/head-start/staff/staff-teacher-child-hug.jpg",
    ],
    // Convenience aliases
    classroomActivity: "/images/head-start/classroom/hs-girl-magnifying-glass.jpg",
    fatherhoodHero:    "/images/head-start/parenting/hs-fatherhood-dad-child.jpg",
  },
} as const;

// ─── Mission Banner ───────────────────────────────────────────────────────────
// CADC mission statement (per Leslea Hixson, Nov 2026). Shown on the home page.
function MissionBanner() {
  return (
    <div role="note" aria-label="Our mission" className="cadc-mission">
      <style>{`
        .cadc-mission{position:relative;overflow:hidden;border-radius:18px;padding:22px 24px 22px 26px;color:#fff;
          background:linear-gradient(120deg,#0101FF 0%,#1a2bff 45%,#3b1fd1 75%,#CC0000 140%);
          box-shadow:0 14px 40px rgba(1,1,255,0.28),inset 0 1px 0 rgba(255,255,255,0.25);text-align:left}
        .cadc-mission:before{content:"“";position:absolute;right:14px;top:-34px;font-size:150px;line-height:1;
          font-family:Georgia,serif;color:rgba(255,255,255,0.12);pointer-events:none}
        .cadc-mission:after{content:"";position:absolute;top:0;left:-60%;width:40%;height:100%;
          background:linear-gradient(100deg,transparent,rgba(255,255,255,0.22),transparent);
          transform:skewX(-20deg);animation:cadcMissionShine 5.5s ease-in-out 1.2s infinite}
        @keyframes cadcMissionShine{0%{left:-60%}35%,100%{left:130%}}
        @media (prefers-reduced-motion:reduce){.cadc-mission:after{animation:none;display:none}}
        .cadc-mission .lbl{display:inline-flex;align-items:center;gap:8px;font-size:12px;font-weight:800;letter-spacing:.22em;
          text-transform:uppercase;color:#fff;background:#CC0000;padding:5px 12px;border-radius:999px;margin-bottom:12px;
          box-shadow:0 4px 12px rgba(204,0,0,0.35)}
        .cadc-mission .txt{display:block;font-size:clamp(1.5rem,2.6vw,2.1rem);font-weight:900;line-height:1.12;letter-spacing:-0.01em;
          font-family:'Space Grotesk',system-ui,sans-serif;position:relative;z-index:1}
        .cadc-mission .txt em{font-style:normal;background:linear-gradient(transparent 62%,rgba(204,0,0,0.85) 62%);padding:0 2px}
        .cadc-mission .sig{display:block;margin-top:10px;font-size:13px;font-weight:600;color:rgba(255,255,255,0.88);position:relative;z-index:1}
      `}</style>
      <span className="lbl">❤ Our Mission</span>
      <span className="txt">Reducing poverty by <em>empowering people.</em></span>
      <span className="sig">Community Action Development Corporation · Helping People. Changing Lives.</span>
    </div>
  );
}

// ─── Program Hero Banner ──────────────────────────────────────────────────────
// Displays at top of program content panel (Option B of photo strategy)
// Photo strips with parallax-style overlay and program identity

function ProgramHeroBanner({ slug, dark }: { slug: string; dark: boolean }) {
  // Map program slug to hero photo + caption
  const heroMap: Record<string, { src: string; caption: string; credit?: string }> = {
    "senior-meals": {
      src: PHOTOS.seniorNutrition.frederickWide,
      caption: "Congregate dining at our Frederick center",
    },
    "community-market": {
      src: PHOTOS.communityMarket.trailerHero,
      caption: "Fresh produce on board the CADC Community Market",
    },
    "head-start": {
      src: PHOTOS.headStart.classroomActivity,
      caption: "Curiosity-driven learning — CADC Head Start classrooms across Southwest Oklahoma",
    },
  };

  // Rotate through the program's photo set (same photos as its slideshow), leading with the hero shot
  const set = SUB_AREA_PHOTOS[slug] ?? [];
  const hero = heroMap[slug];
  const photos = hero
    ? [{ src: hero.src, alt: hero.caption }, ...set.filter(p => p.src !== hero.src)]
    : set;
  if (photos.length === 0) return null;
  return <PhotoRotator photos={photos} />;
}

// ─── Sub-Area Photo Carousel ──────────────────────────────────────────────────
// Auto-cycles through program photos every 3.5s with crossfade.
// Shown at top of sub-area content panels when the program has photos.

const HS_TEAM: { name: string; title: string; photo: string; phone?: string; email?: string; bio?: string }[] = [
  {
    "name": "Robin Harris",
    "title": "Head Start / Early Head Start Director",
    "photo": "/images/head-start/staff/staff-robin-harris.jpg",
    "phone": "580-726-3343",
    "email": "rharris@cadcok.org",
    "bio": "Every child deserves to feel loved, valued, and believed in, no matter their circumstances. Families may not always have a lot, but sometimes the things that matter most don't cost anything—a smile, a hug, encouragement, someone who listens, and people who truly care. If we can give a child a safe place to grow and a family the support to keep moving forward, then we are making a difference that can last a lifetime."
  },
  {
    "name": "Johnna Mann",
    "title": "Education Coordinator",
    "photo": "/images/head-start/staff/staff-johnna-mann.jpg",
    "email": "jmann@cadcok.org",
    "bio": "I do this work because early childhood education is foundational. The experiences children have in their first years shape their confidence, their learning, and their future. As an Education Coordinator, I'm committed to ensuring our teachers feel supported, our classrooms are high-quality, and our families feel valued. Head Start changes lives."
  },
  {
    "name": "Tarra Harrison",
    "title": "PFCE Coordinator",
    "email": "tharrison@cadcok.org",
    "photo": "/images/head-start/staff/staff-tarra-harrison.jpg",
    "bio": "Every family has incredible potential, but not everyone has access to the support they need to reach it. As the PFCE Coordinator, I get to help parents and families recognize their own strengths, overcome barriers, and build lasting stability for their children's future. When we partner with families and give them the resources to achieve their goals, we aren't just supporting a child — we are lifting up the entire community."
  },
  {
    "name": "Nikki Burnett",
    "title": "Quality Assurance & Comprehensive Services Coordinator",
    "email": "nburnett@cadcok.org",
    "photo": "/images/head-start/staff/staff-nikki-burnett.jpg",
    "bio": "I love working with families because I believe every child and family deserves to feel supported, valued, and given the opportunity to thrive. My passion has always been helping families, building meaningful relationships, and making a difference in the lives of others. Through Head Start, I get to continue that passion by helping children grow and giving families the support and encouragement they deserve."
  },
  {
    "name": "Karen Segler",
    "title": "ERSEA Coordinator",
    "photo": "/images/head-start/staff/staff-karen-segler.jpg",
    "email": "ksegler@cadcok.org",
    "bio": "I fell in love with this program 28 years ago. I love that we are making meaningful, lasting differences in the lives of children and families by helping lay the foundation for their future success. Every day brings the reward of supporting our local community, empowering parents, and supporting families as they build bright futures for their children."
  },
  {
    "name": "Frances Baker",
    "title": "Nutrition & Supplies Supervisor",
    "photo": "/images/head-start/staff/staff-frances-baker.jpg",
    "email": "fbaker@cadcok.org",
    "bio": "Coming from a single-parent household, I watched my mom work two jobs while attending college during my first few years of school. With her busy schedule, there wasn't always much time for cooking at home. However, I was fortunate to receive hot, nutritious meals through Head Start, which provided an important source of nourishment and support during my early childhood."
  },
  {
    "name": "Christy Glisson",
    "title": "Administrative Assistant — CADC Head Start Hobart",
    "photo": "/images/head-start/staff/staff-christy-glisson.jpg",
    "email": "cglisson@cadcok.org",
    "bio": "I have been an administrative assistant with the CADC Head Start Office for 21 and a half years. I started out as an EHS parent and on policy council. That's when I learned about all the services and benefits that Head Start provides for children and their families. I wanted to be a part of that but on the administrative side. I love to see the children and hear about success stories with them and their families that might not have happened if they had not had encouragement, guidance and resources provided from our Head Start Program."
  },
  {
    "name": "Allison Zavala",
    "title": "Administrative Assistant — CADC Head Start Hobart",
    "photo": "/images/head-start/staff/staff-allison-zavala.jpg",
    "email": "azavala@cadcok.org",
    "bio": "As an Administrative Assistant, I am committed to providing reliable and effective administrative support that enables our team to successfully serve the needs of our community. I take pride in helping ensure that our daily operations run efficiently and that our team has the support necessary to accomplish its goals. I am passionate about community engagement and the role that strong connections play in creating thriving communities."
  }
];

const HS_CENTER_COUNTY: Record<string, string> = {
  "hs-burns-flat": "Washita County", "hs-cordell": "Washita County", "hs-erick": "Beckham County",
  "hs-frederick": "Tillman County", "hs-grandfield": "Tillman County", "hs-hammon": "Roger Mills County",
  "hs-hobart": "Kiowa County", "hs-ringling": "Jefferson County", "hs-sayre": "Beckham County",
  "hs-sentinel": "Washita County", "hs-temple": "Cotton County",
};

const SUB_AREA_PHOTOS: Record<string, { src: string; alt: string }[]> = {
  "head-start": [
    { src: "/images/head-start/classroom/hs-girl-magnifying-glass.jpg",   alt: "Girl using a magnifying glass — CADC Head Start classroom" },
    { src: "/images/head-start/classroom/hs-boys-watercolor-seeds.jpg",   alt: "Boys painting watercolor seeds — hands-on learning" },
    { src: "/images/head-start/classroom/hs-kids-hand-in-hand.jpg",       alt: "Children walking hand in hand" },
    { src: "/images/head-start/classroom/hs-girl-feather-art.jpg",        alt: "Girl creating feather art in classroom" },
    { src: "/images/head-start/classroom/hs-boy-nature-science.jpg",      alt: "Boy exploring nature and science activity" },
    { src: "/images/head-start/classroom/hs-girls-magnetic-tiles.jpg",    alt: "Girls building with magnetic tiles" },
    { src: "/images/head-start/classroom/hs-kids-chef-home-living.jpg",   alt: "Children in dramatic play home-living area" },
    { src: "/images/head-start/classroom/hs-teacher-kids-art.jpg",        alt: "Teacher and children doing art together" },
    { src: "/images/head-start/community/hs-firefighter-lifting-child.jpg", alt: "Firefighter with CADC Head Start child — community safety visit" },
    { src: "/images/head-start/community/hs-girl-fire-truck-seat.jpg",    alt: "Girl in fire truck seat during community safety event" },
    { src: "/images/head-start/community/hs-community-event-outdoor.jpg", alt: "CADC Head Start outdoor community event" },
    { src: "/images/head-start/parenting/hs-muffins-with-mom-wide.jpg",  alt: "Muffins with Mom family engagement event" },
    { src: "/images/hero/hero-8.jpg",  alt: "Kids painting pumpkins at a community event" },
    { src: "/images/hero/hero-15.jpg", alt: "Head Start classroom visit with legislators" },
    { src: "/images/hero/hero-16.jpg", alt: "Community visitors in a Head Start classroom" },
    { src: "/images/head-start/ehs/ehs-infant-tummy-time.jpg", alt: "Early Head Start infant tummy time" },
    { src: "/images/head-start/ehs/ehs-baby-tunnel-crawl.jpg", alt: "Early Head Start baby crawling through a tunnel" },
    { src: "/images/head-start/ehs/ehs-toddler-outdoor-smile.jpg", alt: "Early Head Start toddler playing outside" },
    { src: "/images/head-start/classroom/hs-kids-bug-observation.jpg", alt: "Children observing bugs — science exploration" },
    { src: "/images/head-start/classroom/hs-kids-swings.jpg", alt: "Head Start children on the swings" },
    { src: "/images/head-start/parenting/hs-fatherhood-dinner.jpg", alt: "Fatherhood engagement family dinner" },
    { src: "/images/hero/hero-22.jpg", alt: "Easter Bunny visit with an Early Head Start infant" },
    { src: "/images/hero/hero-9.jpg", alt: "Head Start families at a fall costume event" },
    { src: "/images/head-start/community/hs-washita-back-to-school.jpg", alt: "Washita County back-to-school event" },
  ],
  // Head Start "Early Head Start" tab — EHS photos only
  "hs-ehs": [
    { src: "/images/head-start/ehs/ehs-baby-tunnel-crawl.jpg", alt: "EHS infant crawling through a tunnel" },
    { src: "/images/head-start/ehs/ehs-infant-tummy-time.jpg", alt: "EHS infant tummy time" },
    { src: "/images/head-start/ehs/ehs-toddler-outdoor-smile.jpg", alt: "EHS toddler smiling outdoors" },
    { src: "/images/head-start/ehs/ehs-toddler-playground-structure.jpg", alt: "EHS toddler on the playground" },
    { src: "/images/hero/hero-22.jpg", alt: "Easter Bunny visit with an Early Head Start infant" },
  ],
  // Head Start "Our Team" tab — staff group photos only (no classroom/kids photos)
  "hs-team": [
    { src: "/images/head-start/staff/hs-staff-training.jpg", alt: "CADC Head Start staff training" },
    { src: "/images/hero/hero-23.jpg", alt: "Head Start staff meeting" },
    { src: "/images/hero/hero-1.jpg", alt: "Head Start staff Civil Rights training" },
    { src: "/images/hero/hero-4.jpg", alt: "Head Start staff professional development" },
    { src: "/images/head-start/staff/hs-teachers-bear-ears.jpg", alt: "CADC Head Start teachers" },
    { src: "/images/head-start/staff/staff-teacher-child-hug.jpg", alt: "Head Start teacher with a student" },
  ],
  "senior-meals": [
    { src: "/images/senior-dining-1.JPG",  alt: "Seniors dining together at a CADC meal site" },
    { src: "/images/senior-dining-2.JPG",  alt: "Frederick senior nutrition congregate dining" },
    { src: "/images/senior-dining-3.JPG",  alt: "Community dining room at CADC senior site" },
    { src: "/images/senior-dining-6.JPG",  alt: "Wide view of community dining room" },
    { src: "/images/senior-kitchen-staff.JPG", alt: "CADC senior nutrition kitchen staff" },
    { src: "/images/senior-dining-5.JPG",  alt: "Seniors sharing a meal at a CADC site" },
    { src: "/images/senior-dining-7.JPG",  alt: "Congregate meal service" },
    { src: "/images/senior-games-1.JPG",   alt: "Seniors enjoying games after lunch" },
    { src: "/images/senior-staff-1.JPG",   alt: "CADC senior nutrition staff" },
    { src: "/images/hero/hero-19.jpg", alt: "Senior Easter kitchen crew" },
    { src: "/images/hero/hero-20.jpg", alt: "Senior serving line, Easter decorations" },
    { src: "/images/hero/hero-12.jpg", alt: "Seniors enjoying lunch together" },
    { src: "/images/hero/hero-21.jpg", alt: "Senior nutrition kitchen staff in Easter spirit" },
  ],
  "advantage": [
    { src: "/images/hero/hero-2.jpg",  alt: "Advantage meal prep, freezer loading" },
    { src: "/images/hero/hero-24.jpg", alt: "Advantage freezer stocking" },
  ],
  "community-market": [
    { src: "/images/community-market-7.PNG", alt: "Fresh produce — watermelons, apples and more" },
    { src: "/images/community-market-6.PNG", alt: "Refrigerated fruits and vegetables" },
    { src: "/images/community-market-4.PNG", alt: "Fresh and refrigerated groceries" },
    { src: "/images/community-market-5.PNG", alt: "Dairy — milk, yogurt, eggs and butter" },
    { src: "/images/community-market-2.PNG", alt: "Frozen foods" },
    { src: "/images/community-market-3.PNG", alt: "Frozen meals and snacks" },
    { src: "/images/community-market-9.PNG", alt: "Cereal and pantry staples" },
    { src: "/images/community-market-8.PNG", alt: "Pantry aisle" },
    { src: "/images/community-market-10.PNG", alt: "Household essentials" },
  ],
  "transit": [
    { src: "/images/hero/hero-14.jpg", alt: "Transit mechanics with diagnostic equipment" },
  ],
  // Weatherization: no program photos yet (hero-17 is Head Start staff, removed per Kristie Jackson Nov 2026)
  "weatherization": [],
};

// Sub-areas that show their own slideshow instead of the program's general one
const SUB_AREA_PHOTO_OVERRIDE: Record<string, string> = { "hs-team": "hs-team", "ehs": "hs-ehs" };

function SubAreaPhotoCarousel({ programSlug }: { programSlug: string }) {
  const photos = SUB_AREA_PHOTOS[programSlug];
  if (!photos || photos.length === 0) return null;
  return <PhotoRotator photos={photos} />;
}

function PhotoRotator({ photos }: { photos: { src: string; alt: string }[] }) {
  const [current, setCurrent] = useState(0);
  const [next, setNext] = useState(1);
  const [transitioning, setTransitioning] = useState(false);

  useEffect(() => {
    if (!photos || photos.length <= 1) return;
    const interval = setInterval(() => {
      const nextIdx = (current + 1) % photos.length;
      setNext(nextIdx);
      setTransitioning(true);
      setTimeout(() => {
        setCurrent(nextIdx);
        setTransitioning(false);
      }, 700);
    }, 4000);
    return () => clearInterval(interval);
  }, [current, photos?.length]);

  if (!photos || photos.length === 0) return null;

  return (
    <figure style={{
      margin: "0 0 16px", borderRadius: 12, overflow: "hidden",
      border: "1px solid #d8dcf2", background: "#ffffff",
      boxShadow: "0 4px 18px rgba(1,1,255,0.08)",
    }}>
      <div style={{ position: "relative", width: "100%", height: "clamp(280px, 46vh, 460px)", background: "#eef0fb" }}>
        <img
          loading="lazy"
          decoding="async"
          src={photos[current]?.src}
          alt={photos[current]?.alt}
          onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain", display: "block" }}
        />
        <img
          loading="lazy"
          decoding="async"
          key={next}
          src={photos[next]?.src}
          alt={photos[next]?.alt}
          onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
          style={{
            position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain",
            opacity: transitioning ? 1 : 0,
            transition: transitioning ? "opacity 0.7s ease-in-out" : "none",
          }}
        />
      </div>
      <figcaption style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "9px 14px", borderTop: "1px solid #e5e7f5" }}>
        <span style={{ fontSize: 14, color: "#374151", fontWeight: 600 }}>{photos[transitioning ? next : current]?.alt}</span>
        {photos.length > 1 && (
          <span style={{ flexShrink: 0, fontSize: 13, fontWeight: 700, color: "#0101FF", fontVariantNumeric: "tabular-nums" }}>
            {(transitioning ? next : current) + 1} / {photos.length}
          </span>
        )}
      </figcaption>
    </figure>
  );
}

// ─── Inline Photo Strip ───────────────────────────────────────────────────────
// Used inside sub-area content — horizontal scrollable photo row
// Place anywhere inside a cadc-content div

function PhotoStrip({ photos, dark }: {
  photos: { src: string; alt: string }[];
  dark: boolean;
}) {
  const [failed, setFailed] = useState<Set<number>>(new Set());
  const visible = photos.filter((_, i) => !failed.has(i));

  return (
    <div style={{
      display: "grid", gap: 8,
      gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))",
      margin: "14px 0",
    }}>
      {visible.map((photo) => (
        <img
          loading="lazy"
          decoding="async"
          key={photo.src}
          src={photo.src}
          alt={photo.alt}
          onError={() => {
            const idx = photos.findIndex(p => p.src === photo.src);
            setFailed(prev => new Set([...prev, idx]));
          }}
          style={{
            width: "100%", aspectRatio: "4 / 3",
            borderRadius: 10,
            objectFit: "cover",
            objectPosition: "center 30%",
            border: `1px solid ${dark ? "rgba(1,1,255,0.2)" : "#d0d4f0"}`,
            display: "block",
          }}
        />
      ))}
    </div>
  );
}

// ─── Photo Grid ───────────────────────────────────────────────────────────────
// 2-column grid for program sub-areas with more space

function PhotoGrid({ photos, dark }: {
  photos: { src: string; alt: string }[];
  dark: boolean;
}) {
  const [failed, setFailed] = useState<Set<number>>(new Set());
  const visible = photos.slice(0, 6).filter((_, i) => !failed.has(i));
  // If first photo spans full width and remaining count is odd, drop the last to avoid orphan cell
  const hasSpan = visible.length >= 3;
  const remaining = hasSpan ? visible.slice(1) : visible;
  const evenRemaining = remaining.length % 2 !== 0 ? remaining.slice(0, -1) : remaining;
  const display = hasSpan ? [visible[0], ...evenRemaining] : evenRemaining;

  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: 8, margin: "14px 0",
    }}>
      {display.map((photo, i) => (
        <div key={photo.src} style={{
          borderRadius: 10, overflow: "hidden",
          background: dark ? "rgba(1,1,255,0.1)" : "#e8eaff",
          border: `1px solid ${dark ? "rgba(1,1,255,0.2)" : "#d0d4f0"}`,
          gridColumn: i === 0 && hasSpan ? "1 / span 2" : "auto",
        }}>
          <img
        loading="lazy"
        decoding="async"
            src={photo.src}
            alt={photo.alt}
            onError={() => {
              const originalIndex = photos.findIndex(p => p.src === photo.src);
              setFailed(prev => new Set([...prev, originalIndex]));
            }}
            style={{ width: "100%", aspectRatio: i === 0 && hasSpan ? "16 / 10" : "1 / 1", objectFit: "cover", objectPosition: "center 35%", display: "block" }}
          />
        </div>
      ))}
    </div>
  );
}




// ─── County Detail Popup ──────────────────────────────────────────────────────
// Simple, one-tap deeper info. Used by Market "Communities we serve" and reusable elsewhere.
function marketStopsForCounty(countyName: string, cities: string[]): { city: string; times: string[] }[] {
  return cities.map(city => {
    const times = new Set<string>();
    Object.entries(MARKET_SCHEDULE_DATA.stops).forEach(([date, stops]) => {
      stops.forEach(st => {
        const loc = st.location.split("—")[0].trim().replace("Mt. View","Mountain View");
        if (loc.toLowerCase().startsWith(city.toLowerCase())) {
          const d = new Date(date + "T12:00:00");
          times.add(`${d.toLocaleDateString("en-US",{weekday:"short"})} ${d.getDate()} · ${st.time}`);
        }
      });
    });
    return { city, times: [...times] };
  });
}

function CountyDetailPopup({ county, slug, cities, onClose }: { county: string; slug: string; cities: string[]; onClose: () => void }) {
  const programs = PROGRAMS.filter(p => (COUNTY_PROGRAM_MAP[slug] ?? []).includes(p.slug));
  const stops = marketStopsForCounty(county, cities);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <ModalPortal>
    <div onClick={onClose} role="dialog" aria-modal="true" aria-label={`${county} details`}
      style={{ position: "fixed", inset: 0, zIndex: 600, background: "rgba(10,22,40,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: "white", borderRadius: 16, padding: 22, maxWidth: 420, width: "100%", maxHeight: "85vh", overflowY: "auto", boxShadow: "0 24px 64px rgba(0,0,0,0.4)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
          <div>
            <p style={{ color: T.maroon, fontSize: 13, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.12em", margin: "0 0 4px" }}>Community Market</p>
            <h4 style={{ color: T.textPrimary, fontWeight: 800, fontSize: 20, margin: 0, fontFamily: "'Space Grotesk', sans-serif" }}>{county}</h4>
          </div>
          <button onClick={onClose} aria-label="Close" style={{ background: T.void, border: `1px solid ${T.border}`, borderRadius: 8, width: 36, height: 36, fontSize: 20, cursor: "pointer", color: T.textPrimary }}>×</button>
        </div>
        <p style={{ color: T.maroon, fontSize: 13, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.12em", margin: "12px 0 8px" }}>Market stops this month</p>
        {stops.map(st => (
          <div key={st.city} style={{ background: "#F5F5FF", border: `1px solid #dcdcf5`, borderRadius: 10, padding: "10px 12px", marginBottom: 6 }}>
            <p style={{ color: T.blue, fontWeight: 800, fontSize: 14, margin: "0 0 4px" }}>{st.city}</p>
            {st.times.length > 0
              ? st.times.map(t => <p key={t} style={{ color: "#374151", fontSize: 12, margin: "2px 0" }}>{t}</p>)
              : <p style={{ color: T.textMuted, fontSize: 12, margin: 0, fontStyle: "italic" }}>Check the schedule for upcoming dates</p>}
          </div>
        ))}
        <p style={{ color: T.maroon, fontSize: 13, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.12em", margin: "14px 0 8px" }}>Other CADC services in {county}</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {programs.map(p => <a key={p.slug} href={`/?county=${slug}&program=${p.slug}`} style={{ background: T.blueLight, color: T.blue, padding: "6px 11px", borderRadius: 8, fontSize: 12, fontWeight: 700, textDecoration: "none" }}>{p.icon} {p.shortName}</a>)}
        </div>
        <div style={{ marginTop: 16, display: "flex", gap: 8 }}>
          <a href="tel:+15803745518" style={{ flex: 1, textAlign: "center", background: T.maroon, color: "white", padding: "11px", borderRadius: 8, fontWeight: 800, fontSize: 13, textDecoration: "none" }}>📞 Call the Market</a>
          <a href={`/?county=${slug}`} style={{ flex: 1, textAlign: "center", background: "white", border: `1px solid ${T.blue}`, color: T.blue, padding: "11px", borderRadius: 8, fontWeight: 800, fontSize: 13, textDecoration: "none" }}>See county →</a>
        </div>
      </div>
    </div>
    </ModalPortal>
  );
}

const MARKET_COUNTIES: { county: string; slug: string; cities: string[] }[] = [
  { county: "Beckham County",     slug: "beckham",     cities: [] },
  { county: "Canadian County",    slug: "canadian",    cities: [] },
  { county: "Comanche County",    slug: "comanche",    cities: [] },
  { county: "Cotton County",      slug: "cotton",      cities: [] },
  { county: "Jefferson County",   slug: "jefferson",   cities: [] },
  { county: "Kiowa County",       slug: "kiowa",       cities: [] },
  { county: "Roger Mills County", slug: "roger-mills", cities: [] },
  { county: "Tillman County",     slug: "tillman",     cities: [] },
  { county: "Washita County",     slug: "washita",     cities: [] },
];

function MarketCommunities() {
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const close = useCallback(() => setOpenIdx(null), []);
  return (
    <>
      <p className="cadc-note" style={{ margin: "0 0 8px" }}>Tap a county for stop days, times, and other services nearby.</p>
      <div className="cadc-stack">
        {MARKET_COUNTIES.map((r, i) => (
          <button key={r.county} onClick={() => setOpenIdx(i)} className="cadc-card-sm"
            style={{ textAlign: "left", cursor: "pointer", width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}
            aria-label={`${r.county} — see market stop details`}>
            <span>
              <span className="cadc-card-title" style={{ display: "block", margin: "0 0 2px" }}>{r.county}</span>
              <span style={{ fontSize: 12, color: "#374151" }}>{r.cities.join(" · ")}</span>
            </span>
            <span aria-hidden="true" style={{ color: T.blue, fontWeight: 800, fontSize: 18 }}>›</span>
          </button>
        ))}
      </div>
      {openIdx !== null && <CountyDetailPopup {...MARKET_COUNTIES[openIdx]} onClose={close} />}
    </>
  );
}


// Staff & Leadership — editable from /admin
// Rank a job title so directories always read top-down by position.
function titleRank(title: string): number {
  const t = title.toLowerCase();
  if (t.includes("executive director")) return 0;
  if (t.includes("chief") || t.includes("cfo")) return 1;
  if (t.includes("human resources") || t.includes("hr director")) return 2;
  if (t.includes("director")) return 3;
  if (t.includes("manager") || t.includes("coordinator") || t.includes("supervisor") || t.includes("officer")) return 4;
  if (t.includes("secretary") || t.includes("assistant") || t.includes("bookkeeper")) return 5;
  return 6;
}

const STAFF_PHOTOS: Record<string, string> = {
  "Leslea Hixson": "/images/staff/staff-leslea-hixson.jpg",
  "Robin Harris": "/images/head-start/staff/staff-robin-harris.jpg",
  "Terry Collom": "/images/staff/staff-terry-collom.jpg",
  "Suzi Fletcher": "/images/staff/staff-suzi-fletcher.jpg",
  "Gilbert Nuncio": "/images/staff/staff-gilbert-nuncio.jpg",
  "Robert Meador": "/images/staff/staff-robert-meador.jpg",
  "Laura Vardell": "/images/staff/staff-laura-vardell.jpg",
  "Scott Fraley": "/images/staff/staff-scott-fraley-headshot.jpg",
  "Kristie Jackson": "/images/staff/staff-kristie-jackson.jpg",
  "Marty Martin": "/images/staff/staff-marty-martin.jpg",
  "Tiffany Camero": "/images/staff/staff-tiffany-camero.jpg",
  "Sarah Perez": "/images/staff/staff-sarah-perez.jpg",
};

function StaffList() {
  const { staff } = useCms();
  const sorted = staff.map((p, i) => ({ p, i })).sort((a, b) => titleRank(a.p.title) - titleRank(b.p.title) || a.i - b.i).map(x => x.p);
  return (
    <div className="cadc-stack">
      {sorted.map(p => (
        <div key={p.name + p.title} className="cadc-card-sm" style={{ display: "flex", gap: 14, alignItems: "center" }}>
          {STAFF_PHOTOS[p.name]
            ? <img src={STAFF_PHOTOS[p.name]} alt={p.name} loading="lazy" decoding="async" style={{ width: 72, height: 72, borderRadius: "50%", objectFit: "cover", objectPosition: p.name === "Laura Vardell" ? "center 62%" : "center 25%", flexShrink: 0, border: "2px solid #d8dcf2" }} />
            : <div aria-hidden="true" style={{ width: 72, height: 72, borderRadius: "50%", background: "#eef0fb", color: "#0101FF", fontWeight: 800, fontSize: 22, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{p.name.split(" ").map(w => w[0]).join("")}</div>}
          <div>
            <p className="cadc-card-title">{p.name}</p>
            <p>{p.title}</p>
            {p.phone && <a href={`tel:+1${p.phone.replace(/\D/g,"")}`} className="cadc-link" style={{display:"block"}}>{p.phone}</a>}
            {p.email && <a href={`mailto:${p.email}`} className="cadc-link" style={{display:"block"}}>{p.email}</a>}
          </div>
        </div>
      ))}
    </div>
  );
}


// ─── Program Quick-Action CTAs ────────────────────────────────────────────────
// The single most important action a visitor wants from each program landing.
// Shows as a prominent button strip at the top of the program content panel.

const PROGRAM_CTAS: Record<string, { label: string; icon: string; href?: string; areaId?: string; desc: string }[]> = {
  "head-start": [
    { label: "Apply Now", icon: "📝", href: "https://www.childplus.net/apply/en-us/A64D6EA2F03A47EEF3D75C9197CE5727/1E6D5387820CDA26B0DE2EDC09C58447", desc: "Start your child's application" },
    { label: "Who Qualifies", icon: "✅", areaId: "enrollment", desc: "Check eligibility" },
  ],
  "transit": [
    { label: "Schedule a Ride", icon: "📞", href: "tel:+15803352691", desc: "Call (580) 335-2691" },
    { label: "View Fares", icon: "💲", areaId: "fares", desc: "See pricing" },
  ],
  "weatherization": [
    { label: "Apply Online", icon: "📝", href: "https://ok.mywaplink.org/", desc: "Oklahoma WAP application" },
    { label: "Check Eligibility", icon: "✅", areaId: "eligibility-weath", desc: "Income guidelines" },
  ],
  "senior-meals": [
    { label: "View Menu", icon: "📋", areaId: "sn-menu", desc: "This month's meals" },
    { label: "Find a Site", icon: "📍", areaId: "congregate", desc: "6 dining locations" },
  ],
  "community-market": [
    { label: "See Schedule", icon: "📅", areaId: "market-schedule", desc: "Monthly stop schedule" },
    { label: "Call Scott", icon: "📞", href: "tel:+15803745518", desc: "580-374-5518" },
  ],
  "tax-help": [
    { label: "What to Bring", icon: "📎", areaId: "vita-bring", desc: "Required documents" },
    { label: "Call to Schedule", icon: "📞", href: "tel:+15803355588", desc: "580-335-5588" },
  ],
  "employment": [
    { label: "View Openings", icon: "💼", href: "https://www.facebook.com/share/1Ei1cCmz46/?mibextid=wwXIfr", desc: "CADC on Facebook" },
  ],
  "advantage": [
    { label: "Check Eligibility", icon: "✅", areaId: "adv-eligibility", desc: "SoonerCare required" },
    { label: "Apply by Phone", icon: "📞", areaId: "adv-apply", desc: "Call your nearest office" },
  ],
  "board": [
    { label: "Staff Directory", icon: "👤", areaId: "leadership", desc: "All program directors" },
    { label: "Policy Council", icon: "📋", areaId: "policy-council", desc: "Get involved" },
  ],
};

function ProgramCTABar({ slug, onSelectArea }: { slug: string; onSelectArea: (id: string) => void }) {
  const ctas = PROGRAM_CTAS[slug];
  if (!ctas || ctas.length === 0) return null;
  return (
    <div style={{
      display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 20,
    }}>
      {ctas.map(cta => (
        cta.href
          ? <a key={cta.label} href={cta.href}
              target={cta.href.startsWith("http") ? "_blank" : undefined}
              rel={cta.href.startsWith("http") ? "noopener noreferrer" : undefined}
              style={{
                flex: "1 1 auto", display: "flex", flexDirection: "column", alignItems: "center",
                gap: 4, padding: "12px 16px", borderRadius: 12, textDecoration: "none",
                background: T.blue, color: "white",
                fontWeight: 800, fontSize: 14, letterSpacing: "0.02em",
                boxShadow: "0 4px 16px rgba(1,1,255,0.25)",
                transition: "transform 0.15s ease, box-shadow 0.15s ease",
              }}
              onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = "0 8px 24px rgba(1,1,255,0.35)"; }}
              onMouseLeave={e => { e.currentTarget.style.transform = ""; e.currentTarget.style.boxShadow = "0 4px 16px rgba(1,1,255,0.25)"; }}
            >
              <span style={{ fontSize: 22 }}>{cta.icon}</span>
              <span>{cta.label}</span>
              <span style={{ fontSize: 13, fontWeight: 500, opacity: 0.8 }}>{cta.desc}</span>
            </a>
          : <button key={cta.label} onClick={() => onSelectArea(cta.areaId!)}
              style={{
                flex: "1 1 auto", display: "flex", flexDirection: "column", alignItems: "center",
                gap: 4, padding: "12px 16px", borderRadius: 12, border: `2px solid ${T.blue}`,
                background: "white", color: T.blue, cursor: "pointer",
                fontWeight: 800, fontSize: 14, letterSpacing: "0.02em",
                boxShadow: "0 4px 16px rgba(1,1,255,0.1)",
                transition: "transform 0.15s ease, box-shadow 0.15s ease, background 0.15s ease",
                fontFamily: "inherit",
              }}
              onMouseEnter={e => { e.currentTarget.style.background = T.blueLight; e.currentTarget.style.transform = "translateY(-2px)"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "white"; e.currentTarget.style.transform = ""; }}
            >
              <span style={{ fontSize: 22 }}>{cta.icon}</span>
              <span>{cta.label}</span>
              <span style={{ fontSize: 13, fontWeight: 500, opacity: 0.6 }}>{cta.desc}</span>
            </button>
      ))}
    </div>
  );
}

// ─── Transit Ride Section — shows booking form or simple CTA based on feature flag
function TransitRideSection() {
  const { features } = useCms();
  if (features?.transitBooking) return <TransitBookingForm />;
  return (
    <div className="cadc-light-content">
      <p>Red River Transportation provides rural public transit across Southwest Oklahoma. Call to schedule rides to medical appointments, dialysis, work, shopping, and more.</p>
      <div className="cadc-card">
        <p className="cadc-label">Schedule a ride</p>
        <a href="tel:+15803352691" className="cadc-btn">📞 (580) 335-2691</a>
        <p className="cadc-note">Spanish-speaking staff available. ADA equipped vehicles.</p>
        <a href="mailto:gnuncio@cadcok.org" className="cadc-link" style={{display:"block",marginTop:8}}>✉️ gnuncio@cadcok.org</a>
      </div>
      <p className="cadc-label" style={{ marginTop: 8 }}>Counties served — call your county's office</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 10 }}>
        {[
          ["Beckham","580-928-2199"],["Caddo","580-928-2199"],["Canadian","580-928-2199"],["Comanche","580-335-2691"],
          ["Cotton","580-757-2235"],["Custer","580-335-2691"],["Jefferson","580-757-2235"],["Kiowa","580-335-2691|580-928-2199"],
          ["Roger Mills","580-928-2199"],["Stephens","580-757-2235"],["Tillman","580-335-2691"],["Washita","580-928-2199"],
        ].map(([county, phone]) => (
          <div key={county} className="cadc-card-sm" style={{ border: "1.5px solid #E4E4FF" }}>
            <p className="cadc-card-title">{county} County</p>
            {phone.split("|").map(ph => (
              <a key={ph} href={`tel:+1${ph.replace(/\D/g,"")}`} style={{ display: "block", color: "#0101FF", fontWeight: 800, fontSize: 17, textDecoration: "none" }}>📞 {ph}</a>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Transit Booking Form ─────────────────────────────────────────────────────
function TransitBookingForm() {
  const [form, setForm] = useState({ name: "", phone: "", pickupAddress: "", destination: "", requestedDate: "", requestedTime: "", accessibility: "none", notes: "" });
  const [state, setState] = useState<"idle"|"sending"|"done"|"err">("idle");
  const f = (k: string) => (e: React.ChangeEvent<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>) => setForm(p => ({ ...p, [k]: e.target.value }));
  async function submit() {
    if (!form.name || !form.phone || !form.pickupAddress || !form.destination || !form.requestedDate) { setState("err"); return; }
    setState("sending");
    const r = await fetch("/api/cms/bookings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) }).catch(() => null);
    setState(r?.ok ? "done" : "err");
  }
  if (state === "done") return (
    <div className="cadc-light-content">
      <div style={{ background: "#F0FFF4", border: "1.5px solid #059669", borderRadius: 14, padding: "28px 20px", textAlign: "center" as const }}>
        <div style={{ fontSize: 40, marginBottom: 12, lineHeight: 1, display: "block" }}>✅</div>
        <div style={{ fontWeight: 800, color: "#059669", fontSize: 17, marginBottom: 8, display: "block" }}>Ride request received!</div>
        <div style={{ fontSize: 13, color: "#374151", lineHeight: 1.6, display: "block" }}>Gilbert's team will confirm your ride by phone. Questions? Call <a href="tel:+15803352691" style={{ color: T.blue, fontWeight: 700 }}>(580) 335-2691</a>.</div>
      </div>
    </div>
  );
  return (
    <div className="cadc-light-content">
      <p style={{marginBottom:16}}>Request a ride online and Gilbert's team will confirm by phone. You can also call directly at <a href="tel:+15803352691" className="cadc-link">(580) 335-2691</a>.</p>
      {state === "err" && <div style={{ fontSize: 13, color: "#CC0000", fontWeight: 700, marginBottom: 14, padding: "12px 16px", background: "#FFF0F0", borderRadius: 10, border: "1px solid #FCA5A5" }}>Please fill in all required fields.</div>}
      <div style={{ background: "white", border: "1.5px solid #E2E8F0", borderRadius: 16, padding: "22px 18px", boxShadow: "0 2px 12px rgba(0,0,0,0.08)" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Your name <span style={{ color: "#CC0000", marginLeft: 2 }}>*</span></label><input style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.name} onChange={f("name")} placeholder="Full name" /></div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Phone number <span style={{ color: "#CC0000", marginLeft: 2 }}>*</span></label><input style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} type="tel" value={form.phone} onChange={f("phone")} placeholder="(580) 000-0000" /></div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Pickup address <span style={{ color: "#CC0000", marginLeft: 2 }}>*</span></label><input style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.pickupAddress} onChange={f("pickupAddress")} placeholder="Street address, city" /></div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Destination <span style={{ color: "#CC0000", marginLeft: 2 }}>*</span></label><input style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.destination} onChange={f("destination")} placeholder="Where are you going?" /></div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 0 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Date <span style={{ color: "#CC0000", marginLeft: 2 }}>*</span></label><input style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} type="date" value={form.requestedDate} onChange={f("requestedDate")} /></div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 0 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Preferred time</label><input style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} type="time" value={form.requestedTime} onChange={f("requestedTime")} /></div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16, marginTop: 14 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Accessibility needs</label>
          <select style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.accessibility} onChange={f("accessibility")}>
            <option value="none">None needed</option>
            <option value="wheelchair">Wheelchair lift needed</option>
            <option value="walker">Walker / mobility aid</option>
            <option value="oxygen">Oxygen equipment</option>
            <option value="other">Other — explain in notes</option>
          </select>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Additional notes</label><textarea style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.notes} onChange={f("notes")} placeholder="Anything else Gilbert's team should know" /></div>
        <button style={{ width: "100%", background: "#CC0000", color: "white", border: "none", borderRadius: 12, padding: "16px 20px", fontSize: 16, fontWeight: 800, cursor: "pointer", fontFamily: "inherit", marginTop: 20, display: "block", letterSpacing: "0.02em" }} onClick={submit} disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Submit Ride Request →"}</button>
        <p style={{ fontSize: 13, color: "#4B5563", textAlign: "center" as const, marginTop: 10, lineHeight: 1.5, display: "block" }}>Spanish-speaking staff available · ADA vehicles on all routes</p>
      </div>
    </div>
  );
}

// ─── Intake Lead Section — shows follow-up form or just content based on feature flag
function IntakeLeadSection({ program, step, children }: { program: string; step: string; children: React.ReactNode }) {
  const { features } = useCms();
  if (features?.intakeLeads) return <IntakeLeadForm program={program} step={step}>{children}</IntakeLeadForm>;
  return <>{children}</>;
}

// ─── Intake Lead Capture Form ─────────────────────────────────────────────────
function IntakeLeadForm({ program, step, children }: { program: string; step: string; children: React.ReactNode }) {
  const [form, setForm] = useState({ name: "", phone: "", email: "", county: "" });
  const [state, setState] = useState<"idle"|"sending"|"done"|"err"|"dismissed">("idle");
  const f = (k: string) => (e: React.ChangeEvent<HTMLInputElement|HTMLSelectElement>) => setForm(p => ({ ...p, [k]: e.target.value }));
  async function submit() {
    if (!form.name.trim()) { setState("err"); return; }
    if (!form.phone.trim() && !form.email.trim()) { setState("err"); return; }
    setState("sending");
    await fetch("/api/cms/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, program, step, _gotcha: "" }) }).catch(() => {});
    setState("done");
  }
  return (
    <div>
      {children}
      {state === "dismissed" ? null : state === "done" ? (
        <div style={{ marginTop: 16, background: "#F0FFF4", border: "1.5px solid #059669", borderRadius: 14, padding: "24px 20px", textAlign: "center" as const }}>
          <div style={{ fontSize: 36, marginBottom: 10 }}>✅</div>
          <div style={{ fontWeight: 800, color: "#059669", fontSize: 16, marginBottom: 6 }}>Got it — we'll be in touch.</div>
          <div style={{ fontSize: 13, color: "#374151", lineHeight: 1.6 }}>A CADC staff member will reach out to help you through the process.</div>
        </div>
      ) : (
        <div style={{ marginTop: 16, background: "#F0F4FF", border: "1.5px solid #0101FF", borderRadius: 16, padding: "20px 18px" }}>
          {/* Header row with dismiss */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 }}>
            <p style={{ fontSize: 14, fontWeight: 800, color: "#111827", margin: 0 }}>Want us to follow up with you?</p>
            <button onClick={() => setState("dismissed")} aria-label="Dismiss" style={{ background: "none", border: "none", cursor: "pointer", color: "#4B5563", fontSize: 18, lineHeight: 1, padding: "0 0 0 8px", fontFamily: "inherit" }}>✕</button>
          </div>
          <p style={{ fontSize: 12, color: "#374151", margin: "0 0 16px", lineHeight: 1.5 }}>Leave your name and contact info and a CADC staff member will reach out to help you through the process.</p>
          {state === "err" && (
            <div style={{ fontSize: 12, color: "#CC0000", fontWeight: 700, marginBottom: 12, padding: "10px 14px", background: "#FFF0F0", borderRadius: 8, border: "1px solid #FCA5A5" }}>
              Please enter your name and at least a phone number or email.
            </div>
          )}
          {/* Name — required */}
          <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 12 }}>
            <label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block" }}>Full name <span style={{ color: "#CC0000" }}>*</span></label>
            <input style={{ width: "100%", fontSize: 15, padding: "12px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "white", outline: "none", display: "block" }} value={form.name} onChange={f("name")} placeholder="First and last name" />
          </div>
          {/* Phone — required if no email */}
          <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 12 }}>
            <label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block" }}>Phone number <span style={{ color: "#CC0000" }}>*</span></label>
            <input style={{ width: "100%", fontSize: 15, padding: "12px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "white", outline: "none", display: "block" }} type="tel" value={form.phone} onChange={f("phone")} placeholder="(580) 000-0000" />
          </div>
          {/* Email — optional but encouraged */}
          <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 12 }}>
            <label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block" }}>Email <span style={{ fontSize: 13, color: "#4B5563", fontWeight: 400 }}>(optional)</span></label>
            <input style={{ width: "100%", fontSize: 15, padding: "12px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "white", outline: "none", display: "block" }} type="email" value={form.email} onChange={f("email")} placeholder="you@email.com" />
          </div>
          {/* County */}
          <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 18 }}>
            <label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block" }}>Your county <span style={{ fontSize: 13, color: "#4B5563", fontWeight: 400 }}>(optional)</span></label>
            <select style={{ width: "100%", fontSize: 15, padding: "12px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "white", outline: "none", display: "block" }} value={form.county} onChange={f("county")}>
              <option value="">Select county</option>
              {["Beckham","Canadian","Comanche","Cotton","Jefferson","Kiowa","Roger Mills","Tillman","Washita","Caddo","Custer","Grady","Greer","Harmon","Jackson","McClain","Stephens","Garvin"].map(c => <option key={c} value={c.toLowerCase()}>{c}</option>)}
            </select>
          </div>
          <button style={{ width: "100%", background: "#CC0000", color: "white", border: "none", borderRadius: 12, padding: "15px 20px", fontSize: 15, fontWeight: 800, cursor: "pointer", fontFamily: "inherit", display: "block", letterSpacing: "0.02em" }} onClick={submit} disabled={state === "sending"}>
            {state === "sending" ? "Sending…" : "Request a Follow-Up Call →"}
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Head Start FAQ Accordion ─────────────────────────────────────────────────
const HS_FAQS = [
  { q: "Who qualifies for Early Head Start and Head Start?", a: "EHS serves pregnant mothers and children from birth to age 3. Head Start serves children ages 3–5. Children are automatically eligible if they are in foster care, unhoused, or from families who receive Public Assistance (SNAP, SSI, or TANF). Enrollment is based on a points system — all families are encouraged to apply." },
  { q: "What do I need to bring to apply?", a: "Birth certificate or proof of birth, proof of residency, proof of SNAP/SSI/TANF if applicable, SoonerCare or insurance info, proof of income if no SNAP, immunization record, proof of disability or special services if applicable, and foster care documents if applicable." },
  { q: "Are children with disabilities or special needs accepted?", a: "Yes. Up to 10% of enrollment is reserved for children with disabilities regardless of income. We coordinate with school districts and specialists to provide appropriate services through an IEP or IFSP." },
  { q: "Can parents apply to work at CADC Head Start?", a: "Yes. CADC actively hires from the communities we serve. View open positions on the CADC Facebook page or call 580-335-5588." },
  { q: "How can parents or community members get involved?", a: "Just show up at any center — no call or appointment needed. Parents, grandparents, neighbors, and local volunteers are all welcome. Every hour you contribute counts as an in-kind donation that helps keep the program free for families." },
  { q: "What should I expect during a home visit?", a: "CADC attempts two home visits per year per family. Your Center Staff will work with you on goals, connect you to resources, and discuss your child's development. If a home visit isn't possible, an alternative location can be arranged." },
  { q: "How does Head Start support my child's health?", a: "CADC provides vision, hearing, and mental health screenings. Other screenings — including dental exams — are the parent's responsibility, though we will help direct you to the right resources. Children with conditions such as asthma must have an inhaler on-site." },
  { q: "What if my child has allergies or special dietary needs?", a: "A doctor's note is required specifying the allergy and approved food substitutes. Centers maintain allergy records for every enrolled child and accommodate needs through our CACFP-compliant meal program." },
  { q: "I need a new parent handbook or school calendar. What do I do?", a: "Contact your child's center directly. Each center can provide current handbooks and calendars. You can also find updates through your classroom's private Facebook page." },
];

function HeadStartFAQ() {
  const { features } = useCms();
  const [open, setOpen] = useState<number | null>(null);

  if (!features?.faqAccordion) return (
    <div className="cadc-light-content">
      <p>Answers to the questions families ask us every day.</p>
      <div className="cadc-stack">
        {HS_FAQS.map(item => (
          <div key={item.q} className="cadc-card-sm">
            <p className="cadc-card-title">{item.q}</p>
            <p>{item.a}</p>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="cadc-light-content">
      <p>Answers to the questions families ask us every day. Tap a question to expand it.</p>
      <div style={{ marginTop: 12 }}>
        {HS_FAQS.map((item, i) => (
          <div key={i} style={{ borderBottom: `1px solid ${T.border}`, overflow: "hidden" }}>
            <button
              onClick={() => setOpen(open === i ? null : i)}
              style={{ width: "100%", textAlign: "left", background: "none", border: "none", padding: "14px 4px", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, fontFamily: "inherit" }}>
              <span style={{ fontWeight: 700, fontSize: 14, color: T.textPrimary, lineHeight: 1.4, flex: 1 }}>{item.q}</span>
              <span style={{ color: T.blue, fontWeight: 800, fontSize: 18, flexShrink: 0, transform: open === i ? "rotate(45deg)" : "none", transition: "transform 0.2s ease" }}>+</span>
            </button>
            {open === i && (
              <div style={{ padding: "0 4px 14px", fontSize: 14, color: T.textMuted, lineHeight: 1.6 }}>
                {item.a}
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="cadc-card" style={{ marginTop: 16 }}>
        <p className="cadc-label">Still have questions?</p>
        <a href="tel:+15803355588" className="cadc-link">Call us at 580-335-5588</a>
        <a href="tel:+15807263343" className="cadc-link" style={{ display: "block", marginTop: 6 }}>Head Start direct: 580-726-3343</a>
      </div>
    </div>
  );
}

// ─── Board Docs Section (gated behind boardPortal feature) ────────────────────
function BoardDocsSectionGated() {
  const { features } = useCms();
  if (!features?.boardPortal) return (
    <div className="cadc-light-content">
      <div className="cadc-card" style={{ textAlign: "center", padding: 28 }}>
        <p style={{ fontSize: 28, margin: "0 0 8px" }}>📄</p>
        <p style={{ fontWeight: 700, margin: "0 0 6px" }}>Board documents coming soon.</p>
        <p style={{ fontSize: 13, color: "#374151", margin: 0 }}>Agendas, minutes, and resolutions will be posted here.</p>
      </div>
      <div className="cadc-card">
        <p className="cadc-label">Questions about board documents</p>
        <a href="tel:+15803355588" className="cadc-link">580-335-5588</a>
        <a href="mailto:tcamero@cadcok.org" className="cadc-link" style={{ display: "block", marginTop: 6 }}>tcamero@cadcok.org</a>
      </div>
    </div>
  );
  return <BoardDocsPanel />;
}

// ─── Shared form hook ─────────────────────────────────────────────────────────
async function submitLead(payload: Record<string, string>, program: string, step: string) {
  return fetch("/api/cms/leads", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, program, step, _gotcha: "" }),
  }).catch(() => null);
}

// ─── 1. Universal Service Screener ────────────────────────────────────────────
function ServiceScreenerForm() {
  const { features } = useCms();
  const [form, setForm] = useState({ county: "", householdSize: "", income: "", hasChildren: "", age60plus: "", ownRent: "" });
  const [results, setResults] = useState<string[] | null>(null);
  const [state, setState] = useState<"idle"|"done">("idle");
  const f = (k: string) => (e: React.ChangeEvent<HTMLSelectElement>) => setForm(p => ({ ...p, [k]: e.target.value }));

  if (!features?.formServiceScreener) return null;

  function screen() {
    const programs: string[] = [];
    if (form.hasChildren === "yes-0-3") programs.push("Early Head Start");
    if (form.hasChildren === "yes-3-5") programs.push("Head Start");
    if (form.hasChildren === "yes-0-3" || form.hasChildren === "yes-3-5") programs.push("Head Start & Early Head Start");
    if (parseInt(form.householdSize) > 0 && form.ownRent !== "") programs.push("Weatherization Assistance");
    if (form.age60plus === "yes") programs.push("Senior Nutrition / Congregate Meals");
    if (form.age60plus === "yes") programs.push("Advantage Home Delivered Meals");
    if (form.county !== "") programs.push("Red River Transportation");
    if (form.income !== "" && parseInt(form.income) < 40000) programs.push("Community Market");
    const unique = [...new Set(programs)];
    setResults(unique);
    submitLead({ ...form, matchedPrograms: unique.join(", ") }, "service-screener", "screener-complete");
    setState("done");
  }

  if (state === "done" && results) return (
    <div className="cadc-light-content">
      <div style={{ background: "#F0FFF4", border: "1.5px solid #059669", borderRadius: 14, padding: "28px 20px", textAlign: "center" as const }}>
        <div style={{ fontSize: 40, marginBottom: 12, lineHeight: 1, display: "block" }}>🎯</div>
        <div style={{ fontWeight: 800, color: "#059669", fontSize: 17, marginBottom: 8, display: "block" }}>Based on your answers, you may qualify for:</div>
        <div style={{ marginTop: 12, textAlign: "left" }}>
          {results.map(r => <div key={r} style={{ padding: "8px 0", borderBottom: "1px solid #D1FAE5", fontWeight: 600, fontSize: 14, color: "#111827" }}>✓ {r}</div>)}
        </div>
        <p style={{ fontSize: 12, color: "#374151", margin: "14px 0 0", textAlign: "left" }}>Eligibility is determined by CADC staff. Call to confirm and start the process.</p>
      </div>
      <a href="tel:+15803355588" className="cadc-btn" style={{ display: "block", textAlign: "center", marginTop: 14 }}>📞 Call CADC — 580-335-5588</a>
      <button style={{ width: "100%", marginTop: 10, background: "white", color: T.blue, border: `1.5px solid ${T.blue}`, borderRadius: 10, padding: "12px", fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }} onClick={() => { setState("idle"); setResults(null); }}>Start Over</button>
    </div>
  );

  return (
    <div className="cadc-light-content">
      <p style={{marginBottom:16}}>Answer 6 quick questions and we'll show you which CADC programs you may qualify for.</p>
      <div style={{ background: "white", border: "1.5px solid #E2E8F0", borderRadius: 16, padding: "22px 18px", boxShadow: "0 2px 12px rgba(0,0,0,0.08)" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Your county <span style={{ color: "#CC0000", marginLeft: 2 }}>*</span></label>
          <select style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.county} onChange={f("county")}>
            <option value="">Select county</option>
            {["Beckham","Caddo","Canadian","Comanche","Cotton","Custer","Garvin","Grady","Greer","Harmon","Jackson","Jefferson","Kiowa","McClain","Roger Mills","Stephens","Tillman","Washita"].map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Household size <span style={{ color: "#CC0000", marginLeft: 2 }}>*</span></label>
          <select style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.householdSize} onChange={f("householdSize")}>
            <option value="">Select</option>
            {["1","2","3","4","5","6","7","8+"].map(n => <option key={n} value={n}>{n} {n === "1" ? "person" : "people"}</option>)}
          </select>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Approximate annual household income</label>
          <select style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.income} onChange={f("income")}>
            <option value="">Select range</option>
            <option value="15000">Under $15,000</option>
            <option value="25000">$15,000 – $25,000</option>
            <option value="35000">$25,000 – $35,000</option>
            <option value="50000">$35,000 – $50,000</option>
            <option value="75000">Over $50,000</option>
          </select>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Children in your household?</label>
          <select style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.hasChildren} onChange={f("hasChildren")}>
            <option value="">Select</option>
            <option value="yes-0-3">Yes — under age 3 or pregnant</option>
            <option value="yes-3-5">Yes — ages 3 to 5</option>
            <option value="yes-older">Yes — school age or older</option>
            <option value="no">No children</option>
          </select>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Anyone in household age 60 or older?</label>
          <select style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.age60plus} onChange={f("age60plus")}>
            <option value="">Select</option>
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Do you own or rent your home?</label>
          <select style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.ownRent} onChange={f("ownRent")}>
            <option value="">Select</option>
            <option value="own">Own</option>
            <option value="rent">Rent</option>
            <option value="other">Other / not applicable</option>
          </select>
        </div>
        <button style={{ width: "100%", background: "#CC0000", color: "white", border: "none", borderRadius: 12, padding: "16px 20px", fontSize: 16, fontWeight: 800, cursor: "pointer", fontFamily: "inherit", marginTop: 20, display: "block", letterSpacing: "0.02em" }} onClick={screen} disabled={!form.county || !form.householdSize}>See My Results →</button>
      </div>
    </div>
  );
}

// ─── 2. Head Start Pre-Enrollment Form ───────────────────────────────────────
function HeadStartPreEnrollForm() {
  const { features } = useCms();
  const [form, setForm] = useState({ parentName: "", phone: "", county: "", childDob: "", centerPref: "", receiving: "", specialNeeds: "" });
  const [state, setState] = useState<"idle"|"sending"|"done"|"err">("idle");
  const f = (k: string) => (e: React.ChangeEvent<HTMLInputElement|HTMLSelectElement>) => setForm(p => ({ ...p, [k]: e.target.value }));

  if (!features?.formHeadStartPreEnroll) return null;

  if (state === "done") return (
    <div className="cadc-light-content">
      <div style={{ background: "#F0FFF4", border: "1.5px solid #059669", borderRadius: 14, padding: "28px 20px", textAlign: "center" as const }}>
        <div style={{ fontSize: 40, marginBottom: 12, lineHeight: 1, display: "block" }}>✅</div>
        <div style={{ fontWeight: 800, color: "#059669", fontSize: 17, marginBottom: 8, display: "block" }}>We received your interest!</div>
        <div style={{ fontSize: 13, color: "#374151", lineHeight: 1.6, display: "block" }}>A Head Start staff member will call you soon. Questions? Call Robin Harris at <a href="tel:+15807263343" style={{ color: T.blue, fontWeight: 700 }}>580-726-3343</a>.</div>
      </div>
    </div>
  );

  return (
    <div className="cadc-light-content">
      <p style={{marginBottom:16}}>Not ready to apply through ChildPlus yet? Let us know you're interested and we'll reach out to walk you through the process.</p>
      {state === "err" && <div style={{ fontSize: 13, color: "#CC0000", fontWeight: 700, marginBottom: 14, padding: "12px 16px", background: "#FFF0F0", borderRadius: 10, border: "1px solid #FCA5A5" }}>Please fill in your name and phone number.</div>}
      <div style={{ background: "white", border: "1.5px solid #E2E8F0", borderRadius: 16, padding: "22px 18px", boxShadow: "0 2px 12px rgba(0,0,0,0.08)" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Your name <span style={{ color: "#CC0000", marginLeft: 2 }}>*</span></label><input style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.parentName} onChange={f("parentName")} placeholder="Parent or guardian name" /></div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Phone number <span style={{ color: "#CC0000", marginLeft: 2 }}>*</span></label><input style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} type="tel" value={form.phone} onChange={f("phone")} placeholder="(580) 000-0000" /></div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>County</label>
          <select style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.county} onChange={f("county")}>
            <option value="">Select county</option>
            {["Beckham","Canadian","Comanche","Cotton","Jefferson","Kiowa","Roger Mills","Tillman","Washita"].map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Child's approximate date of birth</label><input style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} type="date" value={form.childDob} onChange={f("childDob")} /></div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Preferred center (if known)</label>
          <select style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.centerPref} onChange={f("centerPref")}>
            <option value="">No preference / not sure</option>
            {["Erick","Sayre","Temple","Ringling","Hobart","Hammon","Grandfield","Frederick","Burns Flat","Cordell","Sentinel"].map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Does your family receive SNAP, SSI, or TANF?</label>
          <select style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.receiving} onChange={f("receiving")}>
            <option value="">Select</option>
            <option value="yes">Yes</option>
            <option value="no">No</option>
            <option value="unsure">Not sure</option>
          </select>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Special needs or disability services?</label>
          <select style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.specialNeeds} onChange={f("specialNeeds")}>
            <option value="">Select</option>
            <option value="yes">Yes — currently receiving services</option>
            <option value="suspected">Possibly — not yet evaluated</option>
            <option value="no">No</option>
          </select>
        </div>
        <button style={{ width: "100%", background: "#CC0000", color: "white", border: "none", borderRadius: 12, padding: "16px 20px", fontSize: 16, fontWeight: 800, cursor: "pointer", fontFamily: "inherit", marginTop: 20, display: "block", letterSpacing: "0.02em" }} disabled={state === "sending"} onClick={async () => {
          if (!form.parentName || !form.phone) { setState("err"); return; }
          setState("sending");
          const r = await submitLead({ ...form }, "head-start", "pre-enrollment");
          setState(r?.ok ? "done" : "err");
        }}>{state === "sending" ? "Sending…" : "Submit Interest →"}</button>
      </div>
    </div>
  );
}

// ─── 3. Weatherization Interest Form ─────────────────────────────────────────
function WeatherizationInterestForm() {
  const { features } = useCms();
  const [form, setForm] = useState({ name: "", phone: "", address: "", county: "", ownRent: "", householdSize: "", hasElderly: "", hasDisability: "", hasChildren: "", primaryHeat: "" });
  const [state, setState] = useState<"idle"|"sending"|"done"|"err">("idle");
  const f = (k: string) => (e: React.ChangeEvent<HTMLInputElement|HTMLSelectElement>) => setForm(p => ({ ...p, [k]: e.target.value }));

  if (!features?.formWeatherizationInterest) return null;

  if (state === "done") return (
    <div style={{ background: "#F0FFF4", border: "1.5px solid #059669", borderRadius: 14, padding: "28px 20px", textAlign: "center" as const }}>
      <div style={{ fontSize: 40, marginBottom: 12, lineHeight: 1, display: "block" }}>✅</div>
      <div style={{ fontWeight: 800, color: "#059669", fontSize: 17, marginBottom: 8, display: "block" }}>You're on the list!</div>
      <div style={{ fontSize: 13, color: "#374151", lineHeight: 1.6, display: "block" }}>Robert Meador's team will be in touch to discuss next steps. Questions? Call <a href="tel:+15803050853" style={{ color: T.blue, fontWeight: 700 }}>580-305-0853</a>.</div>
    </div>
  );

  return (
    <div className="cadc-light-content">
      <p style={{marginBottom:16}}>Fill out this form to be added to the Weatherization waitlist. Priority is given to households with elderly members, people with disabilities, and children 18 and under.</p>
      {state === "err" && <div style={{ fontSize: 13, color: "#CC0000", fontWeight: 700, marginBottom: 14, padding: "12px 16px", background: "#FFF0F0", borderRadius: 10, border: "1px solid #FCA5A5" }}>Please fill in your name, phone, and county.</div>}
      <div style={{ background: "white", border: "1.5px solid #E2E8F0", borderRadius: 16, padding: "22px 18px", boxShadow: "0 2px 12px rgba(0,0,0,0.08)" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Your name <span style={{ color: "#CC0000", marginLeft: 2 }}>*</span></label><input style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.name} onChange={f("name")} placeholder="Full name" /></div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Phone number <span style={{ color: "#CC0000", marginLeft: 2 }}>*</span></label><input style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} type="tel" value={form.phone} onChange={f("phone")} placeholder="(580) 000-0000" /></div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Home address</label><input style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.address} onChange={f("address")} placeholder="Street address" /></div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>County <span style={{ color: "#CC0000", marginLeft: 2 }}>*</span></label><select style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.county} onChange={f("county")}>
          <option value="">Select county</option>
          {["Beckham","Caddo","Comanche","Cotton","Custer","Garvin","Grady","Greer","Harmon","Jackson","Jefferson","Kiowa","McClain","Roger Mills","Stephens","Tillman","Washita"].map(c => <option key={c}>{c}</option>)}
        </select></div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 0 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Own or rent?</label><select style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.ownRent} onChange={f("ownRent")}><option value="">Select</option><option value="own">Own</option><option value="rent">Rent</option></select></div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 0 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Household size</label><select style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.householdSize} onChange={f("householdSize")}><option value="">Select</option>{["1","2","3","4","5","6","7","8+"].map(n => <option key={n}>{n}</option>)}</select></div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Priority factors</label>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" as const }}>
          {[["hasElderly","Age 60+"],["hasDisability","Disability"],["hasChildren","Under 18"]].map(([key, label]) => (
            <button key={key} onClick={() => setForm(p => ({ ...p, [key]: p[key as keyof typeof p] === "yes" ? "" : "yes" }))}
              style={{ flex: 1, padding: "11px 8px", borderRadius: 10, border: `1.5px solid ${form[key as keyof typeof form] === "yes" ? "#0101FF" : "#E5E7EB"}`, background: form[key as keyof typeof form] === "yes" ? "#E4E4FF" : "white", fontWeight: 700, fontSize: 13, cursor: "pointer", color: form[key as keyof typeof form] === "yes" ? "#0101FF" : "#374151", textAlign: "center" as const, minWidth: 90, fontFamily: "inherit" }}>{label}</button>
          ))}
        </div></div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Primary heating source</label><select style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.primaryHeat} onChange={f("primaryHeat")}>
          <option value="">Select</option>
          <option value="electric">Electric</option>
          <option value="natural-gas">Natural gas</option>
          <option value="propane">Propane</option>
          <option value="oil">Fuel oil</option>
          <option value="wood">Wood / biomass</option>
          <option value="other">Other</option>
        </select></div>
        <button style={{ width: "100%", background: "#CC0000", color: "white", border: "none", borderRadius: 12, padding: "16px 20px", fontSize: 16, fontWeight: 800, cursor: "pointer", fontFamily: "inherit", marginTop: 20, display: "block", letterSpacing: "0.02em" }} disabled={state === "sending"} onClick={async () => {
          if (!form.name || !form.phone || !form.county) { setState("err"); return; }
          setState("sending");
          const r = await submitLead({ ...form }, "weatherization", "interest-form");
          setState(r?.ok ? "done" : "err");
        }}>{state === "sending" ? "Sending…" : "Join Waitlist →"}</button>
      </div>
    </div>
  );
}

// ─── 4. VITA Appointment Request ──────────────────────────────────────────────
function VitaAppointmentForm() {
  const { features } = useCms();
  const [form, setForm] = useState({ name: "", phone: "", county: "", returnType: "", language: "", preferredDate: "", notes: "" });
  const [state, setState] = useState<"idle"|"sending"|"done"|"err">("idle");
  const f = (k: string) => (e: React.ChangeEvent<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>) => setForm(p => ({ ...p, [k]: e.target.value }));

  if (!features?.formVitaAppointment) return null;

  if (state === "done") return (
    <div className="cadc-light-content">
      <div style={{ background: "#F0FFF4", border: "1.5px solid #059669", borderRadius: 14, padding: "28px 20px", textAlign: "center" as const }}>
        <div style={{ fontSize: 40, marginBottom: 12, lineHeight: 1, display: "block" }}>✅</div>
        <div style={{ fontWeight: 800, color: "#059669", fontSize: 17, marginBottom: 8, display: "block" }}>Appointment request received!</div>
        <div style={{ fontSize: 13, color: "#374151", lineHeight: 1.6, display: "block" }}>A VITA tax preparer will call to confirm your appointment. Questions? Call <a href="tel:+15803355588" style={{ color: T.blue, fontWeight: 700 }}>580-335-5588</a>.</div>
      </div>
    </div>
  );

  return (
    <div className="cadc-light-content">
      <p style={{marginBottom:16}}>Request a free tax preparation appointment. VITA is available to households earning approximately $67,000 or less. Certified volunteers handle federal and state returns at no cost.</p>
      {state === "err" && <div style={{ fontSize: 13, color: "#CC0000", fontWeight: 700, marginBottom: 14, padding: "12px 16px", background: "#FFF0F0", borderRadius: 10, border: "1px solid #FCA5A5" }}>Please fill in your name and phone number.</div>}
      <div style={{ background: "white", border: "1.5px solid #E2E8F0", borderRadius: 16, padding: "22px 18px", boxShadow: "0 2px 12px rgba(0,0,0,0.08)" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Your name <span style={{ color: "#CC0000", marginLeft: 2 }}>*</span></label><input style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.name} onChange={f("name")} placeholder="Full name" /></div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Phone number <span style={{ color: "#CC0000", marginLeft: 2 }}>*</span></label><input style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} type="tel" value={form.phone} onChange={f("phone")} placeholder="(580) 000-0000" /></div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>County</label>
          <select style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.county} onChange={f("county")}>
            <option value="">Select county</option>
            {["Beckham","Canadian","Comanche","Cotton","Jefferson","Kiowa","Roger Mills","Tillman","Washita"].map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Type of tax return</label>
          <select style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.returnType} onChange={f("returnType")}>
            <option value="">Select</option>
            <option value="single">Single / no dependents</option>
            <option value="married">Married filing jointly</option>
            <option value="dependents">With dependents</option>
            <option value="self-employed">Self-employed / 1099</option>
            <option value="unsure">Not sure</option>
          </select>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 0 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Preferred language</label>
            <select style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.language} onChange={f("language")}>
              <option value="english">English</option>
              <option value="spanish">Spanish / Español</option>
            </select>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 0 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Preferred date (optional)</label><input style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} type="date" value={form.preferredDate} onChange={f("preferredDate")} /></div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16, marginTop: 14 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Anything we should know?</label><textarea style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.notes} onChange={f("notes")} placeholder="Prior year returns, rental income, etc." /></div>
        <button style={{ width: "100%", background: "#CC0000", color: "white", border: "none", borderRadius: 12, padding: "16px 20px", fontSize: 16, fontWeight: 800, cursor: "pointer", fontFamily: "inherit", marginTop: 20, display: "block", letterSpacing: "0.02em" }} disabled={state === "sending"} onClick={async () => {
          if (!form.name || !form.phone) { setState("err"); return; }
          setState("sending");
          const r = await submitLead({ ...form }, "tax-help", "appointment-request");
          setState(r?.ok ? "done" : "err");
        }}>{state === "sending" ? "Sending…" : "Request Appointment →"}</button>
      </div>
    </div>
  );
}

// ─── 5. Volunteer Interest Form ───────────────────────────────────────────────
function VolunteerInterestForm() {
  const { features } = useCms();
  const [form, setForm] = useState({ name: "", phone: "", email: "", county: "", programs: "", availability: "", skills: "" });
  const [state, setState] = useState<"idle"|"sending"|"done"|"err">("idle");
  const f = (k: string) => (e: React.ChangeEvent<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>) => setForm(p => ({ ...p, [k]: e.target.value }));

  if (!features?.formVolunteerInterest) return null;

  if (state === "done") return (
    <div className="cadc-light-content">
      <div style={{ background: "#F0FFF4", border: "1.5px solid #059669", borderRadius: 14, padding: "28px 20px", textAlign: "center" as const }}>
        <div style={{ fontSize: 40, marginBottom: 12, lineHeight: 1, display: "block" }}>🤝</div>
        <div style={{ fontWeight: 800, color: "#059669", fontSize: 17, marginBottom: 8, display: "block" }}>Thank you for volunteering!</div>
        <div style={{ fontSize: 13, color: "#374151", lineHeight: 1.6, display: "block" }}>A CADC staff member will be in touch to connect you with the right program. We appreciate you.</div>
      </div>
    </div>
  );

  return (
    <div className="cadc-light-content">
      <p style={{marginBottom:16}}>Every volunteer hour helps keep our programs free for the families who need them. Tell us about yourself and we'll connect you with the right opportunity.</p>
      {state === "err" && <div style={{ fontSize: 13, color: "#CC0000", fontWeight: 700, marginBottom: 14, padding: "12px 16px", background: "#FFF0F0", borderRadius: 10, border: "1px solid #FCA5A5" }}>Please fill in your name and phone number.</div>}
      <div style={{ background: "white", border: "1.5px solid #E2E8F0", borderRadius: 16, padding: "22px 18px", boxShadow: "0 2px 12px rgba(0,0,0,0.08)" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Your name <span style={{ color: "#CC0000", marginLeft: 2 }}>*</span></label><input style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.name} onChange={f("name")} placeholder="Full name" /></div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 0 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Phone <span style={{ color: "#CC0000", marginLeft: 2 }}>*</span></label><input style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} type="tel" value={form.phone} onChange={f("phone")} placeholder="(580) 000-0000" /></div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 0 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Email (optional)</label><input style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} type="email" value={form.email} onChange={f("email")} placeholder="you@email.com" /></div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16, marginTop: 14 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Your county</label>
          <select style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.county} onChange={f("county")}>
            <option value="">Select county</option>
            {["Beckham","Canadian","Comanche","Cotton","Jefferson","Kiowa","Roger Mills","Tillman","Washita"].map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Programs of interest</label>
          <select style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.programs} onChange={f("programs")}>
            <option value="">Select</option>
            <option value="head-start">Head Start / Early Head Start</option>
            <option value="senior-nutrition">Senior Nutrition</option>
            <option value="community-market">Community Market</option>
            <option value="weatherization">Weatherization</option>
            <option value="transit">Red River Transportation</option>
            <option value="any">Open to anything</option>
          </select>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Availability</label>
          <select style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.availability} onChange={f("availability")}>
            <option value="">Select</option>
            <option value="weekday-mornings">Weekday mornings</option>
            <option value="weekday-afternoons">Weekday afternoons</option>
            <option value="evenings">Evenings</option>
            <option value="weekends">Weekends</option>
            <option value="flexible">Flexible</option>
          </select>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Skills or certifications (optional)</label><textarea style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.skills} onChange={f("skills")} placeholder="Teaching, cooking, driving, CPR certified, etc." /></div>
        <button style={{ width: "100%", background: "#CC0000", color: "white", border: "none", borderRadius: 12, padding: "16px 20px", fontSize: 16, fontWeight: 800, cursor: "pointer", fontFamily: "inherit", marginTop: 20, display: "block", letterSpacing: "0.02em" }} disabled={state === "sending"} onClick={async () => {
          if (!form.name || !form.phone) { setState("err"); return; }
          setState("sending");
          const r = await submitLead({ ...form }, "volunteer", "interest-form");
          setState(r?.ok ? "done" : "err");
        }}>{state === "sending" ? "Sending…" : "Submit Volunteer Interest →"}</button>
      </div>
    </div>
  );
}

// ─── 6. Community Needs Survey ────────────────────────────────────────────────
function CommunityNeedsSurvey() {
  const { features } = useCms();
  const [form, setForm] = useState({ county: "", topNeed: "", barrier: "", awareness: "", satisfaction: "", suggestion: "", phone: "" });
  const [state, setState] = useState<"idle"|"sending"|"done">("idle");
  const f = (k: string) => (e: React.ChangeEvent<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>) => setForm(p => ({ ...p, [k]: e.target.value }));

  if (!features?.formCommunityNeeds) return null;

  if (state === "done") return (
    <div className="cadc-light-content">
      <div style={{ background: "#F0FFF4", border: "1.5px solid #059669", borderRadius: 14, padding: "28px 20px", textAlign: "center" as const }}>
        <div style={{ fontSize: 40, marginBottom: 12, lineHeight: 1, display: "block" }}>📊</div>
        <div style={{ fontWeight: 800, color: "#059669", fontSize: 17, marginBottom: 8, display: "block" }}>Thank you for your feedback!</div>
        <div style={{ fontSize: 13, color: "#374151", lineHeight: 1.6, display: "block" }}>Your responses help CADC serve your community better. We read every submission.</div>
      </div>
    </div>
  );

  return (
    <div className="cadc-light-content">
      <p style={{marginBottom:16}}>Help us understand what your community needs most. This survey takes less than 2 minutes and directly shapes how CADC plans its programs and services.</p>
      <div style={{ background: "white", border: "1.5px solid #E2E8F0", borderRadius: 16, padding: "22px 18px", boxShadow: "0 2px 12px rgba(0,0,0,0.08)" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Your county</label><select style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.county} onChange={f("county")}>
          <option value="">Select county</option>
          {["Beckham","Caddo","Canadian","Comanche","Cotton","Custer","Garvin","Grady","Greer","Harmon","Jackson","Jefferson","Kiowa","McClain","Roger Mills","Stephens","Tillman","Washita"].map(c => <option key={c}>{c}</option>)}
        </select>
        <p className="cadc-label">What service does your community need most?</p>
        <select style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.topNeed} onChange={f("topNeed")} style={{ marginBottom: 10 }}>
          <option value="">Select</option>
          <option value="transportation">Transportation / transit</option>
          <option value="childcare">Childcare / Head Start</option>
          <option value="food">Food / groceries</option>
          <option value="weatherization">Home energy / weatherization</option>
          <option value="senior-meals">Senior meals / nutrition</option>
          <option value="employment">Employment / job training</option>
          <option value="healthcare">Healthcare access</option>
          <option value="housing">Housing assistance</option>
        </select></div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Biggest barrier to accessing services?</label><select style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.barrier} onChange={f("barrier")}>
          <option value="">Select</option>
          <option value="transportation">No transportation to get there</option>
          <option value="awareness">Didn't know the service existed</option>
          <option value="hours">Hours don't work with my schedule</option>
          <option value="language">Language barrier</option>
          <option value="eligibility">Thought I wouldn't qualify</option>
          <option value="distance">Too far away</option>
          <option value="none">No major barriers</option>
        </select></div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>How did you hear about CADC?</label><select style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.awareness} onChange={f("awareness")}>
          <option value="">Select</option>
          <option value="word-of-mouth">Word of mouth / family or friend</option>
          <option value="school">School or Head Start center</option>
          <option value="social-media">Social media</option>
          <option value="internet">Internet search</option>
          <option value="flyer">Flyer or brochure</option>
          <option value="other-agency">Another agency or organization</option>
          <option value="already-client">Already a CADC client</option>
        </select></div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>How would you rate CADC services overall?</label>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 6 }}>
          {["1","2","3","4","5"].map((n) => (
            <button key={n} onClick={() => setForm(p => ({ ...p, satisfaction: n }))}
              style={{ padding: "10px 2px", borderRadius: 10, border: `1.5px solid ${form.satisfaction === n ? "#0101FF" : "#E5E7EB"}`, background: form.satisfaction === n ? "#E4E4FF" : "white", fontWeight: 800, fontSize: 12, cursor: "pointer", color: form.satisfaction === n ? "#0101FF" : "#374151", textAlign: "center" as const, fontFamily: "inherit", overflow: "hidden" }}>{"⭐".repeat(parseInt(n))}</button>
          ))}
        </div></div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Suggestions for CADC?</label><textarea style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.suggestion} onChange={f("suggestion")} placeholder="Your ideas matter to us..." /></div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block", marginBottom: 2 }}>Phone (optional — for follow-up)</label><input style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} type="tel" value={form.phone} onChange={f("phone")} placeholder="(580) 000-0000" /></div>
        <button style={{ width: "100%", background: "#CC0000", color: "white", border: "none", borderRadius: 12, padding: "16px 20px", fontSize: 16, fontWeight: 800, cursor: "pointer", fontFamily: "inherit", marginTop: 20, display: "block", letterSpacing: "0.02em" }} disabled={state === "sending"} onClick={async () => {
          setState("sending");
          await submitLead({ ...form }, "community-survey", "needs-survey");
          setState("done");
        }}>{state === "sending" ? "Sending…" : "Submit Survey →"}</button>
      </div>
    </div>
  );
}

// ─── Board Documents Panel ────────────────────────────────────────────────────
function BoardDocsPanel() {
  const { boardDocs } = useCms();
  const docs = boardDocs ?? [];
  const categories = [
    { key: "agenda",         label: "Meeting Agendas",    icon: "📋" },
    { key: "minutes",        label: "Meeting Minutes",    icon: "📝" },
    { key: "resolution",     label: "Resolutions",        icon: "⚖️" },
    { key: "policy-council", label: "Policy Council",     icon: "👥" },
    { key: "annual-report",  label: "Annual Reports",     icon: "📊" },
    { key: "other",          label: "Other Documents",    icon: "📄" },
  ] as const;

  const byCategory = (cat: string) => docs.filter(d => d.category === cat).sort((a, b) => b.date.localeCompare(a.date));

  if (docs.length === 0) return (
    <div className="cadc-light-content">
      <div className="cadc-card" style={{ textAlign: "center", padding: 32 }}>
        <p style={{ fontSize: 28, margin: "0 0 10px" }}>📄</p>
        <p style={{ fontWeight: 700, margin: "0 0 6px" }}>No documents posted yet.</p>
        <p style={{ fontSize: 13, color: "#374151", margin: 0 }}>Board agendas, minutes, and resolutions will appear here when uploaded by CADC staff.</p>
      </div>
      <div className="cadc-card">
        <p className="cadc-label">Questions about board documents</p>
        <a href="tel:+15803355588" className="cadc-link">580-335-5588</a>
        <a href="mailto:tcamero@cadcok.org" className="cadc-link" style={{ display: "block", marginTop: 6 }}>tcamero@cadcok.org</a>
      </div>
    </div>
  );

  return (
    <div className="cadc-light-content">
      {categories.map(({ key, label, icon }) => {
        const items = byCategory(key);
        if (items.length === 0) return null;
        return (
          <div key={key} className="cadc-card">
            <p className="cadc-label">{icon} {label}</p>
            <div className="cadc-stack">
              {items.map(doc => (
                <a key={doc.id} href={doc.href} target="_blank" rel="noopener noreferrer"
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: "1px solid #f3f4f6", textDecoration: "none", color: T.blue, fontWeight: 700, fontSize: 13, gap: 12 }}>
                  <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{doc.title}</span>
                  <span style={{ fontSize: 13, color: "#374151", fontWeight: 400, flexShrink: 0 }}>{new Date(doc.date + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                </a>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}


// ─── CADC Now Widget ─────────────────────────────────────────────────────────
function CADCNow() {
  const cms = useCms();
  const now = new Date();
  const dayOfWeek = now.getDay();
  const isWeekday = dayOfWeek >= 1 && dayOfWeek <= 5;
  const todayStr = now.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });

  // ISO date key — e.g. "2026-09-08"
  const todayKey = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");

  // Today's senior meal — keyed by ISO date string
  const menu = newerSchedule(cms.seniorMenu, MENU_DATA);
  const todayMeal = isWeekday ? (menu.meals?.[todayKey] ?? null) : null;

  // Market stops — all stops for today, or first stop of next upcoming date
  const market = newerSchedule(cms.marketSchedule, MARKET_SCHEDULE_DATA);
  const stops = market.stops ?? {};
  let marketStops: { location: string; time: string }[] | null = stops[todayKey] ?? null;
  let marketDateLabel = "Today";
  if (!marketStops || marketStops.length === 0) {
    const nextDate = Object.keys(stops).filter(k => k > todayKey).sort()[0];
    if (nextDate) {
      marketStops = stops[nextDate];
      const d = new Date(nextDate + "T12:00:00");
      marketDateLabel = d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
    }
  }

  // Active alert
  const alert = cms.announcement;
  const hasAlert = alert?.enabled && alert?.text;

  const items: Array<{icon:string; label:string; value:string; sub?:string; href?:string; color?:string}> = [];

  if (hasAlert) items.push({ icon: "⚠️", label: "Service Alert", value: alert!.text!, href: alert!.href || undefined, color: "#CC0000" });
  if (todayMeal) items.push({ icon: "🍽️", label: "Today's Senior Meal", value: todayMeal.headline || "See menu", sub: todayMeal.full?.slice(0, 3).join(" · ") });

  // Push ALL stops for the day — not just the first one
  if (marketStops && marketStops.length > 0) {
    marketStops.forEach((stop, i) => {
      items.push({
        icon: "🚚",
        label: i === 0 ? `Community Market · ${marketDateLabel}` : "",
        value: stop.location,
        sub: stop.time,
      });
    });
  }

  items.push({ icon: "🚌", label: "Red River Transit", value: "Schedule a ride", sub: "(580) 335-2691", href: "tel:+15803352691" });
  if (!todayMeal && isWeekday) items.push({ icon: "🧒", label: "Head Start", value: "Enrollment open", sub: "Call 580-726-3343", href: "tel:+15807263343" });

  if (items.length === 0) return null;

  return (
    <div style={{ width: "100%", maxWidth: 360, margin: "0 auto" }}>
      <div style={{ background: T.blue, borderRadius: 14, overflow: "hidden", boxShadow: "0 4px 20px rgba(1,1,255,0.25)" }}>
        <div style={{ padding: "10px 16px", background: "rgba(0,0,0,0.2)", display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#4ADE80", boxShadow: "0 0 6px #4ADE80", animation: "pulse 2s infinite" }} />
          <span style={{ color: "white", fontSize: 13, fontWeight: 800, letterSpacing: "0.15em", textTransform: "uppercase" }}>CADC Now · {todayStr}</span>
        </div>
        {items.map((item, i) => (
          <a key={i} href={item.href || undefined}
            style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "12px 16px",
              borderTop: i > 0 ? "1px solid rgba(255,255,255,0.1)" : "none",
              textDecoration: "none", background: "transparent" }}>
            <span style={{ fontSize: 22, flexShrink: 0, lineHeight: 1.3 }}>{item.icon}</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, color: "#FFFFFF", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", marginBottom: 2 }}>{item.label}</div>
              <div style={{ color: "#FFFFFF", fontSize: 15, fontWeight: 800, lineHeight: 1.3 }}>{item.value}</div>
              {item.sub && <div style={{ fontSize: 14, color: "#FFFFFF", marginTop: 2 }}>{item.sub}</div>}
            </div>
            {item.href && <span style={{ color: "#FFFFFF", fontSize: 18, flexShrink: 0, marginTop: 4 }}>›</span>}
          </a>
        ))}
      </div>
    </div>
  );
}



// ─── Find CADC Near Me ────────────────────────────────────────────────────────
const CADC_LOCATIONS = [
  // Main
  { name: "CADC Main Office", city: "Frederick", lat: 34.3923, lng: -98.9912, phone: "580-335-5588", href: "tel:+15803355588", services: ["Administration"] },
  // Senior Nutrition (6)
  { name: "Senior Nutrition — Frederick", city: "Frederick · 100 E Grand", lat: 34.3925, lng: -98.9900, phone: "580-335-7026", href: "tel:+15803357026", services: ["Senior Nutrition"] },
  { name: "Senior Nutrition — Cache", city: "Cache · 416 West C Ave.", lat: 34.6295, lng: -98.6267, phone: "580-429-3427", href: "tel:+15804293427", services: ["Senior Nutrition"] },
  { name: "Senior Nutrition — Temple", city: "Temple · 201 S Commercial", lat: 34.2712, lng: -98.2340, phone: "580-342-6944", href: "tel:+15803426944", services: ["Senior Nutrition"] },
  { name: "Senior Nutrition — Walters", city: "Walters · 500 E California", lat: 34.3598, lng: -98.3078, phone: "580-875-9044", href: "tel:+15808759044", services: ["Senior Nutrition"] },
  { name: "Senior Nutrition — Ringling", city: "Ringling · 200 D St.", lat: 34.1784, lng: -97.5939, phone: "580-662-2362", href: "tel:+15806622362", services: ["Senior Nutrition"] },
  { name: "Senior Nutrition — Ryan", city: "Ryan · 400 Taylor St.", lat: 34.0187, lng: -97.9534, phone: "580-757-2412", href: "tel:+15807572412", services: ["Senior Nutrition"] },
  // Advantage (3)
  { name: "Advantage — Sentinel Office", city: "Sentinel · 122 S. 3rd", lat: 35.1612, lng: -99.1712, phone: "580-393-2216", href: "tel:+15803932216", services: ["Advantage Meals"] },
  { name: "CADC — Temple Office", city: "Temple · 202 S. Commercial", lat: 34.2712, lng: -98.2412, phone: "580-342-6967", href: "tel:+15803426967", services: ["Advantage Meals"] },
  { name: "Advantage — Lawton Office", city: "Lawton · 802 SW A Ave, Ste B", lat: 34.6086, lng: -98.3959, phone: "580-699-8880", href: "tel:+15806998880", services: ["Advantage Meals"] },
  // Head Start (1)
  { name: "Head Start — Administrative Office", city: "Hobart", lat: 35.0295, lng: -99.0929, phone: "580-726-3343", href: "tel:+15807263343", services: ["Head Start","Early Head Start"] },
  // Transit (3)
  { name: "Red River Transit — Frederick", city: "Frederick · 105 S. Main", lat: 34.3923, lng: -98.9912, phone: "580-335-2691", href: "tel:+15803352691", services: ["Transportation"] },
  { name: "Red River Transit — Sayre", city: "Sayre · 304 W. Main", lat: 35.2912, lng: -99.6401, phone: "580-928-2199", href: "tel:+15809282199", services: ["Transportation"] },
  { name: "Red River Transit — Ryan", city: "Ryan · 400 Taylor & Main", lat: 34.0187, lng: -97.9534, phone: "580-757-2235", href: "tel:+15807572235", services: ["Transportation"] },
  // Weatherization (1)
  { name: "Weatherization Office", city: "Frederick · 105 S. Main", lat: 34.3923, lng: -98.9912, phone: "580-335-5588", href: "tel:+15803355588", services: ["Weatherization","Housing"] },
  // Community Market (1)
  { name: "Community Market", city: "Mobile — call for stops", lat: 34.3923, lng: -98.9912, phone: "580-374-5518", href: "tel:+15803745518", services: ["Community Market"] },
];

function distanceMiles(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 3958.8;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1 * Math.PI/180) * Math.cos(lat2 * Math.PI/180) * Math.sin(dLng/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

function FindNearMe({ onClose }: { onClose?: () => void }) {
  const [state, setState] = useState<"idle"|"loading"|"done"|"denied">("idle");
  const [nearest, setNearest] = useState<typeof CADC_LOCATIONS[0] & { miles: number } | null>(null);

  function locate() {
    if (!navigator.geolocation) { setState("denied"); return; }
    setState("loading");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const { latitude, longitude } = coords;
        let best = null as any;
        let bestDist = Infinity;
        for (const loc of CADC_LOCATIONS) {
          const d = distanceMiles(latitude, longitude, loc.lat, loc.lng);
          if (d < bestDist) { bestDist = d; best = { ...loc, miles: Math.round(d * 10) / 10 }; }
        }
        setNearest(best);
        setState("done");
      },
      () => setState("denied"),
      { timeout: 8000 }
    );
  }

  if (state === "idle") return (
    <button onClick={locate} style={{ width: "100%", background: "#0101FF", color: "white", border: "none", borderRadius: 12, padding: "14px 16px", fontSize: 15, fontWeight: 800, cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
      📍 Find CADC Near Me
    </button>
  );

  if (state === "loading") return (
    <div style={{ textAlign: "center", padding: "20px", color: "#374151", fontSize: 13 }}>📍 Finding nearest location…</div>
  );

  if (state === "denied") return (
    <div style={{ background: "#FFF8E7", border: "1px solid #FDE68A", borderRadius: 12, padding: "16px", fontSize: 13, color: "#92400E" }}>
      Location access was denied. Call CADC at <a href="tel:+15803355588" style={{ color: "#0101FF", fontWeight: 700 }}>580-335-5588</a> to find the office nearest you.
    </div>
  );

  if (state === "done" && nearest) return (
    <div style={{ background: "white", border: "1.5px solid #0101FF", borderRadius: 14, padding: "18px", boxShadow: "0 2px 12px rgba(1,1,255,0.1)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
        <div>
          <div style={{ fontWeight: 800, fontSize: 15, color: "#111827", marginBottom: 2 }}>{nearest.name}</div>
          <div style={{ fontSize: 12, color: "#374151" }}>{nearest.city}, OK · {nearest.miles} miles away</div>
        </div>
        <div style={{ background: "#E4E4FF", color: "#0101FF", fontWeight: 800, fontSize: 13, padding: "4px 10px", borderRadius: 20 }}>{nearest.miles} mi</div>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
        {nearest.services.map(s => <span key={s} style={{ background: "#F0F0FF", color: "#0101FF", fontSize: 13, fontWeight: 600, padding: "3px 10px", borderRadius: 20 }}>{s}</span>)}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <a href={nearest.href} style={{ display: "block", background: "#CC0000", color: "white", textAlign: "center" as const, padding: "12px", borderRadius: 10, fontWeight: 800, fontSize: 14, textDecoration: "none" }}>📞 Call</a>
        <a href={`https://maps.google.com/?q=${nearest.name}+${nearest.city}+OK`} target="_blank" rel="noopener noreferrer" style={{ display: "block", background: "white", color: "#0101FF", textAlign: "center" as const, padding: "12px", borderRadius: 10, fontWeight: 800, fontSize: 14, textDecoration: "none", border: "1.5px solid #0101FF" }}>🗺️ Directions</a>
      </div>
      {onClose && <button onClick={onClose} style={{ marginTop: 10, width: "100%", background: "none", border: "none", color: "#4B5563", fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>Close</button>}
    </div>
  );

  return null;
}

// ─── Employment Quick Apply Form ──────────────────────────────────────────────
function QuickApplyForm() {
  const [form, setForm] = useState({ name: "", phone: "", county: "", position: "", experience: "", message: "" });
  const [state, setState] = useState<"idle"|"sending"|"done"|"err">("idle");
  const f = (k: string) => (e: React.ChangeEvent<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>) => setForm(p => ({ ...p, [k]: e.target.value }));

  if (state === "done") return (
    <div style={{ background: "#F0FFF4", border: "1.5px solid #059669", borderRadius: 14, padding: "24px 20px", textAlign: "center" as const }}>
      <div style={{ fontSize: 36, marginBottom: 10 }}>✅</div>
      <div style={{ fontWeight: 800, color: "#059669", fontSize: 16, marginBottom: 6 }}>Application received!</div>
      <div style={{ fontSize: 13, color: "#374151", lineHeight: 1.6 }}>CADC HR will be in touch soon. Questions? Call Suzie Fletcher at <a href="tel:+15803355588" style={{ color: "#0101FF", fontWeight: 700 }}>580-335-5588</a>.</div>
    </div>
  );

  return (
    <div>
      {state === "err" && <div style={{ fontSize: 13, color: "#CC0000", fontWeight: 700, marginBottom: 14, padding: "12px 16px", background: "#FFF0F0", borderRadius: 10, border: "1px solid #FCA5A5" }}>Please fill in your name and phone number.</div>}
      <div style={{ background: "white", border: "1.5px solid #E2E8F0", borderRadius: 16, padding: "22px 18px", boxShadow: "0 2px 12px rgba(0,0,0,0.08)" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 14 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block" }}>Full name <span style={{ color: "#CC0000" }}>*</span></label><input style={{ width: "100%", fontSize: 15, padding: "12px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.name} onChange={f("name")} placeholder="First and last name" /></div>
        <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 14 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block" }}>Phone number <span style={{ color: "#CC0000" }}>*</span></label><input style={{ width: "100%", fontSize: 15, padding: "12px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} type="tel" value={form.phone} onChange={f("phone")} placeholder="(580) 000-0000" /></div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 5 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block" }}>Your county</label>
            <select style={{ width: "100%", fontSize: 14, padding: "12px 10px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.county} onChange={f("county")}>
              <option value="">Select</option>
              {["Beckham","Canadian","Comanche","Cotton","Jefferson","Kiowa","Roger Mills","Tillman","Washita"].map(c=><option key={c}>{c}</option>)}
            </select>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 5 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block" }}>Interested in</label>
            <select style={{ width: "100%", fontSize: 14, padding: "12px 10px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.position} onChange={f("position")}>
              <option value="">Select</option>
              <option value="head-start-teacher">Head Start Teacher</option>
              <option value="head-start-aide">Head Start Aide</option>
              <option value="head-start-cook">Head Start Cook</option>
              <option value="transit-driver">Transit Driver</option>
              <option value="weatherization">Weatherization Crew</option>
              <option value="nutrition">Senior Nutrition</option>
              <option value="admin">Administration</option>
              <option value="open">Open to anything</option>
            </select>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 14 }}><label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block" }}>Relevant experience (optional)</label><textarea style={{ width: "100%", fontSize: 14, padding: "12px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block", minHeight: 72, resize: "vertical" as const }} value={form.message} onChange={f("message")} placeholder="Teaching, driving, childcare, bilingual, etc." /></div>
        <button style={{ width: "100%", background: "#CC0000", color: "white", border: "none", borderRadius: 12, padding: "16px 20px", fontSize: 16, fontWeight: 800, cursor: "pointer", fontFamily: "inherit", display: "block", letterSpacing: "0.02em" }}
          disabled={state === "sending"}
          onClick={async () => {
            if (!form.name || !form.phone) { setState("err"); return; }
            setState("sending");
            await fetch("/api/cms/leads", { method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ...form, program: "employment", step: "quick-apply", _gotcha: "" }) }).catch(() => {});
            setState("done");
          }}>{state === "sending" ? "Sending…" : "Submit Application →"}</button>
        <p style={{ fontSize: 13, color: "#4B5563", textAlign: "center" as const, marginTop: 8, lineHeight: 1.5 }}>🔒 Your information is used only for employment consideration and kept confidential.</p>
      </div>
    </div>
  );
}

// ─── Transit Fare Calculator ──────────────────────────────────────────────────
const TRANSIT_ROUTES: { label: string; from: string; to: string; miles: number }[] = [
  { label: "Frederick → Lawton", from: "Frederick", to: "Lawton", miles: 68 },
  { label: "Frederick → Oklahoma City", from: "Frederick", to: "Oklahoma City", miles: 176 },
  { label: "Hobart → Oklahoma City", from: "Hobart", to: "Oklahoma City", miles: 132 },
  { label: "Hobart → Lawton", from: "Hobart", to: "Lawton", miles: 98 },
  { label: "Sayre → Oklahoma City", from: "Sayre", to: "Oklahoma City", miles: 158 },
  { label: "Elk City → Oklahoma City", from: "Elk City", to: "Oklahoma City", miles: 118 },
  { label: "Altus → Oklahoma City", from: "Altus", to: "Oklahoma City", miles: 192 },
  { label: "Altus → Lawton", from: "Altus", to: "Lawton", miles: 58 },
  { label: "Duncan → Oklahoma City", from: "Duncan", to: "Oklahoma City", miles: 88 },
  { label: "Duncan → Lawton", from: "Duncan", to: "Lawton", miles: 42 },
  { label: "Chickasha → Oklahoma City", from: "Chickasha", to: "Oklahoma City", miles: 42 },
  { label: "Anadarko → Oklahoma City", from: "Anadarko", to: "Oklahoma City", miles: 58 },
  { label: "Anadarko → Lawton", from: "Anadarko", to: "Lawton", miles: 48 },
  { label: "Weatherford → Oklahoma City", from: "Weatherford", to: "Oklahoma City", miles: 68 },
  { label: "Clinton → Oklahoma City", from: "Clinton", to: "Oklahoma City", miles: 88 },
];

function calcFare(miles: number, reduced: boolean): string {
  const roundTrip = miles * 2;
  let fare: number;
  if (roundTrip <= 10)       fare = 8.00;
  else if (roundTrip <= 30)  fare = 15.00;
  else if (roundTrip <= 50)  fare = reduced ? 20.00 : 30.00;
  else if (roundTrip <= 100) fare = reduced ? 30.00 : 45.00;
  else if (roundTrip <= 150) fare = reduced ? 40.00 : 60.00;
  else if (roundTrip <= 249) fare = reduced ? 60.00 : 80.00;
  else fare = roundTrip * 0.40;
  return `$${fare.toFixed(2)}`;
}

function TransitFareCalculator() {
  const [selectedRoute, setSelectedRoute] = useState("");
  const [reduced, setReduced] = useState(false);
  const [customMiles, setCustomMiles] = useState("");
  const [mode, setMode] = useState<"preset"|"custom">("preset");

  const route = TRANSIT_ROUTES.find(r => r.label === selectedRoute);
  const miles = mode === "preset" ? (route?.miles ?? 0) : (parseInt(customMiles) || 0);
  const hasResult = miles > 0;
  const fareStd = hasResult ? calcFare(miles, false) : null;
  const fareRed = hasResult ? calcFare(miles, true) : null;
  const roundTrip = miles * 2;

  return (
    <div className="cadc-light-content">
      <p style={{marginBottom:16}}>Estimate your fare based on round-trip mileage. Reduced fares apply to riders age 55+ and persons with disabilities. Effective October 1, 2022.</p>

      {/* Mode toggle */}
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        {(["preset","custom"] as const).map(m => (
          <button key={m} onClick={() => setMode(m)}
            style={{ flex: 1, padding: "10px 8px", borderRadius: 10, border: `1.5px solid ${mode === m ? T.blue : "#E5E7EB"}`, background: mode === m ? "#E4E4FF" : "white", fontWeight: 700, fontSize: 13, cursor: "pointer", color: mode === m ? T.blue : "#374151", fontFamily: "inherit" }}>
            {m === "preset" ? "Common Routes" : "Enter Miles"}
          </button>
        ))}
      </div>

      {mode === "preset" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 16 }}>
          <label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block" }}>Select a route</label>
          <select value={selectedRoute} onChange={e => setSelectedRoute(e.target.value)}
            style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }}>
            <option value="">Select route...</option>
            {TRANSIT_ROUTES.map(r => <option key={r.label} value={r.label}>{r.label} ({r.miles} mi one way)</option>)}
          </select>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 16 }}>
          <label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block" }}>One-way miles</label>
          <input type="number" value={customMiles} onChange={e => setCustomMiles(e.target.value)} placeholder="e.g. 85"
            style={{ width: "100%", fontSize: 15, padding: "13px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} />
          <p style={{ fontSize: 13, color: "#4B5563", margin: "4px 0 0" }}>Fares are calculated on round-trip mileage.</p>
        </div>
      )}

      {/* Reduced fare toggle */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16, padding: "12px 14px", background: "#F9FAFB", borderRadius: 10, border: "1px solid #E5E7EB" }}>
        <div onClick={() => setReduced(r => !r)} style={{ width: 44, height: 24, borderRadius: 12, background: reduced ? "#059669" : "#D1D5DB", position: "relative", cursor: "pointer", flexShrink: 0, transition: "background 0.2s" }}>
          <div style={{ position: "absolute", top: 2, left: reduced ? 22 : 2, width: 20, height: 20, borderRadius: "50%", background: "white", transition: "left 0.2s", boxShadow: "0 1px 3px rgba(0,0,0,0.2)" }} />
        </div>
        <label style={{ fontSize: 13, fontWeight: 600, color: "#374151", cursor: "pointer" }} onClick={() => setReduced(r => !r)}>
          Reduced fare eligible (age 55+ or disability)
        </label>
      </div>

      {/* Result */}
      {hasResult && (
        <div style={{ background: T.blue, borderRadius: 14, padding: "20px 18px", marginBottom: 16 }}>
          <p style={{ color: "rgba(255,255,255,0.7)", fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.14em", margin: "0 0 10px" }}>
            Estimated Fare · {miles} mi one way · {roundTrip} mi round trip
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div style={{ background: "rgba(255,255,255,0.15)", borderRadius: 10, padding: "14px 16px", textAlign: "center" as const }}>
              <div style={{ color: "white", fontSize: 28, fontWeight: 900, fontFamily: "'Space Grotesk', sans-serif" }}>{reduced ? fareRed : fareStd}</div>
              <div style={{ color: "rgba(255,255,255,0.7)", fontSize: 13, marginTop: 4 }}>{reduced ? "Reduced rate" : "Standard rate"}</div>
            </div>
            <div style={{ background: "rgba(255,255,255,0.08)", borderRadius: 10, padding: "14px 16px", textAlign: "center" as const }}>
              <div style={{ color: "rgba(255,255,255,0.6)", fontSize: 22, fontWeight: 800, fontFamily: "'Space Grotesk', sans-serif" }}>{reduced ? fareStd : fareRed}</div>
              <div style={{ color: "rgba(255,255,255,0.4)", fontSize: 13, marginTop: 4 }}>{reduced ? "Standard rate" : "Reduced rate"}</div>
            </div>
          </div>
          <p style={{ color: "rgba(255,255,255,0.5)", fontSize: 13, margin: "12px 0 0", textAlign: "center" as const }}>Estimate only · Final fare confirmed at time of booking</p>
        </div>
      )}

      {/* Call CTA */}
      <div style={{ background: "#F9FAFB", border: "1px solid #E5E7EB", borderRadius: 12, padding: "16px" }}>
        <p style={{ fontWeight: 700, fontSize: 14, color: "#111827", margin: "0 0 4px" }}>Ready to schedule?</p>
        <p style={{ fontSize: 12, color: "#374151", margin: "0 0 12px" }}>Call Gilbert's team to book your ride and confirm the exact fare.</p>
        <a href="tel:+15803352691" style={{ display: "block", background: T.maroon, color: "white", textAlign: "center" as const, padding: "13px", borderRadius: 10, fontWeight: 800, fontSize: 15, textDecoration: "none", letterSpacing: "0.02em" }}>📞 Call (580) 335-2691</a>
      </div>

      {/* Full fare table */}
      <details style={{ marginTop: 16 }}>
        <summary style={{ fontSize: 13, fontWeight: 700, color: T.blue, cursor: "pointer", padding: "8px 0" }}>View full fare table</summary>
        <div style={{ marginTop: 10 }} className="cadc-fare-table">
          <div className="cadc-fare-header"><span>Round-Trip Miles</span><span>Standard</span><span>Reduced</span></div>
          {[["1–10 miles","$8.00","$8.00"],["11–30 miles","$15.00","$15.00"],["31–50 miles","$30.00","$20.00"],["51–100 miles","$45.00","$30.00"],["101–150 miles","$60.00","$40.00"],["151–249 miles","$80.00","$60.00"],["250+ miles","$0.40/mi","$0.40/mi"]] .map(r =>
            <div key={r[0]} className="cadc-fare-row"><span>{r[0]}</span><span>{r[1]}</span><span>{r[2]}</span></div>
          )}
        </div>
        <p style={{ fontSize: 13, color: "#4B5563", marginTop: 8 }}>In-town service: $1.00 standard · $0.75 elderly/disabled · per stop</p>
      </details>
    </div>
  );
}

// ─── Public Volunteer Hour Log Form ──────────────────────────────────────────
function PublicVolunteerLogForm() {
  const { features } = useCms();
  const [form, setForm] = useState({
    volunteerName: "", supervisorName: "", center: "",
    date: new Date().toISOString().slice(0,10),
    hours: "", type: "volunteer", description: "",
  });
  const [state, setState] = useState<"idle"|"sending"|"done"|"err">("idle");
  const f = (k: string) => (e: React.ChangeEvent<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>) => setForm(p => ({ ...p, [k]: e.target.value }));

  if (!features?.volunteerLog) return (
    <div className="cadc-light-content">
      <div style={{ background: "#F0F0FF", border: `1.5px solid ${T.blue}`, borderRadius: 14, padding: "24px 20px", textAlign: "center" as const }}>
        <p style={{ fontSize: 28, margin: "0 0 10px" }}>🤝</p>
        <p style={{ fontWeight: 800, fontSize: 15, color: "#111827", margin: "0 0 6px" }}>Want to log your volunteer hours?</p>
        <p style={{ fontSize: 13, color: "#374151", margin: "0 0 16px", lineHeight: 1.6 }}>Online hour logging is coming soon. For now, please submit your hours directly to your center supervisor.</p>
        <a href="tel:+15807263343" style={{ display: "inline-block", background: T.maroon, color: "white", padding: "12px 20px", borderRadius: 10, fontWeight: 800, fontSize: 14, textDecoration: "none" }}>📞 Call Robin — 580-726-3343</a>
      </div>
    </div>
  );

  if (state === "done") return (
    <div className="cadc-light-content">
      <div style={{ background: "#F0FFF4", border: "1.5px solid #059669", borderRadius: 14, padding: "28px 20px", textAlign: "center" as const }}>
        <div style={{ fontSize: 40, marginBottom: 12 }}>✅</div>
        <div style={{ fontWeight: 800, color: "#059669", fontSize: 17, marginBottom: 8 }}>Hours logged!</div>
        <div style={{ fontSize: 13, color: "#374151", lineHeight: 1.6 }}>
          Thank you for contributing to Head Start. Your {form.hours} hour{parseFloat(form.hours) !== 1 ? "s" : ""} have been recorded and will count toward CADC's federal in-kind match.
        </div>
        <button onClick={() => { setForm(p => ({ ...p, volunteerName: p.volunteerName, supervisorName: p.supervisorName, center: p.center, date: new Date().toISOString().slice(0,10), hours: "", description: "" })); setState("idle"); }}
          style={{ marginTop: 16, background: "white", color: T.blue, border: `1.5px solid ${T.blue}`, borderRadius: 10, padding: "10px 20px", fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>
          Log More Hours
        </button>
      </div>
    </div>
  );

  return (
    <div className="cadc-light-content">
      <p style={{ marginBottom: 8 }}>Log your volunteer or in-kind hours for Head Start. Every hour you contribute counts toward CADC's federal match requirement and helps keep the program free for families.</p>
      <div style={{ background: "#FFF8E7", border: "1px solid #FDE68A", borderRadius: 10, padding: "10px 14px", marginBottom: 16, fontSize: 12, color: "#92400E" }}>
        💡 Not sure what to log? Any time spent at a center, donating supplies, or supporting Head Start activities counts. When in doubt, log it.
      </div>
      {state === "err" && <div style={{ fontSize: 13, color: "#CC0000", fontWeight: 700, marginBottom: 14, padding: "12px 16px", background: "#FFF0F0", borderRadius: 10, border: "1px solid #FCA5A5" }}>Please fill in your name, supervisor, center, and hours.</div>}
      <div style={{ background: "white", border: "1.5px solid #E2E8F0", borderRadius: 16, padding: "22px 18px", boxShadow: "0 2px 12px rgba(0,0,0,0.08)" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 14 }}>
          <label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block" }}>Your name <span style={{ color: "#CC0000" }}>*</span></label>
          <input style={{ width: "100%", fontSize: 15, padding: "12px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.volunteerName} onChange={f("volunteerName")} placeholder="First and last name" />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 14 }}>
          <label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block" }}>Center supervisor <span style={{ color: "#CC0000" }}>*</span></label>
          <input style={{ width: "100%", fontSize: 15, padding: "12px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.supervisorName} onChange={f("supervisorName")} placeholder="Name of your center supervisor" />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 14 }}>
          <label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block" }}>Center <span style={{ color: "#CC0000" }}>*</span></label>
          <select style={{ width: "100%", fontSize: 15, padding: "12px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.center} onChange={f("center")}>
            <option value="">Select your center</option>
            {["Erick","Sayre","Temple","Ringling","Hobart","Hammon","Grandfield","Frederick","Burns Flat","Cordell","Sentinel"].map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block" }}>Date <span style={{ color: "#CC0000" }}>*</span></label>
            <input type="date" style={{ width: "100%", fontSize: 14, padding: "12px 10px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.date} onChange={f("date")} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block" }}>Hours <span style={{ color: "#CC0000" }}>*</span></label>
            <input type="number" min="0.5" max="24" step="0.5" style={{ width: "100%", fontSize: 15, padding: "12px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.hours} onChange={f("hours")} placeholder="e.g. 2.5" />
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 14 }}>
          <label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block" }}>Type of contribution</label>
          <select style={{ width: "100%", fontSize: 15, padding: "12px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block" }} value={form.type} onChange={f("type")}>
            <option value="volunteer">Volunteer time (in-person at center)</option>
            <option value="in-kind-services">In-kind services (professional skills donated)</option>
            <option value="in-kind-space">In-kind space (facility or space donated)</option>
            <option value="public-school-collab">Public school collaboration</option>
          </select>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 20 }}>
          <label style={{ fontSize: 13, fontWeight: 700, color: "#1F2937", display: "block" }}>What did you do? <span style={{ fontSize: 13, color: "#4B5563", fontWeight: 400 }}>(optional but helpful)</span></label>
          <textarea style={{ width: "100%", fontSize: 15, padding: "12px 14px", border: "1.5px solid #D1D5DB", borderRadius: 10, boxSizing: "border-box" as const, fontFamily: "inherit", color: "#111827", background: "#F9FAFB", outline: "none", display: "block", minHeight: 80, resize: "vertical" as const }} value={form.description} onChange={f("description")} placeholder="e.g. Helped with lunch service and read to the class" />
        </div>
        <button style={{ width: "100%", background: "#CC0000", color: "white", border: "none", borderRadius: 12, padding: "16px 20px", fontSize: 16, fontWeight: 800, cursor: "pointer", fontFamily: "inherit", display: "block", letterSpacing: "0.02em" }}
          disabled={state === "sending"}
          onClick={async () => {
            if (!form.volunteerName || !form.supervisorName || !form.center || !form.hours) { setState("err"); return; }
            setState("sending");
            const r = await fetch("/api/cms/volunteer", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ...form, hours: parseFloat(form.hours), program: "head-start", source: "public" }),
            }).catch(() => null);
            setState(r?.ok ? "done" : "err");
          }}>
          {state === "sending" ? "Logging…" : "Submit My Hours →"}
        </button>
        <p style={{ fontSize: 13, color: "#4B5563", textAlign: "center" as const, marginTop: 10, lineHeight: 1.5 }}>
          Hours are reviewed by Robin Harris and count toward CADC's Head Start federal in-kind match requirement.
        </p>
      </div>
    </div>
  );
}

// ─── Volunteer Hub ────────────────────────────────────────────────────────────
// Federal in-kind match: Head Start requires non-federal match = 20% of total grant
// Federal volunteer rate 2025: $29.51/hr
// CADC Head Start annual federal award ≈ $4.2M → 20% match needed = $840,000
// At $29.51/hr → need ≈ 28,464 hours to fully satisfy match via volunteer time
// We show progress without naming the dollar figure directly

const FEDERAL_RATE = 29.51;
const MATCH_HOURS_GOAL = 28464; // hours needed for full in-kind match
const MATCH_VALUE_GOAL = MATCH_HOURS_GOAL * FEDERAL_RATE; // ~$840K

function VolunteerHub() {
  const [hours, setHours] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/cms/volunteer-hours")
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data?.totalHours !== undefined) setHours(data.totalHours);
        else setHours(0);
        setLoading(false);
      })
      .catch(() => { setHours(0); setLoading(false); });
  }, []);

  const logged = hours ?? 0;
  const remaining = Math.max(0, MATCH_HOURS_GOAL - logged);
  const pct = Math.min(100, Math.round((logged / MATCH_HOURS_GOAL) * 100));
  const matchValue = Math.round(logged * FEDERAL_RATE);
  const circumference = 2 * Math.PI * 54;
  const strokeDash = circumference - (pct / 100) * circumference;

  const WHY = [
    { icon: "🏫", title: "Your hours fund the program", body: "Head Start is federally funded — but the federal government requires a community match. Every volunteer hour you give is counted as real dollars that help keep Head Start free for every family in Southwest Oklahoma." },
    { icon: "👶", title: "Children feel it directly", body: "More volunteers means more hands in classrooms, more readers, more mentors, more helpers. Research shows children with more adult engagement have stronger school readiness outcomes." },
    { icon: "💰", title: "Federal value recognized", body: `The federal government values your time at $${FEDERAL_RATE.toFixed(2)} per hour — the same rate they use to calculate skilled volunteer contributions nationwide. One hour of your time = $${FEDERAL_RATE.toFixed(2)} toward keeping this program running.` },
    { icon: "🌍", title: "Community accountability", body: "Head Start belongs to the community — not just to CADC. Parent involvement, community hours, and local investment are how a federal program stays rooted in the people it serves." },
  ];

  const WHO = [
    "Parents and guardians of enrolled children",
    "Grandparents, aunts, uncles, and extended family",
    "Community members — no children required",
    "High school and college students (great for service hours)",
    "Local business owners and professionals",
    "Retired teachers, nurses, and tradespeople",
    "Anyone who believes in early childhood education",
  ];

  const WHAT = [
    { icon: "📚", label: "Read aloud to the class" },
    { icon: "🍽️", label: "Help serve meals and snacks" },
    { icon: "🎨", label: "Lead an art or music activity" },
    { icon: "🔨", label: "Assist with repairs or yard work" },
    { icon: "🚌", label: "Help with field trips" },
    { icon: "📋", label: "Cut out and prep classroom materials" },
    { icon: "🌱", label: "Help with the school garden" },
    { icon: "💼", label: "Share your professional skills" },
    { icon: "🎭", label: "Share a cultural tradition or hobby" },
    { icon: "🧹", label: "Help clean and organize the classroom" },
    { icon: "📣", label: "Join the Policy Council" },
    { icon: "✍️", label: "Help staff with paperwork or events" },
  ];

  const WHEN = [
    { center: "Frederick", phone: "580-335-5588" },
    { center: "Hobart", phone: "580-726-3343" },
    { center: "Sayre", phone: "580-928-2199" },
    { center: "Erick", phone: "580-335-5588" },
    { center: "Temple", phone: "580-335-5588" },
    { center: "Ringling", phone: "580-335-5588" },
    { center: "Hammon", phone: "580-335-5588" },
    { center: "Grandfield", phone: "580-335-5588" },
    { center: "Burns Flat", phone: "580-335-5588" },
    { center: "Cordell", phone: "580-335-5588" },
    { center: "Sentinel", phone: "580-335-5588" },
  ];

  const sectionStyle = (id: string): React.CSSProperties => ({
    background: activeSection === id ? "#E4E4FF" : "white",
    border: `1.5px solid ${activeSection === id ? T.blue : "#E5E7EB"}`,
    borderRadius: 12, padding: "14px 16px", marginBottom: 10, cursor: "pointer",
    transition: "all 0.2s ease",
  });

  return (
    <div className="cadc-light-content">

      {/* ── IMPACT RING ── */}
      <div style={{ background: `linear-gradient(135deg, ${T.blue} 0%, #1a1aee 100%)`, borderRadius: 18, padding: "28px 20px", marginBottom: 20, textAlign: "center" as const }}>
        <p style={{ color: "rgba(255,255,255,0.65)", fontSize: 13, fontWeight: 800, letterSpacing: "0.2em", textTransform: "uppercase", margin: "0 0 20px" }}>Community Impact Tracker</p>

        {/* Animated ring */}
        <div style={{ position: "relative", width: 140, height: 140, margin: "0 auto 20px" }}>
          <svg width="140" height="140" viewBox="0 0 140 140" style={{ transform: "rotate(-90deg)" }}>
            {/* Background ring */}
            <circle cx="70" cy="70" r="54" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="12" />
            {/* Progress ring */}
            <circle cx="70" cy="70" r="54" fill="none" stroke="white" strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={loading ? circumference : strokeDash}
              style={{ transition: "stroke-dashoffset 1.5s cubic-bezier(0.34,1.56,0.64,1)", filter: "drop-shadow(0 0 8px rgba(255,255,255,0.6))" }}
            />
          </svg>
          {/* Center text */}
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
            <span style={{ color: "white", fontSize: 28, fontWeight: 900, lineHeight: 1, fontFamily: "'Space Grotesk', sans-serif" }}>
              {loading ? "…" : `${pct}%`}
            </span>
            <span style={{ color: "rgba(255,255,255,0.6)", fontSize: 13, fontWeight: 700, letterSpacing: "0.1em" }}>OF GOAL</span>
          </div>
        </div>

        {/* Stats row */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 16 }}>
          {[
            { label: "Hours Logged", value: loading ? "…" : logged.toLocaleString() },
            { label: "Match Value", value: loading ? "…" : `$${(matchValue/1000).toFixed(1)}K` },
            { label: "Still Needed", value: loading ? "…" : remaining.toLocaleString() + " hrs" },
          ].map(({ label, value }) => (
            <div key={label} style={{ background: "rgba(255,255,255,0.12)", borderRadius: 10, padding: "12px 6px" }}>
              <div style={{ color: "white", fontSize: 18, fontWeight: 900, fontFamily: "'Space Grotesk', sans-serif", lineHeight: 1 }}>{value}</div>
              <div style={{ color: "rgba(255,255,255,0.55)", fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", marginTop: 4 }}>{label}</div>
            </div>
          ))}
        </div>

        <p style={{ color: "rgba(255,255,255,0.7)", fontSize: 12, margin: 0, lineHeight: 1.6 }}>
          Every hour you volunteer is valued at <strong style={{ color: "white" }}>${FEDERAL_RATE}/hr</strong> by the federal government — and counts toward keeping Head Start free for every family in Southwest Oklahoma.
        </p>
      </div>

      {/* ── LOG / SIGN UP BUTTONS ── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 20 }}>
        <a href="/?program=head-start&area=volunteer-log" style={{ display: "block", background: T.maroon, color: "white", textAlign: "center" as const, padding: "14px 10px", borderRadius: 12, fontWeight: 800, fontSize: 14, textDecoration: "none" }}>
          ⏱️ Log My Hours
        </a>
        <a href="/?program=board&area=volunteer-form" style={{ display: "block", background: "white", color: T.blue, textAlign: "center" as const, padding: "14px 10px", borderRadius: 12, fontWeight: 800, fontSize: 14, textDecoration: "none", border: `2px solid ${T.blue}` }}>
          ✋ Sign Me Up
        </a>
      </div>

      {/* ── WHY VOLUNTEER ── */}
      <p style={{ fontWeight: 800, fontSize: 15, color: "#111827", margin: "0 0 10px" }}>Why volunteer?</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 20 }}>
        {WHY.map(w => (
          <div key={w.title} onClick={() => setActiveSection(activeSection === w.title ? null : w.title)} style={sectionStyle(w.title)}>
            <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
              <span style={{ fontSize: 22, flexShrink: 0 }}>{w.icon}</span>
              <div>
                <p style={{ fontWeight: 700, fontSize: 14, color: "#111827", margin: "0 0 2px" }}>{w.title}</p>
                {activeSection === w.title && <p style={{ fontSize: 13, color: "#374151", margin: 0, lineHeight: 1.6 }}>{w.body}</p>}
              </div>
              <span style={{ marginLeft: "auto", color: T.blue, fontWeight: 800, fontSize: 16, flexShrink: 0 }}>{activeSection === w.title ? "−" : "+"}</span>
            </div>
          </div>
        ))}
      </div>

      {/* ── WHO CAN VOLUNTEER ── */}
      <div className="cadc-card" style={{ marginBottom: 0 }}>
        <p className="cadc-label">Who can volunteer?</p>
        <ul className="cadc-list">
          {WHO.map(w => <li key={w}>{w}</li>)}
        </ul>
        <p style={{ fontSize: 12, color: "#374151", marginTop: 10, fontStyle: "italic" }}>No experience necessary. No background check for most activities. Just show up.</p>
      </div>

      {/* ── WHAT YOU CAN DO ── */}
      <div className="cadc-card">
        <p className="cadc-label">What can I do?</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          {WHAT.map(w => (
            <div key={w.label} style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 12, color: "#374151" }}>
              <span style={{ fontSize: 16, flexShrink: 0 }}>{w.icon}</span>
              <span>{w.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── WHEN & WHERE ── */}
      <div className="cadc-card">
        <p className="cadc-label">When & where?</p>
        <p style={{ fontSize: 13, color: "#374151", margin: "0 0 12px", lineHeight: 1.6 }}>
          <strong>No appointment needed.</strong> Walk into any Head Start center during program hours — Monday through Friday. Just tell the teacher or director you'd like to help.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
          {WHEN.map(w => (
            <a key={w.center} href={`tel:+1${w.phone.replace(/\D/g,"")}`}
              style={{ display: "flex", flexDirection: "column", background: "#F9FAFB", border: "1px solid #E5E7EB", borderRadius: 8, padding: "10px 12px", textDecoration: "none" }}>
              <span style={{ fontWeight: 700, fontSize: 13, color: "#111827" }}>{w.center}</span>
              <span style={{ fontSize: 13, color: T.blue, fontWeight: 600 }}>{w.phone}</span>
            </a>
          ))}
        </div>
      </div>

      {/* ── BOTTOM CTA ── */}
      <div style={{ background: "#F0FFF4", border: "1.5px solid #059669", borderRadius: 14, padding: "20px 18px", textAlign: "center" as const }}>
        <p style={{ fontWeight: 800, fontSize: 16, color: "#059669", margin: "0 0 8px" }}>Ready to make a difference?</p>
        <p style={{ fontSize: 13, color: "#374151", margin: "0 0 14px", lineHeight: 1.6 }}>Questions? Call Robin Harris, Head Start Director, directly.</p>
        <a href="tel:+15807263343" style={{ display: "inline-block", background: "#059669", color: "white", padding: "13px 24px", borderRadius: 10, fontWeight: 800, fontSize: 15, textDecoration: "none" }}>📞 580-726-3343</a>
      </div>
    </div>
  );
}

const PROGRAMS: ProgramData[] = [

  // ── 1. HEAD START ──────────────────────────────────────────────────────────
  {
    slug: "head-start",
    name: "Head Start & Early Head Start",
    shortName: "Head Start",
    icon: "🏫",
    color: T.blue,
    tagline: "Free early childhood education across 11 centers",
    subAreas: [
      {
        id: "enrollment", label: "Who Qualifies", shortLabel: "Qualifies", icon: "✅",
        content: (
          <IntakeLeadSection program="head-start" step="enrollment">
            <div className="cadc-light-content">
            <p>EHS serves pregnant mothers and children from birth to age 3. Head Start serves children ages 3–5.</p>
            <div className="cadc-card">
              <p className="cadc-label">Automatically eligible</p>
              <p>Children are automatically eligible if they are in foster care, unhoused, or from families who receive Public Assistance (SNAP, SSI, or TANF).</p>
            </div>
            <div className="cadc-card">
              <p className="cadc-label">All families are encouraged to apply</p>
              <p>Enrollment is based on a points system that considers many circumstances beyond the automatic eligibility categories above. We serve all children — don't count yourself out before you apply.</p>
            </div>
            <a href="https://www.childplus.net/apply/en-us/A64D6EA2F03A47EEF3D75C9197CE5727/1E6D5387820CDA26B0DE2EDC09C58447" target="_blank" rel="noopener noreferrer" className="cadc-btn">Apply Now →</a>
            </div>
          </IntakeLeadSection>
        ),
      },
      {
        id: "apply", label: "How to Apply", shortLabel: "Apply", icon: "📝",
        content: (
          <div className="cadc-light-content">
            <p>Enrollment is open year-round. Applications are reviewed on a rolling basis — spaces fill quickly. Apply as early as possible.</p>
            <div className="cadc-card">
              <p className="cadc-label">What you'll need</p>
              <ul className="cadc-list">
                {["Birth certificate or other proof of birth","Proof of residency (utility bill or address document)","Proof of SNAP, SSI, or TANF benefits (if applicable)","SoonerCare or private insurance information","Proof of income if you do not receive SNAP benefits","Immunization record","Proof of disability or special services (Speech, PT, OT)","Foster care document (if applicable)"].map(i=><li key={i}>{i}</li>)}
              </ul>
            </div>
            <p className="cadc-note">This program is provided at no cost to the parent or guardian.</p>
            <a href="https://www.childplus.net/apply/en-us/A64D6EA2F03A47EEF3D75C9197CE5727/1E6D5387820CDA26B0DE2EDC09C58447" target="_blank" rel="noopener noreferrer" className="cadc-btn">Start Application (ChildPlus) →</a>
          </div>
        ),
      },
      {
        id: "hs-pre-enroll", label: "Express Interest", shortLabel: "Interest", icon: "✋",
        content: <HeadStartPreEnrollForm />,
      },
      {
        id: "ehs", label: "Early Head Start", shortLabel: "EHS", icon: "🤱",
        content: (
          <div className="cadc-light-content">
            <p>Early Head Start provides a comprehensive, age-appropriate program for infants, toddlers, and pregnant women from birth to age 3. Our approach supports the whole child — social-emotional, cognitive, physical, and language development are interconnected from the earliest stages of life.</p>
            <p>Families are valued as essential partners. Parents are encouraged to participate in daily routines, volunteer in classrooms, and stay engaged throughout the year.</p>
            <div className="cadc-card">
              <p className="cadc-label">Provided at no cost while children are in care</p>
              <ul className="cadc-list">
                {["Formula for infants","Diapers","Wipes","Nutritious meals and snacks","Developmental screenings and individualized support"].map(i=><li key={i}>{i}</li>)}
              </ul>
            </div>
          </div>
        ),
      },
      {
        id: "health", label: "Health & Wellness", shortLabel: "Health", icon: "🏥",
        content: (
          <div className="cadc-light-content">
            <p>Every enrolled child receives comprehensive health services. Our Health, Mental Health, and Disabilities Coordinator ensures every child's needs are documented and met.</p>
            <div className="cadc-stack">
              {[
                {t:"Medical Protocols",d:"Children with conditions such as asthma must have an inhaler on-site. All medical needs are documented and staff trained."},
                {t:"Allergy Management",d:"Food allergies require a doctor's note specifying the allergy and approved substitutes."},
                {t:"Vision & Hearing Screenings",d:"CADC provides vision, hearing, and mental health screenings. Other screenings are the parent's responsibility — we provide guidance and referrals to help families get them completed."},
                {t:"Dental Hygiene",d:"Teeth brushing occurs daily in the classroom. Teachers demonstrate and brush alongside children to build healthy habits. Dental exams are the parent's responsibility — we will help direct families to the right resources."},
                {t:"Mental Health Support",d:"Integrated into the classroom and available to families. We partner with mental health professionals."},
                {t:"Disabilities Services",d:"Up to 10% of enrollment reserved for children with disabilities. We coordinate with school districts and specialists."},
              ].map(i=><div key={i.t} className="cadc-card-sm"><p className="cadc-card-title">{i.t}</p><p>{i.d}</p></div>)}
            </div>
          </div>
        ),
      },
      {
        id: "nutrition", label: "Nutrition", shortLabel: "Nutrition", icon: "🥗",
        content: (
          <div className="cadc-light-content">
            <p style={{ fontWeight: 700, color: "#1D4ED8", fontSize: 13, marginBottom: 4 }}>Nutrition Services</p>
            <p>CADC Head Start is committed to the health and wellness of every child we serve. Our Nutrition Services team ensures that every child receives balanced, age-appropriate meals that support growth, development, and learning — every single day.</p>

            <div className="cadc-card">
              <p className="cadc-label">CACFP Guidelines</p>
              <p>All meals and snacks served at CADC Head Start meet the requirements of the <strong>Child and Adult Care Food Program (CACFP)</strong> — a federal nutrition standard established to ensure children in care receive nutritious, well-balanced meals.</p>
              <ul className="cadc-list">
                {[
                  "Breakfast, lunch, and snacks served daily at no cost to enrolled families",
                  "Menus developed and approved by our nutrition staff according to CACFP requirements",
                  "Age-appropriate food groups and portion sizes",
                  "Formula, diapers, and wipes provided for Early Head Start infants at no cost while in care",
                ].map(i=><li key={i}>{i}</li>)}
              </ul>
            </div>

            <div className="cadc-card">
              <p className="cadc-label">Food Allergy Policy</p>
              <p>The safety of children with food allergies is a top priority. To receive a meal substitution, families must provide:</p>
              <ul className="cadc-list">
                {[
                  "A signed physician's statement identifying the specific food allergy",
                  "Approved food substitutes as recommended by the child's doctor",
                  "Medical documentation updated as needed",
                ].map(i=><li key={i}>{i}</li>)}
              </ul>
              <p style={{ fontSize: 12, color: "#374151", marginTop: 8 }}>All allergy documentation is kept on file and shared with classroom staff to ensure consistent, safe meal service.</p>
            </div>

            <div className="cadc-card">
              <p className="cadc-label">Breastfeeding Support</p>
              <p>CADC Head Start supports breastfeeding mothers and their infants. Breastfeeding-friendly policies are in place across all centers, and staff are trained to support the unique nutritional needs of breastfed infants. Mothers are encouraged to speak with their center coordinator for accommodations.</p>
            </div>

            <div className="cadc-card">
              <p className="cadc-label">Family Nutrition Resources</p>
              <p>Our nutrition team provides families with education and resources to support healthy eating at home. Throughout the year, families have access to:</p>
              <ul className="cadc-list">
                {[
                  "Nutrition education materials and workshops",
                  "Healthy recipe ideas aligned with CACFP standards",
                  "Guidance on building balanced meals at home",
                  "Referrals to local food assistance programs when needed",
                ].map(i=><li key={i}>{i}</li>)}
              </ul>
            </div>

            <div style={{ background: "#EFF6FF", borderRadius: 10, padding: "12px 14px", marginTop: 8 }}>
              <p style={{ fontSize: 12, fontWeight: 700, color: "#1D4ED8", margin: "0 0 4px" }}>Contact Nutrition Services</p>
              <p style={{ fontSize: 12, color: "#374151", margin: 0 }}>Frances Baker — Nutrition &amp; Supplies Supervisor</p>
              <a href="mailto:fbaker@cadcok.org" className="cadc-link" style={{ fontSize: 12, display: "block", marginTop: 2 }}>fbaker@cadcok.org</a>
              <a href="tel:+15807263343" className="cadc-link" style={{ fontSize: 12, display: "block" }}>580-726-3343</a>
            </div>
          </div>
        ),
      },
      {
        id: "parent-engagement", label: "Parent Engagement", shortLabel: "Parents", icon: "👨‍👩‍👧",
        content: (
          <div className="cadc-light-content">

            {/* Fatherhood Feature — prominently first per Robin Harris */}
            <div style={{
              background: "linear-gradient(135deg, #1D4ED8 0%, #1e3a8a 100%)",
              borderRadius: 14, padding: "16px 16px 12px", marginBottom: 16,
            }}>
              <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                <div style={{ flexShrink: 0 }}>
                  <img
        loading="lazy"
        decoding="async"
                    src="/images/head-start/parenting/hs-fatherhood-dad-child.jpg"
                    alt="Father and child — CADC Head Start Fatherhood Engagement"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                    style={{ width: 80, height: 80, objectFit: "cover", objectPosition: "center 20%", borderRadius: 10, border: "2px solid rgba(255,255,255,0.3)" }}
                  />
                </div>
                <div>
                  <p style={{ color: "#BFDBFE", fontSize: 13, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", margin: "0 0 4px" }}>Fatherhood Engagement</p>
                  <p style={{ color: "white", fontSize: 13, fontWeight: 700, margin: "0 0 6px", lineHeight: 1.4 }}>Dads belong here.</p>
                  <p style={{ color: "rgba(255,255,255,0.85)", fontSize: 12, margin: 0, lineHeight: 1.5 }}>CADC Head Start actively welcomes and celebrates father involvement. From classroom visits and family dinners to mentorship and policy participation — fathers are partners in this program, not guests.</p>
                </div>
              </div>
              {/* Fatherhood photo strip */}
              <div style={{ display: "flex", gap: 8, marginTop: 12, overflowX: "auto" }}>
                {[
                  { src: "/images/head-start/parenting/hs-fatherhood-dinner.jpg", alt: "Fatherhood family dinner event" },
                  { src: "/images/head-start/parenting/hs-muffins-with-mom-wide.jpg", alt: "Muffins with Mom family engagement" },
                  { src: "/images/head-start/parenting/hs-parent-training-meeting.jpg", alt: "Parent training meeting" },
                  { src: "/images/head-start/parenting/hs-nursing-home-visit.jpg", alt: "Community nursing home visit with children" },
                ].map(p => (
                  <img loading="lazy" decoding="async" key={p.src} src={p.src} alt={p.alt}
                    onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                    style={{ height: 70, width: 100, objectFit: "cover", objectPosition: "center 25%", borderRadius: 8, flexShrink: 0, border: "1px solid rgba(255,255,255,0.2)" }} />
                ))}
              </div>
            </div>

            <p>Parent and community involvement is not optional at Head Start — it is foundational. Families are partners in the program, and the community is part of the team.</p>
            <div className="cadc-stack">
              {[
                {t:"Policy Council",d:"The Head Start Policy Council includes parents of currently enrolled children and community representatives. Members have a real voice in how the program operates — approving budgets, reviewing policies, participating in hiring decisions, and advocating for families."},
                {t:"Parent Education & Trainings",d:"CADC offers parent education opportunities throughout the year covering child development, health, family wellness, and school readiness. Training schedules are available through your child's center."},
                {t:"Sub Committees",d:"Parents can join sub-committees to take a deeper role in specific areas of program governance and planning. Contact your center to learn about current sub-committee opportunities."},
                {t:"Get Involved — Community Welcome",d:"Head Start's impact depends on community involvement. Parents, grandparents, neighbors, and local volunteers are all welcome. Show up at any center — no appointment needed. Volunteer hours count as in-kind contributions that help CADC match its federal grant and keep the program free for families."},
              ].map(i=><div key={i.t} className="cadc-card-sm"><p className="cadc-card-title">{i.t}</p><p>{i.d}</p></div>)}
            </div>
            <div className="cadc-card">
              <p className="cadc-label">Ways to contribute</p>
              <ul className="cadc-list">
                {["Assist with handwashing and daily routines","Sit and eat with the children","Help with cleaning tables and play areas","Participate during large and small group time","Join outdoor activities and field trips","Cut out and prepare classroom materials","Help decorate bulletin boards","Share a hobby, talent, or cultural tradition","Be a mystery reader — surprise your child's class","Complete monthly Learning at Home activities","Assist staff with repairs, painting, or yard work"].map(i=><li key={i}>{i}</li>)}
              </ul>
            </div>
            <div className="cadc-card">
              <p className="cadc-label">Donations — Coming Soon</p>
              <p>CADC is setting up online donation options including Amazon Smile, Walmart Community, and Shop Raise. Check back soon or call us to express interest in supporting a classroom directly.</p>
            </div>
          </div>
        ),
      },
      {
        id: "volunteer-log", label: "Log My Hours", shortLabel: "Log Hours", icon: "⏱️",
        content: <PublicVolunteerLogForm />,
      },
      {
        id: "safety", label: "Safety & Training", shortLabel: "Safety", icon: "🛡️",
        content: (
          <div className="cadc-light-content">
            <p>Safety is embedded in every aspect of our program. Centers meet all Oklahoma Child Care Licensing (OKDHS) requirements and follow federal Head Start Program Performance Standards (45 CFR §1302.47).</p>
            <div className="cadc-stack">
              {[
                {t:"Staff Training",d:"All staff complete training in child safety, emergency procedures, mandated reporting, Emergency Preparedness, Active Supervision, and program protocols. Teachers must obtain a Child Development Associate (CDA) credential within 6–12 months of hire."},
                {t:"Safe Environments",d:"Centers undergo Environmental Health and Safety checks every other month. Daily safety checks are conducted in classrooms, playgrounds, and pick-up/drop-off areas. Indoor and outdoor environments meet CPSC/ASTM standards."},
                {t:"Emergency Procedures",d:"Each center maintains a current all-hazards emergency preparedness plan covering fire, severe weather, lockdowns, medical emergencies, and utility outages. Monthly drills are conducted with staff and children."},
              ].map(i=><div key={i.t} className="cadc-card-sm"><p className="cadc-card-title">{i.t}</p><p>{i.d}</p></div>)}
            </div>
          </div>
        ),
      },
      {
        id: "faq", label: "FAQs", shortLabel: "FAQ", icon: "❓",
        content: <HeadStartFAQ />,
      },
      {
        id: "hs-team", label: "Our Team", shortLabel: "Team", icon: "👩‍🏫",
        content: (
          <div className="cadc-light-content">
            <p>The people behind CADC Head Start bring decades of experience and deep commitment to the families we serve.</p>

            <div className="cadc-stack">

              {/* Ordered by position. Per Robin Harris Oct 9 2026: Dori Lientz resigned (removed); Nikki Burnett added Nov 2026. */}
              {HS_TEAM.map(m => (
                <div key={m.name} className="cadc-card-sm" style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
                  <img loading="lazy" decoding="async" src={m.photo} alt={`${m.name} — ${m.title}`}
                    style={{ width: 76, height: 76, objectFit: "cover", objectPosition: "center 22%", borderRadius: "50%", flexShrink: 0, border: "2px solid #DBEAFE" }} />
                  <div style={{ minWidth: 0 }}>
                    <p className="cadc-card-title" style={{ marginBottom: 2 }}>{m.name}</p>
                    <p style={{ fontSize: 13, color: "#374151", fontWeight: 600, margin: "0 0 6px", textTransform: "uppercase", letterSpacing: "0.05em" }}>{m.title}</p>
                    {m.phone && <a href={`tel:+1${m.phone.replace(/\D/g, "")}`} className="cadc-link" style={{ fontSize: 14, display: "block", marginBottom: 4 }}>{m.phone}</a>}
                    {m.email && <a href={`mailto:${m.email}`} className="cadc-link" style={{ fontSize: 14, display: "block", marginBottom: 6 }}>{m.email}</a>}
                    {m.bio && <p style={{ fontSize: 14, color: "#374151", lineHeight: 1.6, margin: 0 }}>{`"${m.bio}"`}</p>}
                  </div>
                </div>
              ))}

            </div>{/* end cadc-stack */}

            <p className="cadc-note" style={{ marginTop: 12 }}>Interested in joining the CADC Head Start team? View open positions on the <a href="https://www.facebook.com/share/1Ei1cCmz46/?mibextid=wwXIfr" target="_blank" rel="noopener noreferrer" className="cadc-link">CADC Facebook page</a> or call 580-726-3343.</p>
          </div>
        ),
      },
      {
        id: "hs-locations", label: "Our Centers", shortLabel: "Centers", icon: "📍",
        content: (
          <div className="cadc-light-content">
            <p>CADC Head Start operates <strong>11 centers</strong> across Southwest Oklahoma, serving children from birth through age 5.</p>
            <div className="cadc-stack">
              {headStartCenters.map(c => {
                const county = HS_CENTER_COUNTY[c.id];
                const addr = `${c.street}, ${c.city}, ${c.state} ${c.zip}`;
                return (
                  <div key={c.id} className="cadc-card-sm">
                    <p className="cadc-card-title">{c.name} Head Start</p>
                    <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addr)}`} target="_blank" rel="noopener noreferrer" style={{ display: "block", fontSize: 15, color: "#1f2937", margin: "2px 0 2px", textDecoration: "underline", textDecorationColor: "#c7cbe8" }}>📍 {addr}</a>
                    {c.mailing && <p style={{ fontSize: 13, color: "#4B5563", margin: "0 0 2px" }}>Mailing: {c.mailing}, {c.city}, {c.state} {c.zip}</p>}
                    {county && <p style={{ fontSize: 13, color: "#4B5563", margin: "0 0 6px" }}>{county}</p>}
                    <a href={c.phoneHref} className="cadc-link">📞 {c.phone}</a>
                  </div>
                );
              })}
            </div>
            <div className="cadc-card" style={{ marginTop: 12 }}>
              <p className="cadc-label">Head Start Administrative Office</p>
              <p style={{ fontSize: 15, margin: "0 0 6px" }}>400 N. Randlett St., Hobart, OK 73651</p>
              <a href="tel:+15807263343" className="cadc-link">📞 580-726-3343</a>
            </div>
            <div className="cadc-card" style={{ marginTop: 12 }}>
              <p className="cadc-label">Contact Head Start Director</p>
              <p style={{ fontSize: 13, margin: "0 0 8px" }}>Robin Harris — <a href="tel:+15807263343" className="cadc-link">580-726-3343</a></p>
              <a href="mailto:rharris@cadcok.org" className="cadc-link" style={{ fontSize: 12 }}>rharris@cadcok.org</a>
            </div>
          </div>
        ),
      }
    
    ],
  },

  // ── 2. TRANSIT ─────────────────────────────────────────────────────────────
  {
    slug: "transit",
    name: "Red River Transportation",
    shortName: "Transit",
    icon: "🚌",
    color: T.blue,
    tagline: "220,175 passenger trips · 1.5M revenue miles · 12 counties",
    subAreas: [
      {
        id: "rides", label: "Schedule a Ride", shortLabel: "Schedule", icon: "📅",
        content: <TransitRideSection />,
      },
      {
        id: "fares", label: "Fare Schedule", shortLabel: "Fares", icon: "💲",
        content: (
          <div className="cadc-light-content">
            <p style={{ fontSize: 13, color: "#374151", marginBottom: 16, lineHeight: 1.6 }}>
              Fares are based on round-trip mileage. Effective October 1, 2022.
            </p>

            {/* Regular Fare Chart */}
            <div className="cadc-card" style={{ marginBottom: 16 }}>
              <p className="cadc-label" style={{ marginBottom: 12 }}>Regular Fare</p>
              <table style={{ width: "100%", borderCollapse: "collapse" as const, fontSize: 13 }}>
                <thead>
                  <tr style={{ background: T.blue }}>
                    <th style={{ color: "white", padding: "8px 12px", textAlign: "left" as const, fontWeight: 700, borderRadius: "6px 0 0 0" }}>Round-Trip Miles</th>
                    <th style={{ color: "white", padding: "8px 12px", textAlign: "right" as const, fontWeight: 700, borderRadius: "0 6px 0 0" }}>Fare</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["Up to 10 miles", "$8.00"],
                    ["11 – 30 miles", "$15.00"],
                    ["31 – 50 miles", "$30.00"],
                    ["51 – 100 miles", "$45.00"],
                    ["101 – 150 miles", "$60.00"],
                    ["151 – 249 miles", "$80.00"],
                    ["250+ miles", "$0.40 per mile"],
                  ].map(([range, fare], i) => (
                    <tr key={range} style={{ background: i % 2 === 0 ? "#F8F9FF" : "white" }}>
                      <td style={{ padding: "8px 12px", color: "#374151", borderBottom: "1px solid #E5E7EB" }}>{range}</td>
                      <td style={{ padding: "8px 12px", color: T.blue, fontWeight: 700, textAlign: "right" as const, borderBottom: "1px solid #E5E7EB" }}>{fare}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Reduced Fare Chart */}
            <div className="cadc-card">
              <p className="cadc-label" style={{ marginBottom: 4 }}>Reduced Fare</p>
              <p style={{ fontSize: 12, color: "#374151", marginBottom: 12 }}>For riders age 55+ and persons with disabilities.</p>
              <table style={{ width: "100%", borderCollapse: "collapse" as const, fontSize: 13 }}>
                <thead>
                  <tr style={{ background: "#CC0000" }}>
                    <th style={{ color: "white", padding: "8px 12px", textAlign: "left" as const, fontWeight: 700, borderRadius: "6px 0 0 0" }}>Round-Trip Miles</th>
                    <th style={{ color: "white", padding: "8px 12px", textAlign: "right" as const, fontWeight: 700, borderRadius: "0 6px 0 0" }}>Reduced Fare</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["Up to 10 miles", "$8.00"],
                    ["11 – 30 miles", "$15.00"],
                    ["31 – 50 miles", "$20.00"],
                    ["51 – 100 miles", "$30.00"],
                    ["101 – 150 miles", "$40.00"],
                    ["151 – 249 miles", "$60.00"],
                    ["250+ miles", "$0.40 per mile"],
                  ].map(([range, fare], i) => (
                    <tr key={range} style={{ background: i % 2 === 0 ? "#FFF8F8" : "white" }}>
                      <td style={{ padding: "8px 12px", color: "#374151", borderBottom: "1px solid #E5E7EB" }}>{range}</td>
                      <td style={{ padding: "8px 12px", color: "#CC0000", fontWeight: 700, textAlign: "right" as const, borderBottom: "1px solid #E5E7EB" }}>{fare}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p style={{ fontSize: 13, color: "#4B5563", marginTop: 12, lineHeight: 1.5 }}>
              In-town fares: $1.00 regular · $0.75 elderly/disabled. Contact Gilbert Nuncio for updated rate sheets: <a href="tel:+15803352691" style={{ color: T.blue }}>580-335-2691</a>
            </p>
          </div>
        ),
      },
      {
        id: "offices", label: "Office Locations", shortLabel: "Offices", icon: "📍",
        content: (
          <div className="cadc-light-content">
            <div className="cadc-stack">
              {[
                {name:"Frederick Office",addr:"105 S. Main, Frederick, OK 73542",phone:"580-335-5588",href:"tel:+15803355588"},
                {name:"Sayre Office",addr:"304 W. Main, Sayre, OK 73662",phone:"580-928-2199",href:"tel:+15809282199"},
                {name:"Ryan Office",addr:"400 Taylor & Main, Ryan, OK 73565",phone:"580-757-2235",href:"tel:+15807572235"},
              ].map(o=>(
                <div key={o.name} className="cadc-card-sm">
                  <p className="cadc-card-title">{o.name}</p>
                  <p>{o.addr}</p>
                  <a href={o.href} className="cadc-link">{o.phone}</a>
                </div>
              ))}
            </div>
          </div>
        ),
      },
      {
        id: "ada", label: "ADA & Accessibility", shortLabel: "ADA", icon: "♿",
        content: (
          <div className="cadc-light-content">
            <p>Red River Transportation vehicles are equipped with lifts or ramps. No rider is turned away due to a mobility device or disability.</p>
            <div className="cadc-card">
              <p className="cadc-label">Title VI Non-Discrimination</p>
              <p>Red River Transportation does not discriminate on the basis of race, color, or national origin. For Title VI information or to file a complaint, contact the Frederick office.</p>
            </div>
          </div>
        ),
      },
    ],
  },

  // ── 3. WEATHERIZATION ──────────────────────────────────────────────────────
  {
    slug: "weatherization",
    name: "Weatherization & Housing",
    shortName: "Weatherization",
    icon: "🏠",
    color: T.blue,
    tagline: "Free home energy improvements for qualifying households",
    subAreas: [
      {
        id: "what", label: "What We Do", shortLabel: "Overview", icon: "🔧",
        content: (
          <div className="cadc-light-content">
            <p>The Weatherization Assistance Program (WAP) provides free home energy improvements to income-eligible households. Funded through the Department of Energy and Oklahoma DHS.</p>
            <div className="cadc-grid-2">
              {["Insulation installation","Air sealing","Heating & cooling system upgrades","Energy audits","Window and door improvements","Health and safety measures"].map(i=><div key={i} className="cadc-chip">{i}</div>)}
            </div>
          </div>
        ),
      },
      {
        id: "apply-weath", label: "Apply", shortLabel: "Apply", icon: "📝",
        content: (
          <div className="cadc-light-content">
            <p>Applications for the Weatherization Assistance Program are submitted online through the State of Oklahoma's WAP portal. This is currently the only way to apply.</p>
            <div className="cadc-card" style={{ background: "#F0F0FF", border: "1.5px solid #0101FF" }}>
              <p className="cadc-label">Apply Online</p>
              <p style={{ fontSize: 15, marginBottom: 12 }}>Start your application on the Oklahoma Weatherization Assistance Program site.</p>
              <a href="https://ok.mywaplink.org/" target="_blank" rel="noopener noreferrer" className="cadc-btn">📝 Apply at ok.mywaplink.org →</a>
            </div>
            <div className="cadc-card">
              <p className="cadc-label">Call to Apply</p>
              <a href="tel:+15803355588" className="cadc-link">580-335-5588</a>
            </div>
          </div>
        ),
      },
      {
        id: "eligibility-weath", label: "Eligibility", shortLabel: "Eligible?", icon: "✅",
        content: (
          <IntakeLeadSection program="weatherization" step="eligibility">
            <div className="cadc-light-content">
            <p>Eligibility is based on household income. Priority is given to elderly residents, people with disabilities, and families with young children.</p>
            <div className="cadc-card">
              <p className="cadc-label">General eligibility</p>
              <ul className="cadc-list">
                {["Income at or below 200% of federal poverty guidelines","Own or rent your primary residence","Priority for households with elderly members 60+","Priority for households with children 18 and under","Priority for persons with disabilities"].map(i=><li key={i}>{i}</li>)}
              </ul>
            </div>
            <div className="cadc-card">
              <p className="cadc-label">2026–2027 Income eligibility guidelines</p>
              <p style={{fontSize:13,margin:"0 0 10px",color:"#374151"}}>DOE WAP, DOE BIL &amp; DHS LIHEAP · Effective April 1, 2026 – March 30, 2027 · 200% of Federal Poverty Level</p>
              <div className="cadc-fare-table">
                <div className="cadc-fare-header"><span>Household Size</span><span>100% FPL</span><span>200% FPL</span></div>
                {[
                  ["1 person","$15,960","$31,920"],
                  ["2 people","$21,640","$43,280"],
                  ["3 people","$27,320","$54,640"],
                  ["4 people","$33,000","$66,000"],
                  ["5 people","$38,680","$77,360"],
                  ["6 people","$44,360","$88,720"],
                  ["7 people","$50,040","$100,080"],
                  ["8 people","$55,720","$111,440"],
                ].map(r=><div key={r[0]} className="cadc-fare-row"><span>{r[0]}</span><span>{r[1]}</span><span>{r[2]}</span></div>)}
              </div>
              <p className="cadc-note">For households exceeding 8 persons, add $10,760 per additional member at 200% FPL.</p>
              <a href="https://www.okcommerce.gov/wp-content/uploads/Attachment-A-DOE-26-DHS-26-Income-Guidelines.pdf" target="_blank" rel="noopener noreferrer" className="cadc-link" style={{display:"block",marginTop:8,fontSize:12}}>Source: Oklahoma Commerce DOE WAP Program Notice 26-6 →</a>
            </div>
            </div>
          </IntakeLeadSection>
        ),
      },
      {
        id: "weath-counties", label: "Counties Served", shortLabel: "Counties", icon: "📍",
        content: (
          <div className="cadc-light-content">
            <p>CADC Weatherization serves <strong>17 counties</strong> across Southwest and Central Oklahoma.</p>
            <div className="cadc-grid-2">
              {["Beckham","Caddo","Comanche","Cotton","Custer","Garvin","Grady","Greer","Harmon","Jackson","Jefferson","Kiowa","McClain","Roger Mills","Stephens","Tillman","Washita"].map(c=>(
                <div key={c} className="cadc-chip">{c} County</div>
              ))}
            </div>
            <div className="cadc-card" style={{ marginTop: 12 }}>
              <p className="cadc-label">Contact Weatherization</p>
              <p style={{ fontSize: 13, margin: "0 0 6px" }}>Robert Meador — Weatherization Director</p>
              <a href="tel:+15803355588" className="cadc-link">580-335-5588</a>
            </div>
          </div>
        ),
      },
      {
        id: "weath-housing", label: "Housing", shortLabel: "Housing", icon: "🏠",
        content: (
          <div className="cadc-light-content">
            <p>CADC manages a limited number of rental properties for qualifying individuals and families. Units become available periodically — contact us to learn about current openings.</p>
            <div className="cadc-card" style={{ background: "#F0F0FF", border: "1.5px solid #0101FF" }}>
              <p className="cadc-label">Available Rental Properties</p>
              <p style={{ fontSize: 13, color: "#374151", fontStyle: "italic" }}>Current availability coming soon. Call to inquire about openings.</p>
              <a href="tel:+15803355588" className="cadc-btn" style={{ marginTop: 12 }}>📞 Call to Inquire — 580-335-5588</a>
            </div>
            <div className="cadc-card">
              <p className="cadc-label">CADC Main Office</p>
              <p style={{ fontSize: 13, margin: "0 0 4px" }}>105 S. Main Street, Frederick, OK 73542</p>
              <a href="tel:+15803355588" className="cadc-link">580-335-5588</a>
            </div>
          </div>
        ),
      },
    ],
  },

  // ── 4. SENIOR MEALS ────────────────────────────────────────────────────────
  {
    slug: "senior-meals",
    name: "Senior Nutrition",
    shortName: "Senior Meals",
    icon: "🍽️",
    color: T.blue,
    tagline: "28,827 congregate meals · 24,485 home-delivered · 327 clients served in 2025",
    subAreas: [
      {
        id: "sn-about", label: "About the Program", shortLabel: "About", icon: "ℹ️",
        content: (
          <div className="cadc-light-content">
            <p>CADC's Senior Nutrition Program serves adults 60 and older with nutritious meals, meaningful community connection, and caring support. Our sites are more than places to eat — they are places where seniors gather, build friendships, and stay connected.</p>
            <p>For those who are unable to attend a congregate site, our Home-Delivered Meal Program brings a hot meal and a friendly visit directly to their door.</p>
            <PhotoGrid dark={false} photos={[
              { src: PHOTOS.seniorNutrition.kitchenStaff, alt: "CADC Senior Nutrition kitchen staff preparing meals" },
              { src: PHOTOS.seniorNutrition.puzzle, alt: "Seniors socializing over a puzzle at a CADC meal site" },
              { src: PHOTOS.seniorNutrition.socialGames, alt: "Seniors enjoying social activities at a CADC meal site" },
              { src: PHOTOS.seniorNutrition.groupDining, alt: "Seniors dining together at a CADC congregate site" },
            ]} />
            <div className="cadc-card">
              <p className="cadc-label">Program eligibility</p>
              <p>Available to individuals age 60 and older. Spouses and caregivers may also be eligible — contact us for details.</p>
            </div>
            <div className="cadc-card">
              <p className="cadc-label">Staff training &amp; safety</p>
              <div className="cadc-stack">
                {[
                  {t:"Food Handlers Certification",d:"All nutrition staff are required to complete a Food Handlers class prior to working in our kitchens."},
                  {t:"CPR / First Aid / Heimlich",d:"All nutrition staff hold current CPR, First Aid, and Heimlich Maneuver certifications."},
                  {t:"Health Department Inspections",d:"Every center is inspected by the Health Department twice per year."},
                  {t:"Vent Hood Suppression Systems",d:"Kitchen suppression systems inspected twice per year at all centers."},
                  {t:"Fire Inspections",d:"Annual fire inspections conducted at all six centers."},
                  {t:"Registered Dietitian Oversight",d:"Our registered dietitian conducts site inspections every two months in addition to planning all menus quarterly."},
                ].map(i=><div key={i.t} className="cadc-card-sm"><p className="cadc-card-title">{i.t}</p><p>{i.d}</p></div>)}
              </div>
            </div>
            <div className="cadc-card">
              <p className="cadc-label">6 centers across 4 counties</p>
              <div className="cadc-grid-2">
                {[
                  "Frederick — Tillman County",
                  "Cache — Comanche County",
                  "Temple — Cotton County",
                  "Walters — Cotton County",
                  "Ringling — Jefferson County",
                  "Ryan — Jefferson County",
                ].map(i=><div key={i} className="cadc-chip">{i}</div>)}
              </div>
            </div>
            <p className="cadc-note">We are committed to serving our seniors with compassion, dignity, respect, and kindness.</p>
          </div>
        ),
      },
      {
        id: "congregate", label: "Congregate Meals", shortLabel: "Dining", icon: "🍽️",
        content: (
          <div className="cadc-light-content">
            <p>Hot, nutritious meals served in a welcoming environment at 6 community sites across Southwest Oklahoma. Seniors enjoy a meal with others, participate in activities, socialize, and build friendships.</p>
            <p className="cadc-label" style={{marginTop:4}}>Our 6 senior centers</p>
            <div className="cadc-stack">
              {SENIOR_CENTERS.map(s=>(
                <div key={s.name} className="cadc-card-sm">
                  <p className="cadc-card-title">{s.name} Senior Center</p>
                  <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.addr)}`} target="_blank" rel="noopener noreferrer" style={{display:"block",fontSize:15,color:"#1f2937",margin:"2px 0 2px",textDecoration:"underline",textDecorationColor:"#c7cbe8"}}>📍 {s.addr}</a>
                  <p style={{fontSize:13,color:"#4B5563",margin:"0 0 6px"}}>{s.county}</p>
                  <a href={s.href} className="cadc-link">📞 {s.phone}</a>
                </div>
              ))}
            </div>
            <PhotoStrip dark={false} photos={[
              { src: PHOTOS.seniorNutrition.frederickDining, alt: "Frederick senior nutrition congregate dining room, serving line" },
              { src: PHOTOS.seniorNutrition.frederickWide, alt: "Full house at the Frederick senior nutrition center" },
              { src: PHOTOS.seniorNutrition.communityDining, alt: "Community dining room at a CADC senior nutrition site" },
              { src: PHOTOS.seniorNutrition.communityDiningWide, alt: "Wide view of community dining room at CADC senior site" },
              { src: PHOTOS.seniorNutrition.kitchenStaffWide, alt: "CADC kitchen staff serving at the senior nutrition center" },
            ]} />
            <div className="cadc-card">
              <p className="cadc-label">Meal contributions</p>
              <div className="cadc-stack">
                <div className="cadc-card-sm">
                  <p className="cadc-card-title">With completed assessment</p>
                  <p>$3.00 per meal</p>
                </div>
                <div className="cadc-card-sm">
                  <p className="cadc-card-title">Without assessment</p>
                  <p>$7.00 per meal</p>
                </div>
              </div>
            </div>
          </div>
        ),
      },
      {
        id: "sn-menu", label: "Monthly Menu", shortLabel: "Menu", icon: "📋",
        content: <MealCalendarPanel />,
      },
      {
        id: "sn-homedelivered", label: "Home Delivered", shortLabel: "Home Delivery", icon: "🚗",
        content: (
          <div className="cadc-light-content">
            <p>Our Home-Delivered Meal Program helps seniors who are unable to attend a congregate meal site. Nutritious meals are delivered directly to their homes — along with a friendly visit and an important connection to the community.</p>
            <div className="cadc-card">
              <p className="cadc-label">Meal contribution</p>
              <div className="cadc-card-sm">
                <p className="cadc-card-title">With completed assessment (required)</p>
                <p>$3.00 per meal</p>
              </div>
              <p className="cadc-note">An assessment is required before receiving home-delivered meals.</p>
            </div>
            <div className="cadc-card">
              <p className="cadc-label">More information</p>
              <a href="tel:+15803355588" className="cadc-btn">📞 580-335-5588</a>
            </div>
          </div>
        ),
      },
    ],
  },

  // ── 6. COMMUNITY MARKET ────────────────────────────────────────────────────
  {
    slug: "community-market",
    name: "Community Market",
    shortName: "Market",
    icon: "🛒",
    color: T.blue,
    tagline: "Fresh, affordable groceries brought directly to your community",
    subAreas: [
      {
        id: "market-about", label: "About the Market", shortLabel: "About", icon: "ℹ️",
        content: (
          <div className="cadc-light-content">
            <p>The CADC Community Market is a mobile grocery store housed in a 42-foot customized trailer — bringing fresh, affordable, and nutritious food directly to communities across Southwest Oklahoma that have lost access to full-service grocery stores.</p>
            <p>The market is open to the general public regardless of ZIP code. No membership or eligibility required.</p>
            <PhotoStrip dark={false} photos={[
              { src: PHOTOS.communityMarket.refrigeratedProduce, alt: "Refrigerated fruits and vegetables at the Community Market" },
              { src: PHOTOS.communityMarket.refrigeratedExtra, alt: "Fresh and refrigerated groceries" },
              { src: PHOTOS.communityMarket.dairy, alt: "Dairy — milk, yogurt, eggs and butter" },
              { src: PHOTOS.communityMarket.dryGoods, alt: "Cereal and pantry staples" },
            ]} />
            <div className="cadc-card">
              <p className="cadc-label">Mission</p>
              <p>To bring fresh, affordable, and nutritious food directly to every community we serve — breaking down barriers to access and fostering healthier, happier lives, one stop at a time.</p>
            </div>
            <div className="cadc-card">
              <p className="cadc-label">By the numbers</p>
              <div className="cadc-grid-2">
                {["8 counties served","20 communities","42-foot mobile trailer","400+ SKUs on board","EBT/SNAP accepted","5-star customer rating"].map(i=><div key={i} className="cadc-chip">{i}</div>)}
              </div>
            </div>
            <div className="cadc-card">
              <p className="cadc-label">Communities we serve</p>
              <MarketCommunities />
            </div>
            <div className="cadc-card">
              <p className="cadc-label">Payment accepted</p>
              <p>EBT/SNAP benefits, cash, credit cards, and debit cards. Every form of payment accepted so food is accessible to every family.</p>
            </div>
            <div className="cadc-card">
              <p className="cadc-label">Economic impact</p>
              <p>Tax dollars generated through Community Market purchases are returned to the communities it serves — keeping economic resources local and supporting the continued vitality of rural Oklahoma.</p>
            </div>
            {/* Scott Fraley blurb card */}
            <div className="cadc-card-sm" style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
              <img
        loading="lazy"
        decoding="async"
                src="/images/staff/staff-scott-fraley.jpg"
                alt="Scott Fraley — Community Market Director"
                onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                style={{ width: 72, height: 72, objectFit: "cover", objectPosition: "center 15%", borderRadius: 50, flexShrink: 0, border: "2px solid #DBEAFE" }}
              />
              <div>
                <p className="cadc-card-title" style={{ marginBottom: 2 }}>Scott Fraley</p>
                <p style={{ fontSize: 13, color: "#374151", fontWeight: 600, margin: "0 0 4px", textTransform: "uppercase", letterSpacing: "0.05em" }}>Community Market Director</p>
                <a href="tel:+15803745518" className="cadc-link" style={{ fontSize: 13, display: "block" }}>580-374-5518</a>
                <a href="mailto:SFraley@cadcok.org" className="cadc-link" style={{ fontSize: 13, display: "block", marginBottom: 8 }}>SFraley@cadcok.org</a>
                <p style={{ fontSize: 12, color: "#374151", lineHeight: 1.6, margin: 0 }}>"As Community Market Director, I do this work because I enjoy helping and serving others. Growing up in a small community, I watched local businesses and grocery stores dwindle, making access to fresh food more difficult — especially for those with limited transportation. The Mobile Market helps bridge that gap by bringing fresh, nutritious food directly to communities with limited resources. Being able to connect people with healthy food and needed resources gives me a true sense of purpose."</p>
              </div>
            </div>
          </div>
        ),
      },
      {
        id: "market-products", label: "What We Carry", shortLabel: "Products", icon: "🥦",
        content: (
          <div className="cadc-light-content">
            <p>The Community Market carries 400+ SKUs — from fresh produce to frozen meals to household essentials. We stock the brands and products you know and trust.</p>
            <PhotoGrid dark={false} photos={[
              { src: PHOTOS.communityMarket.refrigeratedProduce, alt: "Refrigerated produce — grapes, peppers, tomatoes, carrots" },
              { src: PHOTOS.communityMarket.frozen, alt: "Frozen foods — peaches, broccoli, ice cream bars" },
              { src: PHOTOS.communityMarket.frozenMeals, alt: "Frozen meals — burritos, fish sticks, chicken drumsticks" },
              { src: PHOTOS.communityMarket.dairy, alt: "Dairy and refrigerated — eggs, butter, milk, yogurt" },
              { src: PHOTOS.communityMarket.dryGoods, alt: "Dry goods — cereals, snacks, pantry staples" },
              { src: PHOTOS.communityMarket.pantry, alt: "Pantry aisle — pasta, sauces, boxed meals" },
              { src: PHOTOS.communityMarket.household, alt: "Household essentials — toothbrushes, cleaning supplies, toilet paper" },
            ]} />
            <div className="cadc-card">
              <p className="cadc-label">Top sellers by category</p>
              <div className="cadc-stack">
                {[
                  {cat:"Fresh Produce",pct:"33%",d:"Seasonal fruits and vegetables priced competitively"},
                  {cat:"Frozen Items",pct:"29%",d:"Frozen meals, vegetables, meats, and ice cream"},
                  {cat:"Groceries",pct:"22%",d:"Pantry staples, cereals, snacks, and canned goods"},
                  {cat:"Meat & Dairy",pct:"14%",d:"Fresh and refrigerated proteins and dairy products"},
                  {cat:"HBA / Household",pct:"2%",d:"Personal care and household cleaning products"},
                ].map(i=>(
                  <div key={i.cat} className="cadc-card-sm">
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline"}}>
                      <p className="cadc-card-title" style={{margin:0}}>{i.cat}</p>
                      <span style={{fontWeight:800,fontSize:13,color:"#0101FF"}}>{i.pct}</span>
                    </div>
                    <p style={{margin:"4px 0 0"}}>{i.d}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="cadc-card">
              <p className="cadc-label">Featured brands</p>
              <p>Braum's milk, locally sourced USDA grass-fed beef, Blue Bell Ice Cream, Sara Lee bread, and many other name-brand favorites. Whether you're stocking up for the family, planning a cookout, or simply looking for quality products you can count on — we've got something for everyone.</p>
            </div>
            <p className="cadc-note">Fresh produce and frozen items together account for 62% of total sales — the community is telling us what they need most.</p>
          </div>
        ),
      },
      {
        id: "market-schedule", label: "Monthly Schedule", shortLabel: "Schedule", icon: "📅",
        content: <MarketSchedulePanel />,
      },
      {
        id: "market-recipes", label: "Budget Recipes", shortLabel: "Recipes", icon: "🍳",
        content: (
          <div className="cadc-light-content">
            <p>The Community Market provides easy, budget-friendly meal ideas for our shoppers. All ingredients available on the market.</p>
            <div className="cadc-stack">
              {[
                {
                  name:"Spaghetti & Meat Sauce",
                  desc:"A classic family favorite that comes together quickly with just a few basic ingredients.",
                  serves:"4–6", prep:"5 min", cook:"20 min",
                  ingredients:["1 lb. spaghetti","1 lb. ground beef","1 jar pasta sauce (about 24 oz.)","1 tbsp cooking oil, if needed","Salt, to taste","Optional: grated Parmesan or shredded mozzarella"],
                  tip:"Stretch the sauce by adding a can of diced tomatoes or a small amount of cooked vegetables.",
                },
                {
                  name:"Easy Tacos",
                  desc:"Let everyone add their favorite toppings for a meal the whole family can enjoy.",
                  serves:"4–6", prep:"5 min", cook:"10 min",
                  ingredients:["1 lb. ground beef","1 packet taco seasoning","Water (per seasoning directions)","8–12 tortillas or taco shells","1 cup shredded cheese","Optional: lettuce, diced tomatoes, onion, salsa, sour cream, refried beans"],
                  tip:"Add refried beans or cooked rice to the tacos to make the meat go further.",
                },
                {
                  name:"Easy Chili",
                  desc:"Hearty chili using inexpensive pantry staples — perfect for a cold evening or reheated the next day.",
                  serves:"4–6", prep:"5 min", cook:"25 min",
                  ingredients:["1 lb. ground beef","1 can beans, drained and rinsed","1 can diced tomatoes","1 can tomato sauce","1 packet chili seasoning","½ cup water, or as needed","Optional: diced onion, shredded cheese, sour cream, crackers, corn chips"],
                  tip:"Serve chili over rice, baked potatoes, or pasta to make a small batch stretch into more meals.",
                },
                {
                  name:"Chicken & Rice",
                  desc:"Simple comfort food requiring only a handful of ingredients — a filling dinner with minimal preparation.",
                  serves:"4–6", prep:"5 min", cook:"20–25 min",
                  ingredients:["2 cups cooked rice","1 can chicken, drained","1 can cream of chicken soup","½ cup milk","Salt and pepper, to taste","Optional: frozen mixed vegetables, canned peas, shredded cheese, garlic powder, onion powder"],
                  tip:"Leftover cooked rice works especially well and helps reduce food waste.",
                },
                {
                  name:"Bean & Cheese Burritos",
                  desc:"Simple, inexpensive, and filling — great for a quick lunch or dinner.",
                  serves:"4", prep:"5 min", cook:"5–10 min",
                  ingredients:["1 can refried beans","4–8 flour tortillas","1 cup shredded cheese","Salsa, optional","Optional: cooked rice, diced tomatoes, chopped onion, corn, taco seasoning, sour cream"],
                  tip:"Add cooked rice to the filling to make the burrito more filling without adding much cost.",
                },
              ].map(r=>(
                <div key={r.name} className="cadc-card-sm">
                  <p className="cadc-card-title">{r.name}</p>
                  <p style={{fontSize:13,marginBottom:6}}>{r.desc}</p>
                  <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:8}}>
                    {[`Serves ${r.serves}`,`Prep ${r.prep}`,`Cook ${r.cook}`].map(s=>(
                      <span key={s} style={{fontSize:12,fontWeight:700,padding:"2px 7px",background:"rgba(1,1,255,0.08)",borderRadius:20,color:"#0101FF"}}>{s}</span>
                    ))}
                  </div>
                  <p style={{fontSize:13,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em",margin:"0 0 4px",opacity:0.6}}>Ingredients</p>
                  <ul style={{margin:"0 0 8px",paddingLeft:16,fontSize:11}}>
                    {r.ingredients.map(i=><li key={i}>{i}</li>)}
                  </ul>
                  <p style={{fontSize:13,fontStyle:"italic",margin:0,opacity:0.7}}>💡 {r.tip}</p>
                </div>
              ))}
            </div>
          </div>
        ),
      },
    ],
  },

  // ── 8. BOARD & LEADERSHIP ─────────────────────────────────────────────────
  {
    slug: "board",
    name: "Board & Leadership",
    shortName: "Leadership",
    icon: "⚖️",
    color: T.blue,
    tagline: "Governance, Policy Council, and agency leadership",
    subAreas: [
      {
        id: "leadership", label: "Staff & Leadership", shortLabel: "Staff", icon: "👤",
        content: (
          <div className="cadc-light-content">
            <StaffList />
          </div>
        ),
      },
      {
        id: "board-members", label: "Board of Directors", shortLabel: "Board", icon: "🏛️",
        content: (
          <div className="cadc-light-content">
            <p>CADC is governed by a tripartite Board of Directors — public sector, private sector, and low-income community representatives — from each county we serve. Members serve 3-year terms. Source: CADC Board Membership Roster, 2026.</p>
            <div className="cadc-card" style={{marginTop:14}}>
              <p className="cadc-label">Executive Committee</p>
              {[
                {role:"Chairman",name:"Eddie Whitworth",where:"Tillman County"},
                {role:"Vice-Chairman",name:"Dave Johnson",where:"Cotton County"},
                {role:"Secretary",name:"Bruce Mayfield",where:"Washita County"},
                {role:"Member",name:"Tate Finnell",where:"Beckham County"},
                {role:"Member",name:"Gary Jennings",where:"Kiowa County"},
              ].map(o=>(
                <div key={o.name} style={{display:"flex",justifyContent:"space-between",gap:10,padding:"7px 0",borderBottom:"1px solid #e5e7eb"}}>
                  <span><strong style={{fontSize:15}}>{o.name}</strong> <span style={{fontSize:13,color:"#4B5563"}}>· {o.where}</span></span>
                  <span style={{fontSize:13,fontWeight:700,color:"#CC0000",textTransform:"uppercase",letterSpacing:"0.06em",whiteSpace:"nowrap"}}>{o.role}</span>
                </div>
              ))}
            </div>
            <p style={{fontSize:13,color:"#CC0000",fontWeight:700,textTransform:"uppercase",letterSpacing:"0.1em",margin:"14px 0 8px"}}>Board Members by County</p>
            <div className="cadc-stack">
              {[
                // Board roster per CADC 2026 Board Membership Roster (updated by Tiffany Camero, Oct 12 2026)
                {county:"Beckham County",members:[
                  {name:"Purcy Walker",sector:"Low Income",group:"Sayre Senior Citizens Group",term:"4/2025–4/2028"},
                  {name:"Tate Finnell",sector:"Public",group:"Beckham County Commissioners (Member Exec. Committee)",term:"4/2026–4/2029"},
                  {name:"Jackie Anderson",sector:"Private",group:"Elk City Chamber of Commerce",term:"6/2025–6/2028"},
                ]},
                {county:"Cotton County",members:[
                  {name:"Dave Johnson",sector:"Private",group:"Walters Chamber of Commerce (Vice-Chairman Exec. Committee)",term:"6/2026–6/2029"},
                  {name:"Paul Metcalfe",sector:"Low Income",group:"Walters Church of the Nazarene",term:"3/2026–3/2029"},
                ]},
                {county:"Comanche County",members:[
                  {name:"Jo Peters",sector:"Private",group:"NAACP Chapter 6131",term:"9/2024–9/2027"},
                  {name:"Chandra Barnett",sector:"Low Income",group:"Cache Sr. Citizens Group",term:"11/2024–11/2027"},
                ]},
                {county:"Jefferson County",members:[
                  {name:"Pat McGriff",sector:"Low Income",group:"Jefferson County District 1",term:"8/2026–8/2029"},
                ]},
                {county:"Kiowa County",members:[
                  {name:"Gary Jennings",sector:"Public",group:"Kiowa County Commissioners (Member Exec. Committee)",term:"11/2025–11/2028"},
                  {name:"Chris Block",sector:"Low Income",group:"",term:"11/2024–11/2027"},
                ]},
                {county:"Roger Mills County",members:[
                  {name:"Rector Candy",sector:"Private",group:"Cheyenne & Arapaho Tribes",term:"1/2024–1/2027"},
                ]},
                {county:"Tillman County",members:[
                  {name:"Roger Heap",sector:"Public",group:"Frederick Lions Club",term:"1/2024–1/2027"},
                  {name:"Eddie Whitworth",sector:"Low Income",group:"Frederick Head Start Parents' Committee (Chairman)",term:"2/2024–2/2027"},
                  {name:"Araceli Rodriguez",sector:"Private",group:"Frederick Chamber of Commerce",term:"6/2025–6/2028"},
                ]},
                {county:"Washita County",members:[
                  {name:"Bruce Mayfield",sector:"Private",group:"Town of Sentinel (Sec. Exec. Committee)",term:"7/2024–7/2027"},
                  {name:"Betty Mayfield",sector:"Low Income",group:"Head Start",term:"5/2025–5/2028"},
                  {name:"Kristin Dowell",sector:"Public",group:"Washita County Commissioners",term:"1/2026–1/2029"},
                ]},
              ].map(({county,members})=>(
                <div key={county} className="cadc-card-sm">
                  <p className="cadc-card-title">{county}</p>
                  {members.map(m=>(
                    <div key={m.name} style={{marginBottom:10,paddingBottom:10,borderBottom:"1px solid #e5e7eb"}}>
                      <p style={{fontWeight:700,fontSize:13,margin:"0 0 2px"}}>{m.name}</p>
                      {m.sector && <p style={{fontSize:13,color:"#CC0000",fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em",margin:"0 0 2px"}}>{m.sector} Sector{m.group ? ` — ${m.group}` : ""}</p>}
                      {m.term && <p style={{fontSize:13,color:"#4B5563",margin:"4px 0 0"}}>Term: {m.term}</p>}
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <div className="cadc-card" style={{marginTop:12}}>
              <p className="cadc-label">Board questions</p>
              <a href="tel:+15803355588" className="cadc-link">580-335-5588</a>
            </div>
          </div>
        ),
      },
      {
        id: "policy-council", label: "Policy Council", shortLabel: "Policy Council", icon: "📋",
        content: (
          <div className="cadc-light-content">
            <p>The Head Start Policy Council is a governing body that includes parents of currently enrolled children and community representatives. Policy Council members have a real voice in how the program operates.</p>
            <div className="cadc-card">
              <p className="cadc-label">Parent involvement in governance</p>
              <ul className="cadc-list">
                {["Approve the Head Start budget","Review and approve program policies","Participate in hiring decisions","Advocate for families and children","Serve on Sub Committees"].map(i=><li key={i}>{i}</li>)}
              </ul>
            </div>
            <div className="cadc-card">
              <p className="cadc-label">Get involved</p>
              <a href="tel:+15803355588" className="cadc-link">580-335-5588</a>
            </div>
          </div>
        ),
      },
      {
        id: "about-cadc", label: "About CADC", shortLabel: "About", icon: "🏢",
        content: (
          <div className="cadc-light-content">
            <p>Community Action Development Corporation (CADC) has been serving Southwest Oklahoma families since 1966. We are a private, non-profit Community Action Agency.</p>
            <div className="cadc-card">
              <p className="cadc-label">Main office</p>
              <p>105 S. Main Street · P.O. Box 989<br/>Frederick, OK 73542</p>
              <a href="tel:+15803355588" className="cadc-link">580-335-5588</a>
            </div>
          </div>
        ),
      },
      {
        id: "service-map", label: "Service Area Map", shortLabel: "Map", icon: "🗺️",
        content: <ServiceMapPanel />,
      },
      {
        id: "board-docs", label: "Documents & Minutes", shortLabel: "Documents", icon: "📄",
        content: <BoardDocsSectionGated />,
      },
      {
        id: "volunteer-form", label: "Volunteer", shortLabel: "Volunteer", icon: "🤝",
        content: <VolunteerInterestForm />,
      },
      {
        id: "volunteer-hub", label: "Volunteer Hub", shortLabel: "Vol. Hub", icon: "⭐",
        content: <VolunteerHub />,
      },
      {
        id: "transparency", label: "Transparency Center", shortLabel: "Transparency", icon: "📊",
        content: (
          <div className="cadc-light-content">
            <p>CADC is publicly funded and publicly accountable. Everything below is available to any member of the community.</p>

            <div className="cadc-card" style={{background:"#F0F0FF",border:"1.5px solid #0101FF",marginBottom:0}}>
              <p style={{fontWeight:800,fontSize:14,color:"#0101FF",margin:"0 0 12px",textTransform:"uppercase",letterSpacing:"0.08em",fontSize:10}}>📁 Financial & Compliance Documents</p>
              {[
                {label:"FY2025 Annual Report",href:"/documents/annual-report-2025.pdf",note:"Program outcomes, financials, board roster"},
                {label:"Title VI Nondiscrimination Policy",href:"/documents/title-vi-policy.pdf",note:"Red River Transportation — revised Feb 2026"},
                {label:"Affirmative Action Plan 2023",href:"/documents/affirmative-action-plan-2023.pdf",note:"Equal opportunity employment commitment"},
              ].map(d=>(
                <a key={d.label} href={d.href} target="_blank" rel="noopener noreferrer"
                  style={{display:"flex",gap:12,alignItems:"flex-start",padding:"10px 0",borderBottom:"1px solid rgba(1,1,255,0.1)",textDecoration:"none"}}>
                  <span style={{fontSize:20,flexShrink:0}}>📄</span>
                  <div><div style={{fontWeight:700,fontSize:13,color:"#111827"}}>{d.label}</div><div style={{fontSize:13,color:"#374151"}}>{d.note}</div></div>
                </a>
              ))}
            </div>

            <div className="cadc-card">
              <p className="cadc-label">Performance — FY2025 Annual Report</p>
              {[
                ["🧒","Head Start","1,200+ children served across 11 centers in 9 counties"],
                ["🚌","Red River Transit","220,175 passenger trips · 1.56M revenue miles · 12 counties"],
                ["🍽️","Senior Nutrition","28,827 congregate meals + 24,485 home-delivered meals · 327 clients · 6 sites"],
                ["🏠","Advantage Meals","340,830 frozen meals delivered · avg 736 clients/month · 13 counties"],
                ["🏡","Weatherization","17 counties served · Priority: elderly, disabled, children 18 and under"],
              ].map(([icon,prog,stat])=>(
                <div key={prog} style={{display:"flex",gap:10,alignItems:"flex-start",padding:"8px 0",borderBottom:"1px solid #F3F4F6"}}>
                  <span style={{fontSize:18,flexShrink:0}}>{icon}</span>
                  <div><div style={{fontWeight:700,fontSize:13,color:"#111827"}}>{prog}</div><div style={{fontSize:12,color:"#374151",lineHeight:1.5}}>{stat}</div></div>
                </div>
              ))}
              <p style={{fontSize:13,color:"#4B5563",marginTop:10}}>Source: CADC FY2025 Annual Report</p>
            </div>

            <div className="cadc-card">
              <p className="cadc-label">Governance</p>
              <p style={{fontSize:13,color:"#374151",margin:"0 0 10px",lineHeight:1.6}}>CADC is governed by a tripartite Board of Directors with 17 members representing public sector, private sector, and low-income community constituents across our 8-county board area.</p>
              <a href="/?program=board&area=board-members" className="cadc-btn" style={{marginBottom:8}}>View Board of Directors →</a>
              <a href="/?program=board&area=board-docs" className="cadc-btn" style={{background:"white",color:"#0101FF",border:"1.5px solid #0101FF"}}>Board Documents & Minutes →</a>
            </div>

            <div className="cadc-card">
              <p className="cadc-label">Civil Rights</p>
              {[
                {title:"Title VI — No discrimination",body:"CADC does not discriminate on the basis of race, color, or national origin in any federally funded program or activity."},
                {title:"ADA Compliance",body:"All CADC facilities and programs are accessible to persons with disabilities. Transit vehicles are ADA-equipped on all routes."},
                {title:"Complaint Procedures",body:"To file a civil rights complaint, contact CADC at 580-335-5588 or write to 105 S. Main Street, Frederick, OK 73542. You may also contact the U.S. Department of Health and Human Services."},
              ].map(i=><div key={i.title} className="cadc-card-sm"><p className="cadc-card-title">{i.title}</p><p>{i.body}</p></div>)}
            </div>

            <div className="cadc-card">
              <p className="cadc-label">Funding Sources</p>
              <p style={{fontSize:13,color:"#374151",lineHeight:1.6}}>CADC programs are funded through a combination of federal, state, and local sources including:</p>
              <ul className="cadc-list" style={{marginTop:8}}>
                {["U.S. Department of Health & Human Services — Head Start","U.S. Department of Energy — Weatherization Assistance Program (WAP)","Oklahoma Department of Human Services — Advantage, Senior Nutrition, LIHEAP","Federal Transit Administration — Red River Transportation","Oklahoma Community Services Block Grant (CSBG)","Local in-kind contributions and volunteer hours"].map(i=><li key={i}>{i}</li>)}
              </ul>
            </div>
          </div>
        ),
      },
      {
        id: "service-screener", label: "Find My Benefits", shortLabel: "Screener", icon: "🔍",
        content: <ServiceScreenerForm />,
      },
    ],
  },
// ── 9. ADVANTAGE HOME DELIVERED MEALS ─────────────────────────────────────
  {
    slug: "advantage",
    name: "Advantage Home Delivered Meals",
    shortName: "Advantage",
    icon: "🚗",
    color: T.blue,
    tagline: "Home-delivered meals for seniors & adults with disabilities",
    subAreas: [
      {
        id: "adv-about", label: "About the Program", shortLabel: "About", icon: "ℹ️",
        content: (
          <div className="cadc-light-content">
            <p>CADC Advantage provides home-delivered meals to older adults and individuals with disabilities through Oklahoma Medicaid waiver programs — Advantage, Living Choice, and Medically Fragile.</p>
            <p>Meals are delivered every two weeks. Members may receive 14 or 28 meals per delivery, plus fresh milk and juice. Both frozen and shelf-stable meal options are available.</p>
            <div className="cadc-card">
              <p className="cadc-label">14 counties served</p>
              <p>Beckham · Canadian · Caddo · Comanche · Cotton · Custer · Greer · Harmon · Jackson · Jefferson · Kiowa · Roger Mills · Tillman · Washita</p>
              <p className="cadc-note">Service area per Annual Report 2025. Contact CADC for eligibility confirmation in your county.</p>
            </div>
          </div>
        ),
      },
      {
        id: "adv-eligibility", label: "Eligibility", shortLabel: "Eligible?", icon: "✅",
        content: (
          <IntakeLeadSection program="advantage" step="eligibility">
            <div className="cadc-light-content">
            <p>To receive Advantage Home Delivered Meals, applicants must meet all of the following criteria:</p>
            <div className="cadc-card">
              <ul className="cadc-list">
                {["Be financially qualified for SoonerCare (Medicaid)","Meet medical Level of Care (LOC) criteria","Be at least age 65, OR be age 19–64 with an intellectual or developmental disability, physical or other disability, or cognitive impairment related to a developmental disability"].map(i=><li key={i}>{i}</li>)}
              </ul>
            </div>
            <div className="cadc-card">
              <p className="cadc-label">To apply or get help</p>
              <a href="tel:+18009877767" style={{ display: "block", background: "#0101FF", color: "#FFFFFF", padding: "14px 16px", borderRadius: 10, fontWeight: 800, fontSize: 18, textDecoration: "none", textAlign: "center" }}>📞 1-800-987-7767</a>
              <p style={{ color: "#111827", fontSize: 15, fontWeight: 700, margin: "10px 0 0" }}>Or call <a href="tel:+14055225050" style={{ color: "#0101FF" }}>405-522-5050</a></p>
              <p style={{ color: "#111827", fontSize: 15, fontWeight: 700, margin: "6px 0 0" }}>CADC Advantage: <a href="tel:+15806998880" style={{ color: "#0101FF" }}>580-699-8880</a></p>
            </div>
            </div>
          </IntakeLeadSection>
        ),
      },
      {
        id: "adv-meals", label: "Meal Options", shortLabel: "Meals", icon: "🍱",
        content: (
          <div className="cadc-light-content">
            <p>Members choose from a rotating selection of frozen and shelf-stable meals designed to meet nutritional needs. Fresh milk and juice are included with every delivery.</p>
            <div className="cadc-card">
              <p className="cadc-label">Delivery schedule</p>
              <ul className="cadc-list">
                {["Meals delivered every two weeks","14-meal plan: 2 half-gallons of milk or juice per delivery","28-meal plan: 4 half-gallons of milk or juice per delivery","Shelf-stable boxes contain 7 meals each","Members can mix frozen and shelf-stable meals"].map(i=><li key={i}>{i}</li>)}
              </ul>
            </div>
            <div className="cadc-card">
              <p className="cadc-label">Milk &amp; juice options</p>
              <p>Whole milk, 2% milk, chocolate milk, buttermilk, almond milk (sweet, unsweetened, vanilla), orange juice, apple juice. Purchased through Braum's where available; local grocery partners used in other areas.</p>
            </div>
          </div>
        ),
      },
      {
        id: "adv-apply", label: "How to Apply", shortLabel: "Apply", icon: "📞",
        content: (
          <div className="cadc-light-content">
            <p>Applications for Advantage Home Delivered Meals are handled by phone. Call your nearest CADC Advantage office and our team will walk you through the process.</p>
            <div className="cadc-card" style={{ background: "#F0F0FF", border: "1.5px solid #0101FF" }}>
              <p className="cadc-label">Call to Start Your Application</p>
              <div className="cadc-stack" style={{ marginTop: 10 }}>
                {[
                  { n: "Sentinel Office", p: "580-393-2216", href: "tel:+15803932216" },
                  { n: "Temple Office", p: "580-342-6967", href: "tel:+15803426967" },
                  { n: "Lawton Office", p: "580-699-8880", href: "tel:+15806998880" },
                ].map(o => (
                  <div key={o.n} className="cadc-card-sm">
                    <p className="cadc-card-title">{o.n}</p>
                    <a href={o.href} className="cadc-btn" style={{ marginTop: 6 }}>📞 {o.p}</a>
                  </div>
                ))}
              </div>
            </div>
            <div className="cadc-card">
              <p className="cadc-label">What to have ready when you call</p>
              <ul className="cadc-list">
                {["Your SoonerCare (Medicaid) ID number","Proof of age or disability","Your home address and delivery preferences","An emergency contact name and phone number"].map(i=><li key={i}>{i}</li>)}
              </ul>
            </div>
          </div>
        ),
      },
      {
        id: "adv-wellness", label: "More Than a Meal", shortLabel: "Wellness", icon: "💙",
        content: (
          <div className="cadc-light-content">
            <p>Advantage is not just a food delivery program. Each meal delivery is also a wellness check — a human connection for members who may not see many people during the week.</p>
            <div className="cadc-stack">
              {[
                {t:"Personal service",d:"CADC staff know their members by name. Deliveries are consistent, personal, and designed to feel like a neighbor stopping by — not a box drop."},
                {t:"Wellness connection",d:"Staff are trained to watch for signs that a member may need additional support — and to connect families with the right resources when something seems off."},
                {t:"Referrals when needed",d:"If a member needs more than meals — additional Medicaid services, transportation, weatherization, or other CADC programs — our team connects them directly."},
                {t:"340,830 meals delivered in 2024",d:"CADC's Advantage program delivered 340,830 frozen meals to an average of 736 members per month across 13 counties in the 2024 program year. Source: CADC FY2025 Annual Report."},
              ].map(i=><div key={i.t} className="cadc-card-sm"><p className="cadc-card-title">{i.t}</p><p>{i.d}</p></div>)}
            </div>
          </div>
        ),
      },

      {
        id: "adv-offices", label: "Office Locations", shortLabel: "Offices", icon: "📍",
        content: (
          <div className="cadc-light-content">
            <div className="cadc-stack">
              {[
                {n:"Sentinel — Emily Correll",addr:"122 S. 3rd Butler Building, Sentinel, OK 73664",p:"580-393-2216",href:"tel:+15803932216"},
                {n:"Temple — Danya Brinson",addr:"202 S. Commercial, Temple, OK 73568",p:"580-342-6967",href:"tel:+15803426967"},
                {n:"Lawton — Kristie Jackson",addr:"802 SW A Ave, Suite B, Lawton, OK 73501",p:"580-699-8880",href:"tel:+15806998880"},
              ].map(o=>(
                <div key={o.n} className="cadc-card-sm">
                  <p className="cadc-card-title">{o.n}</p>
                  <p>{o.addr}</p>
                  <a href={o.href} className="cadc-link">{o.p}</a>
                </div>
              ))}
            </div>
          </div>
        ),
      },

    ],
  },

];

// ─── Geometry helpers ─────────────────────────────────────────────────────────

function orbitPos(i: number, total: number, radiusPct: number) {
  const angle = -90 + (i / total) * 360;
  const rad = (angle * Math.PI) / 180;
  return { x: 50 + radiusPct * Math.cos(rad), y: 50 + radiusPct * Math.sin(rad) };
}

// ─── Particle field (desktop) ─────────────────────────────────────────────────

// ─── Sketch Field (desktop background) ───────────────────────────────────────
// Hand-drawn-style silhouettes of CADC program icons floating like particles.
// Blues Clues sketch energy — stroke only, wobbly paths, warm + professional.

const SKETCHES = [
  // School bus (Transit)
  { color: "#0101FF", draw: (ctx: CanvasRenderingContext2D) => {
    ctx.beginPath();
    ctx.moveTo(-22,-8); ctx.lineTo(-22,6); ctx.lineTo(-18,10); ctx.lineTo(18,10);
    ctx.lineTo(22,6); ctx.lineTo(22,-8); ctx.lineTo(-22,-8);
    ctx.moveTo(-22,0); ctx.lineTo(22,0);
    ctx.moveTo(-14,-8); ctx.lineTo(-14,0);
    ctx.moveTo(-5,-8); ctx.lineTo(-5,0);
    ctx.moveTo(5,-8); ctx.lineTo(5,0);
    ctx.moveTo(14,-8); ctx.lineTo(14,0);
    ctx.moveTo(-16,10); ctx.arc(-16,10,4,0,Math.PI*2);
    ctx.moveTo(16,10); ctx.arc(16,10,4,0,Math.PI*2);
    ctx.stroke();
  }},
  // House (Weatherization)
  { color: "#CC0000", draw: (ctx: CanvasRenderingContext2D) => {
    ctx.beginPath();
    ctx.moveTo(0,-18); ctx.lineTo(20,0); ctx.lineTo(20,18);
    ctx.lineTo(-20,18); ctx.lineTo(-20,0); ctx.closePath();
    ctx.moveTo(0,-18); ctx.lineTo(-20,0);
    ctx.moveTo(-6,18); ctx.lineTo(-6,6); ctx.lineTo(6,6); ctx.lineTo(6,18);
    ctx.moveTo(-14,4); ctx.lineTo(-8,4); ctx.lineTo(-8,10); ctx.lineTo(-14,10); ctx.closePath();
    ctx.stroke();
  }},
  // Grocery cart (Community Market)
  { color: "#0101FF", draw: (ctx: CanvasRenderingContext2D) => {
    ctx.beginPath();
    ctx.moveTo(-20,-10); ctx.lineTo(-14,-10); ctx.lineTo(-10,8); ctx.lineTo(14,8);
    ctx.lineTo(16,-2); ctx.lineTo(-10,-2);
    ctx.moveTo(-10,8); ctx.lineTo(-12,14);
    ctx.moveTo(-8,14); ctx.arc(-8,14,3,0,Math.PI*2);
    ctx.moveTo(12,14); ctx.arc(12,14,3,0,Math.PI*2);
    ctx.stroke();
  }},
  // Fork + plate (Senior Meals)
  { color: "#CC0000", draw: (ctx: CanvasRenderingContext2D) => {
    ctx.beginPath();
    ctx.arc(0,0,16,0,Math.PI*2);
    ctx.moveTo(-4,-12); ctx.lineTo(-4,12);
    ctx.moveTo(-7,-12); ctx.lineTo(-7,-6); ctx.arc(-5.5,-6,1.5,Math.PI,0); ctx.lineTo(-4,-12);
    ctx.moveTo(6,-12); ctx.lineTo(6,-4); ctx.bezierCurveTo(6,2,9,6,9,12);
    ctx.moveTo(6,-4); ctx.bezierCurveTo(6,2,3,6,3,12);
    ctx.stroke();
  }},
  // Child figure (Head Start)
  { color: "#0101FF", draw: (ctx: CanvasRenderingContext2D) => {
    ctx.beginPath();
    ctx.arc(0,-14,5,0,Math.PI*2);
    ctx.moveTo(0,-9); ctx.lineTo(0,4);
    ctx.moveTo(-10,0); ctx.lineTo(10,0);
    ctx.moveTo(0,4); ctx.lineTo(-7,18);
    ctx.moveTo(0,4); ctx.lineTo(7,18);
    ctx.stroke();
  }},
  // Wheelchair (ADA/Transit)
  { color: "#CC0000", draw: (ctx: CanvasRenderingContext2D) => {
    ctx.beginPath();
    ctx.arc(2,-14,4,0,Math.PI*2);
    ctx.moveTo(2,-10); ctx.lineTo(0,0); ctx.lineTo(10,0); ctx.lineTo(12,8);
    ctx.moveTo(0,0); ctx.lineTo(-4,14);
    ctx.arc(-4,18,4,0,Math.PI*2);
    ctx.arc(12,12,5,0,Math.PI*2);
    ctx.stroke();
  }},
  // Star / sun (general warmth)
  { color: "#0101FF", draw: (ctx: CanvasRenderingContext2D) => {
    for (let i=0;i<8;i++) {
      const a = (i/8)*Math.PI*2;
      const r1=5,r2=14;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a)*r1, Math.sin(a)*r1);
      ctx.lineTo(Math.cos(a)*r2, Math.sin(a)*r2);
      ctx.stroke();
    }
  }},
  // Heart (community care)
  { color: "#CC0000", draw: (ctx: CanvasRenderingContext2D) => {
    ctx.beginPath();
    ctx.moveTo(0,14);
    ctx.bezierCurveTo(-20,-2,-20,-18,0,-10);
    ctx.bezierCurveTo(20,-18,20,-2,0,14);
    ctx.stroke();
  }},
  // Leaf (weatherization/environment)
  { color: "#0101FF", draw: (ctx: CanvasRenderingContext2D) => {
    ctx.beginPath();
    ctx.moveTo(0,16); ctx.bezierCurveTo(-18,8,-18,-14,0,-18);
    ctx.bezierCurveTo(18,-14,18,8,0,16);
    ctx.moveTo(0,16); ctx.lineTo(0,-18);
    ctx.stroke();
  }},
  // Open hand (helping)
  { color: "#CC0000", draw: (ctx: CanvasRenderingContext2D) => {
    ctx.beginPath();
    ctx.moveTo(-10,18); ctx.lineTo(-10,-4); ctx.lineTo(-8,-14); ctx.lineTo(-6,-4);
    ctx.moveTo(-6,-4); ctx.lineTo(-6,-16); ctx.lineTo(-4,-4);
    ctx.moveTo(-4,-4); ctx.lineTo(-4,-16); ctx.lineTo(-2,-4);
    ctx.moveTo(-2,-4); ctx.lineTo(-2,-14); ctx.lineTo(0,-4);
    ctx.moveTo(-10,-4); ctx.bezierCurveTo(-18,-4,-18,10,-10,18);
    ctx.lineTo(8,18); ctx.bezierCurveTo(14,18,14,10,8,10);
    ctx.lineTo(0,-4);
    ctx.stroke();
  }},
  // Book (education)
  { color: "#0101FF", draw: (ctx: CanvasRenderingContext2D) => {
    ctx.beginPath();
    ctx.moveTo(0,-14); ctx.lineTo(0,14);
    ctx.moveTo(0,-14); ctx.lineTo(-16,-10); ctx.lineTo(-16,18); ctx.lineTo(0,14);
    ctx.moveTo(0,-14); ctx.lineTo(16,-10); ctx.lineTo(16,18); ctx.lineTo(0,14);
    ctx.moveTo(-14,-4); ctx.lineTo(-4,-4);
    ctx.moveTo(-14,2); ctx.lineTo(-4,2);
    ctx.moveTo(4,-4); ctx.lineTo(14,-4);
    ctx.moveTo(4,2); ctx.lineTo(14,2);
    ctx.stroke();
  }},
  // Crayon (Head Start / kids)
  { color: "#CC0000", draw: (ctx: CanvasRenderingContext2D) => {
    ctx.beginPath();
    ctx.moveTo(-5,-18); ctx.lineTo(-5,12); ctx.lineTo(5,12); ctx.lineTo(5,-18);
    ctx.closePath();
    ctx.moveTo(-5,12); ctx.lineTo(0,20); ctx.lineTo(5,12);
    ctx.moveTo(-5,-12); ctx.lineTo(5,-12);
    ctx.stroke();
  }},
  // CADC logo mark — heart with person embracing (brand icon)
  { color: "#CC0000", draw: (ctx: CanvasRenderingContext2D) => {
    // Heart shape
    ctx.beginPath();
    ctx.moveTo(0,18);
    ctx.bezierCurveTo(-22,4,-22,-16,0,-8);
    ctx.bezierCurveTo(22,-16,22,4,0,18);
    // Person figure inside
    ctx.moveTo(4,-16); ctx.arc(4,-16,5,0,Math.PI*2);
    ctx.moveTo(4,-11); ctx.lineTo(2,0);
    ctx.moveTo(2,-4); ctx.bezierCurveTo(-8,0,-14,6,-12,10);
    ctx.stroke();
  }},
  // Simple family (2 adults + child)
  { color: "#0101FF", draw: (ctx: CanvasRenderingContext2D) => {
    ctx.beginPath(); ctx.arc(-12,-14,4,0,Math.PI*2);
    ctx.moveTo(-12,-10); ctx.lineTo(-12,2); ctx.moveTo(-18,-2); ctx.lineTo(-6,-2);
    ctx.moveTo(-12,2); ctx.lineTo(-16,14); ctx.moveTo(-12,2); ctx.lineTo(-8,14);
    ctx.moveTo(0,-10); ctx.arc(0,-10,3,0,Math.PI*2);
    ctx.moveTo(0,-7); ctx.lineTo(0,2); ctx.moveTo(-4,0); ctx.lineTo(4,0);
    ctx.moveTo(0,2); ctx.lineTo(-3,10); ctx.moveTo(0,2); ctx.lineTo(3,10);
    ctx.moveTo(12,-14); ctx.arc(12,-14,4,0,Math.PI*2);
    ctx.moveTo(12,-10); ctx.lineTo(12,2); ctx.moveTo(6,-2); ctx.lineTo(18,-2);
    ctx.moveTo(12,2); ctx.lineTo(8,14); ctx.moveTo(12,2); ctx.lineTo(16,14);
    ctx.stroke();
  }},
];

function SketchField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let W = canvas.offsetWidth;
    let H = canvas.offsetHeight;
    canvas.width = W;
    canvas.height = H;

    // 22 floating sketch instances — varied sizes, speeds, rotation
    const instances = Array.from({ length: 22 }, (_, i) => {
      const sketch = SKETCHES[i % SKETCHES.length];
      const scale = 0.5 + Math.random() * 1.4; // 0.5x–1.9x
      const speed = 0.08 + Math.random() * 0.18;
      return {
        sketch,
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * speed,
        vy: (Math.random() - 0.5) * speed,
        scale,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.004, // slow drift rotation
        alpha: 0.04 + Math.random() * 0.08, // 4–12% opacity
      };
    });

    let raf: number;
    function draw() {
      if (!ctx) return;
      ctx.clearRect(0, 0, W, H);

      for (const inst of instances) {
        // Move
        inst.x += inst.vx;
        inst.y += inst.vy;
        inst.rotation += inst.rotSpeed;

        // Wrap at edges
        if (inst.x < -60) inst.x = W + 60;
        if (inst.x > W + 60) inst.x = -60;
        if (inst.y < -60) inst.y = H + 60;
        if (inst.y > H + 60) inst.y = -60;

        // Draw sketch
        ctx.save();
        ctx.translate(inst.x, inst.y);
        ctx.rotate(inst.rotation);
        ctx.scale(inst.scale, inst.scale);
        ctx.globalAlpha = inst.alpha;

        // Parse color for stroke
        const isMaroon = inst.sketch.color === "#CC0000";
        ctx.strokeStyle = isMaroon ? "rgba(204,0,0,1)" : "rgba(1,1,255,1)";
        ctx.lineWidth = 1.8 / inst.scale;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        inst.sketch.draw(ctx);

        ctx.restore();
      }

      raf = requestAnimationFrame(draw);
    }

    draw();
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
      aria-hidden="true"
    />
  );
}

// ─── Hero Photo Rotation System ──────────────────────────────────────────────
// Category-locked crossfade — orbit panel only, daily random seed (resets at midnight CST)

const HERO_POOLS: Record<string, string[]> = {
  "head-start":      ["hs-girl-magnifying-glass","hs-kids-hand-in-hand","hs-teacher-kids-art","hs-girls-magnetic-tiles","hs-kids-swings","hs-boys-watercolor-seeds"].map(n=>`/images/head-start/classroom/${n}.jpg`),
  "senior-meals":    ["/images/senior-dining-1.JPG","/images/senior-dining-2.JPG","/images/senior-dining-6.JPG","/images/hero/hero-19.jpg","/images/hero/hero-20.jpg"],
  "advantage":       [2,24].map(n=>`/images/hero/hero-${n}.jpg`),
  "community-market":["/images/community-market-3.PNG","/images/community-market-7.PNG","/images/community-market-4.PNG"],
  "transit":         [14].map(n=>`/images/hero/hero-${n}.jpg`),
  "general":         [6,7,15,16,18,4].map(n=>`/images/hero/hero-${n}.jpg`),
};

// Daily seed — resets at midnight CST (UTC-6). Same visitor gets same photo order all day.
function getDailySeed(): number {
  const now = new Date();
  // CST offset: UTC-6
  const cst = new Date(now.getTime() - 6 * 60 * 60 * 1000);
  return cst.getFullYear() * 10000 + (cst.getMonth() + 1) * 100 + cst.getDate();
}

function seededShuffle<T>(arr: T[], seed: number): T[] {
  const a = [...arr];
  let s = seed;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    const j = Math.abs(s) % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function HeroPhotoField({ programSlug, dim = false }: { programSlug: string | null; dim?: boolean }) {
  const pool = programSlug && HERO_POOLS[programSlug] ? HERO_POOLS[programSlug] : HERO_POOLS["general"];
  const [idx, setIdx] = useState(0);
  useEffect(() => { setIdx(0); }, [programSlug]);
  useEffect(() => {
    if (pool.length < 2) return;
    const t = setInterval(() => setIdx(i => (i + 1) % pool.length), 6000);
    return () => clearInterval(t);
  }, [pool]);
  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 0, pointerEvents: "none", overflow: "hidden" }} aria-hidden="true">
      {pool.map((photo, i) => (
        <div key={photo} style={{
          position: "absolute", inset: 0,
          backgroundImage: `url(${photo})`, backgroundSize: "cover", backgroundPosition: "center",
          opacity: i === idx ? (dim ? 0.18 : 0.38) : 0,
          filter: dim ? "blur(3px)" : "none",
          transition: "opacity 1.4s ease-in-out, filter 0.6s ease",
        }} />
      ))}
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, rgba(255,255,255,0.25) 0%, rgba(255,255,255,0.05) 50%, rgba(255,255,255,0.35) 100%)" }} />
    </div>
  );
}



const CADC_BASE_COUNTIES = [
  "beckham","canadian","comanche","cotton","jefferson","kiowa","roger-mills","tillman","washita"
];
// Extended-service counties (Transit and/or Advantage only) — shown on map in a lighter tier.
// Per Gilbert Nuncio 9/1/2026: Caddo, Custer, Stephens must appear on service area maps.
// Per Robert Meador 9/2/2026: Garvin added to expansion counties.
const CADC_EXTENDED_COUNTIES = ["caddo","custer","stephens","grady","jackson","harmon","greer","mcclain","garvin"];

// Which programs are available per county
const COUNTY_PROGRAM_MAP: Record<string, string[]> = {
  beckham:      ["head-start","transit","weatherization","advantage","community-market"],
  canadian:     ["transit","advantage"], // No Head Start in Canadian County per Leslea 10/2/2026; Weatherization not yet active per Robert Meador 9/1/2026
  comanche:     ["head-start","transit","weatherization","senior-meals","advantage","community-market"],
  cotton:       ["head-start","transit","weatherization","senior-meals","advantage","community-market"],
  jefferson:    ["head-start","transit","weatherization","senior-meals","advantage","community-market"],
  kiowa:        ["head-start","transit","weatherization","advantage","community-market"],
  "roger-mills":["head-start","transit","weatherization","advantage","community-market"],
  tillman:      ["head-start","transit","weatherization","senior-meals","advantage","community-market"],
  washita:      ["head-start","transit","weatherization","advantage","community-market"],
  // Transit + Advantage extended counties
  blaine:       ["transit"], caddo: ["transit","weatherization","advantage"], custer: ["transit","weatherization","advantage"],
  dewey:        ["transit"], ellis: ["transit"],
  // Weatherization expanded counties per Robert Meador 9/2/2026
  grady:        ["transit","weatherization","advantage"],
  harmon:       ["transit","weatherization","advantage"],
  jackson:      ["transit","weatherization","advantage"],
  mcclain:      ["transit","weatherization","advantage"],
  stephens:     ["transit","weatherization","advantage"],
  greer:        ["weatherization","advantage"],
  garvin:       ["weatherization"], // expansion county per Robert Meador 9/2/2026
};

// Geographic county shapes — approximate SW Oklahoma positions
// Each: id, label, cx%, cy% (center as % of SVG 100×70 viewBox)
interface CountyDot { id: string; name: string; cx: number; cy: number; }

const SW_OK_COUNTIES: CountyDot[] = [
  { id:"roger-mills", name:"Roger Mills", cx:14, cy:20 },
  { id:"beckham",     name:"Beckham",     cx:8,  cy:35 },
  { id:"washita",     name:"Washita",     cx:26, cy:35 },
  { id:"canadian",    name:"Canadian",    cx:52, cy:28 },
  { id:"kiowa",       name:"Kiowa",       cx:26, cy:50 },
  { id:"comanche",    name:"Comanche",    cx:42, cy:58 },
  { id:"tillman",     name:"Tillman",     cx:30, cy:68 },
  { id:"cotton",      name:"Cotton",      cx:46, cy:70 },
  { id:"jefferson",   name:"Jefferson",   cx:58, cy:72 },
];

// ─── Oklahoma 9-county SVG map ────────────────────────────────────────────────

// ─── SW Oklahoma county map — all counties visible, CADC highlighted ──────────
// 37 counties from US Census Bureau GeoJSON, projected to 500×380 SVG viewBox
// Grey = context only. Blue highlighted = CADC service county (clickable).

const SW_OK_ALL_COUNTIES: {fips:string;name:string;slug:string|null;isCADC:boolean;path:string;lx:number;ly:number}[] = [
  {fips:"40003",name:"Alfalfa",slug:null,isCADC:false,path:"M 396.0,56.3 L 396.0,70.4 L 362.3,70.4 L 361.5,12.3 L 371.2,12.4 L 376.4,12.5 L 377.0,12.5 L 385.5,12.5 L 387.0,12.5 L 387.8,12.5 L 390.2,12.5 L 392.6,12.4 L 395.4,12.4 L 395.6,56.3 L 396.0,56.3 Z",lx:378.7,ly:41.4},
  {fips:"40007",name:"Beaver",slug:null,isCADC:false,path:"M 204.6,66.5 L 172.6,66.5 L 173.3,12.4 L 176.5,12.4 L 180.3,12.4 L 183.5,12.3 L 187.4,12.3 L 194.4,12.3 L 197.7,12.2 L 201.0,12.2 L 204.1,12.2 L 231.6,12.0 L 238.3,12.0 L 240.4,12.0 L 246.9,12.1 L 247.2,12.2 L 247.1,56.3 L 247.1,66.5 L 233.2,66.5 L 223.0,66.5 L 215.0,66.5 L 206.4,66.5 L 204.6,66.5 Z",lx:209.9,ly:39.3},
  {fips:"40009",name:"Beckham",slug:"beckham",isCADC:true,path:"M 247.3,209.2 L 247.3,183.2 L 280.6,183.3 L 280.6,173.8 L 297.2,173.8 L 297.2,178.6 L 297.5,216.3 L 293.7,216.4 L 293.7,216.6 L 264.4,216.3 L 264.4,225.7 L 256.1,225.7 L 247.3,225.7 L 247.3,209.2 Z",lx:272.4,ly:199.8},
  {fips:"40011",name:"Blaine",slug:null,isCADC:false,path:"M 354.2,102.7 L 357.0,102.6 L 387.7,102.7 L 387.9,150.4 L 379.6,150.4 L 379.6,169.2 L 355.3,169.2 L 354.6,169.2 L 354.6,140.9 L 354.2,102.7 Z",lx:371.1,ly:135.9},
  {fips:"40015",name:"Caddo",slug:"caddo",isCADC:false,path:"M 355.6,244.7 L 355.5,218.4 L 355.3,178.7 L 355.3,169.2 L 379.6,169.2 L 380.2,188.1 L 396.6,188.0 L 396.9,244.7 L 355.6,244.7 Z",lx:376.1,ly:207.0},
  {fips:"40017",name:"Canadian",slug:"canadian",isCADC:true,path:"M 429.9,178.7 L 429.9,192.6 L 428.9,192.8 L 428.0,193.5 L 427.2,193.8 L 426.1,193.4 L 425.7,193.7 L 424.8,193.9 L 422.1,191.5 L 421.6,192.4 L 420.8,192.5 L 420.5,192.9 L 420.1,192.2 L 419.3,192.0 L 418.9,192.8 L 417.2,192.6 L 396.6,188.0 L 380.2,188.1 L 379.6,169.2 L 379.6,150.4 L 387.9,150.4 L 429.7,150.3 L 429.9,178.7 Z",lx:404.8,ly:172.1},
  {fips:"40019",name:"Carter",slug:null,isCADC:false,path:"M 487.8,318.7 L 484.9,329.7 L 438.6,329.6 L 438.5,306.0 L 438.5,282.4 L 455.0,282.4 L 455.0,296.6 L 479.7,296.7 L 487.8,301.3 L 487.8,318.7 Z",lx:463.1,ly:306.0},
  {fips:"40025",name:"Cimarron",slug:null,isCADC:false,path:"M 77.9,66.4 L 12.0,66.4 L 12.0,12.2 L 13.2,12.4 L 22.0,12.3 L 45.8,12.8 L 62.7,12.8 L 74.3,12.9 L 76.1,12.9 L 86.3,13.0 L 88.4,13.0 L 88.1,66.4 L 77.9,66.4 Z",lx:50.2,ly:39.3},
  {fips:"40027",name:"Cleveland",slug:null,isCADC:false,path:"M 429.9,188.1 L 449.4,188.1 L 461.8,188.1 L 471.4,188.1 L 471.4,236.8 L 455.8,232.9 L 454.8,220.7 L 440.1,205.8 L 438.9,197.7 L 429.9,192.4 L 429.9,188.1 Z",lx:450.7,ly:212.4},
  {fips:"40031",name:"Comanche",slug:"comanche",isCADC:true,path:"M 393.0,282.4 L 385.0,282.4 L 381.0,288.7 L 364.6,288.6 L 364.6,291.8 L 352.3,293.4 L 352.3,282.4 L 339.4,282.4 L 339.4,244.6 L 355.6,244.7 L 396.9,244.7 L 397.2,263.5 L 393.0,263.5 L 393.0,282.4 Z",lx:368.3,ly:269.0},
  {fips:"40033",name:"Cotton",slug:"cotton",isCADC:true,path:"M 390.9,325.0 L 388.5,324.7 L 381.1,322.9 L 378.7,321.0 L 375.6,320.3 L 374.1,321.3 L 372.9,323.4 L 372.8,324.2 L 370.2,326.9 L 366.9,330.4 L 364.6,329.5 L 360.8,322.9 L 357.1,319.9 L 356.3,319.9 L 356.4,301.2 L 352.3,293.4 L 364.6,291.8 L 364.6,288.6 L 381.0,288.7 L 385.0,282.4 L 393.0,282.4 L 393.3,282.4 L 393.3,305.9 L 393.3,322.0 L 390.9,325.0 Z",lx:372.8,ly:306.4},
  {fips:"40039",name:"Custer",slug:"custer",isCADC:false,path:"M 296.3,141.0 L 354.6,140.9 L 354.6,169.2 L 355.3,169.2 L 355.3,178.7 L 297.2,178.6 L 297.2,173.8 L 296.3,141.0 Z",lx:325.8,ly:159.8},
  {fips:"40043",name:"Dewey",slug:null,isCADC:false,path:"M 295.9,119.2 L 295.8,102.8 L 329.2,103.1 L 354.2,102.7 L 354.6,140.9 L 296.3,141.0 L 295.9,119.2 Z",lx:325.2,ly:121.9},
  {fips:"40045",name:"Ellis",slug:null,isCADC:false,path:"M 247.3,114.6 L 247.3,66.5 L 247.1,56.3 L 278.3,56.4 L 279.0,102.8 L 295.8,102.8 L 295.9,119.2 L 286.9,122.9 L 282.0,135.1 L 269.6,135.8 L 262.9,130.3 L 262.3,120.6 L 256.1,121.9 L 253.2,130.0 L 247.3,133.5 L 247.3,114.6 Z",lx:271.5,ly:96.1},
  {fips:"40047",name:"Garfield",slug:null,isCADC:false,path:"M 446.3,56.3 L 446.4,56.3 L 446.4,102.8 L 429.6,102.8 L 396.0,102.7 L 396.0,56.3 L 446.3,56.3 Z",lx:421.2,ly:79.5},
  {fips:"40049",name:"Garvin",slug:"garvin",isCADC:false,path:"M 438.5,282.4 L 438.4,263.5 L 430.2,263.5 L 430.2,244.7 L 487.9,244.8 L 487.9,268.3 L 466.9,269.9 L 471.3,282.5 L 455.0,282.4 L 438.5,282.4 Z",lx:459.0,ly:263.6},
  {fips:"40051",name:"Grady",slug:"grady",isCADC:false,path:"M 396.6,188.0 L 417.2,192.6 L 418.9,192.8 L 419.3,192.0 L 420.1,192.2 L 420.5,192.9 L 420.8,192.5 L 421.6,192.4 L 422.1,191.5 L 424.8,193.9 L 425.7,193.7 L 426.1,193.4 L 427.2,193.8 L 428.0,193.5 L 428.9,192.8 L 429.9,192.6 L 430.2,244.7 L 430.2,263.5 L 397.3,263.5 L 397.2,263.5 L 397.1,244.7 L 396.9,244.7 L 396.6,188.0 Z",lx:413.4,ly:225.8},
  {fips:"40053",name:"Grant",slug:null,isCADC:false,path:"M 446.3,56.3 L 396.0,56.3 L 395.4,12.4 L 400.6,12.4 L 419.7,12.4 L 421.1,12.4 L 422.3,12.4 L 427.9,12.4 L 431.6,12.3 L 435.0,12.4 L 438.3,12.4 L 445.5,12.4 L 446.3,12.4 L 446.3,56.3 Z",lx:420.9,ly:34.3},
  {fips:"40055",name:"Greer",slug:"greer",isCADC:false,path:"M 293.7,216.6 L 300.1,224.5 L 301.8,244.4 L 306.5,248.3 L 294.0,249.2 L 292.6,258.8 L 273.5,258.8 L 269.3,254.1 L 268.5,235.0 L 256.1,235.1 L 256.1,225.7 L 264.4,225.7 L 264.4,216.3 L 293.7,216.6 Z",lx:281.3,ly:237.6},
  {fips:"40057",name:"Harmon",slug:"harmon",isCADC:false,path:"M 247.3,256.5 L 247.3,225.7 L 256.1,225.7 L 256.1,235.1 L 268.5,235.0 L 269.3,254.1 L 273.5,258.8 L 273.5,282.4 L 259.4,282.6 L 253.4,275.1 L 247.5,276.5 L 247.3,276.6 L 247.3,256.5 Z",lx:260.4,ly:254.2},
  {fips:"40059",name:"Harper",slug:null,isCADC:false,path:"M 247.2,12.1 L 264.2,12.1 L 274.2,12.2 L 282.0,12.3 L 286.5,12.3 L 290.0,12.3 L 296.5,25.4 L 302.6,31.8 L 302.6,56.1 L 278.3,56.4 L 247.1,56.3 L 247.2,12.1 Z",lx:274.9,ly:34.2},
  {fips:"40065",name:"Jackson",slug:"jackson",isCADC:false,path:"M 309.2,300.7 L 305.3,293.6 L 297.8,289.4 L 294.5,296.6 L 291.2,296.8 L 290.2,295.2 L 285.4,292.4 L 280.7,292.0 L 277.4,296.7 L 271.3,296.3 L 265.6,290.7 L 259.4,282.6 L 273.5,282.4 L 273.5,258.8 L 292.6,258.8 L 294.0,249.2 L 306.5,248.3 L 314.2,245.2 L 314.1,261.2 L 321.7,261.3 L 317.7,268.2 L 308.5,283.8 L 309.2,300.7 Z",lx:290.5,ly:273.0},
  {fips:"40067",name:"Jefferson",slug:"jefferson",isCADC:true,path:"M 405.9,349.3 L 407.8,344.2 L 408.4,338.5 L 405.5,337.2 L 402.6,338.0 L 400.9,338.1 L 397.5,337.0 L 395.8,333.7 L 390.9,325.0 L 393.3,322.0 L 393.3,305.9 L 438.5,306.0 L 438.5,328.4 L 438.6,348.4 L 437.0,348.1 L 435.8,346.7 L 436.4,342.6 L 434.8,340.8 L 431.1,338.5 L 429.9,338.3 L 428.6,338.8 L 427.6,340.4 L 425.0,344.2 L 421.0,349.2 L 417.2,352.8 L 414.7,353.7 L 413.8,353.6 L 406.8,350.1 L 405.9,349.3 Z",lx:414.8,ly:329.8},
  {fips:"40073",name:"Kingfisher",slug:null,isCADC:false,path:"M 396.0,102.7 L 429.6,102.8 L 429.7,150.3 L 387.9,150.4 L 387.7,102.7 L 396.0,102.7 Z",lx:408.7,ly:126.6},
  {fips:"40075",name:"Kiowa",slug:"kiowa",isCADC:true,path:"M 355.5,218.4 L 355.6,244.7 L 339.4,244.6 L 339.4,272.9 L 325.7,272.9 L 325.7,268.2 L 317.7,268.2 L 321.7,261.3 L 314.1,261.2 L 314.2,245.2 L 306.5,248.3 L 301.8,244.4 L 300.1,224.5 L 293.7,216.6 L 293.7,216.4 L 297.5,216.3 L 345.3,216.4 L 355.5,218.4 Z",lx:324.6,ly:244.6},
  {fips:"40083",name:"Logan",slug:null,isCADC:false,path:"M 471.5,126.9 L 471.5,150.5 L 429.7,150.3 L 429.6,102.8 L 446.4,102.8 L 454.8,103.4 L 454.8,122.2 L 457.2,119.4 L 471.5,126.9 Z",lx:450.6,ly:126.6},
  {fips:"40085",name:"Love",slug:null,isCADC:false,path:"M 484.7,344.3 L 483.7,349.6 L 475.3,366.3 L 471.8,367.8 L 469.8,366.7 L 466.5,359.0 L 466.5,357.0 L 458.2,351.2 L 453.3,356.9 L 449.1,356.9 L 446.3,354.5 L 447.2,351.3 L 447.2,349.1 L 444.6,346.5 L 443.3,346.1 L 441.9,346.7 L 439.8,348.1 L 438.6,348.4 L 438.6,329.6 L 484.9,329.7 L 487.7,342.4 L 484.7,344.3 Z",lx:463.1,ly:348.8},
  {fips:"40093",name:"Major",slug:null,isCADC:false,path:"M 354.2,102.7 L 329.2,103.1 L 328.9,65.7 L 338.0,65.7 L 340.8,70.7 L 355.1,78.1 L 362.3,77.5 L 362.3,70.4 L 396.0,70.4 L 396.0,102.7 L 354.2,102.7 Z",lx:362.5,ly:84.4},
  {fips:"40087",name:"McClain",slug:"mcclain",isCADC:false,path:"M 429.9,192.6 L 438.9,197.7 L 440.1,205.8 L 454.8,220.7 L 455.8,232.9 L 471.4,236.8 L 488.0,232.8 L 488.0,244.7 L 487.9,244.8 L 430.2,244.7 L 429.9,192.6 Z",lx:459.0,ly:218.6},
  {fips:"40109",name:"Oklahoma",slug:null,isCADC:false,path:"M 461.8,188.1 L 449.4,188.1 L 429.9,188.1 L 429.9,178.7 L 429.7,150.3 L 471.5,150.5 L 471.5,178.7 L 471.4,188.1 L 461.8,188.1 Z",lx:450.6,ly:169.2},
  {fips:"40129",name:"Roger Mills",slug:"roger-mills",isCADC:true,path:"M 247.3,161.9 L 247.3,133.5 L 253.2,130.0 L 256.1,121.9 L 262.3,120.6 L 262.9,130.3 L 269.6,135.8 L 282.0,135.1 L 286.9,122.9 L 295.9,119.2 L 296.3,141.0 L 297.2,173.8 L 280.6,173.8 L 280.6,183.3 L 247.3,183.2 L 247.3,161.9 Z",lx:272.3,ly:151.2},
  {fips:"40137",name:"Stephens",slug:"stephens",isCADC:false,path:"M 393.0,282.4 L 393.0,263.5 L 430.2,263.5 L 438.4,263.5 L 438.5,282.4 L 438.5,306.0 L 393.3,305.9 L 393.3,282.4 L 393.0,282.4 Z",lx:415.7,ly:284.8},
  {fips:"40139",name:"Texas",slug:null,isCADC:false,path:"M 170.8,66.5 L 88.1,66.4 L 88.4,13.0 L 98.2,12.9 L 121.8,12.8 L 130.9,12.7 L 136.5,12.7 L 140.8,12.6 L 152.3,12.6 L 163.8,12.5 L 164.8,12.5 L 168.0,12.4 L 173.3,12.4 L 172.6,66.5 L 170.8,66.5 Z",lx:130.7,ly:39.5},
  {fips:"40141",name:"Tillman",slug:"tillman",isCADC:true,path:"M 329.5,316.2 L 321.0,315.2 L 316.4,315.5 L 313.5,314.9 L 310.8,314.0 L 309.2,305.7 L 309.2,300.8 L 308.5,283.8 L 317.7,268.2 L 325.7,268.2 L 325.7,272.9 L 339.4,272.9 L 339.4,282.4 L 352.3,282.4 L 352.3,293.4 L 356.4,301.2 L 356.3,319.9 L 354.2,319.8 L 349.3,322.6 L 344.2,322.6 L 336.9,320.8 L 332.0,317.5 L 329.5,316.2 Z",lx:332.4,ly:295.4},
  {fips:"40149",name:"Washita",slug:"washita",isCADC:true,path:"M 355.5,218.4 L 345.3,216.4 L 297.5,216.3 L 297.2,178.6 L 355.3,178.7 L 355.5,218.4 Z",lx:326.3,ly:198.5},
  {fips:"40151",name:"Woods",slug:null,isCADC:false,path:"M 302.6,31.8 L 296.5,25.4 L 290.0,12.3 L 335.1,12.3 L 341.7,12.3 L 347.8,12.3 L 361.5,12.3 L 362.3,70.4 L 362.3,77.5 L 355.1,78.1 L 340.8,70.7 L 338.0,65.7 L 328.9,55.7 L 314.8,35.8 L 302.6,31.8 Z",lx:326.2,ly:45.2},
  {fips:"40153",name:"Woodward",slug:null,isCADC:false,path:"M 278.3,56.4 L 302.6,56.1 L 302.6,31.8 L 314.8,35.8 L 328.9,55.7 L 328.9,65.7 L 329.2,103.1 L 295.8,102.8 L 279.0,102.8 L 278.3,56.4 Z",lx:303.8,ly:67.4},
];

function OklahomaCountyMap({ selectedCounty, onSelectCounty, dark }: {
  selectedCounty: string | null;
  onSelectCounty: (id: string) => void;
  dark: boolean;
}) {
  const [hovered, setHovered] = useState<string | null>(null);

  const bg = dark ? "rgba(0,0,20,0.6)" : "#eaecf5";
  const greyFill = dark ? "rgba(255,255,255,0.04)" : "#dde0ef";
  const greyStroke = dark ? "rgba(255,255,255,0.1)" : "#b8bcd0";
  const cadcFill = dark ? "rgba(1,1,255,0.22)" : "rgba(1,1,255,0.13)";
  const cadcStroke = dark ? "rgba(1,1,255,0.55)" : "rgba(1,1,255,0.45)";
  const cadcHover = dark ? "rgba(1,1,255,0.4)" : "rgba(1,1,255,0.28)";
  const greyLabel = dark ? "rgba(255,255,255,0.18)" : "#a0a4b8";
  const cadcLabel = dark ? "rgba(255,255,255,0.9)" : "#1a1a5e";
  const selectedFill = "#0101FF";
  const selectedLabel = "white";

  return (
    <div>
    <svg viewBox="150 60 360 310" style={{ width: "100%", display: "block" }}
      aria-label="SW Oklahoma county map — CADC service counties highlighted in blue">
      <rect x={0} y={0} width={500} height={380} fill={bg} rx={8} />

      {/* Grey background counties first */}
      {SW_OK_ALL_COUNTIES.filter(c => !c.isCADC && !(c.slug && CADC_EXTENDED_COUNTIES.includes(c.slug))).map(c => (
        <g key={c.fips}>
          <path d={c.path} fill={greyFill} stroke={greyStroke} strokeWidth={0.6} strokeLinejoin="round" />
          <text x={c.lx} y={c.ly} textAnchor="middle" dominantBaseline="middle"
            fontSize={4.5} fill={greyLabel} style={{ pointerEvents:"none", userSelect:"none" }}>
            {c.name}
          </text>
        </g>
      ))}

      {/* Extended-service counties — variable programs, lighter tier, clickable */}
      {SW_OK_ALL_COUNTIES.filter(c => !c.isCADC && c.slug && CADC_EXTENDED_COUNTIES.includes(c.slug)).map(c => {
        const isSel = selectedCounty === c.slug;
        const isHov = hovered === c.slug;
        return (
          <g key={c.fips} style={{ cursor: "pointer" }}>
            <path d={c.path}
              fill={isSel ? selectedFill : isHov ? "rgba(1,1,255,0.18)" : "rgba(1,1,255,0.10)"}
              stroke={isSel ? selectedFill : "rgba(1,1,255,0.35)"} strokeWidth={1} strokeLinejoin="round"
              style={{ transition: "fill 0.18s ease" }}
              onMouseEnter={() => setHovered(c.slug)} onMouseLeave={() => setHovered(null)}
              onClick={() => c.slug && onSelectCounty(c.slug)} />
            {!isSel && (
              <circle cx={c.lx} cy={c.ly - 7} r={3.5}
                fill={isHov ? "#0101FF" : "#D97706"} stroke="white" strokeWidth={0.8}
                style={{ pointerEvents:"none", transition:"fill 0.15s" }} />
            )}
            <text x={c.lx} y={c.ly + 4} textAnchor="middle" dominantBaseline="middle" fontSize={7} fontWeight="700"
              fill={isSel ? selectedLabel : dark ? "rgba(255,255,255,0.75)" : "#3b3b8a"} style={{ pointerEvents:"none", userSelect:"none" }}>{c.name}</text>
          </g>
        );
      })}

      {/* CADC counties on top — interactive */}
      {SW_OK_ALL_COUNTIES.filter(c => c.isCADC).map(c => {
        const isSel = selectedCounty === c.slug;
        const isHov = hovered === c.slug;
        return (
          <g key={c.fips} style={{ cursor: "pointer" }}>
            <path
              d={c.path}
              fill={isSel ? selectedFill : isHov ? cadcHover : cadcFill}
              stroke={isSel ? selectedFill : cadcStroke}
              strokeWidth={isSel ? 2 : 1.2}
              strokeLinejoin="round"
              style={{ transition: "fill 0.18s ease" }}
              onMouseEnter={() => setHovered(c.slug)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => c.slug && onSelectCounty(c.slug)}
            />
            {!isSel && (
              <circle cx={c.lx} cy={c.ly - 9} r={4}
                fill={isHov ? "#0101FF" : "#CC0000"} stroke="white" strokeWidth={0.8}
                style={{ pointerEvents:"none", transition:"fill 0.15s" }} />
            )}
            <text x={c.lx} y={c.ly + 4} textAnchor="middle" dominantBaseline="middle"
              fontSize={isSel ? 9 : 8} fontWeight={isSel ? "800" : "700"}
              fill={isSel ? selectedLabel : cadcLabel}
              style={{ pointerEvents:"none", userSelect:"none" }}>
              {c.name}
            </text>
          </g>
        );
      })}

    </svg>
    <div role="list" aria-label="Map key" style={{ display: "flex", flexWrap: "wrap", gap: "10px 22px", justifyContent: "center", padding: "12px 8px 4px" }}>
      <span role="listitem" style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 16, fontWeight: 700, color: dark ? "rgba(255,255,255,0.9)" : "#111827" }}>
        <span aria-hidden="true" style={{ width: 16, height: 16, borderRadius: "50%", background: "#CC0000", border: "2px solid white", boxShadow: "0 0 0 1px #CC0000" }} />Primary Service Area (9 counties)
      </span>
      <span role="listitem" style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 16, fontWeight: 700, color: dark ? "rgba(255,255,255,0.9)" : "#111827" }}>
        <span aria-hidden="true" style={{ width: 16, height: 16, borderRadius: "50%", background: "#D97706", border: "2px solid white", boxShadow: "0 0 0 1px #D97706" }} />Extended Service Area
      </span>
    </div>
    </div>
  );
}


// ─── Main Orbit component ─────────────────────────────────────────────────────

type Stage = "entry" | "map" | "county" | "program" | "content";
type TransitionState = "idle" | "out" | "in";

function CADCOrbitSiteInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [stage, setStage] = useState<Stage>("entry");
  const [activeCounty, setActiveCounty] = useState<string | null>(null);
  const [activeProgram, setActiveProgram] = useState<ProgramData | null>(null);
  const [activeSubArea, setActiveSubArea] = useState<SubArea | null>(null);
  const [glowNode, setGlowNode] = useState<string | null>(null);
  const [popNode, setPopNode] = useState<string | null>(null);
  const [beamNode, setBeamNode] = useState<string | null>(null);
  const [orbitTx, setOrbitTx] = useState<TransitionState>("idle");
  const [assembled, setAssembled] = useState(false);
  const { lang, setLang } = useLang();
  const isDesktop = useIsDesktop();

  // ── Visit counter — fire once on mount ──────────────────────────────────
  useEffect(() => { trackStat("visit"); }, []);

  // ── URL hydration — run once on mount and whenever URL params change ──────
  useEffect(() => {
    const programSlug = searchParams.get("program");
    const areaId      = searchParams.get("area");
    const countyId    = searchParams.get("county");
    const isMap       = searchParams.get("map") === "1";

    if (programSlug) {
      const prog = PROGRAMS.find(p => p.slug === programSlug);
      if (prog) {
        setActiveProgram(prog);
        if (areaId) {
          const area = prog.subAreas.find(a => a.id === areaId);
          if (area) {
            setActiveSubArea(area);
            setStage("content");
          } else {
            setActiveSubArea(null);
            setStage("program");
          }
        } else {
          setActiveSubArea(null);
          setStage("program");
        }
        if (countyId) setActiveCounty(countyId);
        return;
      }
    }

    if (countyId) {
      setActiveCounty(countyId);
      setActiveProgram(null);
      setActiveSubArea(null);
      setStage("county");
      return;
    }

    // No params — entry screen
    setStage("entry");
    setActiveProgram(null);
    setActiveSubArea(null);
    setActiveCounty(null);

    if (isMap) {
      setStage("map");
    }
  }, [searchParams]);

  // ── URL builder ────────────────────────────────────────────────────────────
  function buildUrl(opts: { program?: string; area?: string; county?: string }): string {
    const p = new URLSearchParams();
    if (opts.county)  p.set("county", opts.county);
    if (opts.program) p.set("program", opts.program);
    if (opts.area)    p.set("area", opts.area);
    const qs = p.toString();
    return qs ? `/?${qs}` : "/";
  }

  useEffect(() => {
    const t = setTimeout(() => setAssembled(true), 400);
    return () => clearTimeout(t);
  }, []);

  // Programs available for active county (or all if no county selected)
  const availablePrograms = activeCounty
    ? PROGRAMS.filter(p => (COUNTY_PROGRAM_MAP[activeCounty] ?? []).includes(p.slug))
    : PROGRAMS;

  function tapLogo() {
    router.push("/?map=1");
    setStage("map");
  }

  function tapCounty(countyId: string) {
    trackStat("county", countyId); // stat tracking
    setActiveCounty(countyId);
    setOrbitTx("out");
    router.push(buildUrl({ county: countyId }));
    setTimeout(() => {
      setStage("county");
      setOrbitTx("in");
    }, 350);
    setTimeout(() => setOrbitTx("idle"), 750);
  }

  function tapProgram(prog: ProgramData) {
    trackStat("program", prog.slug); // stat tracking
    setPopNode(prog.slug);
    setBeamNode(prog.slug);
    setGlowNode(prog.slug);
    setTimeout(() => setOrbitTx("out"), 120);
    setTimeout(() => {
      setActiveProgram(prog);
      setActiveSubArea(null);
      setStage("program");
      setOrbitTx("in");
      setGlowNode(null);
      setBeamNode(null);
      router.push(buildUrl({ county: activeCounty ?? undefined, program: prog.slug }));
    }, 480);
    setTimeout(() => {
      setOrbitTx("idle");
      setPopNode(null);
    }, 900);
  }

  function tapSubArea(area: SubArea) {
    setPopNode(area.id);
    setGlowNode(area.id);
    setTimeout(() => {
      setActiveSubArea(area);
      setStage("content");
      setGlowNode(null);
      setPopNode(null);
      router.push(buildUrl({ county: activeCounty ?? undefined, program: activeProgram?.slug, area: area.id }));
    }, 300);
  }

  function goBack() {
    setOrbitTx("out");
    setTimeout(() => {
      if (stage === "content") {
        setActiveSubArea(null);
        setStage("program");
        router.push(buildUrl({ county: activeCounty ?? undefined, program: activeProgram?.slug }));
      } else if (stage === "program") {
        setActiveProgram(null);
        setStage(activeCounty ? "county" : "map");
        router.push(activeCounty ? buildUrl({ county: activeCounty }) : "/?map=1");
      } else if (stage === "county") {
        setActiveCounty(null);
        setStage("map");
        router.push("/?map=1");
      } else if (stage === "map") {
        setStage("entry");
        router.push("/");
      }
      setOrbitTx("in");
    }, 300);
    setTimeout(() => setOrbitTx("idle"), 700);
  }

  const activeCountyName = activeCounty
    ? SW_OK_COUNTIES.find(c => c.id === activeCounty)?.name
      ?? SW_OK_ALL_COUNTIES.find(c => c.slug === activeCounty)?.name
      ?? activeCounty
    : null;

  if (isDesktop) {
    return <DesktopLayout
      stage={stage} activeCounty={activeCounty} activeCountyName={activeCountyName}
      activeProgram={activeProgram} activeSubArea={activeSubArea}
      availablePrograms={availablePrograms}
      glowNode={glowNode} popNode={popNode} beamNode={beamNode} orbitTx={orbitTx}
      assembled={assembled}
      tapLogo={tapLogo} tapCounty={tapCounty} tapProgram={tapProgram}
      tapSubArea={tapSubArea} goBack={goBack}
      isDesktop={isDesktop}
    />;
  }

  return <MobileLayout
    stage={stage} activeCounty={activeCounty} activeCountyName={activeCountyName}
    activeProgram={activeProgram} activeSubArea={activeSubArea}
    availablePrograms={availablePrograms}
    glowNode={glowNode} popNode={popNode} beamNode={beamNode} orbitTx={orbitTx}
    assembled={assembled}
    tapLogo={tapLogo} tapCounty={tapCounty} tapProgram={tapProgram}
    tapSubArea={tapSubArea} goBack={goBack}
    isDesktop={isDesktop}
  />;
}

// ─── Shared props ─────────────────────────────────────────────────────────────

interface LayoutProps {
  stage: Stage;
  activeCounty: string | null;
  activeCountyName: string | null;
  activeProgram: ProgramData | null;
  activeSubArea: SubArea | null;
  availablePrograms: ProgramData[];
  glowNode: string | null;
  popNode: string | null;
  beamNode: string | null;
  orbitTx: TransitionState;
  assembled: boolean;
  isDesktop: boolean;
  tapLogo: () => void;
  tapCounty: (id: string) => void;
  tapProgram: (p: ProgramData) => void;
  tapSubArea: (a: SubArea) => void;
  goBack: () => void;
}

// ─── DESKTOP LAYOUT ───────────────────────────────────────────────────────────

function DesktopLayout({ stage, activeCounty, activeCountyName, activeProgram, activeSubArea, availablePrograms, glowNode, popNode, beamNode, orbitTx, assembled, tapLogo, tapCounty, tapProgram, tapSubArea, goBack, isDesktop }: LayoutProps) {
  return (
    <div style={{ background: T.void, minHeight: "100vh", fontFamily: "'Space Grotesk', 'Inter', sans-serif", position: "relative", overflowX: "hidden" }}>
      {/* Skip to main content — AAA requirement */}
      <a href="#main-content" style={{
        position: "absolute", left: "-9999px", top: "auto", width: 1, height: 1, overflow: "hidden",
        zIndex: 9999, background: T.blue, color: "white", padding: "12px 20px",
        fontWeight: 700, fontSize: 14, textDecoration: "none", borderRadius: "0 0 8px 0",
      }}
        onFocus={e => { e.currentTarget.style.left = "0"; e.currentTarget.style.width = "auto"; e.currentTarget.style.height = "auto"; }}
        onBlur={e => { e.currentTarget.style.left = "-9999px"; e.currentTarget.style.width = "1px"; e.currentTarget.style.height = "1px"; }}
      >Skip to main content</a>
      <SketchField />

      <CADCHeader
        crumbs={
          stage === "entry" ? undefined
          : stage === "map" ? ["Select County"]
          : [activeCountyName ? `${activeCountyName} County` : "All Counties",
             ...(activeProgram ? [activeProgram.shortName] : []),
             ...(activeSubArea ? [activeSubArea.shortLabel] : [])]
        }
        onBack={stage !== "entry" ? goBack : undefined}
      />

      {/* Main split layout */}
      <div style={{ display: "flex", minHeight: "calc(100vh - 84px)", alignItems: "flex-start" }}>

        {/* LEFT — Orbit / Map panel (sticky so the wheel is fully visible without scrolling) */}
        <div style={{ width: stage === "county" ? "100%" : stage === "content" ? "0%" : "38%", overflow: "hidden", transition: "width 0.35s ease", position: "sticky", top: 84, height: "calc(100vh - 84px)", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
          <HeroPhotoField programSlug={activeProgram?.slug ?? null} dim={stage === "map"} />
          {stage === "county" && activeCountyName?.toLowerCase().includes("canadian") && (
            <a href="tel:+15803355588" style={{ position: "absolute", bottom: 24, left: "50%", transform: "translateX(-50%)", zIndex: 5, background: "#FFF8F0", border: "2px solid #D97706", borderRadius: 12, padding: "12px 18px", textDecoration: "none", color: "#92400E", fontWeight: 800, fontSize: 15, boxShadow: "0 6px 20px rgba(0,0,0,0.12)" }}>
              ⚡ El Reno Emergency Utility Assistance — Call 580-335-5588
            </a>
          )}

          {/* Entry state — large tappable logo */}
          {stage === "entry" && (
            <button
              onClick={tapLogo}
              style={{ background: "none", border: "none", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}
            >
              <div style={{
                width: 220, height: 220, borderRadius: "50%", background: "white",
                border: `4px solid ${T.blue}`,
                boxShadow: `0 0 0 12px rgba(1,1,255,0.08), 0 0 60px rgba(1,1,255,0.2)`,
                display: "flex", alignItems: "center", justifyContent: "center",
                padding: 20,
                animation: "logoAssemble 0.8s cubic-bezier(0.34,1.56,0.64,1) forwards, logoFloat 3.5s ease-in-out 0.8s infinite",
              }}>
                <img loading="lazy" decoding="async" src="/images/cadc-logo.png" alt="CADC" style={{ width: "100%", height: "auto", display: "block" }} />
              </div>
              <span style={{ color: T.textMuted, fontSize: 13, fontWeight: 700, letterSpacing: "0.18em", textTransform: "uppercase" }}>Tap to Explore Your County</span>
            </button>
          )}

          {/* Map state */}
          {stage === "map" && (
            <div style={{ position: "relative", zIndex: 2, width: "min(90%,800px)", animation: "fadeSlideIn 0.4s ease", background: "#FFFFFF", borderRadius: 18, border: "1.5px solid #C7CBF0", padding: 18, boxShadow: "0 18px 50px rgba(10,13,60,0.22), 0 2px 8px rgba(10,13,60,0.10)" }}>
              <OklahomaCountyMap
                selectedCounty={null}
                onSelectCounty={tapCounty}
                dark={false}
              />
            </div>
          )}

          {/* County / Program / Content state — show orbit */}
          {(stage === "county" || stage === "program" || stage === "content") && (
            <SpringOrbit
              stage={stage} activeProgram={activeProgram}
              availablePrograms={availablePrograms}
              glowNode={glowNode} popNode={popNode} beamNode={beamNode} orbitTx={orbitTx}
              assembled={assembled}
              tapProgram={tapProgram} tapSubArea={tapSubArea}
            />
          )}
        </div>

        {/* RIGHT — Content panel */}
        <main id="main-content" role="main" aria-live="polite" aria-atomic="false" style={{ flex: 1, display: stage === "county" ? "none" : "flex", alignItems: "flex-start", justifyContent: "center", padding: stage === "content" ? "32px 48px" : "32px 36px", borderLeft: `1px solid ${T.border}`, background: "white" }}>
          <DesktopContentPanel stage={stage} activeCountyName={activeCountyName} activeProgram={activeProgram} activeSubArea={activeSubArea} availablePrograms={availablePrograms} tapCounty={tapCounty} tapProgram={tapProgram} tapSubArea={tapSubArea} />
        </main>
      </div>

      <CADCFooter />
      <DesktopStyles />
    </div>
  );
}

function DesktopOrbit({ stage, activeProgram, availablePrograms, glowNode, popNode, beamNode, orbitTx, assembled, tapProgram, tapSubArea }: {
  stage: Stage; activeProgram: ProgramData | null; availablePrograms: ProgramData[]; glowNode: string | null;
  popNode: string | null; beamNode: string | null; orbitTx: TransitionState;
  assembled: boolean; tapProgram: (p: ProgramData) => void; tapSubArea: (a: SubArea) => void;
}) {
  const subAreas = activeProgram?.subAreas ?? [];
  const { features: _gateFeats2 } = useCms();
  const _subAreaGates2: Record<string, string> = {
    "hs-pre-enroll":      "formHeadStartPreEnroll",
    "weath-interest":     "formWeatherizationInterest",
    "vita-appointment":   "formVitaAppointment",
    "volunteer-form":     "formVolunteerInterest",
    "community-survey":   "formCommunityNeeds",
    "service-screener":   "formServiceScreener",
    "board-docs":         "boardPortal",
    "volunteer-log":      "volunteerLog",
    "volunteer-hub":      "volunteerLog",
  };
  const _filteredSubs2 = subAreas.filter((a: SubArea) => {
    const gate = _subAreaGates2[a.id]; if (!gate) return true;
    return !!(_gateFeats2 as Record<string,boolean>)?.[gate];
  });
  const items = (stage === "county") ? availablePrograms : (stage === "program" || stage === "content") ? _filteredSubs2 : availablePrograms;
  const RADIUS = 38;
  const SIZE = "min(80vw,420px)";

  return (
    <div style={{ width: SIZE, aspectRatio: "1/1", position: "relative" }}>
      {/* Outer glow ring */}
      <div style={{
        position: "absolute", inset: "8%", borderRadius: "50%",
        border: "1px dashed rgba(1,1,255,0.2)",
        boxShadow: "none",
      }} />

      {/* SVG connectors */}
      <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible" }} viewBox="0 0 100 100" aria-hidden="true">
        {items.map((item, i) => {
          const { x, y } = orbitPos(i, items.length, RADIUS);
          const isActive = (stage === "program" || stage === "content")
            ? (item as SubArea).id === glowNode
            : (item as ProgramData).slug === glowNode;
          return (
            <line key={i} x1={50} y1={50} x2={x} y2={y}
              stroke={isActive ? "rgba(1,1,255,0.8)" : "rgba(1,1,255,0.15)"}
              strokeWidth={isActive ? 1.5 : 0.6}
              strokeDasharray="2 3"
              style={{ transition: "stroke 0.3s, stroke-width 0.3s" }}
            />
          );
        })}
      </svg>

      {/* Center hub */}
      <div style={{
        position: "absolute", left: "50%", top: "50%",
        transform: "translate(-50%,-50%)",
        width: "clamp(72px,16%,88px)", aspectRatio: "1/1",
        borderRadius: "50%", background: "white",
        border: `2px solid ${T.blue}`,
        boxShadow: orbitTx === "out"
          ? `0 0 0 12px rgba(1,1,255,0.08), 0 8px 32px rgba(1,1,255,0.18)`
          : `0 0 0 6px rgba(1,1,255,0.06), 0 4px 20px rgba(1,1,255,0.14)`,
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        gap: 2,
        transition: "box-shadow 0.3s ease",
        animation: orbitTx === "out" ? "hubPulse 0.4s ease-out" : "none",
      }}>
        <span style={{
          fontSize: "clamp(1rem,2.5vw,1.4rem)",
          animation: orbitTx !== "idle" ? "hubSpin 0.45s ease-in-out" : "none",
          display: "flex", alignItems: "center", justifyContent: "center",
          width: "75%", height: "75%",
        }}>
          {(stage === "program" || stage === "content") && activeProgram && PROGRAM_ICONS[activeProgram.slug]
            ? <img loading="lazy" decoding="async" src={PROGRAM_ICONS[activeProgram.slug]} alt={activeProgram.shortName}
                style={{ width: "90%", height: "90%", objectFit: "contain", display: "block" }} />
            : (stage === "program" || stage === "content")
              ? activeProgram?.icon
              : <img loading="lazy" decoding="async" src="/images/cadc-logo.png" alt="CADC" style={{ width: "88%", height: "auto", objectFit: "contain", display: "block" }} />}
        </span>
        {!(stage === "program" || stage === "content") && (
          <span style={{
            color: T.blue,
            fontSize: "clamp(0.35rem,0.8vw,0.5rem)",
            fontWeight: 800, letterSpacing: "0.1em", textTransform: "uppercase",
            textAlign: "center", padding: "0 4px", lineHeight: 1.2,
            transition: "opacity 0.2s ease",
            opacity: orbitTx === "out" ? 0 : 1,
          }}>CADC</span>
        )}
      </div>

      {/* Nodes */}
      {items.map((item, i) => {
        const { x, y } = orbitPos(i, items.length, RADIUS);
        const prog = item as ProgramData;
        const sub = item as SubArea;
        const isProgLevel = stage === "county";
        const id = isProgLevel ? prog.slug : (stage === "program" || stage === "content") ? sub.id : prog.slug;
        const label = isProgLevel ? prog.shortName : (stage === "program" || stage === "content") ? sub.shortLabel : prog.shortName;
        const icon = isProgLevel ? prog.icon : (stage === "program" || stage === "content") ? sub.icon : prog.icon;
        const isGlowing = id === glowNode;
        const isPopped = id === popNode;
        const isBeaming = id === beamNode;

        // Orbit transition: nodes fly out toward edges (out) or bloom in from center (in)
        const exitX = orbitTx === "out" ? (x - 50) * 0.4 : 0;
        const exitY = orbitTx === "out" ? (y - 50) * 0.4 : 0;
        const entryScale = orbitTx === "in" ? 1 : orbitTx === "out" ? 0.6 : 1;
        const txOpacity = orbitTx === "out" ? 0 : 1;
        const initDelay = assembled ? 0 : i * 80;
        const bloomDelay = orbitTx === "in" ? i * 45 : 0;

        return (
          <button
            key={id}
            onClick={() => (stage === "program" || stage === "content") ? tapSubArea(sub) : tapProgram(prog)}
            aria-label={(stage === "program" || stage === "content") ? `Go to ${(sub as SubArea).label}` : `Explore ${prog.name}`}
            aria-label={(stage === "program" || stage === "content") ? sub.label : prog.name}
            style={{
              position: "absolute",
              left: `${x}%`, top: `${y}%`,
              width: "clamp(80px,15%,110px)",
              transform: `translate(calc(-50% + ${exitX}px), calc(-50% + ${exitY}px)) scale(${isPopped ? 1.28 : entryScale})`,
              display: "flex", flexDirection: "column", alignItems: "center", gap: 5,
              background: "none", border: "none", cursor: "pointer", padding: 0,
              opacity: !assembled ? 0 : txOpacity,
              transition: orbitTx === "idle"
                ? `opacity 0.5s ease ${initDelay}ms, transform 0.25s cubic-bezier(0.34,1.56,0.64,1)`
                : `opacity 0.35s ease ${bloomDelay}ms, transform 0.38s cubic-bezier(0.34,1.56,0.64,1) ${bloomDelay}ms`,
              zIndex: isPopped ? 10 : 1,
            }}
            onMouseEnter={e => {
              if (!isPopped) (e.currentTarget.querySelector(".node-disc") as HTMLElement).style.transform = "scale(1.18)";
            }}
            onMouseLeave={e => {
              (e.currentTarget.querySelector(".node-disc") as HTMLElement).style.transform = "scale(1)";
            }}
          >
            {/* Ripple on glow */}
            {isGlowing && (
              <div style={{
                position: "absolute", inset: -14, borderRadius: "50%",
                background: `radial-gradient(circle, rgba(1,1,255,0.5) 0%, transparent 65%)`,
                animation: "desktopPing 0.7s ease-out forwards",
                pointerEvents: "none",
              }} />
            )}
            {/* Beam pulse traveling to center */}
            {isBeaming && (
              <div style={{
                position: "absolute", inset: -6, borderRadius: "50%",
                border: "2px solid rgba(1,1,255,0.9)",
                animation: "beamPulse 0.45s ease-out forwards",
                pointerEvents: "none",
              }} />
            )}
            <div className="node-disc" style={{
              width: 64, height: 64,
              borderRadius: "50%",
              background: isPopped ? "#E4E4FF" : "white",
              border: `${isPopped ? 3 : 2}px solid ${T.blue}`,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "clamp(0.9rem,2vw,1.2rem)",
              overflow: "hidden",
              flexShrink: 0,
              boxShadow: isPopped
                ? `0 0 24px rgba(1,1,255,0.3), 0 4px 16px rgba(1,1,255,0.15)`
                : `0 3px 12px rgba(1,1,255,0.12)`,
              transition: "transform 0.25s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.2s ease, border-width 0.15s ease",
            }}>
              {isProgLevel && PROGRAM_ICONS[prog.slug]
                ? <img loading="lazy" decoding="async" src={PROGRAM_ICONS[prog.slug]} alt={prog.shortName}
                    style={{ width: "90%", height: "90%", objectFit: "contain", display: "block" }} />
                : icon}
            </div>
            <span style={{
              color: T.blue,
              fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.03em",
              textAlign: "center", lineHeight: 1.2,
              whiteSpace: "nowrap",
              fontSize: "clamp(0.42rem,0.85vw,0.58rem)",
              transition: "color 0.2s ease",
            }}>
              {label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function DesktopContentPanel({ stage, activeCountyName, activeProgram, activeSubArea, availablePrograms, tapCounty, tapProgram, tapSubArea }: {
  stage: Stage; activeCountyName: string | null; activeProgram: ProgramData | null;
  activeSubArea: SubArea | null; availablePrograms: ProgramData[];
  tapCounty: (id: string) => void; tapProgram: (p: ProgramData) => void; tapSubArea: (a: SubArea) => void;
}) {
  if (stage === "entry") {
    return (
      <div style={{ maxWidth: 680, color: T.textPrimary }}>
        <h1 style={{ margin: "0 0 20px" }}>
          <img src="/images/cadc-logo.png" alt="Community Action Development Corporation" style={{ display: "block", width: "min(100%, 460px)", height: "auto" }} />
        </h1>
        <div style={{ margin: "0 0 22px", maxWidth: 560 }}>
          <MissionBanner />
        </div>
        <p style={{ color: "#374151", fontSize: 17, lineHeight: 1.7, marginBottom: 24 }}>
          Serving 9 counties across Southwest Oklahoma — early childhood education, transportation, weatherization, senior nutrition, and more. Tap the CADC logo to find services in your county.
        </p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 32 }}>
          <a href="tel:+15803355588" style={{ background: T.blue, color: "white", padding: "12px 24px", borderRadius: 8, fontWeight: 700, fontSize: 13, textDecoration: "none", letterSpacing: "0.05em" }}>📞 580-335-5588</a>
          <a href="/about" style={{ border: `1px solid ${T.border}`, color: T.blue, padding: "12px 24px", borderRadius: 8, fontWeight: 700, fontSize: 13, textDecoration: "none" }}>About CADC</a>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10 }}>
          {[
            { icon: "🏫", label: "Head Start", sub: "Birth–5 · 11 centers", href: "/?program=head-start", slug: "head-start" },
            { icon: "🚌", label: "Red River Transit", sub: "12-county service area", href: "/?program=transit", slug: "transit" },
            { icon: "🏠", label: "Weatherization", sub: "Free home energy upgrades", href: "/?program=weatherization", slug: "weatherization" },
            { icon: "🍽️", label: "Senior Nutrition", sub: "6 congregate sites", href: "/?program=senior-meals", slug: "senior-meals" },
            { icon: "🚗", label: "Advantage Meals", sub: "Home-delivered frozen meals", href: "/?program=advantage", slug: "advantage" },
            { icon: "🛒", label: "Community Market", sub: "Mobile grocery program", href: "/?program=community-market", slug: "community-market" },
          ].map(p => (
            <a key={p.slug} href={p.href}
              style={{ background: "white", border: `1px solid ${T.border}`, borderRadius: 10, padding: "14px 10px", textAlign: "center" as const, boxShadow: "0 2px 8px rgba(1,1,255,0.06)", textDecoration: "none", display: "block", cursor: "pointer", transition: "transform 0.15s, box-shadow 0.15s" }}
              onMouseEnter={e => { (e.currentTarget as HTMLAnchorElement).style.transform = "translateY(-2px)"; (e.currentTarget as HTMLAnchorElement).style.boxShadow = "0 6px 20px rgba(1,1,255,0.12)"; }}
              onMouseLeave={e => { (e.currentTarget as HTMLAnchorElement).style.transform = "none"; (e.currentTarget as HTMLAnchorElement).style.boxShadow = "0 2px 8px rgba(1,1,255,0.06)"; }}
            >
              <div style={{ fontSize: 24, marginBottom: 4 }}>{p.icon}</div>
              <div style={{ color: T.blue, fontWeight: 800, fontSize: 13, lineHeight: 1.3 }}>{p.label}</div>
              <div style={{ color: T.textMuted, fontSize: 12, fontWeight: 600, marginTop: 3, lineHeight: 1.4 }}>{p.sub}</div>
            </a>
          ))}
        </div>
        {/* CADC Now */}
        <div style={{ marginTop: 20 }}><CADCNow /></div>

        {/* Find My Benefits screener CTA */}
        <div style={{ marginTop: 16, background: "white", border: `1.5px solid ${T.border}`, borderRadius: 14, padding: 20, boxShadow: "0 2px 10px rgba(0,0,0,0.06)", display: "flex", gap: 16, alignItems: "center" }}>
          <span style={{ fontSize: 32, flexShrink: 0 }}>🔍</span>
          <div style={{ flex: 1 }}>
            <p style={{ fontWeight: 800, fontSize: 15, color: "#111827", margin: "0 0 4px" }}>Not sure where to start?</p>
            <p style={{ fontSize: 12, color: "#374151", margin: "0 0 12px", lineHeight: 1.5 }}>Answer 6 quick questions and we'll show you which CADC programs you may qualify for.</p>
            <a href="/?program=board&area=service-screener" style={{ display: "inline-block", background: T.maroon, color: "white", padding: "10px 18px", borderRadius: 8, fontWeight: 800, fontSize: 13, textDecoration: "none", letterSpacing: "0.02em" }}>Find My Benefits →</a>
          </div>
        </div>

        {/* Job Postings */}
        <div style={{ marginTop: 16, background: "white", border: `1.5px solid ${T.border}`, borderRadius: 14, padding: 20, boxShadow: "0 2px 10px rgba(0,0,0,0.06)", display: "flex", gap: 16, alignItems: "center" }}>
          <span style={{ fontSize: 32, flexShrink: 0 }}>💼</span>
          <div style={{ flex: 1 }}>
            <p style={{ fontWeight: 800, fontSize: 15, color: "#111827", margin: "0 0 4px" }}>Work With CADC</p>
            <p style={{ fontSize: 12, color: "#374151", margin: "0 0 12px", lineHeight: 1.5 }}>CADC employs 200+ staff across 9 counties. View current job openings and apply today.</p>
            <a href="/join-our-team" style={{ display: "inline-block", background: T.blue, color: "white", padding: "10px 18px", borderRadius: 8, fontWeight: 800, fontSize: 13, textDecoration: "none", letterSpacing: "0.02em" }}>View Job Openings →</a>
          </div>
        </div>

      </div>
    );
  }

  if (stage === "map") {
    return (
      <div style={{ maxWidth: 680, color: T.textPrimary, animation: "fadeSlideIn 0.4s ease" }}>
        <p style={{ color: T.maroon, fontSize: 13, fontWeight: 700, letterSpacing: "0.18em", textTransform: "uppercase", margin: "0 0 12px" }}>Select Your County</p>
        <h2 style={{ fontSize: "clamp(1.6rem,2.8vw,2.4rem)", fontWeight: 800, lineHeight: 1.15, margin: "0 0 16px", fontFamily: "'Space Grotesk', sans-serif", color: T.textPrimary }}>
          Where do you need help?
        </h2>
        <p style={{ color: T.textMuted, fontSize: 14, lineHeight: 1.6, margin: "0 0 24px" }}>
          Tap a county on the map to see which CADC programs are available in your area.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {SW_OK_COUNTIES.map(c => (
            <button key={c.id} onClick={() => tapCounty(c.id)} style={{
              background: "white", border: `1.5px solid ${T.blue}`,
              color: T.blue, padding: "8px 16px", borderRadius: 20,
              fontSize: 12, fontWeight: 700, cursor: "pointer", transition: "all 0.2s",
            }}
              onMouseEnter={e => { e.currentTarget.style.background = "#E4E4FF"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "white"; }}
            >{c.name}</button>
          ))}
        </div>
        <p style={{ color: T.textMuted, fontSize: 13, marginTop: 20 }}>9 base counties · Helping People. Changing Lives.</p>
      </div>
    );
  }

  if (stage === "county" && activeCountyName) {
    const firstProg = availablePrograms[0];
    return (
      <div style={{ maxWidth: 680, color: T.textPrimary, maxHeight: "calc(100vh - 160px)", overflowY: "auto", paddingRight: 20, animation: "fadeSlideIn 0.4s ease" }}>
        <h2 style={{ fontSize: "clamp(1.4rem,2.4vw,2rem)", fontWeight: 800, lineHeight: 1.15, margin: "0 0 16px", fontFamily: "'Space Grotesk', sans-serif", color: T.textPrimary }}>
          Programs available in your area
        </h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 20 }}>
          {availablePrograms.map(p => (
            <button key={p.slug} onClick={() => tapProgram(p)}
              style={{ background: "#E4E4FF", border: `1px solid rgba(1,1,255,0.2)`, borderRadius: 8, padding: "6px 12px", fontSize: 12, color: T.blue, fontWeight: 600, display:"flex", alignItems:"center", gap: 6, cursor: "pointer", fontFamily: "inherit" }}>
              {PROGRAM_ICONS[p.slug]
                ? <img loading="lazy" decoding="async" src={PROGRAM_ICONS[p.slug]} alt="" aria-hidden="true" style={{width:22,height:22,objectFit:"contain"}} />
                : p.icon}
              {p.shortName}
            </button>
          ))}
        </div>
        {/* El Reno Emergency Utility — Canadian County only */}
        {activeCountyName?.toLowerCase().includes("canadian") && (
          <div style={{ background: "#FFF8F0", border: "1.5px solid #D97706", borderRadius: 12, padding: "14px 16px", marginBottom: 16, display: "flex", gap: 12, alignItems: "flex-start" }}>
            <span style={{ fontSize: 22, flexShrink: 0 }}>⚡</span>
            <div>
              <p style={{ fontWeight: 800, fontSize: 13, color: "#92400E", margin: "0 0 4px" }}>Emergency Utility Assistance — El Reno Only</p>
              <p style={{ fontSize: 12, color: "#374151", margin: "0 0 8px", lineHeight: 1.5 }}>Emergency utility assistance is available to qualifying El Reno residents. Contact the CADC main office to check eligibility and apply.</p>
              <a href="tel:+15803355588" style={{ display: "inline-block", background: "#D97706", color: "white", padding: "8px 14px", borderRadius: 8, fontWeight: 700, fontSize: 12, textDecoration: "none" }}>📞 Call 580-335-5588</a>
            </div>
          </div>
        )}
        <p style={{ fontSize: 13, color: T.textMuted, marginTop: 8 }}>
          Select a program above to learn more and connect with services.
        </p>
        <BackToTop />
      </div>
    );
  }

  if (stage === "program" && activeProgram) {
    const firstSub = activeProgram.subAreas[0];
    return (
      <div style={{ maxWidth: 680, color: T.textPrimary, maxHeight: "calc(100vh - 160px)", overflowY: "auto", paddingRight: 20, animation: "fadeSlideIn 0.4s ease" }}>
        <ProgramHeroBanner slug={activeProgram.slug} dark={false} />
        <div style={{ marginBottom: 20 }}>
          <p style={{ color: T.maroon, fontSize: 13, fontWeight: 700, letterSpacing: "0.18em", textTransform: "uppercase", margin: "0 0 6px" }}><ProgramTagline slug={activeProgram.slug} /></p>
          <h2 style={{ fontSize: "clamp(1.4rem,2.4vw,2rem)", fontWeight: 800, lineHeight: 1.15, margin: 0, fontFamily: "'Space Grotesk', sans-serif", color: T.textPrimary, display:"flex", alignItems:"center", gap: 12 }}>
            {PROGRAM_ICONS[activeProgram.slug]
              ? <img loading="lazy" decoding="async" src={PROGRAM_ICONS[activeProgram.slug]} alt="" aria-hidden="true" style={{width:48,height:48,objectFit:"contain",flexShrink:0}} />
              : <span>{activeProgram.icon}</span>}
            {activeProgram.name}
          </h2>
        </div>
        {firstSub && (
          <div className="cadc-light-content">
            {firstSub.content}
          </div>
        )}
        <BackToTop />
      </div>
    );
  }

  if (stage === "content" && activeSubArea) {
    return (
      <div style={{ maxWidth: 960, width: "100%", color: T.textPrimary, animation: "clipReveal 0.45s cubic-bezier(0.22,1,0.36,1) forwards" }}>
        <h3 style={{ fontSize: "clamp(1.2rem,2vw,1.8rem)", fontWeight: 800, lineHeight: 1.2, marginBottom: 20, fontFamily: "'Space Grotesk', sans-serif", color: T.textPrimary }}>
          {activeSubArea.icon} {activeSubArea.label}
        </h3>
        {activeProgram && <SubAreaPhotoCarousel key={SUB_AREA_PHOTO_OVERRIDE[activeSubArea.id] ?? activeProgram.slug} programSlug={SUB_AREA_PHOTO_OVERRIDE[activeSubArea.id] ?? activeProgram.slug} />}
        <div className="cadc-light-content">
          {activeSubArea.content}
        </div>
        <BackToTop />
      </div>
    );
  }

  return null;
}

// ─── MOBILE LAYOUT ────────────────────────────────────────────────────────────

// ─── Search Components ────────────────────────────────────────────────────────

const SEARCH_INDEX = [
  ...PROGRAMS.map(p => ({ type: "program" as const, label: p.name, shortLabel: p.shortName, icon: p.icon, slug: p.slug })),
  ...PROGRAMS.flatMap(p => p.subAreas.map(s => ({ type: "subarea" as const, label: s.label, shortLabel: s.shortLabel, icon: s.icon, slug: p.slug, subareaId: s.id }))),
  ...SW_OK_COUNTIES.map(c => ({ type: "county" as const, label: `${c.name} County`, shortLabel: c.name, icon: "📍", id: c.id })),
];




// ═════════════════════════════════════════════════════════════════════════════
// SHARED SITE CHROME — header, menu drawer, breadcrumb, footer, back-to-top
// Used by the orbit (mobile + desktop) AND by CADCShell (about/contact),
// so every page has the identical header. Exported for CADCShell.
// ═════════════════════════════════════════════════════════════════════════════

export const SURVEY_URL = "https://www.surveymonkey.com/r/26cadcneeds";

// Public / compliance documents. Replace href values with real PDF paths under /public/documents/
export const PUBLIC_DOCUMENTS: { label: string; href: string; note?: string }[] = [
  { label: "Title VI Policy (Red River Transportation)", href: "/documents/title-vi-policy.pdf" },
  { label: "Affirmative Action Plan 2023",               href: "/documents/affirmative-action-plan-2023.pdf" },
  { label: "Annual Report 2025",                         href: "/documents/annual-report-2025.pdf" },
  { label: "Board Meeting Agendas & Minutes",            href: "/board-meetings" },
];

// Unified header search — navigates by URL so it works on every page
function HeaderSearch({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const results = query.trim().length > 0
    ? SEARCH_INDEX.filter(item =>
        item.label.toLowerCase().includes(query.toLowerCase()) ||
        item.shortLabel.toLowerCase().includes(query.toLowerCase())
      ).slice(0, 7)
    : [];
  function go(item: typeof SEARCH_INDEX[0]) {
    setQuery(""); setOpen(false);
    if (item.type === "county") router.push(`/?county=${item.id}`);
    else if (item.type === "subarea") router.push(`/?program=${item.slug}&area=${(item as {subareaId:string}).subareaId}`);
    else router.push(`/?program=${item.slug}`);
  }
  const id = compact ? "cadc-search-m" : "cadc-search-d";
  return (
    <div style={{ position: "relative", width: compact ? "100%" : 300 }} role="search">
      <label htmlFor={id} style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0,0,0,0)" }}>Search CADC programs, services, and counties</label>
      <div style={{ display: "flex", alignItems: "center", gap: 8, background: "#F0F0FF", border: `1px solid ${open ? T.blue : T.border}`, borderRadius: 10, padding: compact ? "9px 12px" : "7px 12px", transition: "border-color 0.2s" }}>
        <span aria-hidden="true" style={{ fontSize: 13, opacity: 0.5 }}>🔍</span>
        <input id={id} type="search" value={query} autoComplete="off"
          onChange={e => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder="Search programs, services, counties…"
          aria-autocomplete="list" aria-expanded={open && results.length > 0}
          style={{ flex: 1, border: "none", background: "transparent", fontSize: 13, color: T.textPrimary, outline: "none" }} />
        {query && <button onClick={() => setQuery("")} aria-label="Clear search" style={{ background: "none", border: "none", cursor: "pointer", color: T.textMuted, fontSize: 16, padding: 0, lineHeight: 1 }}>×</button>}
      </div>
      {open && results.length > 0 && (
        <ul role="listbox" style={{ position: "absolute", top: "calc(100% + 6px)", left: 0, right: 0, background: "white", border: `1px solid ${T.border}`, borderRadius: 10, boxShadow: "0 8px 24px rgba(0,0,0,0.12)", zIndex: 300, margin: 0, padding: "6px 0", listStyle: "none" }}>
          {results.map((item, i) => (
            <li key={i} role="option" aria-selected={false}>
              <button onMouseDown={() => go(item)} style={{ width: "100%", background: "none", border: "none", padding: "9px 14px", textAlign: "left", cursor: "pointer", display: "flex", alignItems: "center", gap: 10 }}
                onMouseEnter={e => e.currentTarget.style.background = "#F0F0FF"} onMouseLeave={e => e.currentTarget.style.background = "none"}>
                <span aria-hidden="true">{item.icon}</span>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: T.textPrimary }}>{item.label}</div>
                  <div style={{ fontSize: 13, color: T.textMuted, textTransform: "uppercase", letterSpacing: "0.06em" }}>{item.type === "county" ? "County" : item.type === "program" ? "Program" : "Service"}</div>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Slide-out site menu — every feature reachable without the orbit
function SiteMenuDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const { documents, siteText: rawSiteText } = useCms();
  const st = { ...DEFAULT_SITE_TEXT, ...(rawSiteText ?? {}) };
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open, onClose]);
  if (!open) return null;
  const sectionLabel = (t: string) => <p style={{ color: T.maroon, fontSize: 13, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.14em", margin: "22px 0 8px" }}>{t}</p>;
  const linkStyle: React.CSSProperties = { display: "flex", alignItems: "center", gap: 10, padding: "11px 12px", borderRadius: 10, color: T.textPrimary, textDecoration: "none", fontSize: 15, fontWeight: 600, background: "white", border: `1px solid ${T.border}`, marginBottom: 6 };
  return (
    <div onClick={onClose} role="dialog" aria-modal="true" aria-label="Site menu"
      style={{ position: "fixed", inset: 0, zIndex: 500, background: "rgba(10,22,40,0.55)", backdropFilter: "blur(2px)" }}>
      <div onClick={e => e.stopPropagation()}
        style={{ position: "absolute", top: 0, left: 0, bottom: 0, width: "min(88vw, 380px)", background: T.void, overflowY: "auto", padding: "16px 18px 40px", boxShadow: "8px 0 32px rgba(0,0,0,0.25)", animation: "drawerIn 0.25s ease" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
          <img loading="lazy" decoding="async" src="/images/cadc-logo.png" alt="CADC" style={{ height: 34 }} />
          <button onClick={onClose} aria-label="Close menu" style={{ background: "white", border: `1px solid ${T.border}`, borderRadius: 8, width: 38, height: 38, fontSize: 20, cursor: "pointer", color: T.textPrimary }}>×</button>
        </div>

        <a href="/" style={{ ...linkStyle, background: T.blue, color: "white", border: "none", marginTop: 12 }}>🏠 Home</a>

        {sectionLabel("Get Help")}
        <a href="/?program=board&area=service-screener" style={{ ...linkStyle, background: T.maroon, color: "white", border: "none" }}>🔍 Find My Benefits</a>
        <a href="tel:+15803355588" style={linkStyle}>📞 Call CADC — 580-335-5588</a>
        <a href="/contact" style={linkStyle}>📍 Find a Location</a>
        <div style={{ margin: "6px 0" }}><FindNearMe /></div>
        <a href="/?program=transit&area=rides" style={linkStyle}>🚌 Schedule a Ride</a>
        <a href="/?program=head-start&area=apply" style={linkStyle}>📝 Apply for Head Start</a>

        {sectionLabel("Programs & Services")}
        {PROGRAMS.map(p => (
          <div key={p.slug} style={{ marginBottom: 6 }}>
            <div style={{ display: "flex", gap: 6 }}>
              <a href={`/?program=${p.slug}`} style={{ ...linkStyle, flex: 1, marginBottom: 0 }}>
                {PROGRAM_ICONS[p.slug]
                  ? <img loading="lazy" decoding="async" src={PROGRAM_ICONS[p.slug]} alt="" aria-hidden="true"
                      style={{width:32,height:32,objectFit:"contain",flexShrink:0}} />
                  : <span aria-hidden="true">{p.icon}</span>}
                {p.name}
              </a>
              <button onClick={() => setExpanded(expanded === p.slug ? null : p.slug)}
                aria-label={`${expanded === p.slug ? "Hide" : "Show"} ${p.shortName} sections`} aria-expanded={expanded === p.slug}
                style={{ width: 44, background: "white", border: `1px solid ${T.border}`, borderRadius: 10, cursor: "pointer", color: T.blue, fontSize: 14, fontWeight: 800 }}>
                {expanded === p.slug ? "−" : "+"}
              </button>
            </div>
            {expanded === p.slug && (
              <div style={{ padding: "6px 0 4px 14px", borderLeft: `2px solid ${T.blueLight}`, marginLeft: 10, marginTop: 4 }}>
                {p.subAreas.map(a => (
                  <a key={a.id} href={`/?program=${p.slug}&area=${a.id}`} style={{ display: "block", padding: "8px 10px", color: T.textPrimary, textDecoration: "none", fontSize: 14, borderRadius: 8 }}>
                    <span aria-hidden="true" style={{ marginRight: 8 }}>{a.icon}</span>{a.label}
                  </a>
                ))}
              </div>
            )}
          </div>
        ))}

        {sectionLabel("Work With Us")}
        <a href="/join-our-team" style={linkStyle}>💼 Join Our Team</a>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {SW_OK_COUNTIES.map(c => (
            <a key={c.id} href={`/?county=${c.id}`} style={{ background: "white", border: `1.5px solid ${T.blue}`, color: T.blue, padding: "7px 13px", borderRadius: 20, fontSize: 12, fontWeight: 700, textDecoration: "none" }}>{c.name}</a>
          ))}
        </div>

        {sectionLabel("About & Transparency")}
        <a href="/about" style={linkStyle}>🏢 About CADC</a>
        {documents.filter(d => !d.href.includes("federal-disclosures")).map(d => (
          <a key={d.label} href={d.href} target="_blank" rel="noopener noreferrer" style={{ ...linkStyle, fontSize: 13, padding: "9px 12px" }}>📄 {d.label}</a>
        ))}
        <a href="/board-meetings" style={{ ...linkStyle, fontSize: 13, padding: "9px 12px" }}>📋 Board Meeting Agendas &amp; Minutes</a>
      </div>
    </div>
  );
}

export interface CADCHeaderProps {
  crumbs?: string[];           // e.g. ["Kiowa County","Transit","Fares"] — orbit only
  onBack?: () => void;         // orbit only
}

// THE header. Identical on orbit, about, contact.
export function CADCHeader({ crumbs, onBack }: CADCHeaderProps) {
  const isDesktop = useIsDesktop();
  const { announcement, features, siteText: rawSiteText } = useCms();
  const st = { ...DEFAULT_SITE_TEXT, ...(rawSiteText ?? {}) };
  const { lang, setLang, esLoading, esError } = useLang();
  const [menuOpen, setMenuOpen] = useState(false);
  const close = useCallback(() => setMenuOpen(false), []);
  const btn: React.CSSProperties = { background: "white", border: `1px solid ${T.border}`, borderRadius: 8, cursor: "pointer", color: T.blue, display: "flex", alignItems: "center", justifyContent: "center" };
  return (
    <>
      {announcement?.enabled && announcement.text && (
        <a href={announcement.href || undefined} role="status" aria-live="polite"
          style={{ display: "block", background: T.blue, color: "white", padding: "10px 16px", textAlign: "center", fontSize: 13, fontWeight: 700, textDecoration: "none" }}>
          📣 <EditableText id="announcement.text" section="announcement" label="Alert Banner Text" fallback={announcement.text}>
            {announcement.text}
          </EditableText>{announcement.href ? " →" : ""}
        </a>
      )}
      <header role="banner" style={{ position: "sticky", top: 0, zIndex: 400, background: "white", borderBottom: `1px solid ${T.border}`, boxShadow: "0 1px 12px rgba(1,1,255,0.06)" }}>
        <nav role="navigation" aria-label="Main navigation"
          style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: isDesktop ? "10px 32px" : "10px 14px" }}>
          {/* LEFT — menu, logo/home */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
            <button onClick={() => setMenuOpen(true)} aria-label="Open site menu" aria-expanded={menuOpen} style={{ ...btn, width: 42, height: 42, fontSize: 20 }}>☰</button>
            <a href="/" aria-label="CADC home" style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none" }}>
              <img loading="lazy" decoding="async" src="/images/cadc-logo.png" alt="Community Action Development Corporation" style={{ height: isDesktop ? 60 : 44, width: "auto", display: "block" }} />
              <span style={{ display: "flex", alignItems: "center", gap: 5, color: T.blue, fontWeight: 800, fontSize: 13, letterSpacing: "0.06em", textTransform: "uppercase", background: T.blueLight, padding: "6px 11px", borderRadius: 8 }}>🏠 Home</span>
            </a>
          </div>
          {/* CENTER — desktop search */}
          {isDesktop && <HeaderSearch />}
          {/* RIGHT — links + call */}
          <div style={{ display: "flex", alignItems: "center", gap: isDesktop ? 18 : 8 }}>
            {isDesktop && [["About","/about"],["Contact","/contact"]].map(([l,h]) => (
              <a key={l} href={h} style={{ color: T.textMuted, fontSize: 13, fontWeight: 700, textDecoration: "none", letterSpacing: "0.05em" }}
                onMouseEnter={e => (e.currentTarget.style.color = T.blue)} onMouseLeave={e => (e.currentTarget.style.color = T.textMuted)}>{l}</a>
            ))}
            {/* Language toggle — only shows when spanishToggle feature is on */}
            {features?.spanishToggle && (
              <button
                onClick={() => setLang(lang === "en" ? "es" : "en")}
                disabled={esLoading}
                aria-label={lang === "en" ? "Switch to Spanish" : "Cambiar a Inglés"}
                style={{ background: lang === "es" ? T.blue : "transparent", color: lang === "es" ? "white" : T.textMuted, border: `1px solid ${lang === "es" ? T.blue : T.border}`, borderRadius: 6, padding: "7px 10px", fontSize: 13, fontWeight: 800, cursor: esLoading ? "wait" : "pointer", letterSpacing: "0.06em", display: "flex", alignItems: "center", gap: 4 }}>
                {esLoading ? "…" : lang === "en" ? "ES" : "EN"}
              </button>
            )}
            <a href={`tel:+1${st.mainPhone.replace(/\D/g,"")}`} aria-label={`Call CADC at ${st.mainPhone}`}
              style={{ background: T.maroon, color: "white", padding: isDesktop ? "9px 16px" : "9px 13px", borderRadius: 8, fontSize: 12, fontWeight: 800, textDecoration: "none", whiteSpace: "nowrap" }}>
              📞 {isDesktop ? st.mainPhone : t("Call", lang)}
            </a>
          </div>
        </nav>
        {/* Mobile search row */}
        {!isDesktop && <div style={{ padding: "0 14px 10px" }}><HeaderSearch compact /></div>}
        {/* Breadcrumb strip — single clean row, only when navigating the orbit */}
        {crumbs && crumbs.length > 0 && (
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: isDesktop ? "7px 32px" : "7px 14px", background: T.void, borderTop: `1px solid ${T.border}` }}>
            {onBack && <button onClick={onBack} aria-label="Go back one step" style={{ ...btn, height: 28, padding: "0 10px", fontSize: 12, fontWeight: 700 }}>{`← ${t("Back", lang)}`}</button>}
            <div aria-label="You are here" style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: T.textMuted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", minWidth: 0 }}>
              {crumbs.map((c, i) => (
                <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 6, minWidth: 0 }}>
                  {i > 0 && <span aria-hidden="true" style={{ opacity: 0.5 }}>›</span>}
                  <span style={{ fontWeight: i === crumbs.length - 1 ? 800 : 600, color: i === crumbs.length - 1 ? T.textPrimary : T.textMuted, overflow: "hidden", textOverflow: "ellipsis" }}>{c}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </header>
      <SiteMenuDrawer open={menuOpen} onClose={close} />
      <style>{`@keyframes drawerIn { from { transform: translateX(-100%); } to { transform: translateX(0); } }`}</style>
    </>
  );
}

// Survey band + footer — survey lives here now (not in the header)
export function CADCFooter() {
  const { documents, siteText: rawSiteText } = useCms();
  const st = { ...DEFAULT_SITE_TEXT, ...(rawSiteText ?? {}) };
  const router = useRouter();
  // Hidden staff door — tap the © line 5 times within 3 seconds → /admin
  const taps = useRef<number[]>([]);
  function secretTap() {
    const now = Date.now();
    taps.current = [...taps.current.filter(t => now - t < 3000), now];
    if (taps.current.length >= 5) { taps.current = []; router.push("/admin"); }
  }
  return (
    <>

      <footer role="contentinfo" style={{ background: "#0A1628", color: "white", padding: "40px 24px 28px" }}>
        <div style={{ maxWidth: 960, margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 32 }}>
          <div>
            <img loading="lazy" decoding="async" src="/images/cadc-logo.png" alt="CADC" style={{ height: 48, width: "auto", marginBottom: 12, filter: "brightness(0) invert(1)" }} />
            <p style={{ color: "rgba(255,255,255,0.55)", fontSize: 13, lineHeight: 1.7, margin: "0 0 16px" }}>
              <EditableText id="siteText.footerTagline" section="siteText" label="Footer Tagline" fallback={st.footerTagline} as="span">
                {st.footerTagline.split("\n").map((line, i) => <span key={i}>{line}{i < st.footerTagline.split("\n").length - 1 && <br />}</span>)}
              </EditableText>
            </p>
            <p style={{ color: "rgba(255,255,255,0.4)", fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", margin: "0 0 10px" }}>Get Help</p>
            <a href="/?program=board&area=service-screener" style={{ display: "block", color: "rgba(255,255,255,0.8)", fontSize: 13, textDecoration: "none", marginBottom: 7, fontWeight: 700 }}>🔍 Find My Benefits</a>
            <a href={`tel:+1${st.mainPhone.replace(/\D/g,"")}`} style={{ display: "block", color: "white", fontWeight: 800, fontSize: 15, textDecoration: "none", marginBottom: 7 }}>📞 {st.mainPhone}</a>
            <a href="/contact" style={{ display: "block", color: "rgba(255,255,255,0.65)", fontSize: 13, textDecoration: "none", marginBottom: 7 }}>📍 Find a Location</a>
            <a href="/?program=transit&area=rides" style={{ display: "block", color: "rgba(255,255,255,0.65)", fontSize: 13, textDecoration: "none", marginBottom: 7 }}>🚌 Schedule a Ride</a>
          </div>
          <div>
            <p style={{ color: "rgba(255,255,255,0.4)", fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", margin: "0 0 12px" }}>Programs</p>
            {PROGRAMS.map(p => (
              <a key={p.slug} href={`/?program=${p.slug}`} style={{ display: "block", color: "rgba(255,255,255,0.65)", fontSize: 13, textDecoration: "none", marginBottom: 7 }}>{p.name}</a>
            ))}
          </div>
          <div>
            <p style={{ color: "rgba(255,255,255,0.4)", fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", margin: "0 0 12px" }}>Contact & Location</p>
            <p style={{ color: "rgba(255,255,255,0.65)", fontSize: 13, lineHeight: 1.8, margin: "0 0 10px" }}>{st.headOfficeAddress.split("\n").map((line, i) => <span key={i}>{line}{i < st.headOfficeAddress.split("\n").length - 1 && <br />}</span>)}</p>
            <a href="/contact" style={{ color: "#8C8CFF", fontSize: 13, textDecoration: "none", fontWeight: 600, display: "block", marginBottom: 6 }}>Contact &amp; Locations →</a>
            <a href="/about" style={{ color: "#8C8CFF", fontSize: 13, textDecoration: "none", fontWeight: 600, display: "block", marginBottom: 6 }}>About CADC →</a>
            <a href={st.facebookUrl} target="_blank" rel="noopener noreferrer" style={{ color: "#8C8CFF", fontSize: 13, textDecoration: "none", fontWeight: 600, display: "block", marginBottom: 6 }}>Facebook →</a>
          </div>
          <div>
            <p style={{ color: "rgba(255,255,255,0.4)", fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", margin: "0 0 12px" }}>Transparency &amp; Compliance</p>
            {documents.filter(d => !d.href.includes("federal-disclosures")).map(d => (
              <a key={d.label} href={d.href} target="_blank" rel="noopener noreferrer" style={{ display: "flex", gap: 8, color: "rgba(255,255,255,0.75)", fontSize: 13, textDecoration: "none", marginBottom: 8, fontWeight: 600 }}>📄 <span>{d.label}</span></a>
            ))}
            <a href="/board-meetings" style={{ display: "flex", gap: 8, color: "rgba(255,255,255,0.75)", fontSize: 13, textDecoration: "none", marginBottom: 8, fontWeight: 600 }}>📋 Board Meeting Agendas &amp; Minutes</a>

          </div>
        </div>
        <div style={{ maxWidth: 960, margin: "28px auto 0", borderTop: "1px solid rgba(255,255,255,0.12)", paddingTop: 18, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <p onClick={secretTap} style={{ color: "rgba(255,255,255,0.35)", fontSize: 13, margin: 0, lineHeight: 1.6, userSelect: "none", cursor: "default" }}>
            © {new Date().getFullYear()} Community Action Development Corporation · cadcok.org · An Equal Opportunity Employer and Provider · Title VI Compliant
          </p>
          <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
            <a href="https://www.facebook.com/share/1Ei1cCmz46/?mibextid=wwXIfr" target="_blank" rel="noopener noreferrer"
              aria-label="CADC on Facebook"
              style={{ color: "rgba(255,255,255,0.5)", fontSize: 13, fontWeight: 700, textDecoration: "none", display: "flex", alignItems: "center", gap: 6, transition: "color 0.15s ease" }}
              onMouseEnter={e => (e.currentTarget.style.color = "white")}
              onMouseLeave={e => (e.currentTarget.style.color = "rgba(255,255,255,0.5)")}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
              Facebook
            </a>

          </div>
        </div>
      </footer>
    </>
  );
}

// Back-to-top — scrolls the window and the nearest scrollable panel
export function BackToTop({ label = "↑ Back to top of page" }: { label?: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  function go() {
    let el: HTMLElement | null = ref.current?.parentElement ?? null;
    while (el) {
      const oy = getComputedStyle(el).overflowY;
      if ((oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight) { el.scrollTo({ top: 0, behavior: "smooth" }); }
      el = el.parentElement;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  return (
    <button ref={ref} onClick={go}
      style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, width: "100%", marginTop: 16, background: "white", border: `1px solid ${T.border}`, borderRadius: 10, padding: "12px 20px", color: T.blue, fontWeight: 700, fontSize: 12, cursor: "pointer", letterSpacing: "0.06em", textTransform: "uppercase" }}>
      {label}
    </button>
  );
}

function MobileLayout({ stage, activeCounty, activeCountyName, activeProgram, activeSubArea, availablePrograms, glowNode, popNode, beamNode, orbitTx, assembled, tapLogo, tapCounty, tapProgram, tapSubArea, goBack, isDesktop }: LayoutProps) {
  return (
    <div style={{ background: T.ghost, minHeight: "100svh", fontFamily: "'Space Grotesk', 'Inter', sans-serif" }}>

      <CADCHeader
        crumbs={
          stage === "entry" ? undefined
          : stage === "map" ? ["Select County"]
          : [activeCountyName ? `${activeCountyName} County` : "All Counties",
             ...(activeProgram ? [activeProgram.shortName] : []),
             ...(activeSubArea ? [activeSubArea.shortLabel] : [])]
        }
        onBack={stage !== "entry" ? goBack : undefined}
      />
      {/* Ride the River quick line */}
      <div style={{ background: T.blueLight, padding: "7px 20px", textAlign: "center" }}>
        <a href="tel:+15803352691" style={{ color: T.blue, fontWeight: 700, fontSize: 15, textDecoration: "none" }}>🚌 Ride the River: (580) 335-2691</a>
      </div>

      {/* ENTRY — Large tappable logo, centered */}
      {stage === "entry" && (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "60px 20px 40px", minHeight: "70svh" }}>
          <button
            onClick={tapLogo}
            style={{ background: "none", border: "none", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 24 }}
          >
            <div style={{
              width: 220, height: 220, borderRadius: "50%", background: "white",
              border: `4px solid ${T.blue}`,
              boxShadow: `0 0 0 10px rgba(1,1,255,0.06), 0 8px 40px rgba(1,1,255,0.15)`,
              display: "flex", alignItems: "center", justifyContent: "center",
              padding: 20,
            }}>
              <img loading="lazy" decoding="async" src="/images/cadc-logo.png" alt="CADC" style={{ width: "100%", height: "auto", display: "block" }} />
            </div>
            <span style={{ color: T.blue, fontSize: 13, fontWeight: 800, letterSpacing: "0.2em", textTransform: "uppercase" }}>Tap to Explore Your County</span>
          </button>

          <div style={{ marginTop: 24, width: "100%", maxWidth: 420, textAlign: "center" }}>
            <MissionBanner />
          </div>

          {/* Program tiles — each one is a link */}
          <div style={{ marginTop: 28, width: "100%", maxWidth: 420, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {PROGRAMS.filter(p => p.slug !== "board").map(p => (
              <a key={p.slug} href={`/?program=${p.slug}`} style={{ background: "white", border: `1.5px solid ${T.border}`, borderRadius: 14, padding: "14px 10px", textAlign: "center", textDecoration: "none", boxShadow: "0 2px 8px rgba(1,1,255,0.06)" }}>
                {PROGRAM_ICONS[p.slug]
                  ? <img loading="lazy" decoding="async" src={PROGRAM_ICONS[p.slug]} alt="" aria-hidden="true" style={{ width: 52, height: 52, objectFit: "contain", display: "block", margin: "0 auto 6px" }} />
                  : <span style={{ fontSize: 30, display: "block", marginBottom: 6 }}>{p.icon}</span>}
                <span style={{ color: T.blue, fontWeight: 800, fontSize: 15, display: "block", lineHeight: 1.25 }}>{p.shortName}</span>
              </a>
            ))}
          </div>

          {/* CADC Now */}
          <div style={{ marginTop: 24, width: "100%", maxWidth: 420 }}>
            <CADCNow />
          </div>

          {/* Job postings */}
          <a href="/join-our-team" style={{ marginTop: 16, width: "100%", maxWidth: 420, boxSizing: "border-box", display: "flex", gap: 14, alignItems: "center", background: "white", border: `1.5px solid ${T.border}`, borderRadius: 14, padding: 18, textDecoration: "none", boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}>
            <span style={{ fontSize: 30 }}>💼</span>
            <span>
              <span style={{ display: "block", fontWeight: 800, fontSize: 17, color: "#111827" }}>Work With CADC</span>
              <span style={{ display: "block", fontSize: 15, color: "#374151", marginTop: 2 }}>See job openings and apply →</span>
            </span>
          </a>

          {/* Universal screener CTA */}
          <div style={{ marginTop: 16, width: "100%", maxWidth: 420 }}>
            <div style={{ background: "white", border: `1.5px solid ${T.border}`, borderRadius: 14, padding: 18, boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}>
              <p style={{ fontWeight: 800, fontSize: 14, color: "#111827", margin: "0 0 4px" }}>🔍 Not sure where to start?</p>
              <p style={{ fontSize: 12, color: "#374151", margin: "0 0 14px", lineHeight: 1.5 }}>Answer 6 quick questions and we'll show you which CADC programs you may qualify for.</p>
              <a
                href="/?program=board&area=service-screener"
                style={{ display: "block", width: "100%", background: T.maroon, color: "white", border: "none", borderRadius: 9, padding: "12px 16px", fontWeight: 800, fontSize: 14, cursor: "pointer", fontFamily: "inherit", textDecoration: "none", textAlign: "center" as const, boxSizing: "border-box" as const }}>
                Find My Benefits →
              </a>
            </div>
          </div>
        </div>
      )}

      {/* MAP — Geographic county selector */}
      {stage === "map" && (
        <div style={{ padding: "20px 20px 40px" }}>
          <div style={{ textAlign: "center", marginBottom: 20 }}>
            <p style={{ color: T.maroon, fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.14em", margin: "0 0 6px" }}>Select Your County</p>
            <h2 style={{ color: T.blue, fontWeight: 800, fontSize: 22, margin: 0, fontFamily: "'Space Grotesk', sans-serif" }}>Where do you need help?</h2>
          </div>
          <div style={{ background: "white", borderRadius: 16, border: `1px solid ${T.border}`, overflow: "hidden", padding: 8 }}>
            <OklahomaCountyMap selectedCounty={null} onSelectCounty={tapCounty} dark={false} />
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 16, justifyContent: "center" }}>
            {SW_OK_COUNTIES.map(c => (
              <button key={c.id} onClick={() => tapCounty(c.id)} style={{
                background: "white", border: `1.5px solid ${T.blue}`, color: T.blue,
                padding: "10px 18px", borderRadius: 20, fontSize: 15, fontWeight: 700, cursor: "pointer",
              }}>{c.name}</button>
            ))}
          </div>
          <p style={{ textAlign: "center", color: T.textMuted, fontSize: 13, marginTop: 12 }}>9 base counties · Helping People. Changing Lives.</p>
        </div>
      )}

      {/* COUNTY — Orbit + program list */}
      {(stage === "county" || stage === "program" || stage === "content") && (
        <>
          <div style={{ padding: "12px 20px 0", textAlign: "center" }}>
            {activeCountyName && (
              <p style={{ color: T.maroon, fontSize: 13, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.14em", margin: "0 0 2px" }}>
                {activeCountyName} County — {availablePrograms.length} programs available
              </p>
            )}
            <p style={{ color: T.textMuted, fontSize: 13, margin: 0 }}>Tap a program node to explore</p>
          </div>
          <div style={{ padding: "12px 0 0" }}>
            <SpringOrbit
              stage={stage} activeProgram={activeProgram}
              availablePrograms={availablePrograms}
              glowNode={glowNode} popNode={popNode} beamNode={beamNode} orbitTx={orbitTx}
              assembled={assembled}
              tapProgram={tapProgram} tapSubArea={tapSubArea}
              isMobile={true}
            />
          </div>
        </>
      )}

      {/* Content below orbit — program landing */}
      {stage === "program" && activeProgram && !activeSubArea && (
        <div style={{ padding: "0 20px 80px", animation: "mobileContentIn 0.4s cubic-bezier(0.22,1,0.36,1) forwards" }}>
          <ProgramHeroBanner slug={activeProgram.slug} dark={false} />
          <div style={{ background: "white", borderRadius: 16, overflow: "hidden", border: `1px solid ${T.border}` }}>
            <div style={{ background: T.blue, padding: "14px 20px" }}>
              <p style={{ color: "rgba(255,255,255,0.65)", fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", margin: "0 0 4px" }}><ProgramTagline slug={activeProgram.slug} /></p>
              <h2 style={{ color: "white", fontWeight: 800, fontSize: 17, margin: 0, fontFamily: "'Space Grotesk', sans-serif", display:"flex", alignItems:"center", gap: 10 }}>
                {PROGRAM_ICONS[activeProgram.slug]
                  ? <img loading="lazy" decoding="async" src={PROGRAM_ICONS[activeProgram.slug]} alt="" aria-hidden="true" style={{width:36,height:36,objectFit:"contain",flexShrink:0}} />
                  : <span>{activeProgram.icon}</span>}
                {activeProgram.name}
              </h2>
            </div>
            <div style={{ padding: "16px 20px 0" }}>
              <ProgramCTABar slug={activeProgram.slug} onSelectArea={(areaId) => {
                const area = activeProgram.subAreas.find(a => a.id === areaId);
                if (area) tapSubArea(area);
              }} />
            </div>
            <div style={{ padding: "0 20px 20px" }} className="cadc-light-content">
              {activeProgram.subAreas[0]?.content}
            </div>
          </div>
          <BackToTop />
        </div>
      )}

      {/* Content below orbit — sub-area detail */}
      {stage === "content" && activeSubArea && (
        <div style={{ padding: "0 20px 80px", animation: "mobileContentIn 0.4s cubic-bezier(0.22,1,0.36,1) forwards" }}>
          <div style={{ background: "white", borderRadius: 16, overflow: "hidden", border: `1px solid ${T.border}` }}>
            <div style={{ background: T.blue, padding: "14px 20px" }}>
              <h3 style={{ color: "white", fontWeight: 800, fontSize: 16, margin: 0 }}>
                {activeSubArea.icon} {activeSubArea.label}
              </h3>
            </div>
            <div style={{ padding: 20 }} className="cadc-light-content">
              {activeProgram && <SubAreaPhotoCarousel key={SUB_AREA_PHOTO_OVERRIDE[activeSubArea.id] ?? activeProgram.slug} programSlug={SUB_AREA_PHOTO_OVERRIDE[activeSubArea.id] ?? activeProgram.slug} />}
              {activeSubArea.content}
            </div>
          </div>
          <BackToTop />
        </div>
      )}

      {/* County landing — show available programs summary */}
      {stage === "county" && !activeProgram && (
        <div style={{ padding: "16px 20px 80px" }}>
          {activeCountyName?.toLowerCase().includes("canadian") && (
            <a href="tel:+15803355588" style={{ display: "block", background: "#FFF8F0", border: "2px solid #D97706", borderRadius: 12, padding: "14px 16px", marginBottom: 14, textDecoration: "none", color: "#92400E" }}>
              <span style={{ display: "block", fontWeight: 800, fontSize: 16 }}>⚡ El Reno Emergency Utility Assistance</span>
              <span style={{ display: "block", fontSize: 15, marginTop: 4, color: "#374151" }}>Available to El Reno residents only. Tap to call 580-335-5588.</span>
            </a>
          )}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {availablePrograms.map(p => (
              <button key={p.slug} onClick={() => tapProgram(p)}
                aria-label={`Explore ${p.name}`}
                style={{ background: "white", border: `1px solid ${T.border}`, borderRadius: 12, padding: 16, textAlign: "left", cursor: "pointer" }}>
                {PROGRAM_ICONS[p.slug]
                  ? <img loading="lazy" decoding="async" src={PROGRAM_ICONS[p.slug]} alt={p.shortName}
                      style={{ width: 44, height: 44, objectFit: "contain", display: "block", marginBottom: 6 }} />
                  : <span style={{ fontSize: 24, display: "block", marginBottom: 6 }}>{p.icon}</span>}
                <span style={{ color: T.blue, fontWeight: 800, fontSize: 16, display: "block" }}>{p.shortName}</span>
                <ProgramTagline slug={p.slug} style={{ color: T.textMuted, fontSize: 13 }} />
              </button>
            ))}
          </div>
        </div>
      )}

      <CADCFooter />
      <MobileStyles />
    </div>
  );
}

function MobileOrbit({ stage, activeProgram, availablePrograms, glowNode, popNode, beamNode, orbitTx, assembled, tapProgram, tapSubArea }: {
  stage: Stage; activeProgram: ProgramData | null; availablePrograms: ProgramData[]; glowNode: string | null;
  popNode: string | null; beamNode: string | null; orbitTx: TransitionState;
  assembled: boolean; tapProgram: (p: ProgramData) => void; tapSubArea: (a: SubArea) => void;
}) {
  const subAreas = activeProgram?.subAreas ?? [];
  const { features: _gateFeats3 } = useCms();
  const _subAreaGates3: Record<string, string> = {
    "hs-pre-enroll":      "formHeadStartPreEnroll",
    "weath-interest":     "formWeatherizationInterest",
    "vita-appointment":   "formVitaAppointment",
    "volunteer-form":     "formVolunteerInterest",
    "community-survey":   "formCommunityNeeds",
    "service-screener":   "formServiceScreener",
    "board-docs":         "boardPortal",
    "volunteer-log":      "volunteerLog",
    "volunteer-hub":      "volunteerLog",
  };
  const _filteredSubs3 = subAreas.filter((a: SubArea) => {
    const gate = _subAreaGates3[a.id]; if (!gate) return true;
    return !!(_gateFeats3 as Record<string,boolean>)?.[gate];
  });
  const items = (stage === "program" || stage === "content") ? _filteredSubs3 : availablePrograms;
  const RADIUS = 38;

  return (
    <div style={{ position: "relative", margin: "0 auto", width: "min(92vw, 400px)", aspectRatio: "1/1" }}>
      {/* Ring */}
      <div style={{
        position: "absolute", inset: "10%", borderRadius: "50%",
        border: `1.5px dashed rgba(1,1,255,0.2)`,
        boxShadow: "0 0 24px rgba(1,1,255,0.06)",
      }} />

      {/* SVG connectors */}
      <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible" }} viewBox="0 0 100 100" aria-hidden="true">
        {items.map((item, i) => {
          const { x, y } = orbitPos(i, items.length, RADIUS);
          return (
            <line key={i} x1={50} y1={50} x2={x} y2={y}
              stroke="rgba(1,1,255,0.12)" strokeWidth={0.7} strokeDasharray="2 3"
            />
          );
        })}
      </svg>

      {/* Center hub */}
      <div style={{
        position: "absolute", left: "50%", top: "50%",
        transform: "translate(-50%,-50%)",
        width: "clamp(60px,18vw,80px)", aspectRatio: "1/1",
        borderRadius: "50%", background: "white",
        border: `2.5px solid ${T.blue}`,
        boxShadow: `0 0 0 5px rgba(1,1,255,0.08), 0 4px 20px rgba(1,1,255,0.18)`,
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 1,
      }}>
        {(stage === "program" || stage === "content") && activeProgram && PROGRAM_ICONS[activeProgram.slug]
          ? <img loading="lazy" decoding="async" src={PROGRAM_ICONS[activeProgram.slug]} alt={activeProgram.shortName}
              style={{ width: "90%", height: "90%", objectFit: "contain", display: "block" }} />
          : (stage === "program" || stage === "content")
              ? <span style={{ fontSize: "clamp(1rem,5vw,1.4rem)" }}>{activeProgram?.icon}</span>
              : <img loading="lazy" decoding="async" src="/images/cadc-logo.png" alt="CADC" style={{ width: "88%", height: "auto", objectFit: "contain", display: "block" }} />}
        {!(stage === "program" || stage === "content") && (
          <span style={{ color: T.blue, fontSize: "clamp(0.35rem,1.8vw,0.5rem)", fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", textAlign: "center", lineHeight: 1.2, padding: "0 4px" }}>CADC</span>
        )}
      </div>

      {/* Nodes */}
      {items.map((item, i) => {
        const { x, y } = orbitPos(i, items.length, RADIUS);
        const prog = item as ProgramData;
        const sub = item as SubArea;
        const isSubLevel = stage === "program" || stage === "content";
        const id = isSubLevel ? sub.id : prog.slug;
        const label = isSubLevel ? sub.shortLabel : prog.shortName;
        const icon = isSubLevel ? sub.icon : prog.icon;
        const isGlowing = id === glowNode;
        const isPopped = id === popNode;
        const initDelay = assembled ? 0 : i * 60;
        const bloomDelay = orbitTx === "in" ? i * 40 : 0;

        const exitX = orbitTx === "out" ? (x - 50) * 0.35 : 0;
        const exitY = orbitTx === "out" ? (y - 50) * 0.35 : 0;
        const txOpacity = orbitTx === "out" ? 0 : 1;
        const txScale = orbitTx === "in" ? 1 : orbitTx === "out" ? 0.5 : 1;

        return (
          <button
            key={id}
            onClick={() => isSubLevel ? tapSubArea(sub) : tapProgram(prog)}
            aria-label={label}
            style={{
              position: "absolute",
              left: `${x}%`, top: `${y}%`,
              width: "clamp(48px,13vw,64px)",
              transform: `translate(calc(-50% + ${exitX}px), calc(-50% + ${exitY}px)) scale(${isPopped ? 1.25 : txScale})`,
              display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
              background: "none", border: "none", cursor: "pointer", padding: 0,
              opacity: !assembled ? 0 : txOpacity,
              transition: orbitTx === "idle"
                ? `opacity 0.45s ease ${initDelay}ms, transform 0.22s cubic-bezier(0.34,1.56,0.64,1)`
                : `opacity 0.3s ease ${bloomDelay}ms, transform 0.36s cubic-bezier(0.34,1.56,0.64,1) ${bloomDelay}ms`,
              zIndex: isPopped ? 10 : 1,
            }}
          >
            {isGlowing && (
              <div style={{
                position: "absolute", inset: -8, borderRadius: "50%",
                background: "radial-gradient(circle, rgba(1,1,255,0.4) 0%, transparent 70%)",
                animation: "mobilePing 0.6s ease-out forwards", pointerEvents: "none",
              }} />
            )}
            {isPopped && (
              <div style={{
                position: "absolute", inset: -5, borderRadius: "50%",
                border: `2px solid ${T.blue}`,
                animation: "mobilePing 0.5s ease-out forwards", pointerEvents: "none",
              }} />
            )}
            <div style={{
              width: "clamp(44px,12vw,58px)", height: "clamp(44px,12vw,58px)",
              borderRadius: "50%",
              background: isPopped ? "#E4E4FF" : "white",
              border: `${isPopped ? 3 : 2}px solid ${T.blue}`,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "clamp(0.85rem,4vw,1.1rem)",
              overflow: "hidden",
              flexShrink: 0,
              boxShadow: isPopped
                ? `0 0 18px rgba(1,1,255,0.4), 0 4px 14px rgba(1,1,255,0.2)`
                : "0 2px 10px rgba(1,1,255,0.14)",
              transition: "box-shadow 0.2s ease, background 0.15s ease",
            }}>
              {!isSubLevel && PROGRAM_ICONS[prog.slug]
                ? <img loading="lazy" decoding="async" src={PROGRAM_ICONS[prog.slug]} alt={prog.shortName}
                    style={{ width: "90%", height: "90%", objectFit: "contain", display: "block" }} />
                : icon}
            </div>
            <span style={{
              color: isPopped ? T.blue : T.blue,
              fontSize: "clamp(0.36rem,1.6vw,0.48rem)",
              fontWeight: isPopped ? 800 : 700,
              textTransform: "uppercase", letterSpacing: "0.05em",
              textAlign: "center", lineHeight: 1.2,
              width: "clamp(48px,13vw,64px)", overflowWrap: "break-word",
            }}>
              {label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

function DesktopStyles() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;600;700;800&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;700&display=swap');

      @keyframes surveyPulse {
        0%, 100% { box-shadow: 0 0 0 0 rgba(204,0,0,0.4); }
        50%       { box-shadow: 0 0 0 6px rgba(204,0,0,0); }
      }

      /* ── Logo entry — spring-inspired float with glow bloom ── */
      @keyframes logoFloat {
        0%   { transform: translateY(0px) scale(1); filter: drop-shadow(0 0 12px rgba(1,1,255,0.3)); }
        50%  { transform: translateY(-14px) scale(1.02); filter: drop-shadow(0 0 28px rgba(1,1,255,0.55)); }
        100% { transform: translateY(0px) scale(1); filter: drop-shadow(0 0 12px rgba(1,1,255,0.3)); }
      }

      /* ── Logo first-appear assembly ── */
      @keyframes logoAssemble {
        0%   { transform: scale(0.4) rotate(-12deg); opacity: 0; filter: blur(12px); }
        60%  { transform: scale(1.08) rotate(2deg); opacity: 1; filter: blur(0); }
        80%  { transform: scale(0.96) rotate(-1deg); }
        100% { transform: scale(1) rotate(0deg); opacity: 1; filter: blur(0); }
      }

      /* ── Content panel reveal — cinematic wipe ── */
      @keyframes clipReveal {
        0%   { clip-path: inset(0 100% 0 0); opacity: 0; transform: translateX(20px); }
        15%  { opacity: 0.8; }
        100% { clip-path: inset(0 0% 0 0); opacity: 1; transform: translateX(0); }
      }

      /* ── Content panel slide in with overshoot ── */
      @keyframes fadeSlideIn {
        0%   { opacity: 0; transform: translateX(32px) scale(0.97); }
        65%  { transform: translateX(-4px) scale(1.005); }
        100% { opacity: 1; transform: translateX(0) scale(1); }
      }

      /* ── Stage transition — portal swirl ── */
      @keyframes stagePortal {
        0%   { transform: scale(0) rotate(-180deg); opacity: 0; filter: blur(16px); }
        50%  { filter: blur(4px); }
        75%  { transform: scale(1.05) rotate(4deg); opacity: 1; filter: blur(0); }
        100% { transform: scale(1) rotate(0deg); opacity: 1; filter: blur(0); }
      }

      /* ── Hub pulse — living heartbeat ── */
      @keyframes hubPulse {
        0%   { transform: translate(-50%,-50%) scale(1); box-shadow: 0 0 0 0 rgba(1,1,255,0.4); }
        50%  { transform: translate(-50%,-50%) scale(1.06); box-shadow: 0 0 0 20px rgba(1,1,255,0); }
        100% { transform: translate(-50%,-50%) scale(1); box-shadow: 0 0 0 0 rgba(1,1,255,0); }
      }

      /* ── Hub icon morph on stage change ── */
      @keyframes hubSpin {
        0%   { transform: scale(1) rotate(0deg); opacity: 1; }
        30%  { transform: scale(0.3) rotate(135deg); opacity: 0; filter: blur(4px); }
        70%  { transform: scale(0.3) rotate(-135deg); opacity: 0; filter: blur(4px); }
        100% { transform: scale(1) rotate(0deg); opacity: 1; filter: blur(0); }
      }

      /* ── Map county tap — shockwave ── */
      @keyframes countyShock {
        0%   { transform: scale(1); opacity: 1; }
        40%  { transform: scale(1.15); opacity: 0.8; }
        100% { transform: scale(1); opacity: 1; }
      }

      /* ── Mobile content enter ── */
      @keyframes mobileContentIn {
        0%   { opacity: 0; transform: translateY(40px) scale(0.95); }
        60%  { transform: translateY(-6px) scale(1.01); }
        80%  { transform: translateY(3px) scale(0.998); }
        100% { opacity: 1; transform: translateY(0) scale(1); }
      }

      /* ── ADA / WCAG 2.1 AAA Focus Styles ── */
      *:focus-visible {
        outline: 3px solid #0101FF !important;
        outline-offset: 3px !important;
        border-radius: 4px;
      }
      button:focus-visible, a:focus-visible {
        outline: 3px solid #0101FF !important;
        outline-offset: 3px !important;
      }
      /* High contrast mode support */
      @media (forced-colors: active) {
        .node-disc { border: 2px solid ButtonText !important; }
        button { border: 1px solid ButtonText; }
      }
      /* Reduced motion — disable all animations */
      @media (prefers-reduced-motion: reduce) {
        *, *::before, *::after {
          animation-duration: 0.01ms !important;
          animation-iteration-count: 1 !important;
          transition-duration: 0.01ms !important;
        }
      }

      /* ── Node hover glow ── */
      .node-disc {
        transition: box-shadow 0.2s ease, border-color 0.2s ease, background 0.15s ease;
      }
      button:hover .node-disc {
        filter: brightness(1.15);
      }

      /* ── Dark content styles ── */
      .cadc-dark-content p { color: rgba(255,255,255,0.7); font-size: 14px; line-height: 1.7; margin: 0 0 14px; }
      .cadc-dark-content strong { color: white; }
      .cadc-dark-content .cadc-card { background: rgba(1,1,255,0.12); border: 1px solid rgba(1,1,255,0.25); border-radius: 12px; padding: 16px; margin: 14px 0; }
      .cadc-dark-content .cadc-card-sm { background: rgba(1,1,255,0.1); border: 1px solid rgba(1,1,255,0.2); border-radius: 10px; padding: 14px; margin: 8px 0; }
      .cadc-dark-content .cadc-card-title { color: rgba(1,1,255,0.9); font-weight: 700; font-size: 12px; margin: 0 0 6px; text-transform: uppercase; letter-spacing: 0.06em; }
      .cadc-dark-content .cadc-label { color: rgba(204,0,0,0.9); font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; margin: 0 0 8px; }
      .cadc-dark-content .cadc-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 6px; }
      .cadc-dark-content .cadc-list li { color: rgba(255,255,255,0.65); font-size: 13px; padding-left: 14px; position: relative; }
      .cadc-dark-content .cadc-list li::before { content: "·"; position: absolute; left: 0; color: ${T.blue}; font-weight: 700; }
      .cadc-dark-content .cadc-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin: 12px 0; }
      .cadc-dark-content .cadc-chip { background: rgba(1,1,255,0.15); border: 1px solid rgba(1,1,255,0.25); border-radius: 6px; padding: 6px 10px; font-size: 12px; color: rgba(255,255,255,0.7); font-weight: 600; }
      .cadc-dark-content .cadc-stack { display: flex; flex-direction: column; gap: 8px; }
      .cadc-dark-content .cadc-btn { display: inline-flex; align-items: center; justify-content: center; background: ${T.maroon}; color: white; padding: 12px 20px; border-radius: 8px; font-size: 13px; font-weight: 700; text-decoration: none; margin-top: 8px; transition: transform 0.15s ease, box-shadow 0.15s ease; }
      .cadc-dark-content .cadc-btn:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(204,0,0,0.4); }
      .cadc-dark-content .cadc-link { color: ${T.blue}; font-weight: 700; font-size: 14px; text-decoration: none; }
      .cadc-dark-content .cadc-note { color: rgba(255,255,255,0.75); font-size: 14px; font-style: italic; margin: 8px 0 0; }
      .cadc-dark-content .cadc-fare-table { border: 1px solid rgba(1,1,255,0.25); border-radius: 10px; overflow: hidden; margin: 14px 0; }
      .cadc-dark-content .cadc-fare-header { display: grid; grid-template-columns: 2fr 1fr 1fr; background: rgba(1,1,255,0.25); padding: 8px 14px; }
      .cadc-dark-content .cadc-fare-header span { color: rgba(255,255,255,0.9); font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; }
      .cadc-dark-content .cadc-fare-row { display: grid; grid-template-columns: 2fr 1fr 1fr; padding: 8px 14px; border-top: 1px solid rgba(1,1,255,0.1); }
      .cadc-dark-content .cadc-fare-row span { color: rgba(255,255,255,0.65); font-size: 12px; font-family: 'JetBrains Mono', monospace; }
      .cadc-dark-content .cadc-content { display: flex; flex-direction: column; }

      /* ── Light content styles (desktop) ── */
      .cadc-light-content p { color: #1F2937; font-size: 17px; line-height: 1.75; margin: 0 0 14px; }
      .cadc-light-content strong { color: #111827; }
      .cadc-light-content h3 { color: #111827; font-size: 17px; font-weight: 700; margin: 0 0 10px; }
      .cadc-light-content .cadc-card { background: #E4E4FF; border-radius: 12px; padding: 16px 18px; margin: 14px 0; }
      .cadc-light-content .cadc-card-sm { background: #f5f5ff; border: 1px solid #dcdcf5; border-radius: 10px; padding: 14px 16px; margin: 6px 0; }
      .cadc-light-content .cadc-card-title { color: #0101FF; font-weight: 800; font-size: 14px; margin: 0 0 6px; text-transform: uppercase; letter-spacing: 0.05em; }
      .cadc-light-content .cadc-label { color: #cc0000; font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.12em; margin: 0 0 10px; display: block; }
      .cadc-light-content .cadc-list { list-style: none; padding: 0; margin: 8px 0 0; display: flex; flex-direction: column; gap: 8px; }
      .cadc-light-content .cadc-list li { color: #374151; font-size: 14px; padding-left: 16px; position: relative; line-height: 1.5; }
      .cadc-light-content .cadc-list li::before { content: "·"; position: absolute; left: 0; color: #0101FF; font-weight: 900; font-size: 18px; line-height: 1; top: 1px; }
      .cadc-light-content .cadc-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin: 12px 0; }
      .cadc-light-content .cadc-chip { background: #E4E4FF; border-radius: 8px; padding: 8px 12px; font-size: 12px; color: #0101FF; font-weight: 600; text-align: center; line-height: 1.3; }
      .cadc-light-content .cadc-stack { display: flex; flex-direction: column; gap: 8px; }
      .cadc-light-content .cadc-btn { display: inline-flex; align-items: center; justify-content: center; background: #cc0000; color: white; padding: 13px 22px; border-radius: 8px; font-size: 13px; font-weight: 700; text-decoration: none; margin-top: 12px; letter-spacing: 0.04em; transition: transform 0.15s ease, box-shadow 0.15s ease; border: none; cursor: pointer; font-family: inherit; }
      .cadc-light-content .cadc-btn:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(204,0,0,0.3); }
      .cadc-light-content .cadc-btn:disabled { opacity: 0.6; cursor: not-allowed; transform: none; }
      .cadc-light-content .cadc-link { color: #0101FF; font-weight: 700; font-size: 14px; text-decoration: none; }
      .cadc-light-content .cadc-note { color: #4B5563; font-size: 14px; font-style: italic; margin: 8px 0 0; }
      .cadc-light-content .cadc-fare-table { border: 1px solid #e5e7eb; border-radius: 10px; overflow: hidden; margin: 14px 0; }
      .cadc-light-content .cadc-fare-header { display: grid; grid-template-columns: 2fr 1fr 1fr; background: #0101FF; padding: 10px 14px; }
      .cadc-light-content .cadc-fare-header span { color: white; font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; }
      .cadc-light-content .cadc-fare-row { display: grid; grid-template-columns: 2fr 1fr 1fr; padding: 9px 14px; border-top: 1px solid #e5e7eb; }
      .cadc-light-content .cadc-fare-row span { color: #374151; font-size: 13px; }
      .cadc-light-content .cadc-content { display: flex; flex-direction: column; gap: 4px; }
      .cadc-input { width: 100%; font-size: 14px; padding: 10px 14px; border: 1.5px solid #E5E7EB; border-radius: 8px; box-sizing: border-box; font-family: inherit; color: #111827; background: #FAFAFA; outline: none; transition: all 0.15s ease; }
      .cadc-input:focus { border-color: #0101FF; background: white; box-shadow: 0 0 0 3px rgba(1,1,255,0.08); }
      select.cadc-input { appearance: auto; cursor: pointer; }
      textarea.cadc-input { resize: vertical; }
      /* ── Form layout helpers ── */
      .form-card { background: white; border: 1px solid #E5E7EB; border-radius: 14px; padding: 20px; box-shadow: 0 1px 6px rgba(0,0,0,0.06); }
      .form-field { display: flex; flex-direction: column; gap: 5px; margin-bottom: 14px; }
      .form-field:last-of-type { margin-bottom: 0; }
      .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 14px; }
      .form-label { font-size: 12px; font-weight: 700; color: #374151; letter-spacing: 0.01em; }
      .form-required { color: #CC0000; margin-left: 2px; }
      .form-submit { width: 100%; background: #CC0000; color: white; border: none; border-radius: 10px; padding: 14px 20px; font-size: 15px; font-weight: 800; cursor: pointer; font-family: inherit; margin-top: 18px; transition: background 0.15s ease, transform 0.1s ease; letter-spacing: 0.02em; }
      .form-submit:hover { background: #AA0000; transform: translateY(-1px); }
      .form-submit:disabled { opacity: 0.55; cursor: not-allowed; transform: none; }
      .form-note { font-size: 14px; color: #4B5563; text-align: center; margin-top: 10px; line-height: 1.5; }
      .form-success { background: #F0FFF4; border: 1.5px solid #059669; border-radius: 12px; padding: 24px; text-align: center; }
      .form-success-icon { font-size: 36px; margin-bottom: 10px; }
      .form-success-title { font-weight: 800; color: #059669; font-size: 16px; margin-bottom: 6px; }
      .form-success-msg { font-size: 13px; color: #374151; line-height: 1.6; }
      .form-error { font-size: 12px; color: #CC0000; font-weight: 700; margin-bottom: 12px; padding: 10px 14px; background: #FFF0F0; border-radius: 8px; border: 1px solid #FCA5A5; }
      .form-priority-btns { display: flex; gap: 8px; flex-wrap: wrap; }
      .form-priority-btn { flex: 1; padding: 9px 8px; border-radius: 8px; border: 1.5px solid #E5E7EB; background: white; font-weight: 700; font-size: 12px; cursor: pointer; color: #374151; transition: all 0.15s ease; text-align: center; min-width: 80px; font-family: inherit; }
      .form-priority-btn.active { border-color: #0101FF; background: #E4E4FF; color: #0101FF; }
      .form-star-btns { display: flex; gap: 6px; }
      .form-star-btn { flex: 1; padding: 8px 4px; border-radius: 8px; border: 1.5px solid #E5E7EB; background: white; font-weight: 800; font-size: 13px; cursor: pointer; color: #374151; transition: all 0.15s ease; text-align: center; font-family: inherit; }
      .form-star-btn.active { border-color: #0101FF; background: #E4E4FF; color: #0101FF; }
    `}</style>
  );
}

function MobileStyles() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;600;700;800&family=Inter:wght@400;500;600&display=swap');

      @keyframes mobileContentIn {
        0%   { opacity: 0; transform: translateY(40px) scale(0.95); }
        60%  { transform: translateY(-6px) scale(1.01); }
        80%  { transform: translateY(3px) scale(0.998); }
        100% { opacity: 1; transform: translateY(0) scale(1); }
      }
      @keyframes logoAssemble {
        0%   { transform: scale(0.4) rotate(-12deg); opacity: 0; filter: blur(12px); }
        60%  { transform: scale(1.08) rotate(2deg); opacity: 1; filter: blur(0); }
        80%  { transform: scale(0.96) rotate(-1deg); }
        100% { transform: scale(1) rotate(0deg); opacity: 1; }
      }
      @keyframes logoFloat {
        0%,100% { transform: translateY(0px) scale(1); filter: drop-shadow(0 0 8px rgba(1,1,255,0.25)); }
        50%     { transform: translateY(-12px) scale(1.02); filter: drop-shadow(0 0 20px rgba(1,1,255,0.5)); }
      }
      @keyframes fadeSlideIn {
        0%   { opacity: 0; transform: translateY(20px); }
        65%  { transform: translateY(-3px); }
        100% { opacity: 1; transform: translateY(0); }
      }
      @keyframes countyShock {
        0%   { transform: scale(1); }
        40%  { transform: scale(1.12); }
        100% { transform: scale(1); }
      }

      *:focus-visible {
        outline: 3px solid #0101FF !important;
        outline-offset: 3px !important;
        border-radius: 4px;
      }
      @media (prefers-reduced-motion: reduce) {
        *, *::before, *::after {
          animation-duration: 0.01ms !important;
          animation-iteration-count: 1 !important;
          transition-duration: 0.01ms !important;
        }
      }
      @media (forced-colors: active) {
        .node-disc { border: 2px solid ButtonText !important; }
      }

      .node-disc { transition: box-shadow 0.2s ease, border-color 0.2s ease; }

      .cadc-light-content p { color: #1F2937; font-size: 16px; line-height: 1.7; margin: 0 0 12px; }
      .cadc-light-content strong { color: #111827; }
      .cadc-light-content .cadc-card { background: #E4E4FF; border-radius: 10px; padding: 14px; margin: 12px 0; }
      .cadc-light-content .cadc-card-sm { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 10px; padding: 12px; margin: 6px 0; }
      .cadc-light-content .cadc-card-title { color: ${T.blue}; font-weight: 800; font-size: 14px; margin: 0 0 5px; text-transform: uppercase; letter-spacing: 0.05em; }
      .cadc-light-content .cadc-label { color: ${T.maroon}; font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; margin: 0 0 8px; }
      .cadc-light-content .cadc-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 6px; }
      .cadc-light-content .cadc-list li { color: #374151; font-size: 13px; padding-left: 14px; position: relative; }
      .cadc-light-content .cadc-list li::before { content: "·"; position: absolute; left: 0; color: ${T.blue}; font-weight: 700; }
      .cadc-light-content .cadc-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin: 10px 0; }
      .cadc-light-content .cadc-chip { background: #E4E4FF; border-radius: 6px; padding: 8px 10px; font-size: 14px; color: ${T.blue}; font-weight: 600; text-align: center; }
      .cadc-light-content .cadc-stack { display: flex; flex-direction: column; gap: 6px; }
      .cadc-light-content .cadc-btn { display: inline-flex; align-items: center; justify-content: center; background: ${T.maroon}; color: white; padding: 12px 18px; border-radius: 8px; font-size: 13px; font-weight: 700; text-decoration: none; margin-top: 8px; }
      .cadc-light-content .cadc-link { color: ${T.blue}; font-weight: 700; font-size: 13px; text-decoration: none; }
      .cadc-light-content .cadc-note { color: #4B5563; font-size: 14px; font-style: italic; margin: 6px 0 0; }
      .cadc-light-content .cadc-fare-table { border: 1px solid #e5e7eb; border-radius: 10px; overflow: hidden; margin: 12px 0; }
      .cadc-light-content .cadc-fare-header { display: grid; grid-template-columns: 2fr 1fr 1fr; background: ${T.blue}; padding: 8px 12px; }
      .cadc-light-content .cadc-fare-header span { color: white; font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; }
      .cadc-light-content .cadc-fare-row { display: grid; grid-template-columns: 2fr 1fr 1fr; padding: 7px 12px; border-top: 1px solid #e5e7eb; }
      .cadc-light-content .cadc-fare-row span { color: #374151; font-size: 12px; }
      .cadc-light-content .cadc-content { display: flex; flex-direction: column; }
    `}</style>
  );
}

// ─── Suspense wrapper — required by Next.js for useSearchParams() ─────────────
export default function CADCOrbitSite() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#F8F9FF" }}>
        <img loading="lazy" decoding="async" src="/images/cadc-logo.png" alt="CADC" style={{ height: 60, opacity: 0.4 }} />
      </div>
    }>
      <LangCmsProvider>
        <AdminModeIndicator />
        <CADCOrbitSiteInner />
      </LangCmsProvider>
    </Suspense>
  );
}
