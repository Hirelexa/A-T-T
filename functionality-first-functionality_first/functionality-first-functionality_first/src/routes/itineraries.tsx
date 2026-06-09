import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { 
  ChevronRight, 
  Search, 
  ChevronDown, 
  Sparkles, 
  Plus, 
  Pencil, 
  Eye, 
  MoreVertical 
} from "lucide-react";

export const Route = createFileRoute("/itineraries")({
  head: () => ({
    meta: [
      { title: "Itineraries — Voyaria" },
    ],
  }),
  component: ItinerariesPage,
});

function ItinerariesPage() {
  const [activeCategory, setActiveCategory] = useState("itineraries");
  const [view, setView] = useState<"list" | "card">("list");
  
  const categories = [
    { id: "itineraries", label: "Itineraries", count: 2 },
    { id: "library", label: "Library" },
    { id: "archived", label: "Archived Itineraries" },
  ];

  const mockData = [
    { name: "Proposal Sample", customer: "", status: "Draft", owner: "AH", lastUpdated: "Yesterday, 16:00" },
    { name: "Day-by-day Sample", customer: "", status: "Draft", owner: "AH", lastUpdated: "2026/04/29, 14:55" },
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
                  <span className="flex items-center gap-2">
                    {cat.label}
                    {cat.count !== undefined && (
                      <span
                        className={`text-xs ${
                          active ? "text-[#111827]" : "text-[#9CA3AF]"
                        }`}
                      >
                        ({cat.count})
                      </span>
                    )}
                  </span>
                  {active && <ChevronRight className="w-4 h-4" />}
                </button>
              </li>
            );
          })}
        </ul>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 min-w-0 p-6 md:p-8">
        {/* Header & View Toggle */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <h1 className="text-2xl font-semibold tracking-tight text-[#111827]">
            Itineraries
          </h1>
          <div className="inline-flex rounded-lg border border-[#E5E7EB] bg-white overflow-hidden self-start sm:self-auto">
            <button
              onClick={() => setView("list")}
              className={`px-4 h-9 text-sm font-semibold transition-colors flex items-center gap-2 ${
                view === "list"
                  ? "bg-[#0EA5B7] text-white"
                  : "bg-white text-[#4B5563] hover:bg-[#F9FAFB]"
              }`}
            >
              List view
            </button>
            <button
              onClick={() => setView("card")}
              className={`px-4 h-9 text-sm font-semibold transition-colors border-l border-[#E5E7EB] flex items-center gap-2 ${
                view === "card"
                  ? "bg-[#0EA5B7] text-white"
                  : "bg-white text-[#4B5563] hover:bg-[#F9FAFB]"
              }`}
            >
              Card view
            </button>
          </div>
        </div>

        {/* Action Row */}
        <div className="flex flex-col xl:flex-row gap-3 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF]" />
            <input
              type="text"
              placeholder="Search for itineraries and customers"
              className="w-full h-11 pl-11 pr-4 rounded-lg border border-[#E5E7EB] bg-white text-sm outline-none focus:border-[#0EA5B7] focus:ring-2 focus:ring-[#0EA5B7]/15 transition"
            />
          </div>
          
          <div className="flex items-center gap-3 flex-wrap">
            <button className="h-11 inline-flex items-center justify-between gap-4 px-4 rounded-lg border border-[#E5E7EB] bg-white text-sm font-medium text-[#1F2937] hover:bg-[#F9FAFB] min-w-[140px]">
              Filters
              <ChevronDown className="w-4 h-4 text-[#6B7280]" />
            </button>
            
            <button className="h-11 inline-flex items-center gap-2 px-5 rounded-lg border border-[#E5E7EB] bg-white text-sm font-medium text-purple-600 hover:bg-purple-50 transition-colors ml-auto xl:ml-2">
              <Sparkles className="w-4 h-4" />
              Smart Import
            </button>
            
            <button className="h-11 inline-flex items-center gap-2 px-5 rounded-lg bg-[#22C55E] hover:bg-[#1AAE52] text-white text-sm font-semibold transition-colors shadow-sm">
              <Plus className="w-4 h-4" />
              Create New Itinerary
            </button>
          </div>
        </div>

        {/* Data Table */}
        <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-[#F9FAFB] text-[#6B7280] font-medium border-b border-[#E5E7EB]">
              <tr>
                <th className="px-6 py-4 font-medium">Name</th>
                <th className="px-6 py-4 font-medium">Customer</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium">Owner</th>
                <th className="px-6 py-4 font-medium">Last Updated</th>
                <th className="px-6 py-4 font-medium text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {mockData.map((row, idx) => (
                <tr key={idx} className="hover:bg-[#F9FAFB] transition-colors group">
                  <td className="px-6 py-4 font-medium text-[#111827]">{row.name}</td>
                  <td className="px-6 py-4 text-[#6B7280]">{row.customer}</td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#E0F2FE] text-[#0369A1] text-xs font-medium border border-[#BAE6FD]">
                      {row.status}
                      <ChevronDown className="w-3 h-3" />
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="w-8 h-8 rounded-full bg-[#0EA5B7] text-white flex items-center justify-center text-xs font-bold">
                      {row.owner}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-[#4B5563]">{row.lastUpdated}</td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button className="text-[#6B7280] hover:text-[#111827]"><Pencil className="w-4 h-4" /></button>
                      <button className="text-[#6B7280] hover:text-[#111827]"><Eye className="w-4 h-4" /></button>
                      <button className="text-[#6B7280] hover:text-[#111827]"><MoreVertical className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </DashboardLayout>
  );
}
