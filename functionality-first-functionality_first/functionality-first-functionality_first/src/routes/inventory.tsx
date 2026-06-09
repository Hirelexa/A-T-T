import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { ChevronRight, Search, Plus, Play, ArrowRight, Home, Map as MapIcon, CalendarRange } from "lucide-react";

export const Route = createFileRoute("/inventory")({
  head: () => ({
    meta: [{ title: "Inventory — Voyaria" }],
  }),
  component: InventoryPage,
});

function InventoryPage() {
  const [activeCategory, setActiveCategory] = useState("resource-list");

  const categories = [
    { id: "resource-list", label: "Resource List" },
    { id: "resource-calendar", label: "Resource Calendar" },
  ];

  return (
    <DashboardLayout>
      {/* SIDEBAR */}
      <aside className="hidden md:block md:w-[260px] md:flex-shrink-0 bg-white border-r border-[#E5E7EB] min-h-[calc(100vh-120px)] p-6 pt-12">
        <ul className="space-y-1">
          {categories.map((cat) => {
            const active = cat.id === activeCategory;
            return (
              <li key={cat.id}>
                <button
                  onClick={() => setActiveCategory(cat.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-colors ${
                    active
                      ? "text-[#111827] font-semibold"
                      : "text-[#4B5563] font-medium hover:bg-[#F9FAFB]"
                  }`}
                >
                  {cat.label}
                  {active && <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />}
                </button>
              </li>
            );
          })}
        </ul>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 min-w-0 p-6 md:p-8">
        {activeCategory === "resource-list" ? (
          <div className="max-w-5xl mx-auto">
            <h1 className="text-2xl font-normal text-[#4B5563] mb-6">
              Resource list
            </h1>

            {/* Search */}
            <div className="relative mb-6">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#0EA5B7]" />
              <input
                type="text"
                placeholder="Search"
                className="w-full h-11 pl-11 pr-4 rounded bg-white border border-[#E5E7EB] text-sm outline-none focus:border-[#0EA5B7] focus:ring-1 focus:ring-[#0EA5B7] transition"
              />
            </div>

            <div className="bg-white border border-[#E5E7EB] rounded shadow-sm">
              {/* Toolbar */}
              <div className="flex items-center justify-between p-6 border-b border-[#E5E7EB]">
                <h2 className="text-lg font-normal text-[#1F2937]">Resources</h2>
                <button className="h-9 px-4 rounded bg-[#22C55E] hover:bg-[#1AAE52] text-white text-sm font-semibold transition-colors flex items-center gap-2">
                  <Plus className="w-4 h-4" />
                  Create New Resource
                </button>
              </div>

              {/* Table Headers */}
              <div className="grid grid-cols-3 p-4 border-b border-[#E5E7EB] bg-[#F9FAFB] text-sm font-semibold text-[#6B7280]">
                <div>Resource name</div>
                <div className="text-center">Quantity</div>
                <div className="text-center">Capacity</div>
              </div>

              {/* Empty State */}
              <div className="p-12 flex flex-col items-center text-center">
                <h3 className="text-xl font-bold text-[#1F2937] mb-2">Welcome to Inventory!</h3>
                <p className="text-sm text-[#6B7280] mb-12">
                  Using resources helps you to manage room inventory across trips and packages.
                </p>

                <div className="flex flex-col md:flex-row items-center justify-center gap-6 md:gap-12 w-full max-w-4xl mb-12">
                  {/* Step 1 */}
                  <div className="flex flex-col items-center flex-1 max-w-[220px]">
                    <div className="w-24 h-24 rounded-full bg-[#F0FDFA] flex items-center justify-center mb-4 border border-[#CCFBF1]">
                      <Home className="w-10 h-10 text-[#0D9488]" strokeWidth={1.5} />
                    </div>
                    <h4 className="font-bold text-sm text-[#1F2937] mb-2">Create a resource</h4>
                    <p className="text-xs text-[#6B7280] leading-relaxed">
                      Describe your resource and define if it can be shared among bookings.
                    </p>
                  </div>

                  <ArrowRight className="hidden md:block w-5 h-5 text-[#9CA3AF] shrink-0" strokeWidth={1} />

                  {/* Step 2 */}
                  <div className="flex flex-col items-center flex-1 max-w-[220px]">
                    <div className="w-24 h-24 rounded-full bg-[#E0F2FE] flex items-center justify-center mb-4 border border-[#BAE6FD]">
                      <MapIcon className="w-10 h-10 text-[#0284C7]" strokeWidth={1.5} />
                    </div>
                    <h4 className="font-bold text-sm text-[#1F2937] mb-2">Connect resources to a trip</h4>
                    <p className="text-xs text-[#6B7280] leading-relaxed">
                      Attach your resource to any packages created within your trips.
                    </p>
                  </div>

                  <ArrowRight className="hidden md:block w-5 h-5 text-[#9CA3AF] shrink-0" strokeWidth={1} />

                  {/* Step 3 */}
                  <div className="flex flex-col items-center flex-1 max-w-[220px]">
                    <div className="w-24 h-24 rounded-full bg-[#F3F4F6] flex items-center justify-center mb-4 border border-[#E5E7EB]">
                      <CalendarRange className="w-10 h-10 text-[#4B5563]" strokeWidth={1.5} />
                    </div>
                    <h4 className="font-bold text-sm text-[#1F2937] mb-2">Manage resource availability</h4>
                    <p className="text-xs text-[#6B7280] leading-relaxed">
                      View resources by type, including quantity and capacity.
                    </p>
                  </div>
                </div>

                <button className="h-10 px-6 rounded border border-[#0EA5B7] text-[#0EA5B7] hover:bg-[#0EA5B7]/5 font-semibold text-sm transition-colors flex items-center gap-2">
                  <Play className="w-4 h-4 fill-current" />
                  Watch It Work
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="max-w-5xl mx-auto flex items-center justify-center min-h-[50vh]">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-[#4B5563] mb-2">{categories.find(c => c.id === activeCategory)?.label}</h2>
              <p className="text-[#6B7280]">This section is coming soon.</p>
            </div>
          </div>
        )}
      </main>
    </DashboardLayout>
  );
}
