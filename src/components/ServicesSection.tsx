import { Paintbrush, Wrench, Flower2, Zap, Hammer, SprayCan } from "lucide-react";

const services = [
  { icon: SprayCan, title: "Cleaning", description: "Deep home cleaning, kitchen & bathroom sanitization" },
  { icon: Wrench, title: "Plumbing", description: "Pipe repairs, installations & leak fixing" },
  { icon: Flower2, title: "Gardening", description: "Lawn care, landscaping & plant maintenance" },
  { icon: Zap, title: "Electrical", description: "Wiring, repairs & appliance installation" },
  { icon: Paintbrush, title: "Painting", description: "Interior & exterior painting services" },
  { icon: Hammer, title: "Carpentry", description: "Furniture repair, fitting & woodwork" },
];

const ServicesSection = () => {
  return (
    <section id="services" className="py-20 bg-muted/50">
      <div className="container mx-auto px-4">
        <div className="text-center max-w-lg mx-auto mb-14">
          <h2 className="font-heading text-3xl md:text-4xl text-foreground mb-3">
            Services We Offer
          </h2>
          <p className="text-muted-foreground">
            Professional home services delivered by verified experts in your neighbourhood.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((service, i) => (
            <div
              key={service.title}
              className="group bg-card rounded-xl p-6 shadow-card hover:shadow-elevated transition-all duration-300 hover:-translate-y-1 cursor-pointer animate-fade-in-up"
              style={{ animationDelay: `${i * 0.1}s` }}
            >
              <div className="h-12 w-12 rounded-lg bg-accent flex items-center justify-center mb-4 group-hover:bg-primary group-hover:text-primary-foreground transition-colors text-accent-foreground">
                <service.icon className="h-6 w-6" />
              </div>
              <h3 className="font-heading text-xl text-foreground mb-2">{service.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{service.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ServicesSection;
