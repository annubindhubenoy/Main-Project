import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "@/components/DashboardLayout";
import { Home, ClipboardCheck, Wallet, Star, User, ShieldCheck, CheckCircle, XCircle, RefreshCw, AlertCircle, IndianRupee, Edit2, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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

interface WorkerProfileData {
  name: string;
  email: string;
  phone: string;
  district: string;
  job_role: string;
  experience: string;
  wage: string | null;
  verification_status: string;
  rejection_reason: string;
  profile_picture: string | null;
}

const EXPERIENCE_OPTIONS = [
  "Fresher (1-6 Months)",
  "Intermediate (6 Months - 2 Years)",
  "Experienced (2-5 Years)",
  "Professional (5+ Years)",
];

const DISTRICTS = [
  "Thiruvananthapuram",
  "Kollam",
  "Pathanamthitta",
  "Alappuzha",
  "Kottayam",
  "Idukki",
  "Ernakulam",
  "Thrissur",
  "Palakkad",
  "Malappuram",
  "Kozhikode",
  "Wayanad",
  "Kannur",
  "Kasaragod",
];

const JOB_ROLES = [
  "Cleaning",
  "Plumbing",
  "Electrical",
  "Carpentry",
  "Painting",
  "Gardening",
  "Cooking",
  "Babysitting",
  "Elderly Care",
  "Driver",
  "Security",
  "Pest Control",
  "Appliance Repair",
  "AC Repair",
  "Other",
];

const WorkerProfile = () => {
  const { toast } = useToast();
  const [profile, setProfile] = useState<WorkerProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState<Partial<WorkerProfileData>>({});

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      const response = await fetch(`${API_URL}/worker/verification/`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) throw new Error("Failed to fetch profile");

      const data = await response.json();
      setProfile(data);
      setEditForm({
        name: data.name || user.name || "",
        phone: data.phone || user.phone || "",
        district: data.district || "",
        job_role: data.job_role || "",
        experience: data.experience || "",
      });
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

  const handleEdit = () => {
    setIsEditing(true);
    setEditForm({
      name: profile?.name || user.name || "",
      phone: profile?.phone || user.phone || "",
      district: profile?.district || "",
      job_role: profile?.job_role || "",
      experience: profile?.experience || "",
    });
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditForm({});
  };

  const handleSave = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      toast({
        title: "Error",
        description: "Please login first",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(`${API_URL}/worker/profile/`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(editForm),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to update profile");
      }

      const data = await response.json();
      
      // Update local state
      setProfile((prev) => ({
        ...prev!,
        ...editForm,
      }));
      
      // Update localStorage user data
      const updatedUser = { ...user, name: editForm.name, phone: editForm.phone };
      localStorage.setItem("user", JSON.stringify(updatedUser));

      toast({
        title: "Success",
        description: "Profile updated successfully",
      });
      setIsEditing(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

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

  const isVerified = profile?.verification_status === "verified";
  const isRejected = profile?.verification_status === "rejected";
  const isReverification = profile?.verification_status === "reverification";

  if (loading) {
    return (
      <DashboardLayout navItems={navItems} roleLabel="Worker" userName="Loading...">
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </DashboardLayout>
    );
  }

  const user = JSON.parse(localStorage.getItem("user") || "{}");

  return (
    <DashboardLayout navItems={navItems} roleLabel="Worker" userName={user.name || "Worker"}>
      <div className="max-w-2xl space-y-6">
        <h1 className="font-heading text-2xl text-foreground">Worker Profile</h1>

        {/* Verification Status Card */}
        <div className={`rounded-xl p-6 border-2 ${
          isVerified ? 'bg-green-50 border-green-200' : 
          isRejected ? 'bg-red-50 border-red-200' : 
          isReverification ? 'bg-orange-50 border-orange-200' :
          'bg-yellow-50 border-yellow-200'
        }`}>
          <div className="flex items-center gap-4">
            <div className={`h-14 w-14 rounded-full flex items-center justify-center ${
              isVerified ? 'bg-green-600' : 
              isRejected ? 'bg-red-600' :
              isReverification ? 'bg-orange-600' :
              'bg-yellow-600'
            }`}>
              <ShieldCheck className="h-7 w-7 text-white" />
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-semibold text-foreground">Verification Status</h2>
              <div className="flex items-center gap-2 mt-1">
                {getStatusBadge(profile?.verification_status || "")}
              </div>
            </div>
            {!isVerified && (
              <Link to="/worker/verification">
                <Button size="sm">
                  {isRejected ? "Re-verify" : isReverification ? "Update" : "Complete"}
                </Button>
              </Link>
            )}
          </div>
          
          {isVerified && profile?.wage && (
            <div className="mt-4 pt-4 border-t border-green-200">
              <div className="flex items-center gap-2 text-green-700">
                <IndianRupee className="h-5 w-5" />
                <span className="font-medium">Daily Wage: ₹{profile.wage}</span>
              </div>
            </div>
          )}
          
          {(isRejected || isReverification) && profile?.rejection_reason && (
            <div className="mt-4 pt-4 border-t border-current border-opacity-20">
              <p className="text-sm font-medium text-red-700">Rejection Reason:</p>
              <p className="text-red-600 mt-1">{profile.rejection_reason}</p>
            </div>
          )}
        </div>

        <div className="bg-card rounded-xl shadow-card p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xl font-heading">
                {user.name?.charAt(0)?.toUpperCase() || "W"}
              </div>
              <div>
                <p className="font-heading text-lg text-foreground">{user.name}</p>
                <p className="text-sm text-muted-foreground">{user.email}</p>
              </div>
            </div>
            {!isEditing && (
              <Button onClick={handleEdit} variant="outline" size="sm">
                <Edit2 className="h-4 w-4 mr-1" /> Edit Profile
              </Button>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Full Name</Label>
              {isEditing ? (
                <Input
                  value={editForm.name || ""}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  placeholder="Enter your name"
                />
              ) : (
                <Input value={user.name} disabled />
              )}
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input value={user.email} disabled type="email" />
            </div>
            <div className="space-y-2">
              <Label>Phone Number</Label>
              {isEditing ? (
                <Input
                  value={editForm.phone || ""}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  placeholder="Enter phone number"
                />
              ) : (
                <Input value={profile?.phone || user.phone || ""} disabled />
              )}
            </div>
            <div className="space-y-2">
              <Label>District</Label>
              {isEditing ? (
                <select
                  value={editForm.district || ""}
                  onChange={(e) => setEditForm({ ...editForm, district: e.target.value })}
                  className="w-full h-10 px-3 rounded-md border border-input bg-background text-foreground"
                >
                  <option value="">Select District</option>
                  {DISTRICTS.map((district) => (
                    <option key={district} value={district}>
                      {district}
                    </option>
                  ))}
                </select>
              ) : (
                <Input value={profile?.district || "Not set"} disabled />
              )}
            </div>
            <div className="space-y-2">
              <Label>Job Role</Label>
              {isEditing ? (
                <select
                  value={editForm.job_role || ""}
                  onChange={(e) => setEditForm({ ...editForm, job_role: e.target.value })}
                  className="w-full h-10 px-3 rounded-md border border-input bg-background text-foreground"
                >
                  <option value="">Select Job Role</option>
                  {JOB_ROLES.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              ) : (
                <Input value={profile?.job_role || "Not set"} disabled />
              )}
            </div>
            <div className="space-y-2">
              <Label>Experience</Label>
              {isEditing ? (
                <select
                  value={editForm.experience || ""}
                  onChange={(e) => setEditForm({ ...editForm, experience: e.target.value })}
                  className="w-full h-10 px-3 rounded-md border border-input bg-background text-foreground"
                >
                  <option value="">Select Experience</option>
                  {EXPERIENCE_OPTIONS.map((exp) => (
                    <option key={exp} value={exp}>
                      {exp}
                    </option>
                  ))}
                </select>
              ) : (
                <Input value={profile?.experience || "Not set"} disabled />
              )}
            </div>
          </div>

          {isEditing && (
            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button onClick={handleCancel} variant="outline" disabled={saving}>
                <X className="h-4 w-4 mr-1" /> Cancel
              </Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? (
                  "Saving..."
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-1" /> Save Changes
                  </>
                )}
              </Button>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default WorkerProfile;
