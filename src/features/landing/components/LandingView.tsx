import { FC, ReactElement } from "react";
import { Header } from "./Header";
import { HeroSection } from "./HeroSection";
import { FeaturesSection } from "./FeaturesSection";
import { HowItWorksSection } from "./HowItWorksSection";
import { ProjectSection } from "./ProjectSection";
import { CTASection } from "./CTASection";
import { ContactSection } from "./ContactSection";
import { FooterSection } from "./FooterSection";
import { FaqSection } from "@/features/content/components/FaqSection";

interface LandingViewProps {
  onLoginClick: () => void;
  onRegisterClick: () => void;
}

export const LandingView: FC<LandingViewProps> = ({
  onLoginClick,
  onRegisterClick,
}): ReactElement => {
  return (
    <div className="min-h-screen bg-primary/5">
      <Header onLoginClick={onLoginClick} onRegisterClick={onRegisterClick} />
      <HeroSection onRegisterClick={onRegisterClick} />
      <FeaturesSection />
      <HowItWorksSection />
      <ProjectSection />
      <FaqSection />
      <CTASection onRegisterClick={onRegisterClick} />
      <ContactSection />
      <FooterSection />
    </div>
  );
};
