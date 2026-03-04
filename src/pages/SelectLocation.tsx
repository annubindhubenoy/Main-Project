import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import DashboardLayout from "@/components/DashboardLayout";
import { Home, Calendar, Star, User, Briefcase, MapPin, ArrowRight, LocateFixed } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

const API_URL = "http://localhost:8000/api/auth";

const navItems = [
  { title: "Overview", url: "/user/dashboard", icon: Home },
  { title: "Services", url: "/services", icon: Briefcase },
  { title: "My Bookings", url: "/user/bookings", icon: Calendar },
  { title: "Reviews", url: "/user/reviews", icon: Star },
  { title: "Profile", url: "/user/profile", icon: User },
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

interface UserData {
  name: string;
  email: string;
}

const SelectLocation = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const service = searchParams.get("service") || "";

  const [user, setUser] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [district, setDistrict] = useState("");
  const [location, setLocation] = useState("");
  const [useCurrentLocation, setUseCurrentLocation] = useState(false);
  const [locationLat, setLocationLat] = useState<number | null>(null);
  const [locationLng, setLocationLng] = useState<number | null>(null);

  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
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
      const response = await fetch(`${API_URL}/me/`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch user data");
      }

      const userData = await response.json();
      setUser(userData);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to load user data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast({
        title: "Error",
        description: "Geolocation is not supported by your browser",
        variant: "destructive",
      });
      return;
    }

    setUseCurrentLocation(true);
    toast({
      title: "Getting Location",
      description: "Please allow location access...",
    });

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocationLat(position.coords.latitude);
        setLocationLng(position.coords.longitude);
        setLocation(`Lat: ${position.coords.latitude.toFixed(4)}, Lng: ${position.coords.longitude.toFixed(4)}`);
        toast({
          title: "Success",
          description: "Location captured successfully",
        });
      },
      (error) => {
        setUseCurrentLocation(false);
        toast({
          title: "Error",
          description: "Failed to get location: " + error.message,
          variant: "destructive",
        });
      }
    );
  };

  const handleContinue = () => {
    if (!district) {
      toast({
        title: "Error",
        description: "Please select a district",
        variant: "destructive",
      });
      return;
    }

    if (!location && !useCurrentLocation) {
      toast({
        title: "Error",
        description: "Please enter your location or use current location",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);

    // Build query params for book-service page
    const params = new URLSearchParams();
    params.set("service", service);
    params.set("district", district);
    if (location) params.set("location", location);
    if (locationLat) params.set("lat", locationLat.toString());
    if (locationLng) params.set("lng", locationLng.toString());

    navigate(`/book-service?${params.toString()}`);
  };

  if (loading) {
    return (
      <DashboardLayout navItems={navItems} roleLabel="User" userName="Loading...">
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </DashboardLayout>
    );
  }

  const userName = user?.name || "User";

  return (
    <DashboardLayout navItems={navItems} roleLabel="User" userName={userName}>
      <div className="max-w-2xl mx-auto">
        <div className="mb-6">
          <h1 className="font-heading text-2xl md:text-3xl text-foreground">Select Location</h1>
          <p className="text-muted-foreground">
            Choose your district and location for <span className="font-medium text-foreground">{service}</span> service
          </p>
        </div>

        <div className="bg-card rounded-xl shadow-card p-6 space-y-6">
          {/* Selected Service */}
          <div className="bg-muted/50 rounded-lg p-4">
            <p className="text-sm text-muted-foreground mb-1">Selected Service</p>
            <p className="text-lg font-medium text-foreground">{service}</p>
          </div>

          {/* District Selection */}
          <div className="space-y-2">
            <Label htmlFor="district">District *</Label>
            <select
              id="district"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="w-full h-10 px-3 rounded-md border border-input bg-background text-foreground"
            >
              <option value="">Select District</option>
              {DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          {/* Location Input */}
          <div className="space-y-2">
            <Label htmlFor="location">Location / Address *</Label>
            <div className="flex gap-2">
              <Input
                id="location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Enter your address or landmark"
                className="flex-1"
                disabled={useCurrentLocation}
              />
              <Button
                type="button"
                variant="outline"
                onClick={handleGetCurrentLocation}
                className="shrink-0"
              >
                <LocateFixed className="h-4 w-4 mr-1" />
                Use Current
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Enter your address or click "Use Current" to auto-detect your location
            </p>
          </div>

          {/* Location Preview */}
          {useCurrentLocation && locationLat && locationLng && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-center gap-2 text-green-700">
                <MapPin className="h-4 w-4" />
                <span className="font-medium">Current Location Captured</span>
              </div>
              <p className="text-sm text-green-600 mt-1">
                Latitude: {locationLat.toFixed(6)}, Longitude: {locationLng.toFixed(6)}
              </p>
            </div>
          )}

          {/* Continue Button */}
          <div className="pt-4 border-t">
            <Button
              onClick={handleContinue}
              disabled={submitting}
              className="w-full"
              size="lg"
            >
              {submitting ? (
                "Loading..."
              ) : (
                <>
                  Continue to Booking
                  <ArrowRight className="h-4 w-4 ml-2" />
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Tips */}
        <div className="mt-6 bg-muted/30 rounded-xl p-4">
          <h4 className="font-medium text-foreground mb-2">Tips</h4>
          <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
            <li>Select the correct district for better worker matching</li>
            <li>Provide a detailed address for easy navigation</li>
            <li>Using current location helps us find workers near you</li>
          </ul>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default SelectLocation;
