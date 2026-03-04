import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Home, Users, ShieldCheck, Wallet, Calendar, MessageSquare, CheckCircle, XCircle, MapPin, Briefcase, Clock, Eye, User, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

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

interface VerificationRequest {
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
}

const AdminVerification = () => {
  const { toast } = useToast();
  const [requests, setRequests] = useState<VerificationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("pending");
  const [selectedRequest, setSelectedRequest] = useState<VerificationRequest | null>(null);
  const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [processing, setProcessing] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);

  useEffect(() => {
    fetchRequests();
  }, [activeTab]);

  const fetchRequests = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(`${API_URL}/admin/verification-requests/?status=${activeTab}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) throw new Error("Failed to fetch requests");

      const data = await response.json();
      setRequests(data);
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

  const handleAccept = async (workerId: number) => {
    setProcessing(true);
    const token = localStorage.getItem("token");

    try {
      const response = await fetch(`${API_URL}/admin/verification-requests/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ worker_id: workerId, action: "accept" }),
      });

      if (!response.ok) throw new Error("Failed to accept request");

      toast({
        title: "Success",
        description: "Worker verified successfully",
      });

      fetchRequests();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!selectedRequest || !rejectionReason.trim()) return;

    setProcessing(true);
    const token = localStorage.getItem("token");

    try {
      const response = await fetch(`${API_URL}/admin/verification-requests/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          worker_id: selectedRequest.id,
          action: "reject",
          reason: rejectionReason,
        }),
      });

      if (!response.ok) throw new Error("Failed to reject request");

      toast({
        title: "Success",
        description: "Worker rejected successfully",
      });

      setIsRejectDialogOpen(false);
      setRejectionReason("");
      fetchRequests();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setProcessing(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "verified":
        return <Badge className="bg-green-600"><CheckCircle className="h-3 w-3 mr-1" /> Verified</Badge>;
      case "pending":
        return <Badge variant="outline" className="text-yellow-600 border-yellow-600">Pending</Badge>;
      case "rejected":
        return <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" /> Rejected</Badge>;
      case "reverification":
        return <Badge variant="secondary">Re-verification</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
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
          <h1 className="font-heading text-2xl md:text-3xl text-foreground">Worker Verification</h1>
          <p className="text-muted-foreground">Review and manage worker verification requests.</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="verified">Verified</TabsTrigger>
            <TabsTrigger value="rejected">Rejected</TabsTrigger>
            <TabsTrigger value="all">All</TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab} className="mt-6">
            {requests.length === 0 ? (
              <div className="text-center py-12 bg-card rounded-xl">
                <p className="text-muted-foreground">No {activeTab} requests found</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {requests.map((request) => (
                  <div key={request.id} className="bg-card rounded-xl shadow-card p-5">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-heading text-lg text-foreground">{request.name}</h3>
                          {getStatusBadge(request.verification_status)}
                        </div>
                        
                        <div className="grid md:grid-cols-2 gap-2 text-sm">
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Briefcase className="h-4 w-4" />
                            <span>{request.job_role || "Not specified"}</span>
                          </div>
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <MapPin className="h-4 w-4" />
                            <span>{request.district || "Not specified"}</span>
                          </div>
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Clock className="h-4 w-4" />
                            <span>{request.experience || "Not specified"}</span>
                          </div>
                          <div className="text-muted-foreground">
                            Joined: {formatDate(request.date_joined)}
                          </div>
                        </div>

                        {request.verification_status === "rejected" && request.rejection_reason && (
                          <div className="mt-3 p-3 bg-red-50 rounded-lg text-sm">
                            <span className="font-medium text-red-700">Rejection Reason:</span>
                            <p className="text-red-600 mt-1">{request.rejection_reason}</p>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedRequest(request);
                            setIsViewDialogOpen(true);
                          }}
                        >
                          <Eye className="h-4 w-4 mr-2" />
                          View
                        </Button>
                        {request.verification_status === "pending" && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedRequest(request);
                                setIsRejectDialogOpen(true);
                              }}
                              disabled={processing}
                            >
                              <XCircle className="h-4 w-4 mr-2" />
                              Reject
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => handleAccept(request.id)}
                              disabled={processing}
                            >
                              <CheckCircle className="h-4 w-4 mr-2" />
                              Accept
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* View Worker Details Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <User className="h-5 w-5" />
              Worker Details
            </DialogTitle>
            <DialogDescription>
              Complete verification information for {selectedRequest?.name}
            </DialogDescription>
          </DialogHeader>
          
          {selectedRequest && (
            <div className="space-y-6 mt-4">
              {/* Profile Picture */}
              <div className="flex justify-center">
                <div className="text-center">
                  {selectedRequest.profile_picture ? (
                    <img 
                      src={`http://localhost:8000${selectedRequest.profile_picture}`} 
                      alt="Profile" 
                      className="h-32 w-32 rounded-full object-cover border-4 border-primary/20 mx-auto"
                    />
                  ) : (
                    <div className="h-32 w-32 rounded-full bg-muted flex items-center justify-center mx-auto">
                      <User className="h-12 w-12 text-muted-foreground" />
                    </div>
                  )}
                  <p className="text-sm text-muted-foreground mt-2">Profile Picture</p>
                </div>
              </div>

              {/* Basic Info */}
              <div className="grid md:grid-cols-2 gap-4 bg-muted/50 p-4 rounded-lg">
                <div>
                  <p className="text-sm text-muted-foreground">Name</p>
                  <p className="font-medium">{selectedRequest.name}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Email</p>
                  <p className="font-medium">{selectedRequest.email}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Phone</p>
                  <p className="font-medium">{selectedRequest.phone}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Joined</p>
                  <p className="font-medium">{formatDate(selectedRequest.date_joined)}</p>
                </div>
              </div>

              {/* Work Info */}
              <div className="space-y-3">
                <h4 className="font-medium flex items-center gap-2">
                  <Briefcase className="h-4 w-4" />
                  Work Information
                </h4>
                <div className="grid md:grid-cols-2 gap-4 bg-muted/50 p-4 rounded-lg">
                  <div>
                    <p className="text-sm text-muted-foreground">Job Role</p>
                    <p className="font-medium">{selectedRequest.job_role || "Not specified"}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Experience</p>
                    <p className="font-medium">{selectedRequest.experience || "Not specified"}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">District</p>
                    <p className="font-medium">{selectedRequest.district || "Not specified"}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Location</p>
                    <p className="font-medium">{selectedRequest.location || "Not specified"}</p>
                  </div>
                  <div className="md:col-span-2">
                    <p className="text-sm text-muted-foreground">Daily Wage</p>
                    <p className="font-medium text-lg text-green-700">
                      {selectedRequest.wage ? `₹${selectedRequest.wage}` : "Will be set based on experience level upon approval"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Identity Document */}
              <div className="space-y-3">
                <h4 className="font-medium flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Identity Document
                </h4>
                {selectedRequest.identity_document ? (
                  <div className="bg-muted/50 p-4 rounded-lg">
                    <img 
                      src={`http://localhost:8000${selectedRequest.identity_document}`} 
                      alt="Identity Document" 
                      className="max-h-64 w-auto rounded-lg border"
                    />
                    <a 
                      href={`http://localhost:8000${selectedRequest.identity_document}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-primary hover:underline mt-2 inline-block"
                    >
                      View Full Size
                    </a>
                  </div>
                ) : (
                  <div className="bg-muted/50 p-4 rounded-lg text-center text-muted-foreground">
                    No identity document uploaded
                  </div>
                )}
              </div>

              {/* Rejection Reason (if any) */}
              {selectedRequest.rejection_reason && (
                <div className="space-y-2">
                  <h4 className="font-medium text-red-600">Previous Rejection Reason</h4>
                  <div className="bg-red-50 p-4 rounded-lg text-red-700">
                    {selectedRequest.rejection_reason}
                  </div>
                </div>
              )}

              {/* Actions */}
              {selectedRequest.verification_status === "pending" && (
                <div className="flex gap-3 pt-4 border-t">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => {
                      setIsViewDialogOpen(false);
                      setIsRejectDialogOpen(true);
                    }}
                    disabled={processing}
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    Reject
                  </Button>
                  <Button
                    className="flex-1"
                    onClick={() => {
                      handleAccept(selectedRequest.id);
                      setIsViewDialogOpen(false);
                    }}
                    disabled={processing}
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Accept
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={isRejectDialogOpen} onOpenChange={setIsRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Worker</DialogTitle>
            <DialogDescription>
              Please provide a reason for rejecting {selectedRequest?.name}. This will be shown to the worker.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <Textarea
              placeholder="Enter rejection reason..."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              rows={4}
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setIsRejectDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleReject}
                disabled={!rejectionReason.trim() || processing}
              >
                {processing ? "Processing..." : "Reject Worker"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default AdminVerification;
