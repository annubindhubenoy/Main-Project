import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "@/components/DashboardLayout";
import { Home, ClipboardCheck, Wallet, Star, User, ShieldCheck, AlertCircle, CheckCircle, XCircle, RefreshCw, Calendar as CalendarIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import WorkerAvailabilityCalendar from "@/components/WorkerAvailabilityCalendar";

const API_URL = "http://localhost:8000/api/auth";

const navItems = [
  { title: "Overview", url: "/worker/dashboard", icon: Home },
  { title: "Availability", url: "/worker/availability", icon: CalendarIcon },
  { title: "Verification", url: "/worker/verification", icon: ShieldCheck },
  { title: "Service Requests", url: "/worker/requests", icon: ClipboardCheck },
  { title: "Earnings", url: "/worker/earnings", icon: Wallet },
  { title: "Reviews", url: "/worker/reviews", icon: Star },
  { title: "Profile", url: "/worker/profile", icon: User },
];

interface WorkerData {
  worker: {
    name: string;
    email: string;
  };
  verification: {
    status: string;
    experience: string;
    type: string;
  };
  stats: {
    total_jobs: number;
    this_month: number;
    avg_rating: number;
    total_earned: string;
  };
  monthly_goal: {
    completed: number;
    target: number;
    percentage: number;
  };
  recent_requests: Array<{
    id: number;
    user: string;
    user_phone: string;
    service: string;
    date: string;
    time_slot: string;
    service_address: string;
    service_description: string;
    work_hours: number;
    total_amount: string;
    status: string;
  }>;
  verification_status?: string;
  rejection_reason?: string;
}

const WorkerDashboard = () => {
  const { toast } = useToast();
  const [data, setData] = useState<WorkerData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchWorkerDashboard();
  }, []);

  const fetchWorkerDashboard = async () => {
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
      const response = await fetch(`${API_URL}/worker/dashboard/`, {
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
      <DashboardLayout navItems={navItems} roleLabel="Worker" userName="Loading...">
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </DashboardLayout>
    );
  }

  const workerName = data?.worker?.name || "Worker";
  const verification = data?.verification || { status: "Approved", experience: "2+ Years", type: "Professional" };
  const stats = data?.stats || { total_jobs: 0, this_month: 0, avg_rating: 4.8, total_earned: "₹0" };
  const monthlyGoal = data?.monthly_goal || { completed: 0, target: 10, percentage: 0 };
  const recentRequests = data?.recent_requests || [];
  const verificationStatus = data?.verification_status || "pending";
  const rejectionReason = data?.rejection_reason || "";

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "verified":
        return <Badge className="bg-green-600"><CheckCircle className="h-3 w-3 mr-1" /> Verified</Badge>;
      case "pending":
        return <Badge variant="outline" className="text-yellow-600 border-yellow-600"><AlertCircle className="h-3 w-3 mr-1" /> Pending</Badge>;
      case "rejected":
        return <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" /> Rejected</Badge>;
      case "reverification":
        return <Badge variant="secondary"><RefreshCw className="h-3 w-3 mr-1" /> Re-verification Required</Badge>;
      default:
        return <Badge variant="outline">Not Submitted</Badge>;
    }
  };

  const isVerified = verificationStatus === "verified";
  const isRejected = verificationStatus === "rejected";
  const isReverification = verificationStatus === "reverification";

  return (
    <DashboardLayout navItems={navItems} roleLabel="Worker" userName={workerName}>
      <div className="space-y-6">
        <div>
          <h1 className="font-heading text-2xl md:text-3xl text-foreground">Worker Dashboard</h1>
          <p className="text-muted-foreground">Manage your services and track earnings.</p>
        </div>

        {/* Verification Status Section */}
        <div className={`rounded-xl p-6 border-2 ${
          isVerified ? 'bg-green-50 border-green-200' : 
          isRejected ? 'bg-red-50 border-red-200' : 
          isReverification ? 'bg-orange-50 border-orange-200' :
          'bg-yellow-50 border-yellow-200'
        }`}>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className={`h-16 w-16 rounded-full flex items-center justify-center ${
                isVerified ? 'bg-green-600' : 
                isRejected ? 'bg-red-600' :
                isReverification ? 'bg-orange-600' :
                'bg-yellow-600'
              }`}>
                <ShieldCheck className="h-8 w-8 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-foreground">Verification Status</h2>
                <div className="flex items-center gap-2 mt-1">
                  {getStatusBadge(verificationStatus)}
                </div>
                {isVerified && (
                  <p className="text-sm text-muted-foreground mt-1">
                    Experience: {verification.experience} · {verification.type}
                  </p>
                )}
              </div>
            </div>
            
            {!isVerified && (
              <Link to="/worker/verification">
                <Button 
                  size="lg" 
                  className={isRejected || isReverification ? "bg-red-600 hover:bg-red-700" : ""}
                >
                  {isRejected ? (
                    <><RefreshCw className="h-4 w-4 mr-2" /> Re-verify Now</>
                  ) : isReverification ? (
                    <><RefreshCw className="h-4 w-4 mr-2" /> Update & Re-submit</>
                  ) : (
                    <><ShieldCheck className="h-4 w-4 mr-2" /> Complete Verification</>
                  )}
                </Button>
              </Link>
            )}
          </div>
          
          {/* Status Message */}
          <div className="mt-4 pt-4 border-t border-current border-opacity-20">
            {isVerified ? (
              <p className="text-green-700">
                <CheckCircle className="h-4 w-4 inline mr-2" />
                Your verification is approved! You can now start accepting service requests.
              </p>
            ) : isRejected ? (
              <div className="text-red-700">
                <XCircle className="h-4 w-4 inline mr-2" />
                <strong>Your verification was rejected.</strong> Please review the reason below and re-submit.
                {rejectionReason && (
                  <div className="mt-2 p-3 bg-red-100 rounded-lg text-red-800">
                    <strong>Reason:</strong> {rejectionReason}
                  </div>
                )}
              </div>
            ) : isReverification ? (
              <div className="text-orange-700">
                <RefreshCw className="h-4 w-4 inline mr-2" />
                <strong>Re-verification required.</strong> Please update your information and re-submit.
                {rejectionReason && (
                  <div className="mt-2 p-3 bg-orange-100 rounded-lg text-orange-800">
                    <strong>Reason:</strong> {rejectionReason}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-yellow-700">
                <AlertCircle className="h-4 w-4 inline mr-2" />
                Your verification is pending review. You will be notified once approved.
              </p>
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { 
              label: "Verification", 
              value: isVerified ? "Verified" : isRejected ? "Rejected" : isReverification ? "Re-verify" : "Pending",
              className: isVerified ? "text-green-600" : isRejected ? "text-red-600" : isReverification ? "text-orange-600" : "text-yellow-600"
            },
            { label: "Total Jobs", value: stats.total_jobs.toString() },
            { label: "This Month", value: stats.this_month.toString() },
            { label: "Avg Rating", value: stats.avg_rating.toString() },
            { label: "Total Earned", value: stats.total_earned },
          ].map((s) => (
            <div key={s.label} className="bg-card rounded-xl shadow-card p-5">
              <p className="text-sm text-muted-foreground">{s.label}</p>
              <p className={`text-2xl font-heading mt-1 ${s.className || 'text-foreground'}`}>{s.value}</p>
            </div>
          ))}
        </div>

        {/* Monthly Progress */}
        <div className="bg-card rounded-xl shadow-card p-5">
          <h2 className="font-heading text-lg text-foreground mb-3">Monthly Goal</h2>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">{monthlyGoal.completed} of {monthlyGoal.target} jobs completed</span>
              <span className="font-medium text-foreground">{monthlyGoal.percentage}%</span>
            </div>
            <Progress value={monthlyGoal.percentage} className="h-2" />
          </div>
        </div>

        {/* Availability Calendar */}
        <div className="bg-card rounded-xl shadow-card p-5">
          <WorkerAvailabilityCalendar />
        </div>

        {/* Service Requests */}
        <div className="bg-card rounded-xl shadow-card">
          <div className="flex items-center justify-between p-5 border-b border-border">
            <h2 className="font-heading text-lg text-foreground">Booking Requests</h2>
            <Link to="/worker/requests">
              <Button variant="ghost" size="sm">View All</Button>
            </Link>
          </div>
          <div className="divide-y divide-border">
            {recentRequests.length === 0 ? (
              <div className="p-5 text-center text-muted-foreground">
                No booking requests yet
              </div>
            ) : (
              recentRequests.map((r) => (
                <div key={r.id} className="p-5">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="text-sm font-medium text-foreground">{r.user}</p>
                      <p className="text-xs text-muted-foreground">{r.service}</p>
                    </div>
                    <Badge 
                      variant={r.status === "confirmed" ? "default" : r.status === "pending" ? "outline" : "secondary"} 
                      className={r.status === "confirmed" ? "bg-green-600" : r.status === "pending" ? "bg-yellow-600" : ""}
                    >
                      {r.status}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                    <div>
                      <span className="font-medium">Date:</span> {new Date(r.date).toLocaleDateString()}
                    </div>
                    <div>
                      <span className="font-medium">Time:</span> {r.time_slot.replace(/\s*\(.*\)/g, '')}
                    </div>
                    <div>
                      <span className="font-medium">Duration:</span> {r.work_hours} hours
                    </div>
                    <div className="text-right font-semibold text-primary">
                      ₹{parseFloat(r.total_amount).toFixed(2)}
                    </div>
                  </div>
                  {r.service_address && (
                    <p className="text-xs text-muted-foreground mt-2">
                      <span className="font-medium">Address:</span> {r.service_address}
                    </p>
                  )}
                  {r.service_description && (
                    <p className="text-xs text-muted-foreground mt-1">
                      <span className="font-medium">Description:</span> {r.service_description}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default WorkerDashboard;
