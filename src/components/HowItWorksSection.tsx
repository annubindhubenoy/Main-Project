import { UserPlus, Search, CalendarCheck, Star } from "lucide-react";

const steps = [
  { icon: UserPlus, title: "Sign Up", description: "Create your free account in under a minute" },
  { icon: Search, title: "Find Workers", description: "Browse verified professionals near your location" },
  { icon: CalendarCheck, title: "Book Service", description: "Choose your time, address, and payment method" },
  { icon: Star, title: "Rate & Review", description: "Share your experience to help the community" },
];

const HowItWorksSection = () => {
  return (
    <section id="how-it-works" className="py-20">
      <div className="container mx-auto px-4">
        <div className="text-center max-w-lg mx-auto mb-14">
          <h2 className="font-heading text-3xl md:text-4xl text-foreground mb-3">
            How It Works
          </h2>
          <p className="text-muted-foreground">
            Getting help at home is simple and safe.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map((step, i) => (
            <div
              key={step.title}
              className="text-center animate-fade-in-up"
              style={{ animationDelay: `${i * 0.15}s` }}
            >
              <div className="relative mx-auto mb-5">
                <div className="h-16 w-16 rounded-full bg-gradient-hero flex items-center justify-center mx-auto text-primary-foreground">
                  <step.icon className="h-7 w-7" />
                </div>
                <span className="absolute -top-2 -right-2 h-7 w-7 rounded-full bg-secondary text-secondary-foreground text-xs font-bold flex items-center justify-center">
                  {i + 1}
                </span>
              </div>
              <h3 className="font-heading text-lg text-foreground mb-2">{step.title}</h3>
              <p className="text-sm text-muted-foreground">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;
