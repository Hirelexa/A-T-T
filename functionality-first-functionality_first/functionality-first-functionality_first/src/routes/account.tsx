import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { ChevronRight, AlertCircle } from "lucide-react";

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [{ title: "Account — Voyaria" }],
  }),
  component: AccountPage,
});

function AccountPage() {
  const [activeCategory, setActiveCategory] = useState("profile");
  const [accountType, setAccountType] = useState("personal");
  const [enableTripBrochure, setEnableTripBrochure] = useState(true);
  const [enablePaymentLink, setEnablePaymentLink] = useState(true);

  const categories = [
    { id: "profile", label: "Profile" },
    { id: "partner-hub", label: "WeTravel Partner Hub" },
    { id: "trust", label: "Trust & Verification" },
    { id: "reviews", label: "Reviews" },
    { id: "references", label: "References" },
    { id: "team", label: "Team Members" },
    { id: "payment-settings", label: "Payment Settings" },
    { id: "discounts", label: "Discounts" },
    { id: "notifications", label: "Notification Settings" },
    { id: "crm-email", label: "CRM Email Settings" },
    { id: "widgets", label: "Website Widgets" },
  ];

  return (
    <DashboardLayout>
      {/* SIDEBAR */}
      <aside className="hidden md:block md:w-[260px] md:flex-shrink-0 bg-white border-r border-[#E5E7EB] min-h-[calc(100vh-120px)] p-6 pb-20">
        <ul className="space-y-1 mb-6">
          {categories.map((cat) => {
            const active = cat.id === activeCategory;
            return (
              <li key={cat.id}>
                <button
                  onClick={() => setActiveCategory(cat.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-[13px] transition-colors ${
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
        <button className="w-full h-9 rounded border border-[#0EA5B7] text-[#0EA5B7] text-sm font-semibold hover:bg-[#0EA5B7]/5 transition-colors">
          View Profile
        </button>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 min-w-0 p-6 md:p-8">
        {activeCategory === "profile" ? (
          <div className="max-w-5xl mx-auto">
            <h1 className="text-2xl font-normal text-[#4B5563] mb-6">
              Profile
            </h1>

          {/* Verification Alert */}
          <div className="bg-white border border-[#E5E7EB] rounded shadow-sm p-4 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 shrink-0">
                <AlertCircle className="w-5 h-5 text-[#F97316]" fill="#FFEDD5" strokeWidth={2} />
              </div>
              <p className="text-[13.5px] text-[#4B5563] leading-relaxed">
                <span className="font-semibold text-[#111827]">Your account is not verified.</span> To keep your account safe, we need to verify and approve your account before you can accept payments.
              </p>
            </div>
            <button className="shrink-0 h-9 px-4 rounded border border-[#0EA5B7] text-[#0EA5B7] text-[13px] font-semibold hover:bg-[#0EA5B7]/5 transition-colors">
              Start your verification
            </button>
          </div>

          {/* Login and Security */}
          <div className="bg-white border border-[#E5E7EB] rounded shadow-sm p-6 mb-6">
            <h2 className="text-lg font-normal text-[#1F2937] mb-6">Login and security</h2>

            <div className="space-y-8">
              {/* Email */}
              <div className="flex flex-col md:flex-row md:items-start gap-2 md:gap-16">
                <div className="w-40 text-[13px] font-medium text-[#4B5563] pt-2">Email</div>
                <div className="flex-1 max-w-md">
                  <div className="h-10 px-3 flex items-center bg-[#F9FAFB] border border-[#E5E7EB] rounded text-[13px] text-[#4B5563]">
                    aimlengineerhirelexa@gmail.com
                  </div>
                  <button className="text-[#0EA5B7] text-[13px] hover:underline mt-2 inline-block">
                    Change Email
                  </button>
                </div>
              </div>

              {/* Password */}
              <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-16">
                <div className="w-40 text-[13px] font-medium text-[#4B5563]">Password</div>
                <div className="flex-1">
                  <button className="h-9 px-4 rounded border border-[#0EA5B7] text-[#0EA5B7] text-[13px] font-semibold hover:bg-[#0EA5B7]/5 transition-colors">
                    Change Password
                  </button>
                </div>
              </div>

              {/* 2FA */}
              <div className="flex flex-col md:flex-row md:items-start gap-2 md:gap-16">
                <div className="w-40 text-[13px] font-medium text-[#4B5563]">Two-Factor Authentication</div>
                <div className="flex-1 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <div className="text-[13px] text-[#111827] mb-1">Authenticator app</div>
                    <div className="text-[13px] text-[#6B7280]">Use a temporary code from your authenticator app.</div>
                  </div>
                  <button className="h-9 px-4 rounded border border-[#0EA5B7] text-[#0EA5B7] text-[13px] font-semibold hover:bg-[#0EA5B7]/5 transition-colors shrink-0">
                    Enable
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* General Settings */}
          <div className="bg-white border border-[#E5E7EB] rounded shadow-sm p-6 mb-6">
            <h2 className="text-lg font-normal text-[#1F2937] mb-6">General Settings</h2>
            
            <div className="flex flex-col xl:flex-row gap-8">
              {/* Form Fields */}
              <div className="flex-1 space-y-6">
                
                {/* Current Plan */}
                <div className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-6">
                  <div className="w-40 text-[13px] font-medium text-[#4B5563] pt-1.5">Current Plan</div>
                  <div className="flex-1">
                    <div className="flex items-center gap-4 mb-2">
                      <span className="text-[13px] font-semibold text-[#111827]">WeTravel Basic</span>
                      <a href="#" className="text-[#0EA5B7] text-[13px] hover:underline">See other plans</a>
                    </div>
                    <button className="h-8 px-4 rounded bg-[#0EA5B7] hover:bg-[#0C8B9A] text-white text-[13px] font-semibold transition-colors shadow-sm">
                      Upgrade
                    </button>
                  </div>
                </div>

                {/* Account Type */}
                <div className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-6">
                  <div className="w-40 text-[13px] font-medium text-[#4B5563]">Account Type</div>
                  <div className="flex-1 space-y-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="account_type" className="text-[#0EA5B7] focus:ring-[#0EA5B7] w-4 h-4" checked={accountType === 'personal'} onChange={() => setAccountType('personal')} />
                      <span className="text-[13px] text-[#4B5563]">Personal Account</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="account_type" className="text-[#0EA5B7] focus:ring-[#0EA5B7] w-4 h-4" checked={accountType === 'business'} onChange={() => setAccountType('business')} />
                      <span className="text-[13px] text-[#4B5563]">Business Account</span>
                    </label>
                  </div>
                </div>

                {/* First Name & Last Name */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
                  <div className="w-40 text-[13px] font-medium text-[#4B5563]">First Name</div>
                  <div className="flex-1">
                    <input type="text" defaultValue="aimlengineer" className="w-full h-10 px-3 border border-[#E5E7EB] rounded text-[13px] outline-none focus:border-[#0EA5B7]" />
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
                  <div className="w-40 text-[13px] font-medium text-[#4B5563]">Last Name</div>
                  <div className="flex-1">
                    <input type="text" defaultValue="hirelexa" className="w-full h-10 px-3 border border-[#E5E7EB] rounded text-[13px] outline-none focus:border-[#0EA5B7]" />
                  </div>
                </div>

                {/* Cover Photo */}
                <div className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-6">
                  <div className="w-40 text-[13px] font-medium text-[#4B5563] pt-1">Cover Photo</div>
                  <div className="flex-1">
                    <div className="h-28 bg-[#0EA5B7] rounded flex items-center justify-center relative overflow-hidden mb-1">
                      <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "repeating-linear-gradient(45deg, transparent, transparent 10px, #ffffff 10px, #ffffff 20px)" }}></div>
                      <button className="relative z-10 bg-white text-[#0EA5B7] text-[13px] font-semibold px-4 py-1.5 rounded shadow-sm hover:bg-gray-50">
                        Upload Cover Photo
                      </button>
                    </div>
                    <div className="text-[11px] text-[#9CA3AF]">Minimum size 1100x500px</div>
                  </div>
                </div>

                {/* Website */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
                  <div className="w-40 text-[13px] font-medium text-[#4B5563]">Website</div>
                  <div className="flex-1">
                    <input type="text" placeholder="www.wetravel.com" className="w-full h-10 px-3 border border-[#E5E7EB] rounded text-[13px] outline-none focus:border-[#0EA5B7]" />
                  </div>
                </div>

                {/* Terms and Cancellation Policy */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
                  <div className="w-40 text-[13px] font-medium text-[#4B5563] leading-snug">Link to your terms and cancellation policy</div>
                  <div className="flex-1">
                    <input type="text" placeholder="e.g. https://www.wetravel.com/terms" className="w-full h-10 px-3 border border-[#E5E7EB] rounded text-[13px] outline-none focus:border-[#0EA5B7]" />
                  </div>
                </div>

                {/* Toggles */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
                  <div className="w-40 text-[13px] font-medium text-[#4B5563]">Enable trip brochure</div>
                  <div className="flex-1 flex bg-gray-100 rounded p-0.5 max-w-[100px]">
                    <button onClick={() => setEnableTripBrochure(true)} className={`flex-1 py-1 text-[13px] font-semibold rounded shadow-sm transition-colors ${enableTripBrochure ? "bg-[#0EA5B7] text-white" : "text-[#6B7280] hover:bg-gray-200"}`}>Yes</button>
                    <button onClick={() => setEnableTripBrochure(false)} className={`flex-1 py-1 text-[13px] font-semibold rounded shadow-sm transition-colors ${!enableTripBrochure ? "bg-[#0EA5B7] text-white" : "text-[#6B7280] hover:bg-gray-200"}`}>No</button>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
                  <div className="w-40 text-[13px] font-medium text-[#4B5563] flex items-center gap-1">Enable Payment Link <span className="w-4 h-4 rounded-full border border-[#9CA3AF] text-[#9CA3AF] inline-flex items-center justify-center text-[10px] italic">i</span></div>
                  <div className="flex-1 flex bg-gray-100 rounded p-0.5 max-w-[100px]">
                    <button onClick={() => setEnablePaymentLink(true)} className={`flex-1 py-1 text-[13px] font-semibold rounded shadow-sm transition-colors ${enablePaymentLink ? "bg-[#0EA5B7] text-white" : "text-[#6B7280] hover:bg-gray-200"}`}>Yes</button>
                    <button onClick={() => setEnablePaymentLink(false)} className={`flex-1 py-1 text-[13px] font-semibold rounded shadow-sm transition-colors ${!enablePaymentLink ? "bg-[#0EA5B7] text-white" : "text-[#6B7280] hover:bg-gray-200"}`}>No</button>
                  </div>
                </div>

                {/* Member of */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
                  <div className="w-40 text-[13px] font-medium text-[#4B5563]">Member of</div>
                  <div className="flex-1">
                    <input type="text" placeholder="ATTA, SYTA, Virtuoso, Yoga Alliance, USTOA, etc." className="w-full h-10 px-3 border border-[#E5E7EB] rounded text-[13px] outline-none focus:border-[#0EA5B7]" />
                  </div>
                </div>

                {/* Address */}
                <div className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-6">
                  <div className="w-40 text-[13px] font-medium text-[#4B5563] pt-2">Address</div>
                  <div className="flex-1 space-y-3">
                    <input type="text" placeholder="Address line 1" className="w-full h-10 px-3 border border-[#E5E7EB] rounded text-[13px] outline-none focus:border-[#0EA5B7]" />
                    <input type="text" placeholder="Address line 2" className="w-full h-10 px-3 border border-[#E5E7EB] rounded text-[13px] outline-none focus:border-[#0EA5B7]" />
                    <input type="text" placeholder="City/Town" className="w-full h-10 px-3 border border-[#E5E7EB] rounded text-[13px] outline-none focus:border-[#0EA5B7]" />
                    <input type="text" placeholder="State/Region" className="w-full h-10 px-3 border border-[#E5E7EB] rounded text-[13px] outline-none focus:border-[#0EA5B7]" />
                  </div>
                </div>

                {/* Country */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
                  <div className="w-40 text-[13px] font-medium text-[#4B5563]">Country</div>
                  <div className="flex-1">
                    <select className="w-full h-10 px-3 border border-[#E5E7EB] rounded text-[13px] outline-none focus:border-[#0EA5B7] text-[#4B5563] bg-white">
                      <option>Select Country</option>
                    </select>
                  </div>
                </div>

                {/* Phone */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
                  <div className="w-40 text-[13px] font-medium text-[#4B5563]">Phone</div>
                  <div className="flex-1 flex">
                    <select className="w-20 h-10 px-2 border border-[#E5E7EB] rounded-l text-[13px] outline-none focus:border-[#0EA5B7] bg-gray-50 border-r-0">
                      <option>🇮🇳 +91</option>
                    </select>
                    <input type="text" className="flex-1 h-10 px-3 border border-[#E5E7EB] rounded-r text-[13px] outline-none focus:border-[#0EA5B7]" />
                  </div>
                </div>

                {/* About */}
                <div className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-6">
                  <div className="w-40 text-[13px] font-medium text-[#4B5563] pt-2">About</div>
                  <div className="flex-1">
                    <div className="border border-[#E5E7EB] rounded overflow-hidden">
                      <div className="bg-[#F9FAFB] border-b border-[#E5E7EB] px-3 py-2 flex gap-3 text-[#6B7280]">
                        <button className="font-bold font-serif hover:text-[#111827]">B</button>
                        <button className="italic font-serif hover:text-[#111827]">I</button>
                        <button className="hover:text-[#111827]">🔗</button>
                      </div>
                      <textarea placeholder="Please provide a short description" className="w-full h-24 p-3 text-[13px] outline-none resize-none"></textarea>
                    </div>
                  </div>
                </div>

              </div>

              {/* Profile Picture Section (Right side) */}
              <div className="w-full xl:w-48 flex flex-col items-center xl:items-start shrink-0">
                <div className="text-[13px] font-medium text-[#4B5563] mb-4 xl:text-right w-full">aimlengineer hirelexa</div>
                <div className="w-24 h-24 rounded-full bg-[#0EA5B7] text-white flex items-center justify-center text-3xl font-normal tracking-wide mb-4 mx-auto xl:mx-0">
                  AH
                </div>
                <button className="h-8 px-4 rounded border border-[#0EA5B7] text-[#0EA5B7] text-[12px] font-semibold hover:bg-[#0EA5B7]/5 transition-colors mx-auto xl:mx-0">
                  Upload Profile Picture
                </button>
              </div>
            </div>
          </div>

          {/* Pro Settings (Disabled State Overlay effect) */}
          <div className="relative bg-[#F3F4F6] border border-[#E5E7EB] rounded shadow-sm p-6 mb-6">
            <h2 className="text-lg font-normal text-[#1F2937] mb-6">WeTravel Pro Settings</h2>
            
            {/* The faded content */}
            <div className="opacity-40 space-y-6 pointer-events-none blur-[1px]">
              {/* Fake Pro Fields */}
              <div className="flex gap-6">
                <div className="w-40 text-[13px] font-medium text-[#4B5563]">Add a Business Logo</div>
                <div className="flex-1"><div className="w-32 h-8 bg-gray-300 rounded"></div></div>
              </div>
              <div className="flex gap-6">
                <div className="w-40 text-[13px] font-medium text-[#4B5563]">Custom URL</div>
                <div className="flex-1"><div className="w-full h-10 bg-gray-300 rounded"></div></div>
              </div>
              <div className="flex gap-6">
                <div className="w-40 text-[13px] font-medium text-[#4B5563]">Include partner insurance</div>
                <div className="flex-1"><div className="w-24 h-8 bg-gray-300 rounded"></div></div>
              </div>
            </div>

            {/* The Upgrade Dialog Overlay */}
            <div className="absolute inset-0 flex items-center justify-center p-6">
              <div className="bg-white rounded-lg shadow-xl p-8 max-w-sm w-full text-center border border-[#E5E7EB]">
                <h3 className="text-[#4B5563] text-sm font-medium mb-5">
                  Upgrade your plan to get access to WeTravel Pro settings
                </h3>
                <button className="w-full h-10 mb-4 rounded bg-[#0EA5B7] hover:bg-[#0C8B9A] text-white text-[13px] font-semibold transition-colors shadow-sm">
                  Upgrade To Pro
                </button>
                <a href="#" className="text-[#0EA5B7] text-[13px] hover:underline">
                  Learn more about plans
                </a>
              </div>
            </div>
          </div>

          {/* Partner API Integration */}
          <div className="bg-[#F3F4F6] border border-[#E5E7EB] rounded shadow-sm p-6 mb-6">
            <h2 className="text-lg font-normal text-[#1F2937] mb-6">Partner API Integration</h2>
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
                <div className="w-40 text-[13px] font-medium text-[#4B5563] leading-snug">Learn about WeTravel's APIs</div>
                <div className="flex-1">
                  <button className="h-9 px-4 rounded border border-[#0EA5B7] text-[#0EA5B7] text-[13px] font-semibold bg-transparent transition-colors min-w-[200px]">
                    Explore API documentation
                  </button>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
                <div className="w-40 text-[13px] font-medium text-[#4B5563]">Partner API key</div>
                <div className="flex-1 flex items-center gap-3">
                  <input type="text" disabled className="flex-1 h-9 px-3 border border-[#D1D5DB] bg-transparent rounded text-[13px]" />
                  <button className="h-9 px-4 rounded border border-[#0EA5B7] text-[#0EA5B7] text-[13px] font-semibold bg-transparent transition-colors">
                    Generate API key
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Zapier Integration */}
          <div className="bg-[#F3F4F6] border border-[#E5E7EB] rounded shadow-sm p-6 mb-8">
            <h2 className="text-lg font-normal text-[#1F2937] mb-6">Zapier Integration</h2>
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
                <div className="w-40 text-[13px] font-medium text-[#4B5563] leading-snug">Connect WeTravel with 2000+ apps with Zapier</div>
                <div className="flex-1">
                  <button className="h-9 px-4 rounded border border-[#0EA5B7] text-[#0EA5B7] text-[13px] font-semibold bg-transparent transition-colors min-w-[200px]">
                    Explore WeTravel integrations
                  </button>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
                <div className="w-40 text-[13px] font-medium text-[#4B5563]">Zapier API key</div>
                <div className="flex-1 flex items-center gap-3">
                  <input type="text" disabled className="flex-1 h-9 px-3 border border-[#D1D5DB] bg-transparent rounded text-[13px]" />
                  <button className="h-9 px-4 rounded border border-[#0EA5B7] text-[#0EA5B7] text-[13px] font-semibold bg-transparent transition-colors">
                    Generate API key
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="mb-20">
            <button className="h-10 px-6 rounded bg-[#22C55E] hover:bg-[#1AAE52] text-white text-[14px] font-semibold transition-colors shadow-sm">
              Update Profile
            </button>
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
