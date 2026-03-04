import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "@/components/DashboardLayout";
import { Home, Users, ShieldCheck, Wallet, Calendar, MessageSquare, IndianRupee, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  { title: "Wages", url: "/admin/wages", icon: IndianRupee },
];

// Experience levels matching the backend
const experienceLevels = [
  "Fresher (1-6 Months)",
  "Intermediate (6 Months - 2 Years)",
  "Experienced (2-5 Years)",
  "Professional (5+ Years)"
];

interface WageData {
  id?: number;
  experience_level: string;
  minimum_wage: string;
  hourly_wage: string;
  daily_wage: string;
  updated_at?: string;
}

const AdminWages = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [wages, setWages] = useState<WageData[]>([]);
  const [wageInputs, setWageInputs] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchWages();
  }, []);

  const fetchWages = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    try {
      const response = await fetch(`${API_URL}/admin/wages/`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) throw new Error("Failed to fetch wages");

      const data = await response.json();
      setWages(data);
      
      // Initialize input values from fetched data (using daily_wage as default)
      const inputs: Record<string, string> = {};
      data.forEach((w: WageData) => {
        inputs[w.experience_level] = w.daily_wage;
      });
      setWageInputs(inputs);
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

  const handleSaveWage = async (experienceLevel: string) => {
    const token = localStorage.getItem("token");
    if (!token) return;

    const wageValue = wageInputs[experienceLevel];
    if (!wageValue || parseFloat(wageValue) <= 0) {
      toast({
        title: "Error",
        description: "Please enter a valid wage amount",
        variant: "destructive",
      });
      return;
    }

    setSaving(experienceLevel);
    try {
      const response = await fetch(`${API_URL}/admin/wages/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          experience_level: experienceLevel,
          minimum_wage: parseFloat(wageValue) * 0.3,
          hourly_wage: parseFloat(wageValue) * 0.1,
          daily_wage: parseFloat(wageValue),
        }),
      });

      if (!response.ok) throw new Error("Failed to save wage");

      toast({
        title: "Success",
        description: `Wage for "${experienceLevel}" saved successfully`,
      });
      
      fetchWages();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setSaving(null);
    }
  };

  const handleInputChange = (experienceLevel: string, value: string) => {
    setWageInputs(prev => ({
      ...prev,
      [experienceLevel]: value
    }));
  };

  const getCurrentWage = (experienceLevel: string) => {
    const wage = wages.find(w => w.experience_level === experienceLevel);
    return wage ? `₹${wage.daily_wage}` : "Not set";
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
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="font-heading text-2xl md:text-3xl text-foreground">Manage Worker Wages</h1>
          <p className="text-muted-foreground">Set fixed daily wages for each experience level. Workers will see these wages when selecting their experience.</p>
        </div>

        <div className="grid gap-4">
          {experienceLevels.map((level) => (
            <Card key={level}>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center justify-between">
                  <span>{level}</span>
                  <span className="text-sm font-normal text-muted-foreground">
                    Current: {getCurrentWage(level)}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-end gap-4">
                  <div className="flex-1 space-y-2">
                    <Label htmlFor={`wage-${level}`}>Daily Wage (₹)</Label>
                    <div className="relative">
                      <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id={`wage-${level}`}
                        type="number"
                        min="0"
                        placeholder="Enter daily wage"
                        value={wageInputs[level] || ""}
                        onChange={(e) => handleInputChange(level, e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>
                  <Button
                    onClick={() => handleSaveWage(level)}
                    disabled={saving === level || !wageInputs[level]}
                  >
                    {saving === level ? (
                      "Saving..."
                    ) : (
                      <>
                        <Save className="h-4 w-4 mr-2" />
                        Save
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="bg-muted/50 p-4 rounded-lg">
          <h3 className="font-medium mb-2">Note:</h3>
          <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
            <li>Wages are displayed to workers when they select their experience level during verification</li>
            <li>Once set, workers will see the fixed daily wage for their selected experience</li>
            <li>You can update wages anytime - changes will reflect for new verifications</li>
          </ul>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AdminWages;
