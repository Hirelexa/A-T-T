import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { AlertTriangle } from "lucide-react";

export const Route = createFileRoute("/network")({
  head: () => ({
    meta: [{ title: "Network — Voyaria" }],
  }),
  component: NetworkPage,
});

function NetworkPage() {
  return (
    <DashboardLayout>
      {/* MAIN CONTENT - No Sidebar */}
      <main className="flex-1 min-w-0 p-6 md:p-10 w-full bg-[#F7F8FA]">
        <div className="max-w-[1200px] mx-auto w-full">
          <h1 className="text-2xl font-normal text-[#4B5563] mb-6">
            WeTravel Partner Hub
          </h1>

          <div className="bg-white border border-[#E5E7EB] rounded-lg shadow-sm py-20 px-6 flex flex-col items-center justify-center text-center">
            
            <h2 className="text-2xl font-bold text-[#4B5563] mb-6">
              Account verification required
            </h2>
            
            <div className="relative mb-6">
              <svg width="100" height="90" viewBox="0 0 24 24" fill="none" stroke="#D1D5DB" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
                <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
                <line x1="12" x2="12" y1="9" y2="13" stroke="#F97316" strokeWidth="2" />
                <line x1="12" x2="12.01" y1="17" y2="17" stroke="#F97316" strokeWidth="2" />
              </svg>
            </div>
            
            <p className="text-sm text-[#4B5563] max-w-sm mx-auto mb-8 leading-relaxed">
              Verify to level 2 to see partners and be listed on the WeTravel Partner Hub.
            </p>
            
            <button className="h-11 px-6 rounded bg-[#22C55E] hover:bg-[#1AAE52] text-white text-[15px] font-semibold transition-colors">
              Start your verification
            </button>
            
          </div>
        </div>
      </main>
    </DashboardLayout>
  );
}
