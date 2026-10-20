import { FC, ReactElement } from "react";
import { ChartNoAxesColumn, Lightbulb, MessageSquare } from "lucide-react";
import { SectionHeader } from "./SectionHeader";
import { FeatureCard, FeatureItem } from "./FeatureCard";

const OBJECTIVES: FeatureItem[] = [
  {
    title: "Understand appliance consumption",
    tag: "Objective 01",
    description:
      "Help households see how appliance wattage and daily usage contribute to estimated monthly electricity consumption.",
    icon: <ChartNoAxesColumn className="h-5 w-5" />,
  },
  {
    title: "Make electricity costs easier to explore",
    tag: "Objective 02",
    description:
      "Present estimated kWh, projected costs, and appliance breakdowns using the electricity rate entered by the user.",
    icon: <Lightbulb className="h-5 w-5" />,
  },
  {
    title: "Support informed energy choices",
    tag: "Objective 03",
    description:
      "Use conversational AI and appliance saving tips to help users explore changes that suit their household routines.",
    icon: <MessageSquare className="h-5 w-5" />,
  },
];

export const ProjectSection: FC = (): ReactElement => {
  return (
    <section id="project" className="py-20 bg-background">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeader
          badge="About the Capstone"
          title="Energy awareness for Filipino households"
          subtitle="WattTipid is a capstone prototype at University of Cebu Main Campus. These objectives guide the project."
          align="center"
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {OBJECTIVES.map((objective) => (
            <FeatureCard key={objective.title} feature={objective} />
          ))}
        </div>

        <p className="mx-auto mt-10 max-w-3xl text-center text-sm text-muted-foreground leading-relaxed">
          Estimates are based on the details you enter, rather than live meter
          readings. Actual bills may include other charges. Review AI suggestions
          before applying them to your household.
        </p>
      </div>
    </section>
  );
};
