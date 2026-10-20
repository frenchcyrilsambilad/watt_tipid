import { FC, ReactElement } from "react";
import { Leaf, ArrowRight, ChevronDown } from "lucide-react";
import { DashboardMockup } from "./DashboardMockup";
import { SectionBadge } from "./SectionBadge";
import { Button } from "@/components/ui/button";
import DotField from "@/components/DotField";

interface HeroSectionProps {
  onRegisterClick: () => void;
}

export const HeroSection: FC<HeroSectionProps> = ({
  onRegisterClick,
}): ReactElement => {
  const handleScrollDown = (): void => {
    const nextSection = document.getElementById("features");
    if (nextSection) {
      nextSection.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section className="relative min-h-[calc(100vh-64px)] flex flex-col justify-between pt-24 md:pt-32 pb-8">
      <div className="absolute inset-0 z-0">
        <DotField
          dotRadius={1.5}
          dotSpacing={20}
          bulgeStrength={100}
          glowRadius={0}
          sparkle={false}
          waveAmplitude={0}
          cursorRadius={50}
          cursorForce={0.1}
          bulgeOnly
        />
      </div>
      <div className="mx-auto max-w-7xl px-6 w-full flex flex-col md:flex-row items-center gap-12 md:gap-16 grow z-10">
        <div className="flex-1 space-y-6">
          <SectionBadge className="px-5 py-2 gap-2">
            <Leaf />
            WattTipid · Your Energy Companion
          </SectionBadge>

          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-foreground leading-tight">
            Stop guessing your bills.
            <span className="block text-primary">Start mastering your savings.</span>
          </h1>

          <p className="text-muted-foreground text-base md:text-lg max-w-xl leading-relaxed">
            Record appliance usage, understand your estimated electricity costs,
            and explore AI suggestions to make more informed energy choices
            for your household.
          </p>

          <div className="flex flex-col sm:flex-row items-center gap-4 pt-2">
            <Button
              onClick={onRegisterClick}
              className="w-full sm:w-auto font-semibold text-md px-6 py-8 rounded-2xl gap-2 shadow-lg"
            >
              Try WattTipid
              <ArrowRight />
            </Button>

            <Button
              variant="oppposite"
              onClick={handleScrollDown}
              className="w-full sm:w-auto font-semibold text-md px-8 py-8 rounded-2xl gap-2 shadow-lg"
            >
              See How It Works
            </Button>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-10 border-t border-muted-foreground/20 mt-12">
            <div>
              <p className="text-xl sm:text-2xl font-bold text-primary">Track</p>
              <p className="text-xs text-muted-foreground/80">
                appliance usage
              </p>
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-bold text-primary">Estimate</p>
              <p className="text-xs text-muted-foreground/80">
                monthly costs
              </p>
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-bold text-primary">Explore</p>
              <p className="text-xs text-muted-foreground/80">AI suggestions</p>
            </div>
          </div>
        </div>

        <div className="flex-1 flex justify-center relative w-full max-w-lg md:max-w-none">
          <DashboardMockup />
        </div>
      </div>

      <div className="flex justify-center items-center mt-4 z-10">
        <button
          type="button"
          onClick={handleScrollDown}
          className="flex flex-col items-center gap-2 text-xs font-medium text-muted-foreground/30 hover:text-muted-foreground/50 transition-colors cursor-pointer"
        >
          <span>Scroll to explore</span>
          <ChevronDown className="h-4 w-4 animate-bounce" />
        </button>
      </div>
    </section>
  );
};
