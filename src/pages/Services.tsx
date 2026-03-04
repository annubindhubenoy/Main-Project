import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import DashboardLayout from "@/components/DashboardLayout";
import { Home, Calendar, Star, User, Sparkles, Paintbrush, Wrench, Zap, TreePine, Bug, Tv, WashingMachine, Refrigerator, Droplets, Flame, Briefcase, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

const API_URL = "http://localhost:8000/api/auth";

const navItems = [
  { title: "Overview", url: "/user/dashboard", icon: Home },
  { title: "Services", url: "/services", icon: Briefcase },
  { title: "My Bookings", url: "/user/bookings", icon: Calendar },
  { title: "Reviews", url: "/user/reviews", icon: Star },
  { title: "Profile", url: "/user/profile", icon: User },
];

// Available services with icons and colors
const services = [
  { name: "Cleaning", icon: Sparkles, color: "bg-blue-100 text-blue-600", description: "Home & office cleaning" },
  { name: "Plumbing", icon: Droplets, color: "bg-cyan-100 text-cyan-600", description: "Pipe repairs & fittings" },
  { name: "Electrical", icon: Zap, color: "bg-yellow-100 text-yellow-600", description: "Wiring & electrical work" },
  { name: "Carpentry", icon: Wrench, color: "bg-amber-100 text-amber-600", description: "Furniture & woodwork" },
  { name: "Painting", icon: Paintbrush, color: "bg-purple-100 text-purple-600", description: "Interior & exterior painting" },
  { name: "Gardening", icon: TreePine, color: "bg-green-100 text-green-600", description: "Lawn & garden care" },
  { name: "Pest Control", icon: Bug, color: "bg-red-100 text-red-600", description: "Pest removal services" },
  { name: "AC Repair", icon: Sparkles, color: "bg-indigo-100 text-indigo-600", description: "Air conditioning service" },
  { name: "TV Repair", icon: Tv, color: "bg-gray-100 text-gray-600", description: "Television repairs" },
  { name: "Washing Machine", icon: WashingMachine, color: "bg-teal-100 text-teal-600", description: "Washer repairs" },
  { name: "Refrigerator", icon: Refrigerator, color: "bg-sky-100 text-sky-600", description: "Fridge repairs" },
  { name: "Geyser Repair", icon: Flame, color: "bg-orange-100 text-orange-600", description: "Water heater service" },
];

interface UserData {
  name: string;
  email: string;
}

const Services = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [user, setUser] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      toast({
        title: "Error",
        description: "Please login first",
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(`${API_URL}/me/`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch user data");
      }

      const userData = await response.json();
      setUser(userData);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to load user data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleBookService = (serviceName: string) => {
    navigate(`/book-service?service=${encodeURIComponent(serviceName)}`);
  };

  if (loading) {
    return (
      <DashboardLayout navItems={navItems} roleLabel="User" userName="Loading...">
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </DashboardLayout>
    );
  }

  const userName = user?.name || "User";

  return (
    <DashboardLayout navItems={navItems} roleLabel="User" userName={userName}>
      <div className="space-y-6">
        <div>
          <h1 className="font-heading text-2xl md:text-3xl text-foreground">Available Services</h1>
          <p className="text-muted-foreground">Browse and book home services at your convenience.</p>
        </div>

        {/* Services Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {services.map((service) => {
            const IconComponent = service.icon;
            return (
              <div
                key={service.name}
                className="bg-card rounded-xl shadow-card p-5 hover:shadow-lg transition-shadow cursor-pointer group"
                onClick={() => handleBookService(service.name)}
              >
                <div className={`h-14 w-14 rounded-xl ${service.color} flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}>
                  <IconComponent className="h-7 w-7" />
                </div>
                <h3 className="font-medium text-foreground">{service.name}</h3>
                <p className="text-xs text-muted-foreground mt-1">{service.description}</p>
                <Button variant="ghost" size="sm" className="mt-3 w-full">
                  <MapPin className="h-4 w-4 mr-1" /> Book Now
                </Button>
              </div>
            );
          })}
        </div>

        {/* Info Section */}
        <div className="bg-muted/50 rounded-xl p-6">
          <h3 className="font-medium text-foreground mb-2">How it works</h3>
          <div className="grid md:grid-cols-3 gap-4 text-sm text-muted-foreground">
            <div className="flex items-start gap-3">
              <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium">1</div>
              <div>
                <p className="font-medium text-foreground">Select a Service</p>
                <p>Choose from our wide range of home services</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium">2</div>
              <div>
                <p className="font-medium text-foreground">Filter Workers</p>
                <p>Select your district and location to find workers</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium">3</div>
              <div>
                <p className="font-medium text-foreground">Book & Relax</p>
                <p>Choose a verified worker and book instantly</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Services;
