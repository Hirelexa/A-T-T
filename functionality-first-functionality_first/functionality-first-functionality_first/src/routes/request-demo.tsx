import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/site/Navbar";
import { Footer } from "@/components/site/Footer";
import { motion } from "framer-motion";
import { toast } from "sonner";

export const Route = createFileRoute("/request-demo")({
  head: () => ({
    meta: [
      { title: "Request a Demo — Voyaria" },
      { name: "description", content: "See Voyaria in action. Run your whole travel business from one platform." },
    ],
  }),
  component: RequestDemoPage,
});

function RequestDemoPage() {
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    toast.success("Demo request submitted! We'll be in touch soon.");
    (e.target as HTMLFormElement).reset();
  };

  return (
    <main className="relative min-h-screen bg-background text-foreground flex flex-col">
      <Navbar />
      
      <div className="flex-1 mt-28 lg:mt-32 pb-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid lg:grid-cols-2 gap-16 lg:gap-24 items-start">
            
            {/* Left Content */}
            <motion.div 
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              className="max-w-xl"
            >
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-primary mb-6 leading-[1.1]">
                Run the whole business from one platform. <br/>
                <span className="text-foreground">See Voyaria in action.</span>
              </h1>
              
              <p className="text-lg text-muted-foreground leading-relaxed mb-12">
                From the first inquiry in your CRM to the final supplier payout. AI-drafted itineraries, opportunity tracking, bookings, payments, and your website — built for multi-day tour operators, DMCs, and group travel businesses.
              </p>
              
              <div className="text-center sm:text-left">
                <div className="text-3xl font-bold text-primary mb-2">10,000+</div>
                <div className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-8">
                  multi-day travel businesses trust artchitectours
                </div>
                
                {/* Mock Logos */}
                <div className="flex flex-wrap justify-center sm:justify-start gap-8 opacity-60 grayscale">
                  <div className="text-xl font-bold font-serif">Kaleidoscope</div>
                  <div className="text-xl font-bold italic">Experience</div>
                  <div className="text-xl font-bold tracking-widest">REAL ASIA</div>
                  <div className="text-xl font-black">Prime Tours</div>
                  <div className="text-xl font-light">WORLD VEGAN</div>
                </div>
              </div>
            </motion.div>

            {/* Right Form */}
            <motion.div 
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="bg-card border border-border shadow-elegant rounded-[2rem] p-8 sm:p-10"
            >
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">First Name*</label>
                    <input required type="text" className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 transition-all" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Last Name*</label>
                    <input required type="text" className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 transition-all" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Company Email*</label>
                    <input required type="email" placeholder="name@company.com" className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 transition-all" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Company Website*</label>
                    <input required type="url" placeholder="www.voyaria.com" className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 transition-all" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Country*</label>
                    <select required className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 transition-all appearance-none">
                      <option value="">Please Select</option>
                      <option value="US">United States</option>
                      <option value="UK">United Kingdom</option>
                      <option value="CA">Canada</option>
                      <option value="AU">Australia</option>
                      <option value="IN">India</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Phone Number*</label>
                    <input required type="tel" className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 transition-all" />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">What best describes the nature of your business?*</label>
                  <select required className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 transition-all appearance-none">
                    <option value="">Please Select</option>
                    <option value="tour_operator">Tour Operator</option>
                    <option value="dmc">DMC</option>
                    <option value="travel_agent">Travel Agent</option>
                    <option value="retreat_leader">Retreat Leader</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">How long have you been in business?*</label>
                  <select required className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 transition-all appearance-none">
                    <option value="">Please Select</option>
                    <option value="less_than_1">Less than 1 year</option>
                    <option value="1_to_3">1 to 3 years</option>
                    <option value="3_to_5">3 to 5 years</option>
                    <option value="more_than_5">More than 5 years</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Annual Sales Volume (In US Dollars)*</label>
                  <select required className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 transition-all appearance-none">
                    <option value="">Please Select</option>
                    <option value="less_than_100k">Less than $100,000</option>
                    <option value="100k_to_500k">$100,000 - $500,000</option>
                    <option value="500k_to_1m">$500,000 - $1,000,000</option>
                    <option value="more_than_1m">More than $1,000,000</option>
                  </select>
                </div>

                <button type="submit" className="w-full gradient-brand text-primary-foreground font-semibold py-4 rounded-xl hover:scale-[1.02] transition-transform shadow-glow mt-4">
                  Request a demo
                </button>
              </form>
            </motion.div>

          </div>
        </div>
      </div>

      <Footer />
    </main>
  );
}
