import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { ChevronRight, ChevronDown, ExternalLink } from "lucide-react";

export const Route = createFileRoute("/reports")({
  head: () => ({
    meta: [{ title: "Reports — Voyaria" }],
  }),
  component: ReportsPage,
});

function ReportsPage() {
  const [activeCategory, setActiveCategory] = useState("payments");

  const categories = [
    { id: "payments", label: "Payments" },
    { id: "transactions", label: "Transactions" },
    { id: "transfers", label: "Transfers" },
    { id: "top-ups", label: "Top-ups" },
    { id: "cash-flow", label: "Cash Flow" },
    { id: "upcoming-payments", label: "Upcoming Payments" },
  ];

  return (
    <DashboardLayout>
      {/* SIDEBAR */}
      <aside className="hidden md:block md:w-[260px] md:flex-shrink-0 bg-white border-r border-[#E5E7EB] min-h-[calc(100vh-120px)] p-6">
        <h3 className="text-[11px] font-bold text-[#6B7280] tracking-wider uppercase mb-3 px-3">
          Payment Reports
        </h3>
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
                  {active && <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />}
                </button>
              </li>
            );
          })}
        </ul>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 min-w-0 p-6 md:p-8">
        {activeCategory === "payments" ? (
          <div className="max-w-6xl mx-auto">
            <h1 className="text-2xl font-normal text-[#4B5563] mb-6">
              Payments Reporting
            </h1>

            <div className="bg-white border border-[#E5E7EB] rounded shadow-sm">
              {/* Toolbar */}
              <div className="flex items-center justify-between p-4 border-b border-[#E5E7EB]">
                <div className="relative">
                  <button className="h-9 px-4 flex items-center justify-between gap-8 rounded border border-[#E5E7EB] text-sm text-[#4B5563] bg-white min-w-[160px] hover:bg-gray-50">
                    Filters
                    <ChevronDown className="w-4 h-4 text-[#0EA5B7]" />
                  </button>
                </div>
                <button className="h-9 px-4 rounded bg-[#22C55E] hover:bg-[#1AAE52] text-white text-sm font-semibold transition-colors flex items-center gap-2">
                  Export
                  <ExternalLink className="w-4 h-4" />
                </button>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-[#F9FAFB] text-[#6B7280] font-medium border-b border-[#E5E7EB]">
                    <tr>
                      <th className="px-6 py-4 font-semibold w-1/4">Amount</th>
                      <th className="px-6 py-4 font-semibold w-1/4">Customer</th>
                      <th className="px-6 py-4 font-semibold w-1/4">Trip</th>
                      <th className="px-6 py-4 font-semibold w-1/4">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={4} className="px-6 py-12 text-[#6B7280]">
                        No results found
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          <div className="max-w-6xl mx-auto flex items-center justify-center min-h-[50vh]">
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
