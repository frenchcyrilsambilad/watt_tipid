import { FC, ReactElement } from "react";
import { Check, Crown, Sparkles, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SectionHeader } from "./SectionHeader";

interface PlanSummary {
  name: string;
  price: string;
  tagline: string;
  icon: typeof Zap;
  appliances: number;
  inherits?: string;
  benefits: string[];
  highlight?: string;
}

/** Mirrors the backend's approved Free, Standard and Premium plans */
const PLANS: PlanSummary[] = [
  {
    name: "Free",
    price: "₱0",
    tagline: "Start tracking what your appliances cost.",
    icon: Zap,
    appliances: 10,
    benefits: ["Appliance cost estimates", "Bill scanning", "Personal savings tips"],
  },
  {
    name: "Standard",
    price: "₱99",
    tagline: "Understand your bills with an AI advisor.",
    icon: Sparkles,
    appliances: 25,
    inherits: "Everything in Free, plus",
    benefits: [
      "AI Advisor that knows your appliances, with saved chats",
      "Savings reports that compare your bills",
      "Printable household savings guide",
    ],
  },
  {
    name: "Premium",
    price: "₱199",
    tagline: "Decide which appliances are worth replacing.",
    icon: Crown,
    appliances: 50,
    inherits: "Everything in Standard, plus",
    benefits: [
      "Side-by-side appliance replacement comparisons",
      "Estimated monthly kWh and peso savings",
      "Payback time when the purchase price is known",
      "30-Day Savings Challenge",
    ],
    highlight: "Most savings",
  },
];

interface PlansSectionProps {
  onRegisterClick: () => void;
}

export const PlansSection: FC<PlansSectionProps> = ({ onRegisterClick }): ReactElement => (
  <section id="plans" className="py-24 bg-background scroll-mt-16">
    <div className="mx-auto max-w-7xl px-6">
      <SectionHeader
        badge="Plans"
        title="Start free. Upgrade when you want deeper savings."
        subtitle="Each tier adds tools on top of the one before it, so higher plans always do more."
        align="center"
      />

      <div className="grid gap-6 md:grid-cols-3 items-stretch">
        {PLANS.map((plan) => {
          const Icon = plan.icon;
          const featured = Boolean(plan.highlight);
          return (
            <article
              key={plan.name}
              aria-label={`${plan.name} plan`}
              className={cn(
                "relative flex flex-col gap-6 rounded-3xl border p-7 transition-all duration-300 hover:-translate-y-1",
                featured
                  ? "border-primary bg-primary/5 shadow-xl shadow-primary/15 md:scale-[1.03]"
                  : "border-muted bg-card shadow-sm hover:shadow-lg",
              )}
            >
              {plan.highlight && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-4 py-1 text-xs font-bold text-primary-foreground shadow">
                  {plan.highlight}
                </span>
              )}
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <span className="h-10 w-10 rounded-xl bg-chart-1/20 text-primary flex items-center justify-center">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <h3 className="text-xl font-bold">{plan.name}</h3>
                </div>
                <p className="flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold tracking-tight">{plan.price}</span>
                  <span className="text-sm text-muted-foreground">/ month</span>
                </p>
                <p className="text-sm text-muted-foreground">{plan.tagline}</p>
              </div>

              <div className="rounded-2xl bg-muted/60 px-4 py-3 text-sm">
                Track up to <strong className="text-primary">{plan.appliances} appliances</strong>
              </div>

              <ul className="space-y-2.5 text-sm" aria-label={`${plan.name} benefits`}>
                {plan.inherits && <li className="font-semibold text-foreground/80">{plan.inherits}</li>}
                {plan.benefits.map((benefit) => (
                  <li key={benefit} className="flex items-start gap-2">
                    <Check className="h-4 w-4 mt-0.5 shrink-0 text-primary" aria-hidden />
                    {benefit}
                  </li>
                ))}
              </ul>

              <Button
                type="button"
                variant={featured ? "default" : "oppposite"}
                onClick={onRegisterClick}
                className="mt-auto w-full rounded-2xl py-6 font-semibold"
              >
                {plan.name === "Free" ? "Create a free account" : `Start free, upgrade to ${plan.name}`}
              </Button>
            </article>
          );
        })}
      </div>

      <p className="mt-8 text-center text-xs text-muted-foreground">
        Paid plans are bought one month at a time and do not renew automatically.
      </p>
    </div>
  </section>
);
