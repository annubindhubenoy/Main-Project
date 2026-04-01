import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Login from "./pages/Login";
import Register from "./pages/Register";
import UserDashboard from "./pages/UserDashboard";
import UserProfile from "./pages/UserProfile";
import WorkerDashboard from "./pages/WorkerDashboard";
import WorkerProfile from "./pages/WorkerProfile";
import WorkerAvailability from "./pages/WorkerAvailability";
import AdminDashboard from "./pages/AdminDashboard";
import AdminUsers from "./pages/AdminUsers";
import AdminWorkers from "./pages/AdminWorkers";
import AdminVerification from "./pages/AdminVerification";
import AdminWages from "./pages/AdminWages";
import WorkerVerification from "./pages/WorkerVerification";
import BookService from "./pages/BookService";
import Services from "./pages/Services";
import SelectLocation from "./pages/SelectLocation";
import WorkerBookingPage from "./pages/WorkerBooking";
import UserBookings from "./pages/UserBookings";
import WorkerBookings from "./pages/WorkerBookings";
import BookingSuccess from "./pages/BookingSuccess";
import AdminBookings from "./pages/AdminBookings";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/user/dashboard" element={<UserDashboard />} />
          <Route path="/user/profile" element={<UserProfile />} />
          <Route path="/worker/dashboard" element={<WorkerDashboard />} />
          <Route path="/worker/profile" element={<WorkerProfile />} />
          <Route path="/worker/availability" element={<WorkerAvailability />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/workers" element={<AdminWorkers />} />
          <Route path="/admin/bookings" element={<AdminBookings />} />
          <Route path="/admin/verification" element={<AdminVerification />} />
          <Route path="/admin/wages" element={<AdminWages />} />
          <Route path="/worker/verification" element={<WorkerVerification />} />
          <Route path="/book-service" element={<BookService />} />
          <Route path="/worker-booking/:workerId" element={<WorkerBookingPage />} />
          <Route path="/user/bookings" element={<UserBookings />} />
          <Route path="/user/booking/:bookingId/success" element={<BookingSuccess />} />
          <Route path="/worker/requests" element={<WorkerBookings />} />
          <Route path="/services" element={<Services />} />
          <Route path="/select-location" element={<SelectLocation />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
