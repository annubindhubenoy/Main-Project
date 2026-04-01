import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Home, Users, ShieldCheck, Wallet, Calendar, MessageSquare, IndianRupee, MapPin, Briefcase, FileText, CheckCircle, Clock as ClockIcon, XCircle, BadgeCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

const API_URL = "http://localhost:8000/api/auth";

const navItems = [
  { title: "Overview", url: "/admin/dashboard", icon: Home },
  { title: "Verification", url: "/admin/verification", icon: ShieldCheck },
  { title: "Users", url: "/admin/users", icon: Users },
  { title: "Workers", url: "/admin/workers", icon: Users },
  { title: "Bookings", url: "/admin/bookings", icon: Calendar },
  { title: "Payments", url: "/admin/payments", icon: Wallet },
  { title: "Reviews", url: "/admin/reviews", icon: MessageSquare },
];

interface Booking {
  id: number;
  user: {
    id: number;
    name: string;
    phone: string;
    email: string;
  };
  worker: {
    id: number | null;
    name: string;
    phone: string;
    email: string;
  };
  service: string;
  date: string;
  time_slot: string;
  service_address: string;
  service_description: string;
  work_hours: number;
  total_amount: string;
  status: string;
  created_at: string;
}

function formatDuration(work_hours: number): string {
  const hrs = Math.floor(work_hours);
  const mins = Math.round((work_hours % 1) * 60);
  const parts = [];
  if (hrs > 0) parts.push(`${hrs} hr${hrs !== 1 ? "s" : ""}`);
  if (mins > 0) parts.push(`${mins} min${mins !== 1 ? "s" : ""}`);
  return parts.length > 0 ? parts.join(" ") : "0 hrs";
}

const getStatusBadge = (status: string) => {
  switch (status) {
    case "confirmed":
      return <Badge className="bg-green-600 text-white"><CheckCircle className="h-3 w-3 mr-1" /> Accepted</Badge>;
    case "pending":
      return <Badge className="bg-amber-500 text-white"><ClockIcon className="h-3 w-3 mr-1" /> Pending</Badge>;
    case "cancelled":
      return <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" /> Cancelled</Badge>;
    case "completed":
      return <Badge className="bg-blue-600 text-white"><BadgeCheck className="h-3 w-3 mr-1" /> Completed</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
};

const AdminBookings = () => {
  const { toast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [adminName, setAdminName] = useState("Admin");
  const [filter, setFilter] = useState<"all" | "pending" | "confirmed" | "cancelled" | "completed">("all");

  useEffect(() => {
    const fetchAdminInfo = async () => {
      const token = localStorage.getItem("token");
      if (!token) return;
      try {
        const res = await fetch(`${API_URL}/me/`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setAdminName(data.name || "Admin");
        }
      } catch {}
    };

    const fetchBookings = async () => {
      const token = localStorage.getItem("token");
      if (!token) return;

      try {
        const response = await fetch(`${API_URL}/admin/bookings/`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) throw new Error("Failed to fetch bookings");
        const data = await response.json();
        setBookings(data);
      } catch (error: any) {
        toast({ title: "Error", description: error.message, variant: "destructive" });
      } finally {
        setLoading(false);
      }
    };

    fetchAdminInfo();
    fetchBookings();
  }, [toast]);

  if (loading) {
    return (
      <DashboardLayout navItems={navItems} roleLabel="Admin" userName={adminName}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
        </div>
      </DashboardLayout>
    );
  }

  const filteredBookings = filter === "all"
    ? bookings
    : bookings.filter(b => b.status === filter);

  const counts = {
    all: bookings.length,
    pending: bookings.filter(b => b.status === "pending").length,
    confirmed: bookings.filter(b => b.status === "confirmed").length,
    cancelled: bookings.filter(b => b.status === "cancelled").length,
    completed: bookings.filter(b => b.status === "completed").length,
  };

  return (
    <DashboardLayout navItems={navItems} roleLabel="Admin" userName={adminName}>
      <div className="space-y-6">
        <div>
          <h1 className="font-heading text-2xl md:text-3xl text-foreground">Platform Bookings</h1>
          <p className="text-muted-foreground">View and monitor all service bookings across the platform.</p>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          {(["all", "pending", "confirmed", "completed", "cancelled"] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors border ${
                filter === tab
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-background text-muted-foreground border-border hover:border-primary hover:text-foreground"
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
              <span className="ml-1.5 bg-muted text-muted-foreground text-xs rounded-full px-1.5 py-0.5">
                {counts[tab]}
              </span>
            </button>
          ))}
        </div>

        {filteredBookings.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <Calendar className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-medium text-foreground mb-2">No bookings found</h3>
              <p className="text-muted-foreground">There are no {filter !== "all" ? `${filter} ` : ""}bookings on the platform yet.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredBookings.map((booking) => (
              <Card key={booking.id} className="overflow-hidden">
                <CardContent className="p-0">
                  <div className={`h-1 w-full ${
                    booking.status === "confirmed" ? "bg-green-500" :
                    booking.status === "pending" ? "bg-amber-400" :
                    booking.status === "cancelled" ? "bg-red-500" :
                    booking.status === "completed" ? "bg-blue-500" : "bg-muted"
                  }`} />
                  
                  <div className="p-5 grid md:grid-cols-4 gap-6">
                    {/* User and Worker Details */}
                    <div className="col-span-1 md:col-span-2 grid grid-cols-2 gap-4">
                      {/* Customer Info */}
                      <div className="space-y-2">
                        <h3 className="text-xs font-semibold text-muted-foreground tracking-wide uppercase">Customer</h3>
                        <div>
                          <p className="font-semibold text-sm">{booking.user.name}</p>
                          <p className="text-sm text-muted-foreground">{booking.user.email}</p>
                          <p className="text-sm text-muted-foreground">{booking.user.phone || "No phone"}</p>
                        </div>
                      </div>

                      {/* Worker Info */}
                      <div className="space-y-2">
                        <h3 className="text-xs font-semibold text-muted-foreground tracking-wide uppercase">Worker Assigned</h3>
                        <div>
                          <p className="font-semibold text-sm">{booking.worker.name}</p>
                          <p className="text-sm text-muted-foreground">{booking.worker.email}</p>
                          <p className="text-sm text-muted-foreground">{booking.worker.phone || "No phone"}</p>
                        </div>
                      </div>
                    </div>

                    {/* Booking Request Info */}
                    <div className="space-y-2 col-span-1">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-semibold text-muted-foreground tracking-wide uppercase">Service</h3>
                      </div>
                      <div className="space-y-1.5 text-sm">
                        <div className="flex items-center gap-2">
                          <Briefcase className="h-4 w-4 text-muted-foreground shrink-0" />
                          <span className="font-medium truncate">{booking.service}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
                          <span>{new Date(booking.date).toLocaleDateString("en-GB", {
                            day: "numeric", month: "short"
                          })} &bull; {booking.time_slot.replace(/\s*\(.*\)/g, "")}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <ClockIcon className="h-4 w-4 text-muted-foreground shrink-0" />
                          <span>{formatDuration(booking.work_hours)}</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <MapPin className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                          <span className="leading-snug line-clamp-2" title={booking.service_address}>{booking.service_address}</span>
                        </div>
                        {booking.service_description && (
                          <div className="flex items-start gap-2">
                            <FileText className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                            <span className="text-muted-foreground leading-snug line-clamp-2" title={booking.service_description}>{booking.service_description}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Status and Financials */}
                    <div className="space-y-3 col-span-1 border-l pl-6 flex flex-col justify-between">
                      <div>
                        {getStatusBadge(booking.status)}
                        <p className="text-xs text-muted-foreground mt-2">
                          Booked on <br/>
                          {new Date(booking.created_at).toLocaleDateString()}
                        </p>
                      </div>
                      
                      <div>
                        <span className="text-xs text-muted-foreground tracking-wide uppercase block mb-1">Total Bill</span>
                        <div className="flex items-baseline gap-1">
                          <IndianRupee className="h-4 w-4 text-primary" />
                          <span className="text-2xl font-bold text-primary">
                            {parseFloat(booking.total_amount).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AdminBookings;
