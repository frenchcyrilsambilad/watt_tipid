import { FC, ReactElement } from "react";
import {
  ChartNoAxesColumn,
  MessageSquare,
  TrendingDown,
  Award,
  Shield,
  Settings2,
} from "lucide-react";
import { SectionHeader } from "./SectionHeader";
import { FeatureCard, FeatureItem } from "./FeatureCard";

const FEATURES: FeatureItem[] = [
  {
    title: "Appliance Consumption Estimates",
    tag: "Dashboard",
    description:
      "Record appliance wattage and daily usage to calculate estimated kWh and monthly electricity costs.",
    icon: <ChartNoAxesColumn className="h-5 w-5" />,
  },
  {
    title: "AI Energy Advisor",
    tag: "AI Chat",
    description:
      "Ask WattTipid anything about your consumption. It responds in natural language — including Filipino — with actionable, personalised advice.",
    icon: <MessageSquare className="h-5 w-5" />,
  },
  {
    title: "Appliance Saving Tips",
    tag: "Savings",
    description:
      "Review appliance suggestions with estimated savings and effort levels to explore changes that fit your household.",
    icon: <TrendingDown className="h-5 w-5" />,
  },
  {
    title: "Energy Saving Score",
    tag: "Overview",
    description:
      "View the prototype’s consumption-based score alongside your appliance totals and monthly estimates.",
    icon: <Award className="h-5 w-5" />,
  },
  {
    title: "Your Household Account",
    tag: "Account",
    description:
      "Create an account with email verification to save appliance details and return to your household dashboard.",
    icon: <Shield className="h-5 w-5" />,
  },
  {
    title: "Electricity Rate Settings",
    tag: "Settings",
    description:
      "Set your electricity rate in pesos per kWh so cost estimates reflect the rate you choose.",
    icon: <Settings2 className="h-5 w-5" />,
  },
];

export const FeaturesSection: FC = (): ReactElement => {
  return (
    <section id="features" className="py-30 bg-background">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeader
          badge="Platform Features"
          title="Tools to explore your household electricity use"
          subtitle="Record your appliances, review estimates, and explore AI guidance in one prototype."
        />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {FEATURES.map((feature) => (
            <FeatureCard key={feature.title} feature={feature} />
          ))}
        </div>
      </div>
    </section>
  );
};
