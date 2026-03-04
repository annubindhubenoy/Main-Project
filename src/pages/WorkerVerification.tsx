import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "@/components/DashboardLayout";
import { Home, ClipboardCheck, Wallet, Star, User, ShieldCheck, MapPin, AlertCircle, CheckCircle, XCircle, RefreshCw, Camera, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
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

// Kerala districts
const districts = [
  "Thiruvananthapuram", "Kollam", "Pathanamthitta", "Alappuzha", "Kottayam",
  "Idukki", "Ernakulam", "Thrissur", "Palakkad", "Malappuram", "Kozhikode",
  "Wayanad", "Kannur", "Kasaragod"
];

// Job roles
const jobRoles = [
  "Cleaning", "Plumbing", "Electrical", "Carpentry", "Painting",
  "Gardening", "Pest Control", "AC Repair", "TV Repair", "Washing Machine Repair",
  "Refrigerator Repair", "Water Purifier Repair", "Geyser Repair", "Other"
];

// Experience levels
const experienceLevels = [
  "Fresher (1-6 Months)",
  "Intermediate (6 Months - 2 Years)",
  "Experienced (2-5 Years)",
  "Professional (5+ Years)"
];

// Location suggestion interface
interface LocationSuggestion {
  display_name: string;
  lat: string;
  lon: string;
}

interface VerificationData {
  district: string;
  job_role: string;
  location: string;
  location_lat: string | null;
  location_lng: string | null;
  experience: string;
  verification_status: string;
  rejection_reason: string;
  profile_picture: string | null;
  identity_document: string | null;
}

const WorkerVerification = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [verificationData, setVerificationData] = useState<VerificationData | null>(null);
  const [showReverifyDialog, setShowReverifyDialog] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    district: "",
    job_role: "",
    location: "",
    location_lat: "",
    location_lng: "",
    experience: "",
  });
  
  // File upload state
  const [profilePicture, setProfilePicture] = useState<File | null>(null);
  const [identityDocument, setIdentityDocument] = useState<File | null>(null);
  const [profilePreview, setProfilePreview] = useState<string | null>(null);
  const profileInputRef = useRef<HTMLInputElement>(null);
  const documentInputRef = useRef<HTMLInputElement>(null);
  
  // Wage state
  const [wage, setWage] = useState<{minimum_wage: string; hourly_wage: string; daily_wage: string} | null>(null);
  const [loadingWage, setLoadingWage] = useState(false);

  // Location suggestions state
  const [locationSuggestions, setLocationSuggestions] = useState<LocationSuggestion[]>([]);
  const [showLocationSuggestions, setShowLocationSuggestions] = useState(false);
  const [loadingLocations, setLoadingLocations] = useState(false);
  const locationInputRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchVerificationStatus();
  }, []);

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (locationInputRef.current && !locationInputRef.current.contains(event.target as Node)) {
        setShowLocationSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);
  
  // Fetch wage when experience changes
  useEffect(() => {
    if (formData.experience) {
      fetchWageByExperience(formData.experience);
    } else {
      setWage(null);
    }
  }, [formData.experience]);

  const fetchVerificationStatus = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    try {
      const response = await fetch(`${API_URL}/worker/verification/`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) throw new Error("Failed to fetch verification status");

      const data = await response.json();
      setVerificationData(data);
      
      // Pre-fill form if data exists
      setFormData({
        district: data.district || "",
        job_role: data.job_role || "",
        location: data.location || "",
        location_lat: data.location_lat || "",
        location_lng: data.location_lng || "",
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

  const fetchWageByExperience = async (experience: string) => {
    setLoadingWage(true);
    try {
      const response = await fetch(`${API_URL}/wages/by-experience/?experience=${encodeURIComponent(experience)}`);
      if (response.ok) {
        const data = await response.json();
        setWage({
          minimum_wage: data.minimum_wage,
          hourly_wage: data.hourly_wage,
          daily_wage: data.daily_wage
        });
      } else {
        setWage(null);
      }
    } catch (error) {
      setWage(null);
    } finally {
      setLoadingWage(false);
    }
  };

  // Fetch location suggestions from OpenStreetMap Nominatim API
  const fetchLocationSuggestions = async (query: string) => {
    if (!query.trim() || !formData.district) {
      setLocationSuggestions([]);
      setShowLocationSuggestions(false);
      return;
    }

    setLoadingLocations(true);
    setShowLocationSuggestions(true); // Show dropdown immediately to indicate loading
    
    try {
      // Search within the selected district in Kerala
      // Using viewbox to bias results to Kerala region (approximate bounds)
      const searchQuery = `${query}, ${formData.district}, Kerala, India`;
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=10&countrycodes=in&accept-language=en&viewbox=74.8,8.2,77.5,12.8&bounded=0`,
        {
          headers: {
            'User-Agent': 'HomeServiceHub/1.0 (contact@homeservicehub.com)'
          }
        }
      );
      
      if (response.ok) {
        const data = await response.json();
        console.log("Location suggestions:", data); // Debug logging
        
        // Filter results to prioritize places within the selected district
        const districtLower = formData.district.toLowerCase();
        const filtered = data.filter((place: any) => {
          const displayLower = place.display_name.toLowerCase();
          return displayLower.includes(districtLower) || 
                 displayLower.includes('kerala') ||
                 displayLower.includes('india');
        });
        
        setLocationSuggestions(filtered.length > 0 ? filtered : data); // Show all if filtered is empty
        setShowLocationSuggestions(true);
      } else {
        console.error("API response not ok:", response.status);
        setLocationSuggestions([]);
      }
    } catch (error) {
      console.error("Error fetching locations:", error);
      setLocationSuggestions([]);
    } finally {
      setLoadingLocations(false);
    }
  };

  // Debounced location search
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (formData.location && formData.location.length >= 2) {
        fetchLocationSuggestions(formData.location);
      } else {
        setLocationSuggestions([]);
        setShowLocationSuggestions(false);
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [formData.location, formData.district]);

  const handleLocationSelect = (suggestion: LocationSuggestion) => {
    // Extract a cleaner location name from the display_name
    const parts = suggestion.display_name.split(',');
    const locationName = parts[0].trim();
    
    setFormData({
      ...formData,
      location: locationName,
      location_lat: suggestion.lat,
      location_lng: suggestion.lon
    });
    setShowLocationSuggestions(false);
    setLocationSuggestions([]);
  };

  const handleProfilePictureChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setProfilePicture(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfilePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleIdentityDocumentChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIdentityDocument(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      // Create FormData for file uploads
      const submitData = new FormData();
      submitData.append("district", formData.district);
      submitData.append("job_role", formData.job_role);
      submitData.append("location", formData.location);
      submitData.append("location_lat", formData.location_lat);
      submitData.append("location_lng", formData.location_lng);
      submitData.append("experience", formData.experience);
      
      if (profilePicture) {
        submitData.append("profile_picture", profilePicture);
      }
      if (identityDocument) {
        submitData.append("identity_document", identityDocument);
      }

      const response = await fetch(`${API_URL}/worker/verification/`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: submitData,
      });

      if (!response.ok) throw new Error("Failed to submit verification");

      const data = await response.json();
      
      toast({
        title: "Success",
        description: data.message,
      });

      // If verification is pending (submitted for review), redirect to dashboard
      if (data.verification_status === 'pending') {
        toast({
          title: "Verification Submitted",
          description: "Your verification is under review. You will be notified once approved.",
        });
        navigate("/worker/dashboard");
      } else {
        fetchVerificationStatus();
        setShowReverifyDialog(false);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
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
      case "not_submitted":
        return <Badge variant="outline" className="text-gray-600">Not Submitted</Badge>;
      default:
        return <Badge variant="outline" className="text-gray-600">Not Submitted</Badge>;
    }
  };

  const isVerified = verificationData?.verification_status === "verified";
  const isRejected = verificationData?.verification_status === "rejected";
  const isReverification = verificationData?.verification_status === "reverification";
  const isPending = verificationData?.verification_status === "pending";
  const isNotSubmitted = !verificationData?.verification_status || verificationData?.verification_status === "not_submitted";
  const canSubmit = isNotSubmitted || isRejected || isReverification;

  if (loading) {
    return (
      <DashboardLayout navItems={navItems} roleLabel="Worker" userName="Loading...">
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout navItems={navItems} roleLabel="Worker" userName="Worker">
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="font-heading text-2xl md:text-3xl text-foreground">Worker Verification</h1>
          <p className="text-muted-foreground">Complete your profile to start accepting service requests.</p>
        </div>

        {/* Status Alert - Large Banner */}
        {verificationData?.verification_status && (
          <div className={`rounded-xl p-6 border-2 ${
            isVerified ? 'bg-green-50 border-green-200' : 
            isRejected ? 'bg-red-50 border-red-200' : 
            isReverification ? 'bg-orange-50 border-orange-200' :
            isPending ? 'bg-yellow-50 border-yellow-200' :
            'bg-gray-50 border-gray-200'
          }`}>
            <div className="flex items-center gap-4">
              <div className={`h-14 w-14 rounded-full flex items-center justify-center ${
                isVerified ? 'bg-green-600' : 
                isRejected ? 'bg-red-600' :
                isReverification ? 'bg-orange-600' :
                isPending ? 'bg-yellow-600' :
                'bg-gray-600'
              }`}>
                <ShieldCheck className="h-7 w-7 text-white" />
              </div>
              <div className="flex-1">
                <h2 className="text-lg font-semibold text-foreground">
                  {isVerified ? 'You are Verified!' : 
                   isRejected ? 'Verification Rejected' :
                   isReverification ? 'Re-verification Required' :
                   isPending ? 'Verification Pending' :
                   'Complete Your Verification'}
                </h2>
                <div className="flex items-center gap-2 mt-1">
                  {getStatusBadge(verificationData.verification_status)}
                </div>
              </div>
            </div>
            
            {/* Status Message */}
            <div className="mt-4 pt-4 border-t border-current border-opacity-20">
              {isVerified ? (
                <div className="text-green-700">
                  <CheckCircle className="h-5 w-5 inline mr-2" />
                  Congratulations! Your verification has been approved. You can now start accepting service requests.
                </div>
              ) : isRejected ? (
                <div className="text-red-700">
                  <XCircle className="h-5 w-5 inline mr-2" />
                  <strong>Your verification was rejected.</strong> Please review the reason below and update your information to re-submit.
                  {verificationData?.rejection_reason && (
                    <div className="mt-3 p-3 bg-red-100 rounded-lg text-red-800">
                      <strong>Rejection Reason:</strong> {verificationData.rejection_reason}
                    </div>
                  )}
                </div>
              ) : isReverification ? (
                <div className="text-orange-700">
                  <RefreshCw className="h-5 w-5 inline mr-2" />
                  <strong>Re-verification required.</strong> Please update the requested information and re-submit for approval.
                  {verificationData?.rejection_reason && (
                    <div className="mt-3 p-3 bg-orange-100 rounded-lg text-orange-800">
                      <strong>Reason:</strong> {verificationData.rejection_reason}
                    </div>
                  )}
                </div>
              ) : isPending ? (
                <div className="text-yellow-700">
                  <AlertCircle className="h-5 w-5 inline mr-2" />
                  Your verification request has been submitted and is under review. You will be notified once the admin approves or rejects your request.
                </div>
              ) : (
                <div className="text-gray-700">
                  <AlertCircle className="h-5 w-5 inline mr-2" />
                  Please complete the verification form below to start accepting service requests. Your profile needs to be verified by an admin.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Verification Form - Only show if can submit */}
        {canSubmit ? (
          <form onSubmit={handleSubmit} className="bg-card rounded-xl shadow-card p-6 space-y-6">
            {/* Profile Picture Upload */}
            <div className="space-y-4">
              <Label>Profile Picture *</Label>
              <div className="flex items-center gap-4">
                <div 
                  className="h-24 w-24 rounded-full bg-muted flex items-center justify-center overflow-hidden border-2 border-dashed border-muted-foreground/25 cursor-pointer hover:border-primary transition-colors"
                  onClick={() => profileInputRef.current?.click()}
                >
                  {profilePreview ? (
                    <img src={profilePreview} alt="Profile preview" className="h-full w-full object-cover" />
                  ) : verificationData?.profile_picture ? (
                    <img src={`http://localhost:8000${verificationData.profile_picture}`} alt="Current profile" className="h-full w-full object-cover" />
                  ) : (
                    <Camera className="h-8 w-8 text-muted-foreground" />
                  )}
                </div>
                <div className="flex-1">
                  <Input
                    ref={profileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleProfilePictureChange}
                    className="hidden"
                  />
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => profileInputRef.current?.click()}
                    className="w-full"
                  >
                    <Camera className="h-4 w-4 mr-2" />
                    {profilePicture ? "Change Photo" : "Upload Photo"}
                  </Button>
                  <p className="text-xs text-muted-foreground mt-1">
                    Upload a clear photo of yourself (JPG, PNG)
                  </p>
                </div>
              </div>
            </div>

            {/* Identity Document Upload */}
            <div className="space-y-4">
              <Label>Identity Document *</Label>
              <div className="flex items-center gap-4">
                <div 
                  className="h-24 w-32 rounded-lg bg-muted flex items-center justify-center overflow-hidden border-2 border-dashed border-muted-foreground/25 cursor-pointer hover:border-primary transition-colors"
                  onClick={() => documentInputRef.current?.click()}
                >
                  {identityDocument ? (
                    <span className="text-xs text-center p-2 text-green-600 font-medium">{identityDocument.name}</span>
                  ) : verificationData?.identity_document ? (
                    <img src={`http://localhost:8000${verificationData.identity_document}`} alt="ID Document" className="h-full w-full object-cover" />
                  ) : (
                    <FileText className="h-8 w-8 text-muted-foreground" />
                  )}
                </div>
                <div className="flex-1">
                  <Input
                    ref={documentInputRef}
                    type="file"
                    accept="image/*,.pdf"
                    onChange={handleIdentityDocumentChange}
                    className="hidden"
                  />
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => documentInputRef.current?.click()}
                    className="w-full"
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    {identityDocument ? "Change Document" : "Upload ID Document"}
                  </Button>
                  <p className="text-xs text-muted-foreground mt-1">
                    Upload Aadhaar, PAN, or any government ID (JPG, PNG, PDF)
                  </p>
                </div>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {/* District */}
              <div className="space-y-2">
                <Label>District *</Label>
                <Select
                  value={formData.district}
                  onValueChange={(value) => setFormData({ ...formData, district: value })}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select district" />
                  </SelectTrigger>
                  <SelectContent>
                    {districts.map((district) => (
                      <SelectItem key={district} value={district}>{district}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Job Role */}
              <div className="space-y-2">
                <Label>Job Role *</Label>
                <Select
                  value={formData.job_role}
                  onValueChange={(value) => setFormData({ ...formData, job_role: value })}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select job role" />
                  </SelectTrigger>
                  <SelectContent>
                    {jobRoles.map((role) => (
                      <SelectItem key={role} value={role}>{role}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Experience */}
              <div className="space-y-2">
                <Label>Experience Level *</Label>
                <Select
                  value={formData.experience}
                  onValueChange={(value) => setFormData({ ...formData, experience: value })}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select experience" />
                  </SelectTrigger>
                  <SelectContent>
                    {experienceLevels.map((exp) => (
                      <SelectItem key={exp} value={exp}>{exp}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                {/* Wage Display */}
                {formData.experience && (
                  <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                    {loadingWage ? (
                      <p className="text-sm text-green-700">Loading wage...</p>
                    ) : wage ? (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-green-700">Minimum Wage:</span>
                          <span className="font-bold text-green-800">₹{wage.minimum_wage}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-green-700">Hourly Wage:</span>
                          <span className="font-bold text-green-800">₹{wage.hourly_wage}</span>
                        </div>
                        <div className="flex items-center justify-between border-t border-green-200 pt-2">
                          <span className="text-sm text-green-700 font-medium">Daily Wage:</span>
                          <span className="font-bold text-green-800 text-lg">₹{wage.daily_wage}</span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-yellow-600">Wage not set for this experience level. Please contact admin.</p>
                    )}
                  </div>
                )}
              </div>

              {/* Location with Leaflet API suggestions */}
              <div className="space-y-2 md:col-span-2 relative" ref={locationInputRef}>
                <Label>Location/Address *</Label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground z-10" />
                  <Input
                    className="pl-10 relative"
                    placeholder={formData.district ? "Start typing your location..." : "Please select a district first"}
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    onFocus={() => formData.district && locationSuggestions.length > 0 && setShowLocationSuggestions(true)}
                    disabled={!formData.district}
                    autoComplete="off"
                    required
                  />
                  {loadingLocations && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 z-10">
                      <div className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full"></div>
                    </div>
                  )}
                </div>
                
                {/* Location Suggestions Dropdown */}
                {showLocationSuggestions && locationSuggestions.length > 0 && (
                  <div className="absolute z-50 left-0 right-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-y-auto">
                    {locationSuggestions.map((suggestion, index) => (
                      <button
                        key={index}
                        type="button"
                        className="w-full text-left px-4 py-3 hover:bg-gray-100 focus:bg-gray-100 focus:outline-none border-b border-gray-100 last:border-0 transition-colors"
                        onClick={() => handleLocationSelect(suggestion)}
                      >
                        <div className="font-medium text-sm text-gray-900">
                          {suggestion.display_name.split(',')[0]}
                        </div>
                        <div className="text-xs text-gray-500 truncate mt-0.5">
                          {suggestion.display_name}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
                
                {/* No results message */}
                {showLocationSuggestions && locationSuggestions.length === 0 && formData.location.length >= 2 && !loadingLocations && (
                  <div className="absolute z-50 left-0 right-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg p-4 text-center">
                    <p className="text-sm text-gray-500">No locations found. Try a different search term.</p>
                  </div>
                )}
                
                <p className="text-xs text-muted-foreground">
                  {formData.district 
                    ? "Start typing to see location suggestions from OpenStreetMap" 
                    : "Please select your district first to enable location suggestions"}
                </p>
                {formData.location_lat && formData.location_lng && (
                  <p className="text-xs text-green-600">
                    Location coordinates captured: {parseFloat(formData.location_lat).toFixed(4)}, {parseFloat(formData.location_lng).toFixed(4)}
                  </p>
                )}
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Submitting..." : isRejected || isReverification ? "Re-submit Verification" : "Submit for Verification"}
            </Button>
          </form>
        ) : isVerified ? (
          <div className="bg-green-50 border-2 border-green-200 rounded-xl p-8 text-center">
            <CheckCircle className="h-20 w-20 text-green-600 mx-auto mb-4" />
            <h2 className="font-heading text-2xl text-foreground mb-2">You are Verified!</h2>
            <p className="text-muted-foreground max-w-md mx-auto">
              Your profile has been verified. You can now start accepting service requests from users.
            </p>
            <div className="mt-6 flex justify-center gap-4">
              <a href="/worker/dashboard">
                <Button>Go to Dashboard</Button>
              </a>
            </div>
          </div>
        ) : (
          <div className="bg-yellow-50 border-2 border-yellow-200 rounded-xl p-8 text-center">
            <AlertCircle className="h-20 w-20 text-yellow-600 mx-auto mb-4" />
            <h2 className="font-heading text-2xl text-foreground mb-2">Submission Disabled</h2>
            <p className="text-muted-foreground max-w-md mx-auto">
              Your verification request is currently under review. You cannot submit a new request until the admin reviews your current submission.
            </p>
            <p className="text-sm text-yellow-700 mt-4">
              Please check back later or contact support if you have any questions.
            </p>
          </div>
        )}

        {/* Re-verification Button for rejected/reverification workers only (not pending) */}
        {(isRejected || isReverification) && !isPending && (
          <div className="text-center">
            <Button variant="outline" onClick={() => setShowReverifyDialog(true)}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Update & Re-submit
            </Button>
          </div>
        )}
      </div>

      {/* Re-verify Dialog */}
      <Dialog open={showReverifyDialog} onOpenChange={setShowReverifyDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Update Verification Details</DialogTitle>
            <DialogDescription>
              Update your information and re-submit for verification.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 mt-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>District</Label>
                <Select
                  value={formData.district}
                  onValueChange={(value) => setFormData({ ...formData, district: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {districts.map((district) => (
                      <SelectItem key={district} value={district}>{district}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Job Role</Label>
                <Select
                  value={formData.job_role}
                  onValueChange={(value) => setFormData({ ...formData, job_role: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {jobRoles.map((role) => (
                      <SelectItem key={role} value={role}>{role}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Experience</Label>
                <Select
                  value={formData.experience}
                  onValueChange={(value) => setFormData({ ...formData, experience: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {experienceLevels.map((exp) => (
                      <SelectItem key={exp} value={exp}>{exp}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label>Location</Label>
                <Input
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowReverifyDialog(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Submitting..." : "Re-submit"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default WorkerVerification;
