import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Home, Users, ShieldCheck, Wallet, Calendar, MessageSquare, CheckCircle, XCircle, Clock, AlertCircle, Eye, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";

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
  verification_status: string;
  rejection_reason: string;
  profile_picture: string | null;
  identity_document: string | null;
  date_joined: string;
  is_active: boolean;
}

const AdminWorkers = () => {
  const { toast } = useToast();
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedWorker, setSelectedWorker] = useState<Worker | null>(null);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchWorkers();
  }, []);

  const fetchWorkers = async () => {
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
      const response = await fetch(`${API_URL}/admin/workers/`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch workers");
      }

      const workersData = await response.json();
      setWorkers(workersData);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to load workers",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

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
            Not Submitted
          </Badge>
        );
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
  };

  const handleView = (worker: Worker) => {
    setSelectedWorker(worker);
    setIsViewDialogOpen(true);
  };

  const handleDeleteClick = (worker: Worker) => {
    setSelectedWorker(worker);
    setIsDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedWorker) return;

    const token = localStorage.getItem("token");
    if (!token) {
      toast({
        title: "Error",
        description: "Please login first",
        variant: "destructive",
      });
      return;
    }

    setDeleting(true);
    try {
      const response = await fetch(
        `${API_URL}/admin/workers/?worker_id=${selectedWorker.id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to delete worker");
      }

      const data = await response.json();
      
      // Remove worker from the list
      setWorkers((prev) => prev.filter((w) => w.id !== selectedWorker.id));
      
      toast({
        title: "Success",
        description: data.message || "Worker deleted successfully",
      });
      setIsDeleteDialogOpen(false);
      setSelectedWorker(null);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete worker",
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout navItems={navItems} roleLabel="Admin" userName="Admin">
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout navItems={navItems} roleLabel="Admin" userName="Admin">
      <div className="space-y-6">
        <div>
          <h1 className="font-heading text-2xl md:text-3xl text-foreground">Worker Management</h1>
          <p className="text-muted-foreground">View all registered workers and their verification status.</p>
        </div>

        {/* Workers Table */}
        <div className="bg-card rounded-xl shadow-card">
          <div className="p-5 border-b border-border">
            <h2 className="font-heading text-lg text-foreground">All Workers ({workers.length})</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left p-4 text-muted-foreground font-medium">Name</th>
                  <th className="text-left p-4 text-muted-foreground font-medium">Email</th>
                  <th className="text-left p-4 text-muted-foreground font-medium">Phone</th>
                  <th className="text-left p-4 text-muted-foreground font-medium">Job Role</th>
                  <th className="text-left p-4 text-muted-foreground font-medium">Experience</th>
                  <th className="text-left p-4 text-muted-foreground font-medium">Status</th>
                  <th className="text-left p-4 text-muted-foreground font-medium">Joined</th>
                  <th className="text-right p-4 text-muted-foreground font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {workers.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-5 text-center text-muted-foreground">
                      No workers found
                    </td>
                  </tr>
                ) : (
                  workers.map((worker) => (
                    <tr key={worker.id} className="border-b border-border last:border-0">
                      <td className="p-4 font-medium text-foreground">{worker.name}</td>
                      <td className="p-4 text-foreground">{worker.email}</td>
                      <td className="p-4 text-foreground">{worker.phone || "-"}</td>
                      <td className="p-4 text-foreground">{worker.job_role || "-"}</td>
                      <td className="p-4 text-foreground">{worker.experience || "-"}</td>
                      <td className="p-4">{getStatusBadge(worker.verification_status)}</td>
                      <td className="p-4 text-muted-foreground">{formatDate(worker.date_joined)}</td>
                      <td className="p-4 text-right">
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="outline" onClick={() => handleView(worker)}>
                            <Eye className="h-4 w-4 mr-1" /> View
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDeleteClick(worker)}
                          >
                            <Trash2 className="h-4 w-4 mr-1" /> Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* View Worker Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Worker Details</DialogTitle>
          </DialogHeader>
          {selectedWorker && (
            <div className="space-y-6 py-4">
              {/* Profile Header */}
              <div className="flex items-center gap-4">
                {selectedWorker.profile_picture ? (
                  <img
                    src={selectedWorker.profile_picture}
                    alt={selectedWorker.name}
                    className="h-20 w-20 rounded-full object-cover"
                  />
                ) : (
                  <div className="h-20 w-20 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-2xl font-heading">
                    {selectedWorker.name?.charAt(0)?.toUpperCase() || "W"}
                  </div>
                )}
                <div>
                  <h3 className="text-xl font-semibold">{selectedWorker.name}</h3>
                  <p className="text-muted-foreground">{selectedWorker.email}</p>
                  <div className="mt-2">{getStatusBadge(selectedWorker.verification_status)}</div>
                </div>
              </div>

              {/* Worker Information */}
              <div className="grid grid-cols-2 gap-4 bg-muted/50 p-4 rounded-lg">
                <div>
                  <p className="text-sm text-muted-foreground">Phone</p>
                  <p className="font-medium">{selectedWorker.phone || "N/A"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">District</p>
                  <p className="font-medium">{selectedWorker.district || "N/A"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Job Role</p>
                  <p className="font-medium">{selectedWorker.job_role || "N/A"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Experience</p>
                  <p className="font-medium">{selectedWorker.experience || "N/A"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Daily Wage</p>
                  <p className="font-medium">{selectedWorker.wage ? `₹${selectedWorker.wage}` : "N/A"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Joined Date</p>
                  <p className="font-medium">{formatDate(selectedWorker.date_joined)}</p>
                </div>
              </div>

              {/* Location */}
              {selectedWorker.location && (
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Location</p>
                  <p className="font-medium">{selectedWorker.location}</p>
                </div>
              )}

              {/* Identity Document */}
              {selectedWorker.identity_document && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Identity Document</p>
                  <a
                    href={selectedWorker.identity_document}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-primary hover:underline"
                  >
                    <Eye className="h-4 w-4" />
                    View Document
                  </a>
                </div>
              )}

              {/* Rejection Reason */}
              {(selectedWorker.verification_status === "rejected" || selectedWorker.verification_status === "reverification") && selectedWorker.rejection_reason && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <p className="text-sm font-medium text-red-700">Rejection Reason:</p>
                  <p className="text-red-600 mt-1">{selectedWorker.rejection_reason}</p>
                </div>
              )}

              {/* Delete Button in View Dialog */}
              <div className="pt-4 border-t">
                <Button
                  variant="destructive"
                  className="w-full"
                  onClick={() => {
                    setIsViewDialogOpen(false);
                    setIsDeleteDialogOpen(true);
                  }}
                >
                  <Trash2 className="h-4 w-4 mr-2" /> Delete Worker
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <Trash2 className="h-5 w-5" /> Delete Worker
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete <strong>{selectedWorker?.name}</strong>? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setIsDeleteDialogOpen(false)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteConfirm}
              disabled={deleting}
            >
              {deleting ? "Deleting..." : "Delete Worker"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default AdminWorkers;
