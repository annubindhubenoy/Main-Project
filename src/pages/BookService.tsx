import { useEffect, useState, useRef } from "react";
import { useSearchParams, Link, useNavigate } from "react-router-dom";
import DashboardLayout from "@/components/DashboardLayout";
import { Home, Calendar, Star, User, MapPin, Search, CheckCircle, Briefcase, Clock, IndianRupee, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";

const API_URL = "http://localhost:8000/api/auth";

const navItems = [
  { title: "Overview", url: "/user/dashboard", icon: Home },
  { title: "Services", url: "/services", icon: Briefcase },
  { title: "My Bookings", url: "/user/bookings", icon: Calendar },
  { title: "Reviews", url: "/user/reviews", icon: Star },
  { title: "Profile", url: "/user/profile", icon: User },
];

// Kerala districts
const districts = [
  "Thiruvananthapuram", "Kollam", "Pathanamthitta", "Alappuzha", "Kottayam",
  "Idukki", "Ernakulam", "Thrissur", "Palakkad", "Malappuram", "Kozhikode",
  "Wayanad", "Kannur", "Kasaragod"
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
  minimum_wage: string | null;
  hourly_wage: string | null;
  daily_wage: string | null;
  profile_picture: string | null;
  verification_status: string;
}

const BookService = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const serviceFromUrl = searchParams.get("service") || "";
  const [selectedService, setSelectedService] = useState(serviceFromUrl);
  const [selectedDistrict, setSelectedDistrict] = useState(searchParams.get("district") || "");
  const [location, setLocation] = useState(searchParams.get("location") || "");
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [filteredWorkers, setFilteredWorkers] = useState<Worker[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  
  // Check if service is pre-selected from URL (to hide service dropdown)
  const isServicePreselected = !!serviceFromUrl;
  
  // Location suggestions state
  interface LocationSuggestion {
    display_name: string;
    lat: string;
    lon: string;
  }
  const [locationSuggestions, setLocationSuggestions] = useState<LocationSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loadingLocations, setLoadingLocations] = useState(false);
  const locationInputRef = useRef<HTMLDivElement>(null);
  
  const fetchVerifiedWorkers = async (filters?: { job_role?: string; district?: string; location?: string }) => {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      setLoading(true);
      
      // Build query string with filters
      const params = new URLSearchParams();
      if (filters?.job_role) params.set('job_role', filters.job_role);
      if (filters?.district) params.set('district', filters.district);
      if (filters?.location) params.set('location', filters.location);
      
      const queryString = params.toString();
      const url = `${API_URL}/workers/verified/${queryString ? `?${queryString}` : ''}`;
      
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) throw new Error("Failed to fetch workers");

      const data = await response.json();
      setWorkers(data);
      setFilteredWorkers(data);
      setSearched(true);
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

  // Fetch workers on page load - with service filter if pre-selected
  useEffect(() => {
    if (isServicePreselected) {
      // If service is pre-selected, fetch filtered workers immediately
      fetchVerifiedWorkers({ job_role: serviceFromUrl });
    } else {
      // Otherwise fetch all workers
      fetchVerifiedWorkers();
    }
  }, []);

  // Fetch location suggestions from OpenStreetMap Nominatim API
  const fetchLocationSuggestions = async (query: string) => {
    if (!query.trim() || !selectedDistrict) {
      setLocationSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    setLoadingLocations(true);
    setShowSuggestions(true);
    
    try {
      const searchQuery = `${query}, ${selectedDistrict}, Kerala, India`;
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
        const districtLower = selectedDistrict.toLowerCase();
        const filtered = data.filter((place: any) => {
          const displayLower = place.display_name.toLowerCase();
          return displayLower.includes(districtLower) || 
                 displayLower.includes('kerala') ||
                 displayLower.includes('india');
        });
        
        setLocationSuggestions(filtered.length > 0 ? filtered : data);
        setShowSuggestions(true);
      }
    } catch (error) {
      console.error("Error fetching locations:", error);
    } finally {
      setLoadingLocations(false);
    }
  };

  // Debounced location search
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (location && location.length >= 2) {
        fetchLocationSuggestions(location);
      } else {
        setLocationSuggestions([]);
        setShowSuggestions(false);
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [location, selectedDistrict]);

  // Handle location input change
  const handleLocationChange = (value: string) => {
    setLocation(value);
    setShowSuggestions(value.length >= 2);
  };

  // Handle district change - clear location suggestions and update map
  const handleDistrictChange = (district: string) => {
    setSelectedDistrict(district);
    setLocation("");
    setLocationSuggestions([]);
    setShowSuggestions(false);
  };

  // Select a suggestion
  const selectSuggestion = (suggestion: LocationSuggestion) => {
    const locationName = suggestion.display_name.split(',')[0].trim();
    setLocation(locationName);
    setShowSuggestions(false);
    setLocationSuggestions([]);
  };

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (locationInputRef.current && !locationInputRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearch = async () => {
    setLoading(true);
    setSearched(true);
    setShowSuggestions(false);

    // Use backend filtering
    await fetchVerifiedWorkers({
      job_role: selectedService,
      district: selectedDistrict,
      location: location
    });

    setLoading(false);

    if (filteredWorkers.length === 0) {
      toast({
        title: "No workers found",
        description: "Try adjusting your search criteria",
      });
    }
  };

  return (
    <DashboardLayout navItems={navItems} roleLabel="User" userName="User">
      <div className="max-w-6xl mx-auto space-y-6">
        <div>
          <h1 className="font-heading text-2xl md:text-3xl text-foreground">
            {selectedService ? `Book ${selectedService}` : "Book a Service"}
          </h1>
          <p className="text-muted-foreground">Showing all verified workers. Use filters to narrow down your search.</p>
        </div>

        {/* Search Section */}
        <div className="bg-card rounded-xl shadow-card p-6">
          <div className={`grid gap-4 ${isServicePreselected ? 'md:grid-cols-3' : 'md:grid-cols-4'}`}>
            <div className="space-y-2">
              <Label>District</Label>
              <Select value={selectedDistrict} onValueChange={handleDistrictChange}>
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

            <div className="space-y-2 relative" ref={locationInputRef}>
              <Label>Location/Area</Label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  className="pl-10 pr-20"
                  placeholder={selectedDistrict ? "Type to see suggestions..." : "Select district first"}
                  value={location}
                  onChange={(e) => handleLocationChange(e.target.value)}
                  onFocus={() => selectedDistrict && locationSuggestions.length > 0 && setShowSuggestions(true)}
                  disabled={!selectedDistrict}
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  {location && (
                    <button
                      className="p-1 text-muted-foreground hover:text-foreground"
                      onClick={() => { setLocation(""); setShowSuggestions(false); }}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
              
              {/* Location Suggestions Dropdown */}
              {showSuggestions && locationSuggestions.length > 0 && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-border rounded-lg shadow-lg max-h-60 overflow-y-auto">
                  <div className="p-2 text-xs text-muted-foreground border-b border-border">
                    Suggestions in {selectedDistrict}
                  </div>
                  {locationSuggestions.map((suggestion, index) => (
                    <button
                      key={index}
                      className="w-full px-4 py-3 text-left hover:bg-muted transition-colors border-b border-border last:border-0"
                      onClick={() => selectSuggestion(suggestion)}
                    >
                      <div className="flex items-start gap-2">
                        <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                        <div>
                          <div className="font-medium text-sm">{suggestion.display_name.split(',')[0]}</div>
                          <div className="text-xs text-muted-foreground truncate">{suggestion.display_name}</div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
              
              {/* Loading indicator */}
              {loadingLocations && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-border rounded-lg shadow-lg p-4 text-center">
                  <div className="animate-spin h-5 w-5 border-2 border-primary border-t-transparent rounded-full mx-auto mb-2"></div>
                  <p className="text-sm text-muted-foreground">Searching locations...</p>
                </div>
              )}
              
              {/* No results */}
              {showSuggestions && locationSuggestions.length === 0 && location.length >= 2 && !loadingLocations && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-border rounded-lg shadow-lg p-4 text-center">
                  <p className="text-sm text-muted-foreground">No locations found. Try a different search.</p>
                </div>
              )}
            </div>

            {/* Show Service Type dropdown only if not pre-selected from URL */}
            {!isServicePreselected && (
              <div className="space-y-2">
                <Label>Service Type</Label>
                <Select value={selectedService} onValueChange={setSelectedService}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select service" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Cleaning">Cleaning</SelectItem>
                    <SelectItem value="Plumbing">Plumbing</SelectItem>
                    <SelectItem value="Electrical">Electrical</SelectItem>
                    <SelectItem value="Carpentry">Carpentry</SelectItem>
                    <SelectItem value="Painting">Painting</SelectItem>
                    <SelectItem value="Gardening">Gardening</SelectItem>
                    <SelectItem value="Pest Control">Pest Control</SelectItem>
                    <SelectItem value="AC Repair">AC Repair</SelectItem>
                    <SelectItem value="TV Repair">TV Repair</SelectItem>
                    <SelectItem value="Washing Machine">Washing Machine</SelectItem>
                    <SelectItem value="Refrigerator">Refrigerator</SelectItem>
                    <SelectItem value="Geyser Repair">Geyser Repair</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="flex items-end">
              <Button onClick={handleSearch} className="w-full" disabled={loading}>
                <Search className="h-4 w-4 mr-2" />
                {loading ? "Searching..." : "Search Workers"}
              </Button>
            </div>
          </div>
        </div>

        {/* Results Section */}
        {searched && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-xl text-foreground">
                Available Workers ({filteredWorkers.length})
              </h2>
              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                <CheckCircle className="h-3 w-3 mr-1" /> Verified Only
              </Badge>
            </div>

            {filteredWorkers.length === 0 ? (
              <div className="bg-card rounded-xl shadow-card p-12 text-center">
                <div className="h-16 w-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                  <Search className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="font-medium text-foreground mb-2">No workers found</h3>
                <p className="text-muted-foreground">
                  Try adjusting your search criteria or select a different district
                </p>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredWorkers.map((worker) => (
                  <div key={worker.id} className="bg-card rounded-xl shadow-card overflow-hidden hover:shadow-lg transition-shadow">
                    {/* Worker Header */}
                    <div className="p-5">
                      <div className="flex items-start gap-4">
                        <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden flex-shrink-0">
                          {worker.profile_picture ? (
                            <img 
                              src={`http://localhost:8000${worker.profile_picture}`} 
                              alt={worker.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <User className="h-8 w-8 text-primary" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-medium text-foreground truncate">{worker.name}</h3>
                          <Badge className="bg-green-600 mt-1">
                            <CheckCircle className="h-3 w-3 mr-1" /> Verified
                          </Badge>
                        </div>
                      </div>

                      {/* Worker Details */}
                      <div className="mt-4 space-y-2">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Briefcase className="h-4 w-4" />
                          <span>{worker.job_role || "General Service"}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <MapPin className="h-4 w-4" />
                          <span>{worker.district}</span>
                          {worker.location && <span className="truncate">· {worker.location}</span>}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Clock className="h-4 w-4" />
                          <span>{worker.experience ? worker.experience.split(' (')[0] : "Experienced"}</span>
                        </div>
                      </div>

                      {/* Wage Details */}
                      <div className="mt-4 p-3 bg-green-50 rounded-lg space-y-2">
                        {worker.minimum_wage && (
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Minimum Wage:</span>
                            <span className="font-semibold text-green-700">₹{worker.minimum_wage}</span>
                          </div>
                        )}
                        {worker.hourly_wage && (
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Hourly Rate:</span>
                            <span className="font-semibold text-green-700">₹{worker.hourly_wage}/hr</span>
                          </div>
                        )}
                        {worker.daily_wage && (
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Daily Rate:</span>
                            <span className="font-semibold text-green-700">₹{worker.daily_wage}/day</span>
                          </div>
                        )}
                        {!worker.minimum_wage && !worker.hourly_wage && !worker.daily_wage && worker.wage && (
                          <div className="flex items-center gap-2 text-green-700">
                            <IndianRupee className="h-4 w-4" />
                            <span className="font-semibold">₹{worker.wage} / day</span>
                          </div>
                        )}
                      </div>

                      {/* Book Button */}
                      <Button 
                        className="w-full mt-4"
                        onClick={() => navigate(`/worker-booking/${worker.id}`)}
                      >
                        Book Now
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}


      </div>
    </DashboardLayout>
  );
};

export default BookService;
