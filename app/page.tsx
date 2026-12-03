import { HeroSection } from "../components/landing/HeroSection";
import { StatsBar } from "../components/landing/StatsBar";
import { FeaturesSection } from "../components/landing/FeaturesSection";
import { HowItWorksSection } from "../components/landing/HowItWorksSection";
import { TestimonialsSection } from "../components/landing/TestimonialsSection";
import { WhySection } from "../components/landing/WhySection";
import { ParticipationSection } from "../components/landing/ParticipationSection";
import { CTASection } from "../components/landing/CTASection";
import { Navbar } from "../components/layout/Navbar";
import { Footer } from "../components/layout/Footer";

/**
 * Alur landing:
 * janji → bukti produk → bab penjelasan → bukti manusia → bab gelap →
 * partisipasi → ajakan (pintu) → direktori.
 */
export default function LandingPage() {
  return (
    <div className="min-h-screen bg-surface text-slate-900">
      <Navbar />
      <main>
        <HeroSection />
        <StatsBar />
        <FeaturesSection />
        <HowItWorksSection />
        <TestimonialsSection />
        <WhySection />
        <ParticipationSection />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
}
