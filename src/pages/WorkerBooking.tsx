import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import DashboardLayout from "@/components/DashboardLayout";
import { Home, Calendar, Star, User, MapPin, Clock, IndianRupee, CheckCircle, X, ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";

const API_URL = "http://localhost:8000/api/auth";

const navItems = [
  { title: "Overview", url: "/user/dashboard", icon: Home },
  { title: "Services", url: "/services", icon: User },
  { title: "My Bookings", url: "/user/bookings", icon: Calendar },
  { title: "Reviews", url: "/user/reviews", icon: Star },
  { title: "Profile", url: "/user/profile", icon: User },
];

interface Worker {
  id: number;
  name: string;
  email: string;
  phone: string;
  district: string;
  job_role: string;
  location: string;
  experience: string;
  wage: string | null;
  hourly_wage: string | null;
  daily_wage: string | null;
  profile_picture: string | null;
  verification_status: string;
}

interface AvailableDate {
  [date: string]: string[];
}

const WorkerBookingPage = () => {
  const { workerId } = useParams<{ workerId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [worker, setWorker] = useState<Worker | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>("");
  const [serviceAddress, setServiceAddress] = useState("");
  const [serviceDescription, setServiceDescription] = useState("");
  const [workHours, setWorkHours] = useState(8);
  const [totalAmount, setTotalAmount] = useState<number>(0);
  const [availableDates, setAvailableDates] = useState<AvailableDate>({});
  const [calendarMonth, setCalendarMonth] = useState<Date>(new Date());
  const [submitting, setSubmitting] = useState(false);

  // Time slot options
  const timeSlots = [
    { value: "morning", label: "Morning (6 AM - 12 PM)" },
    { value: "afternoon", label: "Afternoon (12 PM - 4 PM)" },
    { value: "evening", label: "Evening (4 PM - 9 PM)" },
    { value: "full_day", label: "Full Day" },
  ];

  // Fetch worker details
  useEffect(() => {
    const fetchWorkerDetails = async () => {
      const token = localStorage.getItem("token");
      if (!token || !workerId) return;

      try {
        const response = await fetch(`${API_URL}/workers/${workerId}/`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!response.ok) throw new Error("Failed to fetch worker details");

        const data = await response.json();
        setWorker(data);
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

    fetchWorkerDetails();
  }, [workerId]);

  // Fetch worker availability
  useEffect(() => {
    const fetchAvailability = async () => {
      const token = localStorage.getItem("token");
      if (!token || !workerId) return;

      try {
        const year = calendarMonth.getFullYear();
        const month = calendarMonth.getMonth() + 1;
        
        const response = await fetch(
          `${API_URL}/workers/${workerId}/availability/?year=${year}&month=${month}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        if (!response.ok) throw new Error("Failed to fetch availability");

        const data = await response.json();
        setAvailableDates(data.available_dates || {});
      } catch (error: any) {
        console.error("Error fetching availability:", error);
      }
    };

    fetchAvailability();
  }, [workerId, calendarMonth]);

  // Calculate total amount when work hours or worker changes
  useEffect(() => {
    if (worker && worker.hourly_wage) {
      const hourlyRate = parseFloat(worker.hourly_wage);
      setTotalAmount(hourlyRate * workHours);
    } else if (worker && worker.daily_wage) {
      const dailyRate = parseFloat(worker.daily_wage);
      const hourlyRate = dailyRate / 8;
      setTotalAmount(hourlyRate * workHours);
    }
  }, [workHours, worker]);

  // Check if a date is available
  const isDateAvailable = (date: Date): boolean => {
    const dateStr = date.toISOString().split('T')[0];
    return Object.keys(availableDates).includes(dateStr);
  };

  // Get available time slots for a date
  const getAvailableTimeSlots = (date: Date): string[] => {
    const dateStr = date.toISOString().split('T')[0];
    return availableDates[dateStr] || [];
  };

  // Handle date selection
  const handleDateSelect = (date: Date | undefined) => {
    setSelectedDate(date);
    setSelectedTimeSlot("");
    
    if (date) {
      const availableSlots = getAvailableTimeSlots(date);
      if (availableSlots.length === 1) {
        setSelectedTimeSlot(availableSlots[0]);
      }
    }
  };

  // Handle booking submission
  const handleBooking = async () => {
    const token = localStorage.getItem("token");
    if (!token || !workerId) return;

    // Validation
    if (!selectedDate) {
      toast({
        title: "Select Date",
        description: "Please select a booking date",
        variant: "destructive",
      });
      return;
    }

    if (!selectedTimeSlot) {
      toast({
        title: "Select Time Slot",
        description: "Please select a time slot",
        variant: "destructive",
      });
      return;
    }

    if (!serviceAddress.trim()) {
      toast({
        title: "Service Address Required",
        description: "Please enter the service address",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);

    try {
      const bookingData = {
        date: selectedDate.toISOString().split('T')[0],
        time_slot: selectedTimeSlot,
        service_address: serviceAddress,
        service_description: serviceDescription,
        work_hours: workHours,
        service: worker?.job_role || "General Service",
      };

      const response = await fetch(`${API_URL}/workers/${workerId}/book/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(bookingData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to create booking");
      }

      toast({
        title: "Booking Successful",
        description: "Your booking request has been sent to the worker",
      });

      // Navigate to user bookings page
      navigate("/user/bookings");
    } catch (error: any) {
      toast({
        title: "Booking Failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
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

  if (!worker) {
    return (
      <DashboardLayout navItems={navItems} roleLabel="User" userName="User">
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold">Worker not found</h2>
          <Button onClick={() => navigate("/services")} className="mt-4">
            Back to Services
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout navItems={navItems} roleLabel="User" userName="User">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Back Button */}
        <Button variant="ghost" onClick={() => navigate(-1)} className="gap-2">
          <ChevronLeft className="h-4 w-4" />
          Back
        </Button>

        {/* Worker Profile Header */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-start gap-6">
              <div className="h-24 w-24 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden">
                {worker.profile_picture ? (
                  <img
                    src={`http://localhost:8000${worker.profile_picture}`}
                    alt={worker.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-12 w-12 text-primary" />
                )}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-2xl font-bold">{worker.name}</h1>
                    <p className="text-muted-foreground">{worker.job_role}</p>
                  </div>
                  <Badge className="bg-green-600">
                    <CheckCircle className="h-3 w-3 mr-1" /> Verified
                  </Badge>
                </div>
                
                <div className="mt-4 grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    <span>{worker.district}{worker.location && `, ${worker.location}`}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span>{worker.experience || "Experienced"}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <IndianRupee className="h-4 w-4 text-muted-foreground" />
                    <span>₹{worker.hourly_wage || worker.daily_wage || worker.wage} {worker.hourly_wage ? "/hr" : worker.daily_wage ? "/day" : ""}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span>{worker.phone}</span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Left Column - Booking Details */}
          <div className="space-y-6">
            {/* Availability Calendar */}
            <Card>
              <CardContent className="p-6 space-y-4">
                <h3 className="font-semibold text-lg">Select Date</h3>
                <CalendarComponent
                  mode="single"
                  selected={selectedDate}
                  onSelect={handleDateSelect}
                  month={calendarMonth}
                  onMonthChange={setCalendarMonth}
                  disabled={(date) => !isDateAvailable(date)}
                  className="rounded-md border"
                />
                {selectedDate && (
                  <p className="text-sm text-muted-foreground">
                    Selected: {selectedDate.toLocaleDateString('en-US', { 
                      weekday: 'long', 
                      year: 'numeric', 
                      month: 'long', 
                      day: 'numeric' 
                    })}
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Time Slot Selection */}
            {selectedDate && getAvailableTimeSlots(selectedDate).length > 0 && (
              <Card>
                <CardContent className="p-6 space-y-4">
                  <h3 className="font-semibold text-lg">Select Time Slot</h3>
                  <div className="grid grid-cols-2 gap-3">
                    {getAvailableTimeSlots(selectedDate).map((slot) => {
                      const slotInfo = timeSlots.find(s => s.value === slot);
                      return (
                        <Button
                          key={slot}
                          variant={selectedTimeSlot === slot ? "default" : "outline"}
                          onClick={() => setSelectedTimeSlot(slot)}
                          className="h-auto py-3 px-4"
                        >
                          {slotInfo?.label || slot}
                        </Button>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Work Duration */}
            <Card>
              <CardContent className="p-6 space-y-4">
                <h3 className="font-semibold text-lg">Work Duration</h3>
                <div className="space-y-2">
                  <Label htmlFor="workHours">Number of Hours</Label>
                  <input
                    type="range"
                    id="workHours"
                    min="1"
                    max="12"
                    value={workHours}
                    onChange={(e) => setWorkHours(parseInt(e.target.value))}
                    className="w-full"
                  />
                  <div className="flex justify-between text-sm text-muted-foreground">
                    <span>1 hr</span>
                    <span className="font-medium text-primary">{workHours} hours</span>
                    <span>12 hrs</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Service Details */}
          <div className="space-y-6">
            {/* Service Address */}
            <Card>
              <CardContent className="p-6 space-y-4">
                <h3 className="font-semibold text-lg">Service Location</h3>
                <div className="space-y-2">
                  <Label htmlFor="address">Service Address</Label>
                  <Textarea
                    id="address"
                    placeholder="Enter complete service address"
                    value={serviceAddress}
                    onChange={(e) => setServiceAddress(e.target.value)}
                    rows={3}
                    className="resize-none"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Service Description */}
            <Card>
              <CardContent className="p-6 space-y-4">
                <h3 className="font-semibold text-lg">Service Description</h3>
                <div className="space-y-2">
                  <Label htmlFor="description">Brief Description of Work</Label>
                  <Textarea
                    id="description"
                    placeholder="Describe the work you need done"
                    value={serviceDescription}
                    onChange={(e) => setServiceDescription(e.target.value)}
                    rows={4}
                    className="resize-none"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Total Wage Calculation */}
            <Card>
              <CardContent className="p-6 space-y-4">
                <h3 className="font-semibold text-lg">Payment Summary</h3>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Hourly Rate</span>
                    <span className="font-medium">
                      ₹{worker.hourly_wage || (worker.daily_wage ? (parseFloat(worker.daily_wage) / 8).toFixed(2) : "0")}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Work Hours</span>
                    <span className="font-medium">{workHours} hours</span>
                  </div>
                  <div className="border-t pt-3 flex justify-between items-center">
                    <span className="font-semibold">Total Amount</span>
                    <span className="text-2xl font-bold text-primary">₹{totalAmount.toFixed(2)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Confirm Booking Button */}
            <Button
              onClick={handleBooking}
              disabled={submitting || !selectedDate || !selectedTimeSlot || !serviceAddress}
              className="w-full h-12 text-lg"
            >
              {submitting ? "Processing..." : "Confirm Booking"}
            </Button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default WorkerBookingPage;
