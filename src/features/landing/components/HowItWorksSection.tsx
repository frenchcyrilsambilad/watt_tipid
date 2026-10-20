import { FC, ReactElement } from "react";
import { SectionHeader } from "./SectionHeader";
import { HowItWorksStepCard, StepItem } from "./HowItWorksStepCard";

const STEPS: StepItem[] = [
  {
    number: "01",
    title: "Register your appliances",
    description:
      "Add your appliances with their wattage and average daily hours of use. Update these details when your household habits change.",
    bullets: ["Your appliance details", "Daily usage hours"],
  },
  {
    number: "02",
    title: "Get your energy report",
    description:
      "Review estimated monthly kWh, projected electricity costs, and consumption by appliance category. Costs use the electricity rate in your settings.",
    bullets: ["Estimated consumption", "Configurable electricity rate"],
  },
  {
    number: "03",
    title: "Explore energy-saving suggestions",
    description:
      "Ask the AI advisor about your appliance usage and review saving tips. Compare suggestions with your household needs before making changes.",
    bullets: ["AI chat", "Appliance saving tips"],
  },
];

export const HowItWorksSection: FC = (): ReactElement => {
  return (
    <section id="works" className="bg-muted/5">
      <div className="mx-auto max-w-7xl px-10 py-28">
        <SectionHeader
          badge="How WattTipid Works"
          title="From appliance details to energy insights"
          align="center"
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 relative">
          <div className="hidden md:block absolute top-8 left-0 right-[28%] h-0.5 bg-muted -z-10" />

          {STEPS.map((step) => (
            <HowItWorksStepCard key={step.number} step={step} />
          ))}
        </div>
      </div>

      <div className="bg-linear-to-r from-emerald-900 to-primary text-background py-16">
        <div className="mx-auto max-w-7xl px-6 grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
          <div>
            <p className="text-2xl font-extrabold">Appliances</p>
            <p className="text-sm mt-1">Record wattage and daily use</p>
          </div>
          <div>
            <p className="text-2xl font-extrabold">Estimates</p>
            <p className="text-sm mt-1">Review projected kWh and costs</p>
          </div>
          <div>
            <p className="text-2xl font-extrabold">AI guidance</p>
            <p className="text-sm mt-1">
              Explore energy-saving ideas
            </p>
          </div>
          <div>
            <p className="text-2xl font-extrabold">Capstone</p>
            <p className="text-sm mt-1">University of Cebu Main Campus</p>
          </div>
        </div>
      </div>
    </section>
  );
};
