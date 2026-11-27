import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import {
  Plane,
  Users,
  Briefcase,
  TrendingUp,
  Mail,
  Lock,
  LogIn,
  Eye,
  EyeOff,
  Zap,
  Loader2,
  Globe,
  Hotel,
  ShoppingBag,
} from "lucide-react";

const BUSINESS_TYPES = [
  { value: "travel", label: "Travel Agency", icon: Plane },
  { value: "hotel", label: "Hotel Business", icon: Hotel },
  { value: "products", label: "Products / Store", icon: ShoppingBag },
] as const;

export function AuthForm() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [businessType, setBusinessType] = useState("travel");
  const [loading, setLoading] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [otp, setOtp] = useState("");
  const { signIn, signUp, verifyOtp } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLogin && !businessType && !isVerifyingOtp) {
      toast.error("Please select a business type");
      return;
    }
    setLoading(true);
    try {
      if (isVerifyingOtp) {
        await verifyOtp(email, otp);
        toast.success("Email verified successfully!");
      } else if (isLogin) {
        await signIn(email, password);
        toast.success("Welcome back!");
      } else {
        await signUp(email, password, businessType);
        toast.success("Account created successfully!");
      }
    } catch (err: any) {
      if (err.message && err.message.includes("verify your email")) {
        setIsVerifyingOtp(true);
        toast.info("Please enter the verification code sent to your email.");
      } else {
        toast.error(err.message || "Authentication failed");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full relative flex items-center justify-center lg:justify-between overflow-x-hidden bg-[#072448]">
      {/* Background Hero Layer: High-Res Travel Software Wallpaper + Clean Lighting */}
      <div
        className="absolute inset-0 bg-cover bg-left lg:bg-center bg-no-repeat pointer-events-none"
        style={{
          backgroundImage: `url('/tripflow-login-bg.jpg'), url('/login-ref-banner.jpg')`,
        }}
      >
        {/* Balanced gradient: keeps airplane, sky & landmarks clearly visible while ensuring high contrast for text */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#041a38]/95 via-[#082a57]/70 to-[#0c3a75]/40 lg:to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#04162e]/90 via-transparent to-black/25" />
        
        {/* Subtle high-tech software dot grid pattern */}
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 0)`,
            backgroundSize: "28px 28px",
          }}
        />
      </div>

      {/* Decorative Flight Trail (Dotted SVG Curve + Flying Jet) */}
      <div className="absolute inset-0 pointer-events-none select-none overflow-hidden hidden lg:block">
        <svg
          className="w-full h-full opacity-40"
          viewBox="0 0 1440 900"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M 380 580 C 520 480, 680 340, 880 180"
            stroke="white"
            strokeWidth="2.5"
            strokeDasharray="6 8"
          />
          <g transform="translate(885, 175) rotate(-35)">
            <path
              d="M12 2L15 8L21 9L16.5 13.5L18 20L12 16.5L6 20L7.5 13.5L3 9L9 8L12 2Z"
              fill="white"
              opacity="0.9"
            />
          </g>
        </svg>
      </div>

      {/* ========================================================================= */}
      {/* LEFT HERO SECTION: VISIBLE ONLY ON DESKTOP (lg:flex), HIDDEN ON MOBILE   */}
      {/* Everything is calibrated so all text, cards, and script fit on screen     */}
      {/* ========================================================================= */}
      <div className="hidden lg:flex relative z-10 flex-col justify-between h-screen max-h-screen py-8 xl:py-10 px-8 xl:px-14 flex-1 max-w-3xl xl:max-w-4xl text-white">
        {/* Top: TripFlow Brand Logo */}
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center w-11 h-11 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 shadow-lg shadow-cyan-500/20 backdrop-blur-md">
            <Globe className="w-6 h-6 text-cyan-300" />
            <span className="absolute -top-1 -right-1">
              <Plane className="w-4 h-4 fill-white text-white rotate-45 drop-shadow" />
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-2xl xl:text-3xl font-black tracking-tight text-white flex items-center">
              Trip<span className="text-[#38bdf8]">Flow</span>
            </span>
            <span className="text-[11px] uppercase tracking-wider font-semibold text-cyan-200/90 -mt-0.5">
              — For Travel Agents —
            </span>
          </div>
        </div>

        {/* Center: Main Headline, Subhead & 4 Feature Cards */}
        <div className="my-auto py-2 xl:py-4 space-y-4 xl:space-y-5">
          <h1 className="text-4xl xl:text-[54px] 2xl:text-6xl font-black text-white tracking-tight leading-[1.08] drop-shadow-md">
            Manage Your <br />
            <span className="text-[#22c55e] inline-block font-black drop-shadow-[0_2px_14px_rgba(34,197,94,0.45)]">
              Travel Business
            </span>{" "}
            <br />
            Smarter
          </h1>

          <p className="text-sm xl:text-base text-slate-100/95 max-w-xl font-normal leading-relaxed drop-shadow">
            All-in-one platform for travel agents to manage bookings, customers and more — effortlessly.
          </p>

          {/* 4 Feature Cards (Pill Cards with Glowing Emerald Icons) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 xl:gap-3 pt-3 xl:pt-5 max-w-2xl">
            {[
              { icon: Plane, label: "Manage Bookings" },
              { icon: Users, label: "Track Customers" },
              { icon: Briefcase, label: "Create Packages" },
              { icon: TrendingUp, label: "Grow Your Business" },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={idx}
                  className="bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/15 rounded-2xl p-3 flex flex-col items-center justify-center text-center shadow-lg shadow-black/10 transition-all duration-200 group"
                >
                  <div className="w-9 h-9 xl:w-10 xl:h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-400 flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform shadow-sm">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-white font-bold text-xs xl:text-[13px] leading-tight">
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom: Script Handwritten Tagline ("Travel More. Sell More.") */}
        <div className="pt-2 xl:pt-4">
          <p className="font-script text-3xl xl:text-4xl text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)] tracking-wide">
            Travel More. Sell More.
          </p>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* RIGHT AUTH CARD: FLOATING WHITE CARD, TILTED JET BADGE, FORM, POWERED BY */}
      {/* ON MOBILE VIEW: THIS IS THE ONLY COMPONENT DISPLAYED (CLEAN & CENTERED)   */}
      {/* ========================================================================= */}
      <div className="relative z-10 w-full lg:w-auto flex items-center justify-center p-4 sm:p-6 lg:p-10 xl:p-14 min-h-screen lg:min-h-0">
        <div className="w-full max-w-[430px] xl:max-w-[450px] bg-white rounded-3xl sm:rounded-[32px] shadow-2xl shadow-slate-950/45 p-6 sm:p-8 xl:p-9 border border-white/90 backdrop-blur-sm relative overflow-hidden animate-in fade-in zoom-in-95 duration-300">
          {/* Subtle World Map Watermark on Right Edge */}
          <div className="absolute -right-12 -top-12 w-64 h-64 opacity-[0.035] pointer-events-none select-none">
            <Globe className="w-full h-full text-slate-900" />
          </div>

          {/* Mobile-Only Top Brand Header (Shown only on mobile since left hero is hidden) */}
          <div className="flex lg:hidden items-center justify-center gap-2 mb-4">
            <div className="relative flex items-center justify-center w-8 h-8 rounded-full bg-blue-50 border border-blue-200 text-blue-600">
              <Globe className="w-4 h-4 text-blue-600" />
            </div>
            <span className="text-xl font-black tracking-tight text-slate-900">
              Trip<span className="text-blue-600">Flow</span>
            </span>
          </div>

          {/* Circular Airplane Icon Badge */}
          <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-[#e8f1fd] border border-blue-100 flex items-center justify-center mx-auto mb-3 shadow-inner">
            <Plane className="w-6 h-6 sm:w-7 sm:h-7 text-[#1d68ed] fill-[#1d68ed]/20 -rotate-45" />
          </div>

          {/* Heading & Subtitle */}
          <h2 className="text-2xl sm:text-[26px] font-black text-slate-900 tracking-tight text-center">
            {isVerifyingOtp
              ? "Verify Email"
              : isLogin
              ? "Welcome Back"
              : "Create Account"}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 text-center mt-1 mb-5">
            {isVerifyingOtp
              ? `Enter the 6-digit verification code sent to ${email}`
              : isLogin
              ? "Please enter your details to sign in."
              : "Register your travel agency to get started."}
          </p>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {isVerifyingOtp ? (
              <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-300">
                <div className="space-y-1.5">
                  <Label htmlFor="otp" className="text-xs sm:text-sm font-semibold text-slate-700">
                    Verification Code
                  </Label>
                  <Input
                    id="otp"
                    type="text"
                    placeholder="000000"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    required
                    maxLength={6}
                    className="h-14 text-center text-2xl font-bold tracking-[0.5em] bg-slate-50 border-slate-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-blue-500/10 transition-all"
                  />
                </div>
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 sm:h-12 bg-[#1d68ed] hover:bg-[#1556ca] text-white font-semibold rounded-xl shadow-lg shadow-blue-500/25 transition-all cursor-pointer"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Verify & Continue"}
                </Button>
                <button
                  type="button"
                  onClick={() => setIsVerifyingOtp(false)}
                  className="w-full text-xs text-slate-500 hover:text-slate-700 transition-colors py-1 cursor-pointer"
                >
                  Back to Sign In
                </button>
              </div>
            ) : (
              <>
                {/* Email Address */}
                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-xs font-semibold text-slate-700">
                    Email Address
                  </Label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="name@tripflow.in"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      autoComplete="email"
                      className="pl-10 h-11 bg-slate-50/90 border-slate-200 rounded-xl text-sm focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all placeholder:text-slate-400"
                    />
                  </div>
                </div>

                {/* Password */}
                <div className="space-y-1.5">
                  <Label htmlFor="password" className="text-xs font-semibold text-slate-700">
                    Password
                  </Label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={6}
                      autoComplete={isLogin ? "current-password" : "new-password"}
                      className="pl-10 pr-10 h-11 bg-slate-50/90 border-slate-200 rounded-xl text-sm focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all placeholder:text-slate-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer"
                      tabIndex={-1}
                      title={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Optional Registration: Business Type */}
                {!isLogin && (
                  <div className="space-y-1.5 animate-in fade-in slide-in-from-top-2 duration-300">
                    <Label className="text-xs font-semibold text-slate-700">Business Type</Label>
                    <Select value={businessType} onValueChange={setBusinessType}>
                      <SelectTrigger className="h-11 bg-slate-50/90 border-slate-200 rounded-xl">
                        <SelectValue placeholder="What do you manage?" />
                      </SelectTrigger>
                      <SelectContent>
                        {BUSINESS_TYPES.map((bt) => {
                          const Icon = bt.icon;
                          return (
                            <SelectItem key={bt.value} value={bt.value}>
                              <span className="flex items-center gap-2.5">
                                <Icon className="w-4 h-4 text-blue-600" />
                                <span>{bt.label}</span>
                              </span>
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {/* Sign In Button */}
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 sm:h-12 bg-[#1d68ed] hover:bg-[#1556ca] text-white font-semibold rounded-xl shadow-lg shadow-blue-500/25 transition-all active:scale-[0.99] flex items-center justify-center gap-2 text-sm sm:text-base mt-2 cursor-pointer"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <LogIn className="w-4 h-4" />
                      <span>{isLogin ? "Sign In" : "Create Account"}</span>
                    </>
                  )}
                </Button>
              </>
            )}
          </form>

          {/* Divider: OR CONTINUE WITH */}
          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-[10px] uppercase">
              <span className="bg-white px-3 text-slate-400 font-bold tracking-widest">
                or continue with
              </span>
            </div>
          </div>

          {/* Support Team Help / Toggle Mode */}
          <div className="text-center space-y-1.5">
            <p className="text-xs text-slate-600 leading-relaxed">
              New here?{" "}
              <a
                href="mailto:support@ascendsystems.in?subject=TripFlow%20Agency%20Account%20Request"
                className="text-[#1d68ed] hover:underline font-semibold"
                title="Email support@ascendsystems.in"
              >
                Contact our support team
              </a>{" "}
              to create your travel agency account.
            </p>
            <div>
              <button
                type="button"
                onClick={() => {
                  setIsLogin(!isLogin);
                  setIsVerifyingOtp(false);
                }}
                className="text-xs text-slate-500 hover:text-slate-800 transition-colors font-medium cursor-pointer"
              >
                {isLogin ? "Need a self-service signup? Click here" : "Already have an account? Sign In"}
              </button>
            </div>
          </div>

          {/* Powered by Ascend Systems with Link to www.ascendsystems.in */}
          <div className="pt-4 mt-3 border-t border-slate-100 flex items-center justify-center gap-1.5 text-xs text-slate-500 select-none">
            <Zap className="w-3.5 h-3.5 text-blue-600 fill-blue-600 shrink-0" />
            <span>Powered by</span>
            <a
              href="https://www.ascendsystems.in"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-slate-800 hover:text-blue-600 transition-colors hover:underline"
              title="Visit www.ascendsystems.in"
            >
              Ascend Systems
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
