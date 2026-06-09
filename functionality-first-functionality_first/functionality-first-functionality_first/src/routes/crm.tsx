import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { 
  ChevronRight, 
  Search, 
  ChevronDown, 
  Settings,
  SlidersHorizontal,
  LayoutDashboard,
  List
} from "lucide-react";

export const Route = createFileRoute("/crm")({
  head: () => ({
    meta: [
      { title: "CRM — Voyaria" },
    ],
  }),
  component: CRMPage,
});

function CRMPage() {
  const [activeCategory, setActiveCategory] = useState("opportunities");
  const [view, setView] = useState<"board" | "list">("board");
  
  const categories = [
    { id: "opportunities", label: "Opportunities" },
    { id: "contacts", label: "Contacts" },
    { id: "fields", label: "Fields" },
    { id: "email-settings", label: "Email Settings" },
  ];

  const columns = [
    { id: "new", label: "New", count: 0, color: "bg-[#E0F2FE] text-[#0284C7]" },
    { id: "shared", label: "Itinerary Shared", count: 0, color: "bg-[#FFEDD5] text-[#C2410C]" },
    { id: "booked", label: "Booked", count: 0, color: "bg-[#DCFCE7] text-[#15803D]" },
    { id: "lost", label: "Lost", count: null, color: "bg-[#FEE2E2] text-[#B91C1C]" },
  ];

  return (
    <DashboardLayout>
      {/* SIDEBAR */}
      <aside className="hidden md:block md:w-[260px] md:flex-shrink-0 bg-white border-r border-[#E5E7EB] min-h-[calc(100vh-120px)] p-6">
        <ul className="space-y-1">
          {categories.map((cat) => {
            const active = cat.id === activeCategory;
            return (
              <li key={cat.id}>
                <button
                  onClick={() => setActiveCategory(cat.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-colors ${
                    active
                      ? "bg-[#F3F4F6] text-[#111827] font-bold"
                      : "text-[#4B5563] font-medium hover:bg-[#F9FAFB]"
                  }`}
                >
                  {cat.label}
                  {active && <ChevronRight className="w-4 h-4" />}
                </button>
              </li>
            );
          })}
        </ul>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 min-w-0 p-6 md:p-8 flex flex-col h-[calc(100vh-120px)] overflow-hidden">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-xl font-semibold text-[#6B7280] hidden md:inline">Opportunities</span>
            <ChevronRight className="w-5 h-5 text-[#9CA3AF] hidden md:block" />
            <h1 className="text-2xl font-semibold tracking-tight text-[#111827]">
              Opportunities
            </h1>
          </div>
          <button className="h-10 inline-flex items-center gap-2 px-5 rounded-lg bg-[#22C55E] hover:bg-[#1AAE52] text-white text-sm font-semibold transition-colors shadow-sm self-start sm:self-auto">
            Create Opportunity
          </button>
        </div>

        {/* Action Row 1 */}
        <div className="flex flex-col xl:flex-row gap-3 mb-4 shrink-0">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF]" />
            <input
              type="text"
              placeholder="Search by name, email, or phone"
              className="w-full h-11 pl-11 pr-4 rounded-lg border border-[#E5E7EB] bg-white text-sm outline-none focus:border-[#0EA5B7] focus:ring-2 focus:ring-[#0EA5B7]/15 transition"
            />
          </div>
          <div className="flex items-center gap-3">
            <button className="h-11 inline-flex items-center justify-between gap-2 px-4 rounded-lg border border-[#E5E7EB] bg-white text-sm font-medium text-[#1F2937] hover:bg-[#F9FAFB] min-w-[140px]">
              More Actions
              <ChevronDown className="w-4 h-4 text-[#6B7280]" />
            </button>
            <button className="h-11 inline-flex items-center gap-2 px-4 rounded-lg border border-[#E5E7EB] bg-white text-sm font-medium text-[#1F2937] hover:bg-[#F9FAFB]">
              Settings
            </button>
          </div>
        </div>

        {/* Action Row 2 */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 mb-6 shrink-0">
          <div className="flex items-center gap-3 flex-wrap">
            <button className="h-11 inline-flex items-center justify-between gap-2 px-4 rounded-lg border border-[#E5E7EB] bg-white text-sm font-medium text-[#1F2937] hover:bg-[#F9FAFB] min-w-[180px]">
              <span className="flex items-center gap-2">
                <span className="text-[#6B7280]">↓↑</span> Date created: Latest
              </span>
              <ChevronDown className="w-4 h-4 text-[#6B7280]" />
            </button>
            <button className="h-11 inline-flex items-center justify-between gap-2 px-4 rounded-lg border border-[#E5E7EB] bg-white text-sm font-medium text-[#1F2937] hover:bg-[#F9FAFB] min-w-[100px]">
              Trips
              <ChevronDown className="w-4 h-4 text-[#6B7280]" />
            </button>
            <button className="h-11 inline-flex items-center justify-between gap-2 px-4 rounded-lg border border-[#E5E7EB] bg-white text-sm font-medium text-[#1F2937] hover:bg-[#F9FAFB] min-w-[140px]">
              Assigned To
              <ChevronDown className="w-4 h-4 text-[#6B7280]" />
            </button>
            <button className="h-11 inline-flex items-center gap-2 px-4 rounded-lg border border-[#E5E7EB] bg-white text-sm font-medium text-[#1F2937] hover:bg-[#F9FAFB]">
              <SlidersHorizontal className="w-4 h-4 text-[#0EA5B7]" />
              More Filters
              <span className="flex items-center justify-center w-5 h-5 rounded-full bg-[#0EA5B7] text-white text-[10px] font-bold">1</span>
            </button>
            <button className="text-sm font-medium text-[#0EA5B7] hover:underline px-2">
              Clear filters
            </button>
          </div>

          <div className="inline-flex rounded-lg border border-[#E5E7EB] bg-white overflow-hidden shrink-0">
            <button
              onClick={() => setView("board")}
              className={`px-4 h-11 text-sm font-semibold transition-colors flex items-center gap-2 ${
                view === "board"
                  ? "bg-[#0EA5B7] text-white"
                  : "bg-white text-[#4B5563] hover:bg-[#F9FAFB]"
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              Board
            </button>
            <button
              onClick={() => setView("list")}
              className={`px-4 h-11 text-sm font-semibold transition-colors border-l border-[#E5E7EB] flex items-center gap-2 ${
                view === "list"
                  ? "bg-[#0EA5B7] text-white"
                  : "bg-white text-[#4B5563] hover:bg-[#F9FAFB]"
              }`}
            >
              <List className="w-4 h-4" />
              List
            </button>
          </div>
        </div>

        {/* Kanban Board */}
        <div className="flex-1 overflow-x-auto pb-4">
          <div className="flex gap-4 h-full min-w-max">
            {columns.map((col) => (
              <div key={col.id} className="w-[320px] h-full flex flex-col bg-[#F9FAFB] rounded-xl border border-[#E5E7EB] p-3">
                <div className="flex items-center justify-between mb-4 px-1">
                  <span className={`text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-md ${col.color}`}>
                    {col.label}
                  </span>
                  {col.count !== null && (
                    <span className="text-sm font-medium text-[#9CA3AF]">{col.count}</span>
                  )}
                </div>
                {/* Empty Drop Zone */}
                <div className="flex-1 rounded-lg border-2 border-dashed border-[#E5E7EB] bg-white/50" />
              </div>
            ))}
          </div>
        </div>

      </main>
    </DashboardLayout>
  );
}
