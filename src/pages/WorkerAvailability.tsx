import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Home, ClipboardCheck, Wallet, Star, User, ShieldCheck, Calendar as CalendarIcon } from "lucide-react";
import WorkerAvailabilityCalendar from "@/components/WorkerAvailabilityCalendar";
import { useToast } from "@/hooks/use-toast";

const navItems = [
  { title: "Overview", url: "/worker/dashboard", icon: Home },
  { title: "Availability", url: "/worker/availability", icon: CalendarIcon },
  { title: "Verification", url: "/worker/verification", icon: ShieldCheck },
  { title: "Service Requests", url: "/worker/requests", icon: ClipboardCheck },
  { title: "Earnings", url: "/worker/earnings", icon: Wallet },
  { title: "Reviews", url: "/worker/reviews", icon: Star },
  { title: "Profile", url: "/worker/profile", icon: User },
];

const WorkerAvailability = () => {
  const { toast } = useToast();
  const [userName, setUserName] = useState("Worker");

  useEffect(() => {
    // Get user name from localStorage or API
    const token = localStorage.getItem("token");
    if (token) {
      fetch("http://localhost:8000/api/auth/me/", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.name) {
            setUserName(data.name);
          }
        })
        .catch((error) => {
          console.error("Failed to fetch user data:", error);
        });
    }
  }, []);

  return (
    <DashboardLayout navItems={navItems} roleLabel="Worker" userName={userName}>
      <div className="space-y-6">
        <div>
          <h1 className="font-heading text-2xl md:text-3xl text-foreground">My Availability</h1>
          <p className="text-muted-foreground">Manage your work schedule and availability</p>
        </div>

        <div className="bg-card rounded-xl shadow-card p-6">
          <WorkerAvailabilityCalendar />
        </div>

        <div className="bg-card rounded-xl shadow-card p-6">
          <h2 className="font-heading text-lg text-foreground mb-4">How to Use</h2>
          <div className="space-y-3 text-sm text-muted-foreground">
            <div className="flex items-start gap-3">
              <div className="h-6 w-6 rounded-full bg-green-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-white text-xs font-bold">1</span>
              </div>
              <p>Click on any date in the calendar to set your availability for different time slots</p>
            </div>
            <div className="flex items-start gap-3">
              <div className="h-6 w-6 rounded-full bg-green-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-white text-xs font-bold">2</span>
              </div>
              <p>Set availability for three time slots: Morning (6 AM - 12 PM), Afternoon (12 PM - 4 PM), and Evening (4 PM - 9 PM)</p>
            </div>
            <div className="flex items-start gap-3">
              <div className="h-6 w-6 rounded-full bg-green-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-white text-xs font-bold">3</span>
              </div>
              <p>For each time slot, choose whether you're "Available" or "Unavailable" for work</p>
            </div>
            <div className="flex items-start gap-3">
              <div className="h-6 w-6 rounded-full bg-green-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-white text-xs font-bold">4</span>
              </div>
              <p>Add optional general notes to provide more details about your availability</p>
            </div>
            <div className="flex items-start gap-3">
              <div className="h-6 w-6 rounded-full bg-blue-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-white text-xs font-bold">💡</span>
              </div>
              <p>Use the "All Available" or "All Unavailable" buttons to quickly set your entire month's schedule for all time slots</p>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default WorkerAvailability;
