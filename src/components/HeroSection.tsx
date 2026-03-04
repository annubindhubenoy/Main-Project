import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ShieldCheck, Star, MapPin } from "lucide-react";
import heroImage from "@/assets/hero-image.jpg";

const HeroSection = () => {
  return (
    <section className="relative pt-16 overflow-hidden">
      <div className="container mx-auto px-4 py-16 md:py-24 grid md:grid-cols-2 gap-12 items-center">
        <div className="space-y-6 animate-fade-in-up">
          <div className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-1.5 text-sm font-medium text-accent-foreground">
            <ShieldCheck className="h-4 w-4" />
            Verified & Trusted Workers
          </div>

          <h1 className="font-heading text-4xl md:text-5xl lg:text-6xl leading-tight text-foreground">
            Your Home Deserves<br />
            <span className="text-gradient-primary">Safe Hands</span>
          </h1>

          <p className="text-lg text-muted-foreground max-w-md leading-relaxed">
            Connect with verified cleaners, plumbers, gardeners and more in your area. Background-checked professionals at fair, transparent prices.
          </p>

          <div className="flex flex-wrap gap-3">
            <Link to="/register?role=user">
              <Button size="lg" className="text-base px-8">
                Book a Service
              </Button>
            </Link>
            <Link to="/register?role=worker">
              <Button size="lg" variant="outline" className="text-base px-8">
                Join as Worker
              </Button>
            </Link>
          </div>

          <div className="flex items-center gap-6 pt-2 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Star className="h-4 w-4 text-secondary fill-secondary" />
              4.8 Rating
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-primary" />
              50+ Districts
            </span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-primary" />
              2K+ Workers
            </span>
          </div>
        </div>

        <div className="relative animate-fade-in" style={{ animationDelay: "0.2s" }}>
          <div className="rounded-2xl overflow-hidden shadow-elevated">
            <img
              src={heroImage}
              alt="Professional home service worker helping a family"
              className="w-full h-auto object-cover aspect-[16/10]"
            />
          </div>
          <div className="absolute -bottom-4 -left-4 bg-card rounded-xl shadow-card p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-gradient-hero flex items-center justify-center">
              <ShieldCheck className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">100% Verified</p>
              <p className="text-xs text-muted-foreground">ID & Background Checked</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
