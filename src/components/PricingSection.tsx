import { Badge } from "@/components/ui/badge";

const tiers = [
  { level: "Fresher", experience: "1–6 Months", min: "₹150", hourly: "₹200", daily: "₹500" },
  { level: "Experienced", experience: "Up to 2 Years", min: "₹200", hourly: "₹300", daily: "₹700", popular: true },
  { level: "Professional", experience: "2+ Years", min: "₹300", hourly: "₹500", daily: "₹1000" },
];

const PricingSection = () => {
  return (
    <section id="pricing" className="py-20 bg-muted/50">
      <div className="container mx-auto px-4">
        <div className="text-center max-w-lg mx-auto mb-14">
          <h2 className="font-heading text-3xl md:text-4xl text-foreground mb-3">
            Fair & Transparent Pricing
          </h2>
          <p className="text-muted-foreground">
            Wages are set based on worker experience — no hidden fees.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
          {tiers.map((tier, i) => (
            <div
              key={tier.level}
              className={`relative rounded-xl p-6 shadow-card animate-fade-in-up ${
                tier.popular
                  ? "bg-gradient-hero text-primary-foreground ring-2 ring-primary scale-105"
                  : "bg-card text-foreground"
              }`}
              style={{ animationDelay: `${i * 0.1}s` }}
            >
              {tier.popular && (
                <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-secondary text-secondary-foreground border-0">
                  Most Common
                </Badge>
              )}
              <h3 className="font-heading text-xl mb-1">{tier.level}</h3>
              <p className={`text-sm mb-6 ${tier.popular ? "text-primary-foreground/80" : "text-muted-foreground"}`}>
                {tier.experience}
              </p>

              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className={tier.popular ? "text-primary-foreground/80" : "text-muted-foreground"}>Minimum</span>
                  <span className="font-semibold">{tier.min}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className={tier.popular ? "text-primary-foreground/80" : "text-muted-foreground"}>Hourly</span>
                  <span className="font-semibold">{tier.hourly}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className={tier.popular ? "text-primary-foreground/80" : "text-muted-foreground"}>Daily</span>
                  <span className="font-semibold text-lg">{tier.daily}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default PricingSection;
