import { FC, ReactElement, useEffect } from "react";
import { AppLogo } from "@/shared/ui/AppLogo";
import {
  Leaf,
  TrendingDown,
  MessageSquare,
  Shield,
  MoveLeft,
} from "lucide-react";
import { LoginForm } from "./LoginForm";
import { RegisterForm } from "./RegisterForm";
import { RegisterVerifyForm } from "./RegisterVerifyForm";
import { ForgotPasswordForm } from "./ForgotPasswordForm";
import { ResetPasswordForm } from "./ResetPasswordForm";
import type { AuthView } from "../store/auth.store";
import { AuthDecorCircles } from "./AuthDecorCircles";
import { AuthFeatureItem } from "./AuthFeatureItem";
import { AuthStatItem } from "./AuthStatItem";
import { AuthTabToggle } from "./AuthTabToggle";
import { AuthSwitchFooter } from "./AuthSwitchFooter";

type FormView = Exclude<AuthView, "landing">;

interface AuthSplitLayoutProps {
  view: FormView;
  onViewChange: (view: FormView) => void;
  onBack: () => void;
}

const HEADINGS: Record<FormView, [title: string, subtitle: string]> = {
  login: ["Welcome back!", "Sign in to your WattTipid account"],
  register: ["Create your account", "Start your energy-saving journey today"],
  verify_register: ["Verify your email", "Verify registration code"],
  forgot_password: ["Forgot your password?", "We'll email you a code to reset it"],
  reset_password: ["Reset your password", "Enter the code and choose a new password"],
};

const FEATURES = [
  { icon: TrendingDown, text: "Estimate monthly appliance consumption and costs" },
  { icon: Leaf, text: "Explore ways to reduce unnecessary electricity use" },
  {
    icon: MessageSquare,
    text: "Ask the AI advisor about your appliance usage",
  },
  { icon: Shield, text: "Email verification for account registration" },
];

const STATS = [
  { value: "Track", label: "appliances" },
  { value: "Estimate", label: "usage & cost" },
  { value: "Ask", label: "AI advisor" },
];

export const AuthSplitLayout: FC<AuthSplitLayoutProps> = ({
  view,
  onViewChange,
  onBack,
}): ReactElement => {
  // On phones the page itself scrolls, so start each step at its heading
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [view]);

  return (
    <div className="flex min-h-screen md:h-screen flex-col md:flex-row md:overflow-hidden">
      <div className="relative hidden md:flex flex-col justify-between w-full md:w-5/12 md:h-full bg-primary p-8 md:p-12 text-white overflow-hidden flex-shrink-0">
        <AuthDecorCircles className="top-0 right-0 translate-x-1/4 -translate-y-1/4" />
        <AuthDecorCircles className="bottom-0 left-0 -translate-x-1/4 translate-y-1/4" />

        <div className="flex items-center gap-2">
          <AppLogo size={40} />
          <span className="text-xl font-bold tracking-tight">WattTipid</span>
        </div>

        <div className="my-auto py-12 md:py-0 z-10">
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight leading-tight mb-4">
            Understand Your Household Electricity Use
          </h2>
          <p className="text-muted text-md mb-8">
            Explore appliance consumption, understand estimated costs, and find
            energy-saving ideas for your household.
          </p>

          <div className="space-y-4">
            {FEATURES.map((feature) => (
              <AuthFeatureItem
                key={feature.text}
                icon={feature.icon}
                text={feature.text}
              />
            ))}
          </div>

          <div className="grid grid-cols-3 gap-3 border-t border-muted/20 pt-8 mt-12 text-center">
            {STATS.map((stat) => (
              <AuthStatItem
                key={stat.label}
                value={stat.value}
                label={stat.label}
              />
            ))}
          </div>
        </div>

        <div className="text-xs text-muted/50 z-10">
          © 2026 WattTipid · Web-Based GenAI Energy Advisory
        </div>
      </div>

      <div className="flex flex-col w-full md:w-7/12 md:h-full md:overflow-y-auto p-5 sm:p-6 md:p-12">
        <div className="w-full max-w-lg sm:p-6 mx-auto my-auto">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              <MoveLeft className="h-3 w-3" />
              Back to website
            </button>
            <div className="flex items-center gap-2 font-bold text-primary md:hidden">
              <AppLogo size={28} />
              <span>WattTipid</span>
            </div>
          </div>

          <div className="mb-6">
            <h1 className="text-2xl font-semibold text-primary">{HEADINGS[view][0]}</h1>
            <p className="text-muted-foreground text-sm mt-1">{HEADINGS[view][1]}</p>
          </div>

          {(view === "login" || view === "register") && (
            <AuthTabToggle activeView={view} onViewChange={onViewChange} />
          )}

          {view === "login" && (
            <div>
              <LoginForm />
              <AuthSwitchFooter
                promptText="Don't have an account?"
                actionLabel="Register"
                onAction={() => onViewChange("register")}
              />
            </div>
          )}

          {view === "register" && (
            <div>
              <RegisterForm />
              <AuthSwitchFooter
                promptText="Already have an account?"
                actionLabel="Log in"
                onAction={() => onViewChange("login")}
              />
            </div>
          )}

          {view === "verify_register" && (
            <div>
              <RegisterVerifyForm />
            </div>
          )}

          {view === "forgot_password" && <ForgotPasswordForm />}

          {view === "reset_password" && <ResetPasswordForm />}
        </div>
      </div>
    </div>
  );
};
