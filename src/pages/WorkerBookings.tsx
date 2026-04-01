import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import {
  Home, Calendar, Star, User, Clock, IndianRupee,
  CheckCircle, XCircle, FileText, Phone, MapPin, Briefcase, BadgeCheck,
  ShieldCheck, ClipboardCheck, Wallet
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

const API_URL = "http://localhost:8000/api/auth";

const navItems = [
  { title: "Overview", url: "/worker/dashboard", icon: Home },
  { title: "Verification", url: "/worker/verification", icon: ShieldCheck },
  { title: "Service Requests", url: "/worker/requests", icon: ClipboardCheck },
  { title: "Earnings", url: "/worker/earnings", icon: Wallet },
  { title: "Reviews", url: "/worker/reviews", icon: Star },
  { title: "Profile", url: "/worker/profile", icon: User },
];

interface Booking {
  id: number;
  user: {
    id: number;
    name: string;
    phone: string;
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

const WorkerBookings = () => {
  const { toast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [workerName, setWorkerName] = useState("Worker");
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [filter, setFilter] = useState<"all" | "pending" | "confirmed" | "cancelled" | "completed">("all");

  const fetchBookings = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      const response = await fetch(`${API_URL}/worker/bookings/`, {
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

  useEffect(() => {
    const fetchWorkerInfo = async () => {
      const token = localStorage.getItem("token");
      if (!token) return;
      try {
        const res = await fetch(`${API_URL}/me/`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setWorkerName(data.name || "Worker");
        }
      } catch {}
    };

    fetchWorkerInfo();
    fetchBookings();
  }, []);

  const handleBookingAction = async (bookingId: number, action: "accept" | "reject") => {
    const token = localStorage.getItem("token");
    if (!token) return;

    setActionLoading(bookingId);
    try {
      const response = await fetch(`${API_URL}/bookings/${bookingId}/status/`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to update booking");

      toast({ title: "Success", description: data.message });
      await fetchBookings();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setActionLoading(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "confirmed":
        return <Badge className="bg-green-600 text-white"><CheckCircle className="h-3 w-3 mr-1" /> Accepted</Badge>;
      case "pending":
        return <Badge className="bg-amber-500 text-white"><Clock className="h-3 w-3 mr-1" /> Pending</Badge>;
      case "cancelled":
        return <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" /> Rejected</Badge>;
      case "completed":
        return <Badge className="bg-blue-600 text-white"><BadgeCheck className="h-3 w-3 mr-1" /> Completed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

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

  if (loading) {
    return (
      <DashboardLayout navItems={navItems} roleLabel="Worker" userName={workerName}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout navItems={navItems} roleLabel="Worker" userName={workerName}>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="font-heading text-2xl md:text-3xl text-foreground">Booking Requests</h1>
          <p className="text-muted-foreground">View and manage booking requests from customers</p>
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
              <h3 className="font-medium text-foreground mb-2">
                {filter === "all" ? "No booking requests yet" : `No ${filter} bookings`}
              </h3>
              <p className="text-muted-foreground">
                {filter === "all"
                  ? "You'll see booking requests here when customers book your services"
                  : `You have no ${filter} booking requests`}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredBookings.map((booking) => (
              <Card key={booking.id} className="overflow-hidden">
                <CardContent className="p-0">
                  {/* Status bar at top */}
                  <div className={`h-1 w-full ${
                    booking.status === "confirmed" ? "bg-green-500" :
                    booking.status === "pending" ? "bg-amber-400" :
                    booking.status === "cancelled" ? "bg-red-500" :
                    booking.status === "completed" ? "bg-blue-500" : "bg-muted"
                  }`} />

                  <div className="p-6 grid md:grid-cols-3 gap-6">
                    {/* Customer Info */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold text-md text-muted-foreground uppercase tracking-wide">Customer</h3>
                        {getStatusBadge(booking.status)}
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                            <User className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <p className="font-semibold">{booking.user.name}</p>
                            <p className="text-sm text-muted-foreground flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              {booking.user.phone || "Not provided"}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Booking Details */}
                    <div className="space-y-3">
                      <h3 className="font-semibold text-md text-muted-foreground uppercase tracking-wide">Booking Details</h3>

                      <div className="space-y-2 text-sm">
                        <div className="flex items-center gap-2">
                          <Briefcase className="h-4 w-4 text-muted-foreground shrink-0" />
                          <span className="font-medium">{booking.service}</span>
                        </div>

                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
                          <span>{new Date(booking.date).toLocaleDateString("en-GB", {
                            weekday: "short", day: "numeric", month: "long", year: "numeric"
                          })}</span>
                        </div>

                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-muted-foreground shrink-0" />
                          <span>{booking.time_slot.replace(/\s*\(.*\)/g, "")} &bull; {formatDuration(booking.work_hours)}</span>
                        </div>

                        <div className="flex items-start gap-2">
                          <MapPin className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                          <span className="leading-snug">{booking.service_address}</span>
                        </div>

                        {booking.service_description && (
                          <div className="flex items-start gap-2">
                            <FileText className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                            <span className="text-muted-foreground leading-snug">{booking.service_description}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Payment & Actions */}
                    <div className="space-y-4">
                      <h3 className="font-semibold text-md text-muted-foreground uppercase tracking-wide">Payment</h3>

                      <div className="flex items-baseline gap-1">
                        <IndianRupee className="h-5 w-5 text-primary" />
                        <span className="text-3xl font-bold text-primary">
                          {parseFloat(booking.total_amount).toFixed(2)}
                        </span>
                      </div>

                      {booking.status === "pending" && (
                        <div className="flex gap-2 pt-2">
                          <Button
                            onClick={() => handleBookingAction(booking.id, "accept")}
                            disabled={actionLoading === booking.id}
                            className="flex-1 bg-green-600 hover:bg-green-700"
                            size="sm"
                          >
                            <CheckCircle className="h-4 w-4 mr-1.5" />
                            {actionLoading === booking.id ? "..." : "Accept"}
                          </Button>
                          <Button
                            onClick={() => handleBookingAction(booking.id, "reject")}
                            disabled={actionLoading === booking.id}
                            variant="destructive"
                            className="flex-1"
                            size="sm"
                          >
                            <XCircle className="h-4 w-4 mr-1.5" />
                            {actionLoading === booking.id ? "..." : "Reject"}
                          </Button>
                        </div>
                      )}

                      <p className="text-xs text-muted-foreground pt-2 border-t">
                        Requested {new Date(booking.created_at).toLocaleDateString()} at{" "}
                        {new Date(booking.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </p>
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

export default WorkerBookings;
