import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronDown,
  ChevronRight,
  Search,
  Settings,
  Tag,
  AlertTriangle,
  Globe2,
  Plane,
  Map as MapIcon,
  Route as RouteIcon,
  X,
  Plus,
  Trash2,
  Loader2,
} from "lucide-react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { toast } from "sonner";
import { useAuth } from "../lib/auth-store";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — artchitectours Organizer" },
      {
        name: "description",
        content:
          "Manage your trips, bookings, and itineraries from one place.",
      },
    ],
  }),
  component: ProtectedDashboard,
});

function ProtectedDashboard() {
  return (
    <RequireAuth>
      <DashboardPage />
    </RequireAuth>
  );
}

/* ─── Constants ──────────────────────────────────────────────────────────── */

type Category = { id: string; label: string; count?: number };

const CATEGORIES: Category[] = [
  { id: "upcoming", label: "Upcoming Trips" },
  { id: "past", label: "Past Trips" },
  { id: "draft", label: "Draft Trips", count: 2 },
  { id: "deactivated", label: "Deactivated Trips" },
  { id: "archived", label: "Archived Trips" },
];

const CATEGORY_LABELS: Record<string, string> = {
  upcoming: "Upcoming Trips",
  past: "Past Trips",
  draft: "Draft Trips",
  deactivated: "Deactivated Trips",
  archived: "Archived Trips",
};

const EMPTY_MESSAGES: Record<string, string> = {
  past: "You don't have any past trips",
  deactivated: "You don't have any deactivated trips",
  archived: "You don't have any archived trips",
  draft: "You don't have any draft trips",
};

/* ─── Shared sub-components ──────────────────────────────────────────────── */

function VerificationBanner() {
  function handleVerification() {
    toast("Verification Process Started", {
      description: "Check your email for the verification link.",
    });
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 rounded-xl border border-[#D4EAF7] bg-[#EEF6FB] px-5 py-4"
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 w-6 h-6 rounded-full bg-[#F58220]/10 grid place-items-center flex-shrink-0">
          <AlertTriangle className="w-4 h-4 text-[#F58220]" />
        </div>
        <div className="text-sm text-[#1F2937] leading-relaxed">
          <span className="font-semibold">Your account is not verified.</span>{" "}
          Your trip pages will not be visible until verification is completed.
        </div>
      </div>
      <button 
        onClick={handleVerification}
        className="self-start md:self-auto whitespace-nowrap inline-flex items-center h-10 px-4 rounded-lg bg-white border border-[#D1D5DB] text-sm font-semibold text-[#1F2937] hover:shadow-md transition-shadow"
      >
        Start your verification
      </button>
    </motion.div>
  );
}

function SearchFilterBar({ 
  showDateSort = true,
  showViewToggle = true,
  view = "list",
  setView = () => {} 
}: { 
  showDateSort?: boolean;
  showViewToggle?: boolean;
  view?: "list" | "calendar";
  setView?: (v: "list" | "calendar") => void;
}) {
  const [filterOpen, setFilterOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);
  const sortRef = useRef<HTMLDivElement>(null);

  const { user } = useAuth();
  
  const [activeFilters, setActiveFilters] = useState<Record<string, boolean>>({
    Owner: false,
    Availability: false,
    "Departure Date": false,
    "Trip Status": false,
  });
  const activeCount = Object.values(activeFilters).filter(Boolean).length;

  const SORT_OPTIONS = [
    "Date Created: Latest",
    "Date Created: Earliest",
    "Departure Date: Earliest",
    "Departure Date: Latest",
    "Trip Name: A to Z",
    "Trip Name: Z to A",
  ];
  const [activeSort, setActiveSort] = useState(SORT_OPTIONS[0]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setFilterOpen(false);
      }
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setSortOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggleFilter = (f: string) => {
    setActiveFilters(prev => ({ ...prev, [f]: !prev[f] }));
  };

  return (
    <div className="mt-6 flex flex-col xl:flex-row gap-3">
      {/* Search */}
      <div className="relative flex-1 min-w-[200px]">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF]" />
        <input
          type="text"
          placeholder="Search for participants and trips"
          className="w-full h-11 pl-11 pr-4 rounded-lg border border-[#E5E7EB] bg-white text-sm outline-none focus:border-[#0EA5B7] focus:ring-2 focus:ring-[#0EA5B7]/15 transition"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {/* Filters Popover */}
        <div className="relative" ref={filterRef}>
          <button 
            onClick={() => { setFilterOpen(!filterOpen); setSortOpen(false); }}
            className="h-11 inline-flex items-center justify-between gap-2 px-4 rounded-lg border border-[#E5E7EB] bg-white text-sm font-medium text-[#1F2937] hover:bg-[#F9FAFB] min-w-[140px]"
          >
            Filters
            {activeCount > 0 && (
              <span className="w-5 h-5 rounded-full bg-[#0EA5B7] text-white text-xs grid place-items-center">
                {activeCount}
              </span>
            )}
          </button>

          <AnimatePresence>
            {filterOpen && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.15 }}
                className="absolute left-0 top-12 z-50 w-[300px] bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl shadow-lg p-4"
              >
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm font-semibold text-[#374151]">Filters</span>
                  <button 
                    onClick={() => setActiveFilters({ Owner: false, Availability: false, "Departure Date": false, "Trip Status": false })}
                    className="text-xs font-medium text-[#4B5563] px-2 py-1 bg-white border border-[#D1D5DB] rounded hover:bg-gray-50 transition"
                  >
                    Clear All
                  </button>
                </div>
                
                <div className="space-y-1 max-h-[360px] overflow-y-auto pr-1">
                  {/* Owner Filter */}
                  <div>
                    <label className="flex items-center gap-3 cursor-pointer group py-1.5">
                      <div className="relative flex items-center justify-center w-4 h-4 border border-[#D1D5DB] rounded bg-white group-hover:border-[#0EA5B7] transition">
                        <input type="checkbox" checked={activeFilters['Owner']} onChange={() => toggleFilter('Owner')} className="opacity-0 absolute inset-0 cursor-pointer" />
                        {activeFilters['Owner'] && <div className="w-2 h-2 bg-[#0EA5B7] rounded-[2px]" />}
                      </div>
                      <span className="text-sm text-[#4B5563]">Owner</span>
                    </label>
                    {activeFilters['Owner'] && (
                      <div className="pl-7 pr-2 mt-1 mb-3">
                        <select className="w-full h-9 rounded border border-[#E5E7EB] text-sm text-[#374151] px-2 outline-none focus:border-[#0EA5B7]">
                          <option>{user?.name || "Me"}</option>
                        </select>
                      </div>
                    )}
                  </div>

                  {/* Availability Filter */}
                  <div>
                    <label className="flex items-center gap-3 cursor-pointer group py-1.5">
                      <div className="relative flex items-center justify-center w-4 h-4 border border-[#D1D5DB] rounded bg-white group-hover:border-[#0EA5B7] transition">
                        <input type="checkbox" checked={activeFilters['Availability']} onChange={() => toggleFilter('Availability')} className="opacity-0 absolute inset-0 cursor-pointer" />
                        {activeFilters['Availability'] && <div className="w-2 h-2 bg-[#0EA5B7] rounded-[2px]" />}
                      </div>
                      <span className="text-sm text-[#4B5563]">Availability</span>
                    </label>
                    {activeFilters['Availability'] && (
                      <div className="pl-7 pr-2 mt-1 mb-3 space-y-2">
                        {['No Booking', 'Partially Booked', 'Sold Out'].map(opt => (
                          <label key={opt} className="flex items-center gap-2 cursor-pointer">
                            <input type="checkbox" className="rounded border-gray-300 text-[#0EA5B7] focus:ring-[#0EA5B7]" />
                            <span className="text-xs text-[#6B7280]">{opt}</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Departure Date Filter */}
                  <div>
                    <label className="flex items-center gap-3 cursor-pointer group py-1.5">
                      <div className="relative flex items-center justify-center w-4 h-4 border border-[#D1D5DB] rounded bg-white group-hover:border-[#0EA5B7] transition">
                        <input type="checkbox" checked={activeFilters['Departure Date']} onChange={() => toggleFilter('Departure Date')} className="opacity-0 absolute inset-0 cursor-pointer" />
                        {activeFilters['Departure Date'] && <div className="w-2 h-2 bg-[#0EA5B7] rounded-[2px]" />}
                      </div>
                      <span className="text-sm text-[#4B5563]">Departure Date</span>
                    </label>
                    {activeFilters['Departure Date'] && (
                      <div className="pl-7 pr-2 mt-1 mb-3 space-y-2">
                        <select className="w-full h-9 rounded border border-[#E5E7EB] text-sm text-[#374151] px-2 outline-none focus:border-[#0EA5B7]">
                          <option>Is Between</option>
                        </select>
                        <div className="flex items-center gap-2">
                          <input type="date" className="w-full h-9 rounded border border-[#E5E7EB] text-xs text-[#374151] px-2 outline-none focus:border-[#0EA5B7]" placeholder="Start Date" />
                          <span className="text-gray-400">→</span>
                          <input type="date" className="w-full h-9 rounded border border-[#E5E7EB] text-xs text-[#374151] px-2 outline-none focus:border-[#0EA5B7]" placeholder="End Date" />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Trip Status Filter */}
                  <div>
                    <label className="flex items-center gap-3 cursor-pointer group py-1.5">
                      <div className="relative flex items-center justify-center w-4 h-4 border border-[#D1D5DB] rounded bg-white group-hover:border-[#0EA5B7] transition">
                        <input type="checkbox" checked={activeFilters['Trip Status']} onChange={() => toggleFilter('Trip Status')} className="opacity-0 absolute inset-0 cursor-pointer" />
                        {activeFilters['Trip Status'] && <div className="w-2 h-2 bg-[#0EA5B7] rounded-[2px]" />}
                      </div>
                      <span className="text-sm text-[#4B5563]">Trip Status</span>
                    </label>
                    {activeFilters['Trip Status'] && (
                      <div className="pl-7 pr-2 mt-1 mb-3">
                        <select className="w-full h-9 rounded border border-[#E5E7EB] text-sm text-[#374151] px-2 outline-none focus:border-[#0EA5B7]">
                          <option>One-time</option>
                          <option>Recurring</option>
                        </select>
                      </div>
                    )}
                  </div>
                </div>

                <button 
                  onClick={() => setFilterOpen(false)}
                  className="mt-5 w-full bg-[#34C759] hover:bg-[#2EB150] text-white font-medium py-2 rounded-lg text-sm transition-colors"
                >
                  Apply
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Sort Popover */}
        {showDateSort && (
          <div className="relative" ref={sortRef}>
            <button 
              onClick={() => { setSortOpen(!sortOpen); setFilterOpen(false); }}
              className="h-11 inline-flex items-center justify-between gap-2 px-4 rounded-lg border border-[#E5E7EB] bg-white text-sm font-medium text-[#1F2937] hover:bg-[#F9FAFB] min-w-[210px]"
            >
              {activeSort}
              <ChevronDown className={`w-4 h-4 text-[#6B7280] transition-transform ${sortOpen ? 'rotate-180' : ''}`} />
            </button>
            
            <AnimatePresence>
              {sortOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 top-12 z-50 w-full min-w-[210px] bg-white border border-[#E5E7EB] shadow-lg py-1"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      onClick={() => {
                        setActiveSort(opt);
                        setSortOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2.5 text-sm transition-colors ${
                        opt === activeSort 
                          ? "bg-[#1A73E8] text-white" 
                          : "text-[#374151] hover:bg-[#F3F4F6]"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* View Toggle */}
        {showViewToggle && (
          <div className="inline-flex rounded-lg border border-[#E5E7EB] bg-white overflow-hidden h-11 ml-auto">
            <button
              onClick={() => setView("list")}
              className={`px-4 text-sm font-semibold transition-colors flex items-center gap-2 ${
                view === "list"
                  ? "bg-[#0EA5B7] text-white"
                  : "bg-white text-[#4B5563] hover:bg-[#F9FAFB]"
              }`}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
              </svg>
              List
            </button>
            <button
              onClick={() => setView("calendar")}
              className={`px-4 text-sm font-semibold transition-colors flex items-center gap-2 border-l border-[#E5E7EB] ${
                view === "calendar"
                  ? "bg-[#0EA5B7] text-white"
                  : "bg-white text-[#4B5563] hover:bg-[#F9FAFB]"
              }`}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              Calendar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function EmptyTripsPanel({ category }: { category: string }) {
  return (
    <div className="mt-6 rounded-2xl border border-[#E5E7EB] bg-[#F8F9FB] min-h-[260px] p-10 flex flex-col items-center justify-center text-center">
      <p className="text-lg font-semibold text-[#374151]">No trips found</p>
      <p className="mt-1 text-sm text-[#9CA3AF]">{EMPTY_MESSAGES[category]}</p>
    </div>
  );
}

/* ─── Draft trip card ────────────────────────────────────────────────────── */

function DraftTripCard({ trip, onDelete }: { trip: any, onDelete: (id: string) => void }) {
  const navigate = useNavigate();

  async function handleDelete() {
    try {
      await fetch(`${API_BASE}/api/trips/${trip._id}`, {
        method: "DELETE",
        credentials: "include",
      });
      onDelete(trip._id);
    } catch (e) {}
  }

  return (
    <div className="flex items-center gap-5 bg-white border border-[#E5E7EB] rounded-2xl p-4 hover:shadow-md transition-shadow">
      {/* Thumbnail */}
      <div className="relative w-[90px] h-[68px] rounded-xl bg-[#E5E7EB] flex-shrink-0 flex flex-col items-center justify-center overflow-hidden">
        <svg
          className="w-8 h-8 text-[#9CA3AF]"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
          />
        </svg>
        <span className="absolute bottom-1 left-1 text-[9px] font-bold text-[#9CA3AF] uppercase tracking-widest">
          DRAFT
        </span>
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-[#111827] text-sm truncate">
          {trip.basics?.title || "Add your trip title"}
        </p>
        <div className="mt-2 flex items-center gap-2">
          <span className="text-xs text-[#6B7280]">Owner:</span>
          <div className="w-6 h-6 rounded-full bg-[#0EA5B7] text-white text-[10px] font-bold grid place-items-center">
            You
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3 flex-shrink-0">
        <button
          onClick={() => navigate({ to: "/create-trip" })}
          className="p-2 rounded-lg hover:bg-[#F3F4F6] text-[#6B7280] hover:text-[#111827] transition"
          title="Edit"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
            />
          </svg>
        </button>
        <button
          onClick={handleDelete}
          className="p-2 rounded-lg hover:bg-red-50 text-[#6B7280] hover:text-red-500 transition"
          title="Delete"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
            />
          </svg>
        </button>
        <button
          onClick={() => navigate({ to: "/create-trip" })}
          className="h-9 px-4 rounded-lg bg-[#22C55E] hover:bg-[#1AAE52] text-white text-xs font-bold transition-colors shadow-sm whitespace-nowrap"
        >
          Finish Your Trip
        </button>
      </div>
    </div>
  );
}

/* ─── Content panels ─────────────────────────────────────────────────────── */

function UpcomingPanel({
  navigate,
}: {
  navigate: ReturnType<typeof useNavigate>;
}) {
  const [view, setView] = useState<"list" | "calendar">("list");
  const [loading, setLoading] = useState(true);
  const [trips, setTrips] = useState<any[]>([]);

  useEffect(() => {
    fetch(`${API_BASE}/api/trips?status=upcoming`, { credentials: "include" })
      .then((res) => res.json())
      .then((data) => {
        if (data.trips) setTrips(data.trips);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <VerificationBanner />
      {/* Search + filters */}
      <SearchFilterBar view={view} setView={setView} showViewToggle={true} />

      {/* Heading */}
      <div className="mt-6 flex items-center justify-between">
        <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">
          Upcoming Trips
        </h1>
      </div>

      {/* Content state */}
      {loading ? (
        <div className="mt-6 min-h-[400px] flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-[#0EA5B7] animate-spin" />
        </div>
      ) : trips.length > 0 ? (
        view === "list" ? (
          <div className="mt-6 space-y-4">
            {trips.map(trip => (
              <DraftTripCard key={trip._id} trip={trip} onDelete={(id) => setTrips(t => t.filter(x => x._id !== id))} />
            ))}
          </div>
        ) : (
          <div className="mt-6 overflow-x-auto rounded-xl border border-[#E5E7EB]">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
                  <th className="px-4 py-3 text-left font-semibold text-[#374151]">Trip Name</th>
                  <th className="px-4 py-3 text-left font-semibold text-[#374151]">Destination</th>
                  <th className="px-4 py-3 text-left font-semibold text-[#374151]">Start Date</th>
                  <th className="px-4 py-3 text-left font-semibold text-[#374151]">Status</th>
                  <th className="px-4 py-3 text-left font-semibold text-[#374151]">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-[#E5E7EB]">
                {trips.map(trip => (
                  <tr key={trip._id} className="hover:bg-[#F9FAFB] transition-colors">
                    <td className="px-4 py-3 font-medium text-[#111827]">{trip.basics?.title || "Untitled Trip"}</td>
                    <td className="px-4 py-3 text-[#6B7280]">{trip.basics?.destination || "—"}</td>
                    <td className="px-4 py-3 text-[#6B7280]">{trip.basics?.start || "—"}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#DCFCE7] text-[#16A34A]">
                        Upcoming
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => navigate({ to: "/create-trip" })}
                        className="h-8 px-3 rounded-lg bg-[#22C55E] hover:bg-[#1AAE52] text-white text-xs font-bold transition-colors"
                      >
                        Finish Your Trip
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <div className="mt-6 rounded-2xl border border-[#E5E7EB] bg-[#F8F9FB] min-h-[500px] p-12 flex flex-col items-center justify-center text-center">
          <div className="relative w-40 h-40 mb-6">
            <div className="absolute inset-0 rounded-full bg-gradient-to-br from-[#0EA5B7]/10 to-[#F58220]/10 blur-2xl" />
            <div className="relative w-full h-full grid place-items-center">
              <Globe2 className="w-28 h-28 text-[#0EA5B7]" strokeWidth={1.3} />
              <Plane
                className="absolute -top-2 -right-2 w-12 h-12 text-[#F58220] rotate-12"
                strokeWidth={1.5}
              />
              <MapIcon
                className="absolute -bottom-1 -left-3 w-11 h-11 text-[#22D3EE]"
                strokeWidth={1.5}
              />
              <RouteIcon
                className="absolute bottom-2 right-1 w-10 h-10 text-[#16A34A]"
                strokeWidth={1.5}
              />
            </div>
          </div>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-[#111827]">
            Welcome to artchitectours!
          </h2>
          <p className="mt-3 max-w-md text-sm md:text-base text-[#6B7280]">
            Start creating unforgettable experiences for your customers today.
          </p>
          <button
            onClick={() => navigate({ to: "/create-trip" })}
            className="mt-8 inline-flex items-center h-12 px-7 rounded-lg bg-[#22C55E] hover:bg-[#1AAE52] text-white text-sm font-bold tracking-wide transition-colors shadow-sm hover:shadow-md"
          >
            Create Your Trip
          </button>
        </div>
      )}
    </>
  );
}

function DraftPanel() {
  const [loading, setLoading] = useState(true);
  const [trips, setTrips] = useState<any[]>([]);

  useEffect(() => {
    fetch(`${API_BASE}/api/trips?status=draft`, { credentials: "include" })
      .then((res) => res.json())
      .then((data) => {
        if (data.trips) setTrips(data.trips);
      })
      .finally(() => setLoading(false));
  }, []);

  const [view, setView] = useState<"list" | "calendar">("list");

  return (
    <>
      <VerificationBanner />
      <SearchFilterBar view={view} setView={setView} showViewToggle={true} />
      
      <h1 className="mt-6 text-2xl md:text-3xl font-semibold tracking-tight">
        Draft Trips
      </h1>
      
      {loading ? (
        <div className="mt-6 min-h-[400px] flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-[#0EA5B7] animate-spin" />
        </div>
      ) : trips.length > 0 ? (
        <div className="mt-6 space-y-4">
          {trips.map((trip) => (
            <DraftTripCard key={trip._id} trip={trip} onDelete={(id) => setTrips(t => t.filter(x => x._id !== id))} />
          ))}
        </div>
      ) : (
        <EmptyTripsPanel category="draft" />
      )}
    </>
  );
}

function EmptyPanel({ category }: { category: "past" | "deactivated" | "archived" }) {
  const [loading, setLoading] = useState(true);
  const [trips, setTrips] = useState<any[]>([]);

  useEffect(() => {
    fetch(`${API_BASE}/api/trips?status=${category}`, { credentials: "include" })
      .then((res) => res.json())
      .then((data) => {
        if (data.trips) setTrips(data.trips);
      })
      .finally(() => setLoading(false));
  }, [category]);

  const [view, setView] = useState<"list" | "calendar">("list");

  return (
    <>
      <VerificationBanner />
      <SearchFilterBar showDateSort={category !== "deactivated"} view={view} setView={setView} showViewToggle={true} />
      <h1 className="mt-6 text-2xl md:text-3xl font-semibold tracking-tight">
        {CATEGORY_LABELS[category]}
      </h1>
      
      {loading ? (
        <div className="mt-6 min-h-[260px] flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-[#0EA5B7] animate-spin" />
        </div>
      ) : trips.length > 0 ? (
        <div className="mt-6 space-y-4">
          {trips.map((trip) => (
            <DraftTripCard key={trip._id} trip={trip} onDelete={(id) => setTrips(t => t.filter(x => x._id !== id))} />
          ))}
        </div>
      ) : (
        <EmptyTripsPanel category={category} />
      )}
    </>
  );
}

/* ─── Tag Manager ────────────────────────────────────────────────────────── */

function TagManager() {
  const [tags, setTags] = useState<string[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [editingTag, setEditingTag] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const editRef = useRef<HTMLInputElement>(null);

  // Load tags on mount
  useEffect(() => {
    fetch(`${API_BASE}/api/me`, { credentials: "include" })
      .then(res => res.json())
      .then(data => {
        if (data?.user?.tags) {
          setTags(data.user.tags);
        }
      })
      .catch(console.error);
  }, []);

  // Save tags helper
  async function saveTagsToBackend(newTags: string[]) {
    try {
      await fetch(`${API_BASE}/api/me/tags`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ tags: newTags }),
      });
    } catch (e) {
      console.error("Failed to save tags", e);
    }
  }

  // Auto-focus search when modal opens
  useEffect(() => {
    if (modalOpen) setTimeout(() => searchRef.current?.focus(), 80);
  }, [modalOpen]);

  // Auto-focus edit input
  useEffect(() => {
    if (editingTag !== null) editRef.current?.focus();
  }, [editingTag]);

  // Close modal on Escape
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") { setModalOpen(false); setSearch(""); setEditingTag(null); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function addTag(raw: string) {
    const trimmed = raw.trim();
    if (trimmed && !tags.includes(trimmed)) {
      const newTags = [...tags, trimmed];
      setTags(newTags);
      saveTagsToBackend(newTags);
    }
    setSearch("");
  }

  function removeTag(tag: string) {
    const newTags = tags.filter((t) => t !== tag);
    setTags(newTags);
    saveTagsToBackend(newTags);
    if (editingTag === tag) setEditingTag(null);
  }

  function startEdit(tag: string) {
    setEditingTag(tag);
    setEditValue(tag);
  }

  function commitEdit() {
    if (!editingTag) return;
    const trimmed = editValue.trim();
    if (trimmed && trimmed !== editingTag && !tags.includes(trimmed)) {
      const newTags = tags.map((t) => (t === editingTag ? trimmed : t));
      setTags(newTags);
      saveTagsToBackend(newTags);
    }
    setEditingTag(null);
  }

  const filtered = tags.filter((t) =>
    t.toLowerCase().includes(search.toLowerCase())
  );

  const canCreate =
    search.trim() !== "" &&
    !tags.some((t) => t.toLowerCase() === search.trim().toLowerCase());

  return (
    <div className="mt-8 pt-6 border-t border-[#E5E7EB]">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
          Filter by tags
        </span>
        <button
          aria-label="Manage tag settings"
          onClick={() => { 
            setTags([]); 
            saveTagsToBackend([]);
          }}
          className="p-1 rounded text-[#9CA3AF] hover:bg-[#F3F4F6] hover:text-[#4B5563] transition"
          title="Clear all tags"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>

      {/* Sidebar tag list */}
      {tags.length > 0 && (
        <ul className="mb-3 space-y-1">
          {tags.map((tag) => (
            <motion.li
              key={tag}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -6 }}
              transition={{ duration: 0.15 }}
              className="flex items-center justify-between px-1 py-0.5 group"
            >
              <span className="flex items-center gap-2 text-sm text-[#374151]">
                <span className="w-2 h-2 rounded-full bg-[#9CA3AF] flex-shrink-0" />
                {tag}
              </span>
              <svg className="w-4 h-4 text-[#0EA5B7] opacity-80" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
              </svg>
            </motion.li>
          ))}
        </ul>
      )}

      {/* Add tags button */}
      <button
        id="add-tags-btn"
        onClick={() => setModalOpen(true)}
        className="w-full inline-flex items-center gap-2 px-3 py-2 rounded-full border border-[#D1D5DB] text-sm font-medium text-[#4B5563] hover:bg-[#F9FAFB] hover:border-[#0EA5B7] hover:text-[#0EA5B7] transition-colors"
      >
        <Tag className="w-4 h-4" />
        Add tags
      </button>

      {/* ── Modal ── */}
      <AnimatePresence>
        {modalOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-black/30 backdrop-blur-[2px] z-[100]"
              onClick={() => { setModalOpen(false); setSearch(""); setEditingTag(null); }}
            />

            {/* Dialog */}
            <motion.div
              key="dialog"
              initial={{ opacity: 0, scale: 0.94, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 20 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[101] w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal header */}
              <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-[#E5E7EB]">
                <h2 className="text-lg font-semibold text-[#111827]">Manage Tags</h2>
                <button
                  onClick={() => { setModalOpen(false); setSearch(""); setEditingTag(null); }}
                  className="w-8 h-8 grid place-items-center rounded-full hover:bg-[#F3F4F6] text-[#6B7280] hover:text-[#111827] transition"
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Search / create input */}
              <div className="px-6 pt-4 pb-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF]" />
                  <input
                    ref={searchRef}
                    id="tag-search-input"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={(e) => {
                      if ((e.key === "Enter") && canCreate) addTag(search);
                    }}
                    placeholder="Search or create new tag"
                    className="w-full h-11 pl-10 pr-4 rounded-lg border border-[#E5E7EB] bg-white text-sm outline-none focus:border-[#0EA5B7] focus:ring-2 focus:ring-[#0EA5B7]/15 transition"
                  />
                </div>

                {/* Create hint */}
                {canCreate && (
                  <motion.button
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-2 w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-[#0EA5B7] hover:bg-[#F0FDFE] transition-colors text-left"
                    onClick={() => addTag(search)}
                  >
                    <Plus className="w-4 h-4 flex-shrink-0" />
                    Create tag "<span className="font-semibold">{search.trim()}</span>"
                  </motion.button>
                )}
              </div>

              {/* Tag list */}
              <div className="px-6 pb-5 max-h-64 overflow-y-auto">
                {filtered.length === 0 && !canCreate && (
                  <p className="py-6 text-center text-sm text-[#9CA3AF]">
                    {tags.length === 0 ? "No tags yet — type above to create one." : "No tags match your search."}
                  </p>
                )}

                <ul className="space-y-1 mt-1">
                  <AnimatePresence>
                    {filtered.map((tag) => (
                      <motion.li
                        key={tag}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.15 }}
                        className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[#F9FAFB] group"
                      >
                        {/* Dot */}
                        <span className="w-3 h-3 rounded-full bg-[#9CA3AF] flex-shrink-0" />

                        {/* Name / edit field */}
                        {editingTag === tag ? (
                          <input
                            ref={editRef}
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") commitEdit();
                              if (e.key === "Escape") setEditingTag(null);
                            }}
                            onBlur={commitEdit}
                            className="flex-1 text-sm border-b border-[#0EA5B7] outline-none bg-transparent py-0.5"
                          />
                        ) : (
                          <span className="flex-1 text-sm text-[#374151]">{tag}</span>
                        )}

                        {/* Actions */}
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => removeTag(tag)}
                            className="p-1.5 rounded hover:bg-red-50 text-[#9CA3AF] hover:text-red-500 transition-colors"
                            title="Delete tag"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => startEdit(tag)}
                            className="p-1.5 rounded hover:bg-[#EFF6FF] text-[#9CA3AF] hover:text-[#2563EB] transition-colors"
                            title="Rename tag"
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─── Main page ──────────────────────────────────────────────────────────── */

function DashboardPage() {
  const navigate = useNavigate();
  const [activeCategory, setActiveCategory] = useState("upcoming");

  function renderPanel() {
    switch (activeCategory) {
      case "upcoming":
        return <UpcomingPanel navigate={navigate} />;
      case "draft":
        return <DraftPanel />;
      case "past":
        return <EmptyPanel category="past" />;
      case "deactivated":
        return <EmptyPanel category="deactivated" />;
      case "archived":
        return <EmptyPanel category="archived" />;
      default:
        return null;
    }
  }

  return (
    <DashboardLayout>
      {/* ── Sidebar ── */}
      <aside className="hidden md:block md:w-[240px] md:flex-shrink-0 bg-white border-r-2 border-[#d0d0d0] min-h-[calc(100vh-160px)] p-5">
        <p className="artch-sidebar-heading">TRIP CATEGORIES</p>
        <ul className="space-y-0.5 mt-3">
          {CATEGORIES.map((cat) => {
            const active = cat.id === activeCategory;
            return (
              <li key={cat.id}>
                <button
                  id={`sidebar-${cat.id}`}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`artch-sidebar-btn ${active ? "artch-sidebar-btn-active" : ""}`}
                >
                  <span className="flex items-center gap-2">
                    {cat.label}
                    {cat.count !== undefined && (
                      <span className="artch-sidebar-count">({cat.count})</span>
                    )}
                  </span>
                  {active && <span className="artch-sidebar-arrow">›</span>}
                </button>
              </li>
            );
          })}
        </ul>

        {/* Filter by tags */}
        <TagManager />
      </aside>

      {/* ── Main content ── */}
      <main className="flex-1 min-w-0 p-6 md:p-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeCategory}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.28, ease: "easeInOut" }}
          >
            {renderPanel()}
          </motion.div>
        </AnimatePresence>
      </main>
    </DashboardLayout>
  );
}
