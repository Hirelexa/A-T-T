import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { 
  ChevronRight, 
  Plus
} from "lucide-react";

export const Route = createFileRoute("/payments")({
  head: () => ({
    meta: [
      { title: "Payments — Voyaria" },
    ],
  }),
  component: PaymentsPage,
});

function PaymentsPage() {
  const [activeCategory, setActiveCategory] = useState("balance");
  
  const categories = [
    { id: "balance", label: "Balance" },
    { id: "business-payments", label: "Business Payments" },
    { id: "suppliers", label: "Suppliers" },
    { id: "payout-accounts", label: "Payout Accounts" },
    { id: "voyaria-cards", label: "Voyaria Cards" },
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
      <main className="flex-1 min-w-0 p-6 md:p-8">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <span className="text-xl font-semibold text-[#6B7280] hidden md:inline">Balance</span>
            <ChevronRight className="w-5 h-5 text-[#9CA3AF] hidden md:block" />
            <h1 className="text-2xl font-semibold tracking-tight text-[#111827]">
              Overview
            </h1>
          </div>
          <div className="flex items-center gap-3 self-start sm:self-auto">
            <button className="h-10 px-5 rounded-lg border border-[#E5E7EB] bg-white text-sm font-semibold text-[#1F2937] hover:bg-[#F9FAFB] transition-colors">
              Request
            </button>
            <button className="h-10 px-5 rounded-lg border border-[#E5E7EB] bg-white text-sm font-semibold text-[#1F2937] hover:bg-[#F9FAFB] transition-colors">
              Convert
            </button>
            <button className="h-10 px-6 rounded-lg bg-[#22C55E] hover:bg-[#1AAE52] text-white text-sm font-semibold transition-colors shadow-sm">
              Transfer
            </button>
          </div>
        </div>

        {/* Currency Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {/* USD Card */}
          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-6 shadow-sm flex flex-col justify-between h-40">
            <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 shadow-sm border border-[#E5E7EB]">
              <img src="https://flagcdn.com/w40/us.png" alt="USA Flag" className="w-full h-full object-cover" />
            </div>
            <div>
              <div className="text-3xl font-bold text-[#111827] mb-1">$0.00</div>
              <div className="text-sm font-medium text-[#6B7280]">USD</div>
            </div>
          </div>
          
          {/* EUR Card */}
          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-6 shadow-sm flex flex-col justify-between h-40">
            <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 shadow-sm border border-[#E5E7EB]">
              <img src="https://flagcdn.com/w40/eu.png" alt="EU Flag" className="w-full h-full object-cover" />
            </div>
            <div>
              <div className="text-3xl font-bold text-[#111827] mb-1">€0.00</div>
              <div className="text-sm font-medium text-[#6B7280]">EUR</div>
            </div>
          </div>
          
          {/* Add Currency Card */}
          <button className="rounded-2xl border-2 border-dashed border-[#0EA5B7] bg-white/50 hover:bg-[#E0F2FE]/30 p-6 flex flex-col items-center justify-center gap-3 h-40 transition-colors group cursor-pointer">
            <div className="w-12 h-12 rounded-full border-2 border-[#0EA5B7] text-[#0EA5B7] flex items-center justify-center group-hover:scale-110 transition-transform">
              <Plus className="w-6 h-6" strokeWidth={2.5} />
            </div>
            <div className="text-sm font-semibold text-[#1F2937]">Add a currency</div>
          </button>
        </div>

        {/* Recent Payments */}
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[#111827] mb-6">
            Recent Payments
          </h2>
          <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-[#F9FAFB] text-[#6B7280] font-medium border-b border-[#E5E7EB]">
                <tr>
                  <th className="px-6 py-4 font-medium">Amount</th>
                  <th className="px-6 py-4 font-medium">Customer</th>
                  <th className="px-6 py-4 font-medium">Trip</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                <tr>
                  <td colSpan={3} className="px-6 py-8 text-center text-[#6B7280]">
                    No recent payments
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

      </main>
    </DashboardLayout>
  );
}
