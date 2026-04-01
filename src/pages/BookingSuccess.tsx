import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import DashboardLayout from "@/components/DashboardLayout";
import { Home, Calendar, Star, User, Clock, IndianRupee, MapPin, Briefcase, FileText, CheckCircle2, ChevronRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

const API_URL = "http://localhost:8000/api/auth";

const navItems = [
  { title: "Overview", url: "/user/dashboard", icon: Home },
  { title: "Services", url: "/services", icon: FileText },
  { title: "My Bookings", url: "/user/bookings", icon: Calendar },
  { title: "Reviews", url: "/user/reviews", icon: Star },
  { title: "Profile", url: "/user/profile", icon: User },
];

interface BookingDetails {
  id: number;
  worker: {
    id: number;
    name: string;
    phone: string;
    job_role: string;
    profile_picture: string | null;
  };
  service: {
    name: string;
    description: string;
  };
  date: string;
  time_slot: string;
  service_address: string;
  service_description: string;
  work_hours: number;
  total_amount: string;
  status: string;
  created_at: string;
}

const BookingSuccess = () => {
  const { bookingId } = useParams<{ bookingId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [booking, setBooking] = useState<BookingDetails | null>(null);
  const [loading, setLoading] = useState(true);

  // Edit states
  const [isEditing, setIsEditing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editAddress, setEditAddress] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editHours, setEditHours] = useState<number | "">("");
  const [editMinutes, setEditMinutes] = useState<number | "">("");

  useEffect(() => {
    const fetchBookingDetails = async () => {
      const token = localStorage.getItem("token");
      if (!token || !bookingId) return;

      try {
        const response = await fetch(`${API_URL}/bookings/${bookingId}/`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!response.ok) throw new Error("Failed to fetch booking details");

        const data = await response.json();
        setBooking(data);
        setEditAddress(data.service_address);
        setEditDescription(data.service_description);
        setEditHours(Math.floor(data.work_hours));
        setEditMinutes(Math.round((data.work_hours % 1) * 60));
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

    fetchBookingDetails();
  }, [bookingId]);

  if (loading) {
    return (
      <DashboardLayout navItems={navItems} roleLabel="User" userName="User">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
        </div>
      </DashboardLayout>
    );
  }

  if (!booking) {
    return (
      <DashboardLayout navItems={navItems} roleLabel="User" userName="User">
        <div className="flex flex-col items-center justify-center h-64 space-y-4">
          <h2 className="text-xl font-semibold">Booking not found</h2>
          <Button onClick={() => navigate("/user/bookings")}>Go to My Bookings</Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout navItems={navItems} roleLabel="User" userName="User">
      <div className="max-w-3xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        
        {/* Success Header */}
        <div className="text-center space-y-4 py-8">
          <div className="w-20 h-20 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6">
            <FileText className="w-10 h-10" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Review Your Booking</h1>
          <p className="text-muted-foreground max-w-lg mx-auto">
            Please reverify your booking details below before finalizing. You can make corrections if needed.
          </p>
        </div>

        {/* Details Card */}
        <Card className="overflow-hidden border-2">
          <CardContent className="p-0">
            <div className="bg-muted/50 p-6 border-b">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-lg flex items-center gap-2">
                  <FileText className="w-5 h-5 text-primary" />
                  Booking Summary
                </h2>
                {!isEditing && (
                  <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                    Edit Details
                  </Button>
                )}
              </div>
              
              <div className="grid sm:grid-cols-2 gap-y-4 gap-x-8">
                <div className="space-y-1">
                  <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" /> Date & Time
                  </span>
                  <p className="font-medium">
                    {new Date(booking.date).toLocaleDateString()} &middot; {booking.time_slot.replace(/\s*\(.*\)/g, '')}
                  </p>
                </div>
                
                <div className="space-y-1">
                  <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" /> Duration
                  </span>
                  <p className="font-medium">
                    {Math.floor(booking.work_hours) > 0 && `${Math.floor(booking.work_hours)} hr${Math.floor(booking.work_hours) !== 1 ? 's' : ''} `}
                    {Math.round((booking.work_hours % 1) * 60) > 0 && `${Math.round((booking.work_hours % 1) * 60)} min${Math.round((booking.work_hours % 1) * 60) !== 1 ? 's' : ''}`}
                    {booking.work_hours === 0 && '0 hrs'}
                  </p>
                </div>
                
                <div className="space-y-1 sm:col-span-2">
                  <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" /> Service Location
                  </span>
                  <p className="font-medium">{booking.service_address}</p>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-6">
              <div className="flex flex-col sm:flex-row gap-6">
                <div className="flex-1 space-y-4">
                  <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Worker Details</h3>
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center overflow-hidden">
                      {booking.worker.profile_picture ? (
                        <img 
                          src={`http://localhost:8000${booking.worker.profile_picture}`} 
                          alt={booking.worker.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-6 h-6 text-primary" />
                      )}
                    </div>
                    <div>
                      <p className="font-semibold text-lg">{booking.worker.name}</p>
                      <p className="text-sm text-muted-foreground">{booking.worker.job_role}</p>
                    </div>
                  </div>
                </div>

                <div className="hidden sm:block w-px bg-border"></div>

                <div className="flex-1 space-y-4">
                  <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Payment Details</h3>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground text-sm">Service Rate</span>
                      <span className="text-sm">
                        ₹{(parseFloat(booking.total_amount) / booking.work_hours).toFixed(2)} / hr
                      </span>
                    </div>
                    <div className="flex items-center justify-between font-semibold text-lg pt-2 border-t">
                      <span>Total Amount</span>
                      <span className="text-primary flex items-center">
                        <IndianRupee className="w-4 h-4 mr-0.5" />
                        {booking.total_amount}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

{booking.service_description && !isEditing && (
                <div className="pt-4 border-t">
                  <h3 className="text-sm font-medium text-muted-foreground mb-2">Task Description</h3>
                  <p className="text-sm bg-muted/30 p-4 rounded-md border border-border/50">
                    {booking.service_description}
                  </p>
                </div>
              )}

              {isEditing && (
                <div className="space-y-4 pt-4 border-t">
                  <h3 className="text-sm font-medium mb-2">Edit Details</h3>
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <Label htmlFor="address">Service Location</Label>
                      <Input 
                        id="address" 
                        value={editAddress} 
                        onChange={e => setEditAddress(e.target.value)} 
                        placeholder="Complete service address"
                      />
                    </div>
                    
                    <div className="flex gap-4">
                      <div className="flex-1 space-y-1">
                        <Label htmlFor="hours">Hours</Label>
                        <Input 
                          id="hours" 
                          type="number" 
                          min="0"
                          value={editHours === "" ? "" : editHours}
                          onChange={e => {
                            if (e.target.value === "") setEditHours("");
                            else {
                              const val = parseInt(e.target.value);
                              setEditHours(isNaN(val) ? 0 : Math.max(0, val));
                            }
                          }}
                        />
                      </div>
                      <div className="flex-1 space-y-1">
                        <Label htmlFor="minutes">Minutes</Label>
                        <Input 
                          id="minutes" 
                          type="number" 
                          min="0" max="59"
                          value={editMinutes === "" ? "" : editMinutes}
                          onChange={e => {
                            if (e.target.value === "") setEditMinutes("");
                            else {
                              const val = parseInt(e.target.value);
                              setEditMinutes(isNaN(val) ? 0 : Math.min(59, Math.max(0, val)));
                            }
                          }}
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="desc">Task Description</Label>
                      <Textarea 
                        id="desc" 
                        value={editDescription} 
                        onChange={e => setEditDescription(e.target.value)} 
                        rows={3} 
                      />
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <Button variant="outline" onClick={() => {
                        setIsEditing(false);
                        setEditAddress(booking.service_address);
                        setEditDescription(booking.service_description);
                        setEditHours(Math.floor(booking.work_hours));
                        setEditMinutes(Math.round((booking.work_hours % 1) * 60));
                      }}>Cancel</Button>
                      <Button 
                        disabled={isSubmitting || editAddress.trim() === ""}
                        onClick={async () => {
                          const totalTime = (Number(editHours) || 0) + ((Number(editMinutes) || 0) / 60);
                          if (totalTime <= 0) {
                            toast({ title: "Invalid Duration", description: "Duration must be > 0", variant: "destructive" });
                            return;
                          }
                          
                          setIsSubmitting(true);
                          const token = localStorage.getItem("token");
                          try {
                            const res = await fetch(`${API_URL}/bookings/${bookingId}/`, {
                              method: 'PUT',
                              headers: {
                                'Content-Type': 'application/json',
                                'Authorization': `Bearer ${token}`
                              },
                              body: JSON.stringify({
                                service_address: editAddress,
                                service_description: editDescription,
                                work_hours: parseFloat(totalTime.toFixed(2))
                              })
                            });
                            const data = await res.json();
                            if(!res.ok) throw new Error(data.error || "Update failed");
                            setBooking(data);
                            setIsEditing(false);
                            toast({ title: "Updated", description: "Booking details have been updated." });
                          } catch (err: any) {
                            toast({ title: "Update Failed", description: err.message, variant: "destructive" });
                          } finally {
                            setIsSubmitting(false);
                          }
                        }}
                      >
                        {isSubmitting ? "Saving..." : "Save Changes"}
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-center pt-4 pb-8">
          <Button 
            onClick={async () => {
              setIsSubmitting(true);
              const token = localStorage.getItem("token");
              try {
                const res = await fetch(`${API_URL}/bookings/${bookingId}/`, {
                  method: 'PUT',
                  headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                  },
                  body: JSON.stringify({ action: 'confirm' })
                });
                const data = await res.json();
                if(!res.ok) throw new Error(data.error || "Confirmation failed");
                
                toast({ title: "Booking Confirmed!", description: "Your request has been successfully sent to the worker." });
                navigate("/user/bookings");
              } catch (err: any) {
                toast({ title: "Confirmation Failed", description: err.message, variant: "destructive" });
              } finally {
                setIsSubmitting(false);
              }
            }} 
            disabled={isEditing || isSubmitting} 
            className="h-12 px-8 text-md bg-green-600 hover:bg-green-700 w-full sm:w-auto min-w-[200px]"
          >
            {isSubmitting ? "Processing..." : "Confirm Order"}
          </Button>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default BookingSuccess;
