import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Home, Calendar, Star, User, Clock, IndianRupee, CheckCircle, XCircle, FileText } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

const API_URL = "http://localhost:8000/api/auth";

const navItems = [
  { title: "Overview", url: "/user/dashboard", icon: Home },
  { title: "Services", url: "/services", icon: FileText },
  { title: "My Bookings", url: "/user/bookings", icon: Calendar },
  { title: "Reviews", url: "/user/reviews", icon: Star },
  { title: "Profile", url: "/user/profile", icon: User },
];

interface Booking {
  id: number;
  worker: {
    id: number;
    name: string;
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

const UserBookings = () => {
  const { toast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBookings = async () => {
      const token = localStorage.getItem("token");
      if (!token) return;

      try {
        const response = await fetch(`${API_URL}/user/bookings/`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!response.ok) throw new Error("Failed to fetch bookings");

        const data = await response.json();
        setBookings(data);
      } catch (error: any) {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchBookings();
  }, []);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'confirmed':
        return <Badge className="bg-green-600"><CheckCircle className="h-3 w-3 mr-1" /> Confirmed</Badge>;
      case 'pending':
        return <Badge className="bg-yellow-600"><Clock className="h-3 w-3 mr-1" /> Pending</Badge>;
      case 'cancelled':
        return <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" /> Cancelled</Badge>;
      case 'completed':
        return <Badge className="bg-blue-600"><CheckCircle className="h-3 w-3 mr-1" /> Completed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (loading) {
    return (
      <DashboardLayout navItems={navItems} roleLabel="User" userName="User">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout navItems={navItems} roleLabel="User" userName="User">
      <div className="max-w-6xl mx-auto space-y-6">
        <div>
          <h1 className="font-heading text-2xl md:text-3xl text-foreground">My Bookings</h1>
          <p className="text-muted-foreground">View and manage your service bookings</p>
        </div>

        {bookings.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <Calendar className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-medium text-foreground mb-2">No bookings yet</h3>
              <p className="text-muted-foreground mb-4">You haven't made any bookings yet</p>
              <Button onClick={() => window.location.href = '/services'}>
                Browse Services
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => (
              <Card key={booking.id}>
                <CardContent className="p-6">
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold text-lg">{booking.service}</h3>
                        {getStatusBadge(booking.status)}
                      </div>
                      
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-sm">
                          <User className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium">{booking.worker.name}</span>
                        </div>
                        
                        <div className="flex items-center gap-2 text-sm">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <span>{new Date(booking.date).toLocaleDateString('en-US', { 
                            weekday: 'long', 
                            year: 'numeric', 
                            month: 'long', 
                            day: 'numeric' 
                          })}</span>
                        </div>
                        
                        <div className="flex items-center gap-2 text-sm">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span>{booking.time_slot.replace(/\s*\(.*\)/g, '')}</span>
                        </div>
                        
                        <div className="flex items-center gap-2 text-sm">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span>Duration: {booking.work_hours} hours</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Total Amount</span>
                        <div className="flex items-center gap-1 text-2xl font-bold text-primary">
                          <IndianRupee className="h-5 w-5" />
                          {parseFloat(booking.total_amount).toFixed(2)}
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <div className="text-sm">
                          <span className="text-muted-foreground">Service Address:</span>
                          <p className="font-medium">{booking.service_address}</p>
                        </div>
                        
                        {booking.service_description && (
                          <div className="text-sm">
                            <span className="text-muted-foreground">Description:</span>
                            <p className="font-medium">{booking.service_description}</p>
                          </div>
                        )}
                      </div>
                      
                      <div className="pt-3 border-t text-xs text-muted-foreground">
                        Booked on {new Date(booking.created_at).toLocaleDateString()}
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

export default UserBookings;
