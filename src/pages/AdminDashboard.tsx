import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Home, Users, ShieldCheck, Wallet, Calendar, MessageSquare, CheckCircle, XCircle, Clock, AlertCircle, UserX } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Link } from "react-router-dom";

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

interface VerificationHistoryItem {
  id: number;
  name: string;
  email: string;
  job_role: string;
  district: string;
  experience: string;
  status: string;
  status_code: string;
  date_joined: string;
}

interface AdminData {
  admin: {
    name: string;
    email: string;
  };
  stats: {
    total_users: number;
    total_workers: number;
    pending_verifications: number;
    verified_workers: number;
    rejected_workers: number;
    reverification_required: number;
    not_submitted: number;
    total_bookings: number;
  };
  revenue: {
    this_month: string;
    avg_booking_value: string;
    worker_satisfaction: string;
  };
  verification_history: VerificationHistoryItem[];
}

const AdminDashboard = () => {
  const { toast } = useToast();
  const [data, setData] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState(true);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "verified":
        return (
          <Badge className="bg-green-600">
            <CheckCircle className="h-3 w-3 mr-1" /> Verified
          </Badge>
        );
      case "pending":
        return (
          <Badge variant="outline" className="text-yellow-600 border-yellow-600">
            <Clock className="h-3 w-3 mr-1" /> Pending
          </Badge>
        );
      case "rejected":
        return (
          <Badge variant="destructive">
            <XCircle className="h-3 w-3 mr-1" /> Rejected
          </Badge>
        );
      case "reverification":
        return (
          <Badge variant="secondary">
            <AlertCircle className="h-3 w-3 mr-1" /> Re-verification
          </Badge>
        );
      case "not_submitted":
        return (
          <Badge variant="outline" className="text-gray-500">
            <UserX className="h-3 w-3 mr-1" /> Not Submitted
          </Badge>
        );
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  useEffect(() => {
    fetchAdminDashboard();
  }, []);

  const fetchAdminDashboard = async () => {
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
      const response = await fetch(`${API_URL}/admin/dashboard/`, {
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
      <DashboardLayout navItems={navItems} roleLabel="Admin" userName="Loading...">
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </DashboardLayout>
    );
  }

  const adminName = data?.admin?.name || "Admin";
  const stats = data?.stats || { 
    total_users: 0, 
    total_workers: 0, 
    pending_verifications: 0, 
    verified_workers: 0,
    rejected_workers: 0,
    reverification_required: 0,
    not_submitted: 0,
    total_bookings: 0 
  };
  const revenue = data?.revenue || { this_month: "₹0", avg_booking_value: "₹0", worker_satisfaction: "4.6/5" };
  const verificationHistory = data?.verification_history || [];

  return (
    <DashboardLayout navItems={navItems} roleLabel="Admin" userName={adminName}>
      <div className="space-y-6">
        <div>
          <h1 className="font-heading text-2xl md:text-3xl text-foreground">Admin Dashboard</h1>
          <p className="text-muted-foreground">Manage platform operations and worker verification.</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Total Users", value: stats.total_users.toString() },
            { label: "Total Workers", value: stats.total_workers.toString() },
            { label: "Pending Verifications", value: stats.pending_verifications.toString() },
            { label: "Total Bookings", value: stats.total_bookings.toString() },
          ].map((s) => (
            <div key={s.label} className="bg-card rounded-xl shadow-card p-5">
              <p className="text-sm text-muted-foreground">{s.label}</p>
              <p className="text-2xl font-heading text-foreground mt-1">{s.value}</p>
            </div>
          ))}
        </div>

        {/* Verification Status Summary */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { label: "Verified", value: stats.verified_workers.toString(), color: "text-green-600", bgColor: "bg-green-50" },
            { label: "Pending", value: stats.pending_verifications.toString(), color: "text-yellow-600", bgColor: "bg-yellow-50" },
            { label: "Rejected", value: stats.rejected_workers.toString(), color: "text-red-600", bgColor: "bg-red-50" },
            { label: "Re-verification", value: stats.reverification_required.toString(), color: "text-orange-600", bgColor: "bg-orange-50" },
            { label: "Not Submitted", value: stats.not_submitted.toString(), color: "text-gray-600", bgColor: "bg-gray-50" },
          ].map((s) => (
            <div key={s.label} className={`${s.bgColor} rounded-xl p-4 border`}>
              <p className={`text-sm ${s.color} font-medium`}>{s.label}</p>
              <p className={`text-2xl font-heading ${s.color} mt-1`}>{s.value}</p>
            </div>
          ))}
        </div>

        {/* Revenue stats */}
        <div className="grid md:grid-cols-3 gap-4">
          {[
            { label: "Revenue This Month", value: revenue.this_month, change: "+12%" },
            { label: "Avg Booking Value", value: revenue.avg_booking_value, change: "+5%" },
            { label: "Worker Satisfaction", value: revenue.worker_satisfaction, change: "+0.2" },
          ].map((s) => (
            <div key={s.label} className="bg-card rounded-xl shadow-card p-5">
              <p className="text-sm text-muted-foreground">{s.label}</p>
              <div className="flex items-baseline gap-2 mt-1">
                <p className="text-2xl font-heading text-foreground">{s.value}</p>
                <span className="text-xs font-medium text-primary">{s.change}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Verification History */}
        <div className="bg-card rounded-xl shadow-card">
          <div className="flex items-center justify-between p-5 border-b border-border">
            <h2 className="font-heading text-lg text-foreground">Verification History</h2>
            <Badge variant="outline">{verificationHistory.length} workers</Badge>
          </div>
          <div className="divide-y divide-border">
            {verificationHistory.length === 0 ? (
              <div className="p-5 text-center text-muted-foreground">
                No verification history available
              </div>
            ) : (
              verificationHistory.map((v) => (
                <div key={v.id} className="flex items-center justify-between p-5">
                  <div>
                    <p className="text-sm font-medium text-foreground">{v.name}</p>
                    <p className="text-xs text-muted-foreground">{v.job_role} · {v.district} · {v.experience}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {getStatusBadge(v.status_code)}
                    <Link to="/admin/verification">
                      <Button size="sm" variant="outline">Review</Button>
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Wage Table */}
        <div className="bg-card rounded-xl shadow-card">
          <div className="p-5 border-b border-border">
            <h2 className="font-heading text-lg text-foreground">Wage Structure</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left p-4 text-muted-foreground font-medium">Experience Level</th>
                  <th className="text-right p-4 text-muted-foreground font-medium">Minimum</th>
                  <th className="text-right p-4 text-muted-foreground font-medium">Hourly</th>
                  <th className="text-right p-4 text-muted-foreground font-medium">Daily</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { level: "Fresher (1–6 Months)", min: "₹150", hourly: "₹200", daily: "₹500" },
                  { level: "Experienced (Up to 2 Yrs)", min: "₹200", hourly: "₹300", daily: "₹700" },
                  { level: "Professional (2+ Yrs)", min: "₹300", hourly: "₹500", daily: "₹1,000" },
                ].map((w) => (
                  <tr key={w.level} className="border-b border-border last:border-0">
                    <td className="p-4 font-medium text-foreground">{w.level}</td>
                    <td className="p-4 text-right text-foreground">{w.min}</td>
                    <td className="p-4 text-right text-foreground">{w.hourly}</td>
                    <td className="p-4 text-right font-semibold text-foreground">{w.daily}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;
