import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

const CTASection = () => {
  return (
    <section className="py-20">
      <div className="container mx-auto px-4">
        <div className="bg-gradient-hero rounded-2xl p-10 md:p-16 text-center text-primary-foreground">
          <h2 className="font-heading text-3xl md:text-4xl mb-4">
            Ready to Get Started?
          </h2>
          <p className="text-primary-foreground/80 max-w-md mx-auto mb-8">
            Join thousands of happy families who trust Safety Home for reliable, verified home services.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Button size="lg" variant="secondary" className="text-base px-8">
              Book a Service <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
            <Button size="lg" variant="outline" className="text-base px-8 border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10">
              Register as Worker
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CTASection;
