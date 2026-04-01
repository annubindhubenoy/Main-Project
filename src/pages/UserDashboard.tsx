import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "@/components/DashboardLayout";
import { Home, Calendar, Star, User, Sparkles, Paintbrush, Wrench, Zap, TreePine, Bug, Tv, WashingMachine, Refrigerator, Droplets, Flame, Briefcase, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

const API_URL = "http://localhost:8000/api/auth";

const navItems = [
  { title: "Overview", url: "/user/dashboard", icon: Home },
  { title: "Find Workers", url: "/user/find-workers", icon: Search },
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

interface Booking {
  id: number;
  service: string;
  worker: string;
  date: string;
  status: string;
  amount: string;
}

interface DashboardData {
  user: {
    name: string;
    email: string;
  };
  stats: {
    total_bookings: number;
    completed: number;
    upcoming: number;
    reviews_given: number;
  };
  recent_bookings: Booking[];
}

const UserDashboard = () => {
  const { toast } = useToast();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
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
      const response = await fetch(`${API_URL}/user/dashboard/`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch dashboard data");
      }

      const dashboardData = await response.json();
      setData(dashboardData);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to load dashboard",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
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

  const userName = data?.user?.name || "User";
  const stats = data?.stats || { total_bookings: 0, completed: 0, upcoming: 0, reviews_given: 0 };
  const recentBookings = data?.recent_bookings || [];

  return (
    <DashboardLayout navItems={navItems} roleLabel="User" userName={userName}>
      <div className="space-y-6">
        <div>
          <h1 className="font-heading text-2xl md:text-3xl text-foreground">Welcome back, {userName}!</h1>
          <p className="text-muted-foreground">Here's an overview of your home services.</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Total Bookings", value: stats.total_bookings.toString() },
            { label: "Completed", value: stats.completed.toString() },
            { label: "Upcoming", value: stats.upcoming.toString() },
            { label: "Reviews Given", value: stats.reviews_given.toString() },
          ].map((s) => (
            <div key={s.label} className="bg-card rounded-xl shadow-card p-5">
              <p className="text-sm text-muted-foreground">{s.label}</p>
              <p className="text-2xl font-heading text-foreground mt-1">{s.value}</p>
            </div>
          ))}
        </div>

        {/* Available Services */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-heading text-lg text-foreground">Available Services</h2>
            <Link to="/services">
              <Button variant="ghost" size="sm">View All Services</Button>
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {services.map((service) => {
              const IconComponent = service.icon;
              return (
                <Link key={service.name} to={`/book-service?service=${encodeURIComponent(service.name)}`}>
                  <div className="bg-card rounded-xl shadow-card p-5 hover:shadow-lg transition-shadow cursor-pointer group">
                    <div className={`h-14 w-14 rounded-xl ${service.color} flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}>
                      <IconComponent className="h-7 w-7" />
                    </div>
                    <h3 className="font-medium text-foreground">{service.name}</h3>
                    <p className="text-xs text-muted-foreground mt-1">{service.description}</p>
                    <Button variant="ghost" size="sm" className="mt-3 w-full">
                      Book Now
                    </Button>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Recent Bookings */}
        <div className="bg-card rounded-xl shadow-card">
          <div className="flex items-center justify-between p-5 border-b border-border">
            <h2 className="font-heading text-lg text-foreground">Recent Bookings</h2>
            <Button variant="ghost" size="sm">View All</Button>
          </div>
          <div className="divide-y divide-border">
            {recentBookings.length === 0 ? (
              <div className="p-5 text-center text-muted-foreground">
                No bookings yet
              </div>
            ) : (
              recentBookings.map((b) => (
              <div key={b.id} className="flex items-center justify-between p-5">
                <div>
                  <p className="text-sm font-medium text-foreground">{b.service}</p>
                  <p className="text-xs text-muted-foreground">{b.worker} · {b.date}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-foreground">{b.amount}</span>
                  <Badge variant={b.status === "Completed" ? "default" : "secondary"} className={b.status === "Completed" ? "bg-primary" : ""}>
                    {b.status}
                  </Badge>
                </div>
              </div>
            ))
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default UserDashboard;
