"use client";

import { useState, useCallback, useEffect } from "react";
import {
  Search,
  Sparkles,
  ExternalLink,
  Filter,
  Loader2,
  AlertCircle,
  ChevronDown,
  Share2,
  Check,
  Clock,
} from "lucide-react";

const LANGUAGES = [
  { value: "", label: "Bilo koji jezik", flag: "🌐" },
  { value: "Croatian", label: "Hrvatski", flag: "🇭🇷" },
  { value: "English", label: "Engleski", flag: "🇬🇧" },
  { value: "Spanish", label: "Španjolski", flag: "🇪🇸" },
  { value: "French", label: "Francuski", flag: "🇫🇷" },
  { value: "German", label: "Njemački", flag: "🇩🇪" },
  { value: "Italian", label: "Talijanski", flag: "🇮🇹" },
  { value: "Polish", label: "Poljski", flag: "🇵🇱" },
  { value: "Portuguese", label: "Portugalski", flag: "🇵🇹" },
  { value: "Japanese", label: "Japanski", flag: "🇯🇵" },
  { value: "Korean", label: "Korejski", flag: "🇰🇷" },
  { value: "Chinese", label: "Kineski", flag: "🇨🇳" },
];

const EXAMPLES = [
  "trebam napraviti animirani logo za TikTok reklamu",
  "pretvori moje bilješke u prezentaciju s 10 slajdova",
  "napiši blog post o putovanju u Japan",
  "napravi chatbota za moju web stranicu",
  "transkribiraj audio s podcasta u tekst",
];

const CATEGORY_COLORS = {
  tekst:         { bg: "#eff6ff", color: "#1d4ed8", border: "#bfdbfe" },
  slika:         { bg: "#f0fdf4", color: "#15803d", border: "#bbf7d0" },
  video:         { bg: "#fdf4ff", color: "#7e22ce", border: "#e9d5ff" },
  audio:         { bg: "#fff7ed", color: "#c2410c", border: "#fed7aa" },
  kod:           { bg: "#f0f9ff", color: "#0369a1", border: "#bae6fd" },
  produktivnost: { bg: "#fefce8", color: "#a16207", border: "#fde68a" },
  dizajn:        { bg: "#fdf2f8", color: "#be185d", border: "#fbcfe8" },
  pretraga:      { bg: "#f1f5f9", color: "#475569", border: "#cbd5e1" },
};

// ── LocalStorage cache ───────────────────────────────────────────────────────
const CACHE_KEY = "ai_tool_picker_cache";
const CACHE_TTL = 1000 * 60 * 60 * 24; // 24h

function buildCacheKey(need, budget, lang) {
  return `${need.trim().toLowerCase()}|${budget}|${lang}`;
}

function readCache() {
  try { return JSON.parse(localStorage.getItem(CACHE_KEY) || "{}"); }
  catch { return {}; }
}

function writeCache(cache) {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(cache)); }
  catch {}
}

function getCached(need, budget, lang) {
  const cache = readCache();
  const entry = cache[buildCacheKey(need, budget, lang)];
  if (!entry || Date.now() > entry.expiresAt) return null;
  return entry.tools;
}

function setCache(need, budget, lang, tools) {
  const cache = readCache();
  const keys = Object.keys(cache);
  if (keys.length >= 50) delete cache[keys[0]];
  cache[buildCacheKey(need, budget, lang)] = { tools, expiresAt: Date.now() + CACHE_TTL };
  writeCache(cache);
}
// ────────────────────────────────────────────────────────────────────────────

function CategoryBadge({ category }) {
  const key = category?.toLowerCase();
  const style = CATEGORY_COLORS[key] || CATEGORY_COLORS.pretraga;
  return (
    <span style={{
      background: style.bg, color: style.color, border: `1px solid ${style.border}`,
      borderRadius: "6px", padding: "3px 8px", fontSize: "11px", fontWeight: "600",
      letterSpacing: "0.2px",
    }}>
      {category}
    </span>
  );
}

function ShareButton({ need, tools }) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const toolList = tools.map((t, i) => `${i + 1}. ${t.name} — ${t.url}`).join("\n");
    const text = `AI alati za: "${need}"\n\n${toolList}\n\nPronaðeno na ai-tool-picker.vercel.app`;

    if (navigator.share) {
      try { await navigator.share({ title: "AI Tool Picker rezultati", text }); return; }
      catch {}
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <button onClick={handleShare} style={{
      display: "flex", alignItems: "center", gap: "6px",
      padding: "8px 14px", borderRadius: "10px",
      border: `1.5px solid ${copied ? "#86efac" : "var(--border)"}`,
      background: copied ? "#f0fdf4" : "transparent",
      color: copied ? "#15803d" : "var(--muted)",
      fontSize: "13px", fontWeight: "600", cursor: "pointer",
      transition: "all 0.15s", fontFamily: "var(--font-sans)",
    }}>
      {copied ? <Check size={14} /> : <Share2 size={14} />}
      {copied ? "Kopirano!" : "Podijeli"}
    </button>
  );
}

function ToolCard({ tool, index }) {
  const categories = Array.isArray(tool.categories) ? tool.categories : [];
  return (
    <a
      href={tool.url} target="_blank" rel="noopener noreferrer"
      className={`fade-up fade-up-delay-${Math.min(index + 1, 6)} group block`}
      style={{ textDecoration: "none" }}
    >
      <div
        style={{
          background: "var(--card)", border: "1.5px solid var(--border)",
          borderRadius: "16px", padding: "24px", transition: "all 0.2s ease",
          cursor: "pointer", height: "100%", display: "flex", flexDirection: "column",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.borderColor = "var(--accent)";
          e.currentTarget.style.transform = "translateY(-2px)";
          e.currentTarget.style.boxShadow = "0 8px 24px rgba(232,93,38,0.12)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.borderColor = "var(--border)";
          e.currentTarget.style.transform = "translateY(0)";
          e.currentTarget.style.boxShadow = "none";
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "10px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", flex: 1 }}>
            <h3 style={{
              fontFamily: "var(--font-display)", fontSize: "18px",
              fontWeight: "700", color: "var(--ink)", margin: 0,
            }}>
              {tool.name}
            </h3>
            {(tool.price === "free" || tool.price === "freemium") && (
              <span style={{
                background: tool.price === "free" ? "#d1fae5" : "#fef3c7",
                color: tool.price === "free" ? "#065f46" : "#92400e",
                fontSize: "11px", fontWeight: "700", padding: "3px 8px",
                borderRadius: "6px", letterSpacing: "0.5px", textTransform: "uppercase",
              }}>
                {tool.price === "free" ? "Besplatno" : "Freemium"}
              </span>
            )}
          </div>
          <ExternalLink size={16} style={{ color: "var(--muted)", flexShrink: 0, marginLeft: "8px" }} />
        </div>

        <p style={{ color: "var(--muted)", fontSize: "14px", lineHeight: "1.6", margin: "0 0 16px 0", flex: 1 }}>
          {tool.tagline}
        </p>

        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" }}>
          <span style={{
            background: "var(--paper)", border: "1px solid var(--border)",
            borderRadius: "8px", padding: "4px 10px", fontSize: "12px",
            color: "var(--muted)", fontWeight: "500",
          }}>
            {tool.price === "free" ? "🆓 Besplatno" : tool.price === "freemium" ? "🎁 Freemium" : "💰 Plaćeno"}
          </span>
          <span style={{
            background: "var(--paper)", border: "1px solid var(--border)",
            borderRadius: "8px", padding: "4px 10px", fontSize: "12px",
            color: "var(--muted)", fontWeight: "500",
          }}>
            {tool.kind === "browser" ? "🌐 Browser" : "⬇️ Preuzimanje"}
          </span>
          {categories.slice(0, 2).map((cat) => (
            <CategoryBadge key={cat} category={cat} />
          ))}
        </div>
      </div>
    </a>
  );
}

function SkeletonCard() {
  return (
    <div style={{ background: "var(--card)", border: "1.5px solid var(--border)", borderRadius: "16px", padding: "24px" }}>
      <div className="shimmer" style={{ height: "22px", width: "60%", borderRadius: "6px", marginBottom: "12px" }} />
      <div className="shimmer" style={{ height: "14px", width: "100%", borderRadius: "6px", marginBottom: "8px" }} />
      <div className="shimmer" style={{ height: "14px", width: "80%", borderRadius: "6px", marginBottom: "16px" }} />
      <div style={{ display: "flex", gap: "8px" }}>
        <div className="shimmer" style={{ height: "26px", width: "90px", borderRadius: "8px" }} />
        <div className="shimmer" style={{ height: "26px", width: "90px", borderRadius: "8px" }} />
      </div>
    </div>
  );
}

export default function AIToolPicker() {
  const [need, setNeed] = useState("");
  const [tools, setTools] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [filters, setFilters] = useState({ budget: "any", language: "" });
  const [fromCache, setFromCache] = useState(false);

  const maxCharacters = 140;
  const characterCount = need.length;
  // FIX: konzistentna validacija — min 3 znaka (isto kao backend)
  const isValid = need.trim().length >= 3;
  const remaining = 3 - need.trim().length;

  useEffect(() => {
    try {
      const last = sessionStorage.getItem("last_query");
      if (last) setNeed(last);
    } catch {}
  }, []);

  const handleSearch = useCallback(async () => {
    if (!isValid) {
      setError("Opiši malo više što trebaš napraviti.");
      return;
    }

    try { sessionStorage.setItem("last_query", need); } catch {}

    const cached = getCached(need, filters.budget, filters.language);
    if (cached) {
      setTools(cached);
      setHasSearched(true);
      setFromCache(true);
      setError(null);
      return;
    }

    setLoading(true);
    setFromCache(false);
    setError(null);
    setTools([]);

    try {
      const response = await fetch("/api/pick", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ need, lang: filters.language || undefined, budget: filters.budget }),
      });

      if (!response.ok) {
        if (response.status === 429) throw new Error("Dostigao si dnevni limit. Pokušaj sutra!");
        throw new Error(`Greška: ${response.status}`);
      }

      const data = await response.json();

      if (data.tools && data.tools.length > 0) {
        setTools(data.tools);
        setHasSearched(true);
        setCache(need, filters.budget, filters.language, data.tools);
      } else {
        setError("Nije pronađen odgovarajući alat. Pokušaj opisati drugačije.");
      }
    } catch (err) {
      setError(err.message || "Nešto je pošlo po krivu. Pokušaj ponovo.");
    } finally {
      setLoading(false);
    }
  }, [need, isValid, filters]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSearch(); }
  };

  const selectedLang = LANGUAGES.find((l) => l.value === filters.language);

  return (
    <div style={{ minHeight: "100vh", background: "var(--paper)" }}>
      <div style={{ maxWidth: "860px", margin: "0 auto", padding: "48px 24px 80px" }}>

        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "48px" }}>
          <div style={{
            display: "inline-flex", alignItems: "center", justifyContent: "center",
            width: "56px", height: "56px", background: "var(--accent)",
            borderRadius: "16px", marginBottom: "20px",
            boxShadow: "0 4px 16px rgba(232,93,38,0.3)",
          }}>
            <Sparkles size={26} color="white" />
          </div>
          <h1 style={{
            fontFamily: "var(--font-display)", fontSize: "clamp(32px, 5vw, 52px)",
            fontWeight: "800", color: "var(--ink)", margin: "0 0 12px 0",
            letterSpacing: "-1px", lineHeight: "1.1",
          }}>
            AI Tool Picker
          </h1>
          <p style={{ color: "var(--muted)", fontSize: "17px", maxWidth: "480px", margin: "0 auto", lineHeight: "1.6" }}>
            Opiši što trebaš napraviti — pronaći ćemo pravi AI alat za tebe.
          </p>
        </div>

        {/* Search Box */}
        <div style={{
          background: "var(--card)", border: "1.5px solid var(--border)",
          borderRadius: "20px", padding: "24px", marginBottom: "24px",
          boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
        }}>
          <div style={{ position: "relative", marginBottom: "4px" }}>
            <textarea
              value={need}
              onChange={(e) => setNeed(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="npr. trebam napraviti animirani logo za TikTok reklamu"
              maxLength={maxCharacters}
              disabled={loading}
              style={{
                width: "100%", minHeight: "96px", fontSize: "16px", lineHeight: "1.6",
                border: "none", outline: "none", resize: "none", background: "transparent",
                color: "var(--ink)", fontFamily: "var(--font-sans)", padding: 0,
              }}
            />
          </div>

          <div style={{ textAlign: "right", fontSize: "12px", color: "var(--muted)", marginBottom: "16px" }}>
            {characterCount}/{maxCharacters}
            {!isValid && characterCount > 0 && (
              <span style={{ color: "#f59e0b", marginLeft: "8px" }}>
                (još {remaining} {remaining === 1 ? "znak" : "znaka"})
              </span>
            )}
          </div>

          <div style={{ height: "1px", background: "var(--border)", marginBottom: "20px" }} />

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <button
                onClick={() => setFilters({ ...filters, budget: filters.budget === "free" ? "any" : "free" })}
                style={{
                  display: "flex", alignItems: "center", gap: "6px",
                  padding: "8px 16px", borderRadius: "10px", border: "1.5px solid",
                  borderColor: filters.budget === "free" ? "var(--accent)" : "var(--border)",
                  background: filters.budget === "free" ? "var(--accent-light)" : "transparent",
                  color: filters.budget === "free" ? "var(--accent)" : "var(--muted)",
                  fontSize: "13px", fontWeight: "600", cursor: "pointer", transition: "all 0.15s",
                  fontFamily: "var(--font-sans)",
                }}
              >
                <Filter size={14} />Samo besplatni
              </button>

              <div style={{ position: "relative" }}>
                <select
                  value={filters.language}
                  onChange={(e) => setFilters({ ...filters, language: e.target.value })}
                  style={{
                    padding: "8px 36px 8px 16px", borderRadius: "10px", border: "1.5px solid",
                    borderColor: filters.language ? "var(--accent)" : "var(--border)",
                    background: filters.language ? "var(--accent-light)" : "transparent",
                    color: filters.language ? "var(--accent)" : "var(--muted)",
                    fontSize: "13px", fontWeight: "600", cursor: "pointer",
                    appearance: "none", fontFamily: "var(--font-sans)", outline: "none",
                  }}
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.value} value={l.value}>{l.flag} {l.label}</option>
                  ))}
                </select>
                <ChevronDown size={14} style={{
                  position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)",
                  pointerEvents: "none", color: filters.language ? "var(--accent)" : "var(--muted)",
                }} />
              </div>
            </div>

            <button
              onClick={handleSearch}
              disabled={!isValid || loading}
              style={{
                display: "flex", alignItems: "center", gap: "8px",
                padding: "12px 28px", borderRadius: "12px", border: "none",
                background: !isValid ? "var(--border)" : "var(--accent)",
                color: !isValid ? "var(--muted)" : "white",
                fontSize: "15px", fontWeight: "700",
                cursor: !isValid || loading ? "not-allowed" : "pointer",
                transition: "all 0.15s", fontFamily: "var(--font-display)", letterSpacing: "-0.2px",
                boxShadow: !isValid ? "none" : "0 4px 12px rgba(232,93,38,0.3)",
              }}
            >
              {loading
                ? <><Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} />Tražim...</>
                : <><Search size={16} />Pronađi alate</>
              }
            </button>
          </div>
        </div>

        {/* Examples */}
        {!hasSearched && !loading && (
          <div style={{ marginBottom: "32px" }}>
            <p style={{ fontSize: "12px", color: "var(--muted)", marginBottom: "10px", textTransform: "uppercase", letterSpacing: "0.5px", fontWeight: "600" }}>
              Primjeri
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              {EXAMPLES.map((ex, i) => (
                <button key={i} onClick={() => setNeed(ex)} style={{
                  padding: "6px 14px", borderRadius: "8px", border: "1px solid var(--border)",
                  background: "var(--card)", color: "var(--muted)", fontSize: "13px",
                  cursor: "pointer", transition: "all 0.15s", fontFamily: "var(--font-sans)",
                }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--accent)"; e.currentTarget.style.color = "var(--accent)"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.color = "var(--muted)"; }}
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div style={{
            display: "flex", alignItems: "flex-start", gap: "12px",
            background: "#fef2f2", border: "1.5px solid #fca5a5",
            borderRadius: "14px", padding: "16px 20px", marginBottom: "24px",
          }}>
            <AlertCircle size={18} style={{ color: "#dc2626", flexShrink: 0, marginTop: "1px" }} />
            <p style={{ color: "#991b1b", fontSize: "14px", margin: 0, lineHeight: "1.5" }}>{error}</p>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div>
            <div style={{ height: "28px", width: "180px", borderRadius: "8px", marginBottom: "20px" }} className="shimmer" />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: "16px" }}>
              {[1, 2, 3, 4].map((i) => <SkeletonCard key={i} />)}
            </div>
          </div>
        )}

        {/* Results */}
        {!loading && tools.length > 0 && (
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px", flexWrap: "wrap", gap: "12px" }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: "12px" }}>
                <h2 style={{ fontFamily: "var(--font-display)", fontSize: "24px", fontWeight: "800", color: "var(--ink)", margin: 0 }}>
                  {tools.length} {tools.length === 1 ? "alat pronađen" : "alata pronađeno"}
                </h2>
                <span style={{ fontSize: "13px", color: "var(--muted)" }}>
                  {filters.budget === "free" && "• samo besplatni"}
                  {filters.language && ` • ${selectedLang?.flag} ${selectedLang?.label}`}
                </span>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                {fromCache && (
                  <span style={{ display: "flex", alignItems: "center", gap: "5px", fontSize: "12px", color: "var(--muted)" }}>
                    <Clock size={12} /> Iz cachea
                  </span>
                )}
                <ShareButton need={need} tools={tools} />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: "16px" }}>
              {tools.map((tool, i) => <ToolCard key={i} tool={tool} index={i} />)}
            </div>
          </div>
        )}

        {/* Footer */}
        <div style={{ marginTop: "64px", textAlign: "center" }}>
          <p style={{ fontSize: "12px", color: "var(--border)", letterSpacing: "0.3px" }}>
            Anonimno korištenje · Bez praćenja · Rezultati su generirani uz AI
          </p>
        </div>
      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
