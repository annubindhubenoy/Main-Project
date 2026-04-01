import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface AvailabilityDay {
  date: string;
  slots: {
    morning?: { is_available: boolean; notes: string; id?: number };
    afternoon?: { is_available: boolean; notes: string; id?: number };
    evening?: { is_available: boolean; notes: string; id?: number };
    full_day?: { is_available: boolean; notes: string; id?: number };
  };
}

interface TimeSlotSelection {
  morning: boolean;
  afternoon: boolean;
  evening: boolean;
  full_day: boolean;
}

interface TimeSlotNotes {
  morning: string;
  afternoon: string;
  evening: string;
  full_day: string;
}

interface WorkerAvailabilityCalendarProps {
  year?: number;
  month?: number;
}

const API_URL = "http://localhost:8000/api/auth";

const WorkerAvailabilityCalendar: React.FC<WorkerAvailabilityCalendarProps> = ({ year, month }) => {
  const { toast } = useToast();
  const [currentYear, setCurrentYear] = useState(year || new Date().getFullYear());
  const [currentMonth, setCurrentMonth] = useState(month || new Date().getMonth() + 1);
  const [availability, setAvailability] = useState<AvailabilityDay[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [tempTimeSlotSelection, setTempTimeSlotSelection] = useState<TimeSlotSelection>({
    morning: true,
    afternoon: true,
    evening: true,
    full_day: false
  });
  const [tempTimeSlotNotes, setTempTimeSlotNotes] = useState<TimeSlotNotes>({
    morning: "",
    afternoon: "",
    evening: "",
    full_day: ""
  });

  // Fetch availability data when component mounts or month/year changes
  useEffect(() => {
    fetchAvailability();
  }, [currentYear, currentMonth]);

  const fetchAvailability = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      const response = await fetch(`${API_URL}/worker/availability/?year=${currentYear}&month=${currentMonth}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setAvailability(data.availability);
      }
    } catch (error) {
      console.error("Failed to fetch availability:", error);
    }
  };

  const getAvailabilityForDate = (date: Date): AvailabilityDay | undefined => {
    const dateStr = formatDate(date);
    return availability.find((a) => a.date === dateStr);
  };

  const getTimeSlotStyle = (date: Date, timeSlot: 'morning' | 'afternoon' | 'evening'): string => {
    const avail = getAvailabilityForDate(date);
    if (!avail || !avail.slots[timeSlot]) return "bg-transparent hover:bg-accent text-foreground";
    
    const slotData = avail.slots[timeSlot];
    return slotData!.is_available 
      ? "bg-green-500 text-white hover:bg-green-600" 
      : "bg-red-500 text-white hover:bg-red-600";
  };

  const handleDateClick = (date: Date) => {
    setSelectedDate(date);
    const avail = getAvailabilityForDate(date);
    
    // Reset to default values
    setTempTimeSlotSelection({
      morning: true,
      afternoon: true,
      evening: true,
      full_day: false
    });
    setTempTimeSlotNotes({
      morning: "",
      afternoon: "",
      evening: "",
      full_day: ""
    });
    
    // Load existing availability if it exists
    if (avail && avail.slots) {
      const newSelection = { ...tempTimeSlotSelection };
      const newNotes = { ...tempTimeSlotNotes };
      
      (['morning', 'afternoon', 'evening', 'full_day'] as const).forEach((slot) => {
        if (avail.slots[slot]) {
          newSelection[slot] = avail.slots[slot]!.is_available;
          newNotes[slot] = avail.slots[slot]!.notes || "";
        }
      });
      
      setTempTimeSlotSelection(newSelection);
      setTempTimeSlotNotes(newNotes);
    }
    
    setIsDialogOpen(true);
  };

  const handleSaveAvailability = async () => {
    if (!selectedDate) return;

    setIsSaving(true);
    const token = localStorage.getItem("token");
    if (!token) {
      toast({
        title: "Error",
        description: "Please login first",
        variant: "destructive",
      });
      return;
    }

    try {
      // Build availability updates for all time slots
      const updates = [];
      const timeSlots = ['morning', 'afternoon', 'evening'] as const;
      
      for (const slot of timeSlots) {
        updates.push({
          date: formatDate(selectedDate),
          time_slot: slot,
          is_available: tempTimeSlotSelection[slot],
          notes: tempTimeSlotNotes[slot],
        });
      }
      
      const response = await fetch(`${API_URL}/worker/availability/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          availability: updates,
        }),
      });

      if (response.ok) {
        await fetchAvailability();
        toast({
          title: "Success",
          description: "Availability updated successfully",
        });
        setIsDialogOpen(false);
      } else {
        throw new Error("Failed to update availability");
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update availability",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleBulkUpdate = async (available: boolean) => {
    const token = localStorage.getItem("token");
    if (!token) {
      toast({
        title: "Error",
        description: "Please login first",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);

    // Generate dates for the entire month with all time slots
    const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();
    const updates = [];
    const timeSlots = ['morning', 'afternoon', 'evening'] as const;

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(currentYear, currentMonth - 1, day);
      for (const slot of timeSlots) {
        updates.push({
          date: formatDate(date),
          time_slot: slot,
          is_available: available,
          notes: "",
        });
      }
    }

    try {
      const response = await fetch(`${API_URL}/worker/availability/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ availability: updates }),
      });

      if (response.ok) {
        await fetchAvailability();
        toast({
          title: "Success",
          description: `Marked all days and time slots as ${available ? "available" : "unavailable"}`,
        });
      } else {
        throw new Error("Failed to update availability");
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update availability",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const formatDate = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const getAvailabilityStyle = (date: Date): string => {
    const avail = getAvailabilityForDate(date);
    if (!avail || !avail.slots) return "bg-transparent hover:bg-accent text-foreground";
    
    // Check if all slots have the same status
    const slots = ['morning', 'afternoon', 'evening'] as const;
    const allAvailable = slots.every(slot => avail.slots[slot]?.is_available === true);
    const allUnavailable = slots.every(slot => avail.slots[slot]?.is_available === false);
    
    if (allAvailable) return "bg-green-500 text-white hover:bg-green-600";
    if (allUnavailable) return "bg-red-500 text-white hover:bg-red-600";
    
    // Mixed availability - show with gradient or different color
    return "bg-gradient-to-r from-green-500 via-yellow-500 to-red-500 text-white hover:opacity-90";
  };

  const navigateMonth = (direction: number) => {
    const newDate = new Date(currentYear, currentMonth - 1 + direction, 1);
    setCurrentYear(newDate.getFullYear());
    setCurrentMonth(newDate.getMonth() + 1);
  };

  const renderCalendarDays = () => {
    const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();
    const firstDayOfMonth = new Date(currentYear, currentMonth - 1, 1).getDay();
    const days = [];

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < firstDayOfMonth; i++) {
      days.push(<div key={`empty-${i}`} className="h-10 w-10"></div>);
    }

    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(currentYear, currentMonth - 1, day);
      const availStyle = getAvailabilityStyle(date);
      const isToday = formatDate(date) === formatDate(new Date());

      days.push(
        <button
          key={day}
          onClick={() => handleDateClick(date)}
          className={cn(
            "h-10 w-10 rounded-md flex items-center justify-center text-sm font-medium transition-colors",
            availStyle,
            isToday && !availStyle.includes("bg-green") && !availStyle.includes("bg-red") && "ring-2 ring-primary ring-offset-2"
          )}
        >
          {day}
        </button>
      );
    }

    return days;
  };

  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Availability Calendar</h3>
          <p className="text-sm text-muted-foreground">Manage your time slot availability for service bookings</p>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            onClick={() => handleBulkUpdate(true)}
            disabled={isSaving}
          >
            <CheckCircle2 className="h-4 w-4 mr-2" />
            All Available
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleBulkUpdate(false)}
            disabled={isSaving}
          >
            <XCircle className="h-4 w-4 mr-2" />
            All Unavailable
          </Button>
        </div>
      </div>

      <div className="flex justify-start gap-4 mb-4">
        <div className="flex items-center gap-2">
          <Badge className="bg-green-500">All Available</Badge>
          <span className="text-sm text-muted-foreground">Available all day</span>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="destructive">All Unavailable</Badge>
          <span className="text-sm text-muted-foreground">Unavailable all day</span>
        </div>
        <div className="flex items-center gap-2">
          <Badge className="bg-gradient-to-r from-green-500 via-yellow-500 to-red-500">Mixed</Badge>
          <span className="text-sm text-muted-foreground">Different by time slot</span>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline">No Status</Badge>
          <span className="text-sm text-muted-foreground">Click to set</span>
        </div>
      </div>

      {/* Custom Calendar */}
      <div className="rounded-md border p-4">
        <div className="flex items-center justify-between mb-4">
          <Button
            variant="outline"
            size="icon"
            onClick={() => navigateMonth(-1)}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <h3 className="text-lg font-semibold">
            {monthNames[currentMonth - 1]} {currentYear}
          </h3>
          <Button
            variant="outline"
            size="icon"
            onClick={() => navigateMonth(1)}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="grid grid-cols-7 gap-1 mb-2">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
            <div key={day} className="h-10 flex items-center justify-center text-sm font-medium text-muted-foreground">
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {renderCalendarDays()}
        </div>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              Set Availability for {selectedDate?.toLocaleDateString()}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-4">
              <Label className="text-base font-semibold">Time Slot Availability</Label>
              
              {/* Morning Slot */}
              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center">
                    <span className="text-green-700 text-sm font-bold">🌅</span>
                  </div>
                  <div>
                    <p className="font-medium">Morning</p>
                    <p className="text-xs text-muted-foreground">6:00 AM - 12:00 PM</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={tempTimeSlotSelection.morning ? "default" : "outline"}
                    onClick={() => setTempTimeSlotSelection(prev => ({ ...prev, morning: true }))}
                    className={tempTimeSlotSelection.morning ? "bg-green-600 hover:bg-green-700" : ""}
                  >
                    <CheckCircle2 className="h-4 w-4 mr-1" /> Available
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={!tempTimeSlotSelection.morning ? "destructive" : "outline"}
                    onClick={() => setTempTimeSlotSelection(prev => ({ ...prev, morning: false }))}
                  >
                    <XCircle className="h-4 w-4 mr-1" /> Unavailable
                  </Button>
                </div>
              </div>

              {/* Afternoon Slot */}
              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-yellow-100 flex items-center justify-center">
                    <span className="text-yellow-700 text-sm font-bold">☀️</span>
                  </div>
                  <div>
                    <p className="font-medium">Afternoon</p>
                    <p className="text-xs text-muted-foreground">12:00 PM - 4:00 PM</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={tempTimeSlotSelection.afternoon ? "default" : "outline"}
                    onClick={() => setTempTimeSlotSelection(prev => ({ ...prev, afternoon: true }))}
                    className={tempTimeSlotSelection.afternoon ? "bg-green-600 hover:bg-green-700" : ""}
                  >
                    <CheckCircle2 className="h-4 w-4 mr-1" /> Available
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={!tempTimeSlotSelection.afternoon ? "destructive" : "outline"}
                    onClick={() => setTempTimeSlotSelection(prev => ({ ...prev, afternoon: false }))}
                  >
                    <XCircle className="h-4 w-4 mr-1" /> Unavailable
                  </Button>
                </div>
              </div>

              {/* Evening Slot */}
              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-purple-100 flex items-center justify-center">
                    <span className="text-purple-700 text-sm font-bold">🌙</span>
                  </div>
                  <div>
                    <p className="font-medium">Evening</p>
                    <p className="text-xs text-muted-foreground">4:00 PM - 9:00 PM</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={tempTimeSlotSelection.evening ? "default" : "outline"}
                    onClick={() => setTempTimeSlotSelection(prev => ({ ...prev, evening: true }))}
                    className={tempTimeSlotSelection.evening ? "bg-green-600 hover:bg-green-700" : ""}
                  >
                    <CheckCircle2 className="h-4 w-4 mr-1" /> Available
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={!tempTimeSlotSelection.evening ? "destructive" : "outline"}
                    onClick={() => setTempTimeSlotSelection(prev => ({ ...prev, evening: false }))}
                  >
                    <XCircle className="h-4 w-4 mr-1" /> Unavailable
                  </Button>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">General Notes (Optional)</Label>
              <Textarea
                id="notes"
                placeholder="Add any general notes about your availability for this day..."
                value={tempTimeSlotNotes.morning || tempTimeSlotNotes.afternoon || tempTimeSlotNotes.evening}
                onChange={(e) => {
                  const value = e.target.value;
                  setTempTimeSlotNotes({
                    morning: value,
                    afternoon: value,
                    evening: value,
                    full_day: value
                  });
                }}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveAvailability} disabled={isSaving}>
              {isSaving ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default WorkerAvailabilityCalendar;
