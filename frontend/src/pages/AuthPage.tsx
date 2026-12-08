import React, { useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Sparkles } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { Field, FormMessage, SubmitButton } from "../components/auth/AuthShell";
import { Logo } from "../components/ui/Logo";
import { loginUser, registerUser } from "../services/api";
import { useAuth } from "../store/useAuth";

const MOBILE_PATTERN = /^(\+91)?[6-9][0-9]{9}$/;

type AuthMode = "login" | "register";

export default function AuthPage({ mode }: { mode: AuthMode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, setSession } = useAuth();
  const from = (location.state as { from?: string } | null)?.from || "/home";
  const reduceMotion = useReducedMotion();
  const panelRef = useRef<HTMLElement>(null);

  const [mobileNumber, setMobileNumber] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  const [fullName, setFullName] = useState("");
  const [registrationMobileNumber, setRegistrationMobileNumber] = useState("");
  const [registrationPassword, setRegistrationPassword] = useState("");
  const [registerError, setRegisterError] = useState<string | null>(null);
  const [registerLoading, setRegisterLoading] = useState(false);

  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true });
  }, [mode]);

  if (user) return <Navigate to={from} replace />;

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    if (!MOBILE_PATTERN.test(mobileNumber.trim())) {
      setLoginError("Enter a valid 10-digit Indian mobile number.");
      return;
    }

    setLoginLoading(true);
    try {
      const result = await loginUser(mobileNumber, password);
      setSession(result.token, {
        id: result.id,
        fullName: result.fullName,
        mobileNumber: result.mobileNumber,
        role: result.role,
      });
      navigate(from, { replace: true });
    } catch (err: any) {
      setLoginError(err.message || "Unable to connect to the server.");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegisterError(null);

    if (!fullName.trim()) {
      setRegisterError("Please enter your full name.");
      return;
    }
    if (!MOBILE_PATTERN.test(registrationMobileNumber.trim())) {
      setRegisterError("Enter a valid 10-digit Indian mobile number.");
      return;
    }
    if (registrationPassword.length < 8 || registrationPassword.length > 72) {
      setRegisterError("Password must be between 8 and 72 characters.");
      return;
    }

    setRegisterLoading(true);
    try {
      await registerUser(
        fullName,
        registrationMobileNumber,
        registrationPassword,
      );
    } catch (err: any) {
      setRegisterError(err.message || "Unable to connect to the server.");
      setRegisterLoading(false);
      return;
    }

    try {
      const result = await loginUser(
        registrationMobileNumber,
        registrationPassword,
      );
      setSession(result.token, {
        id: result.id,
        fullName: result.fullName,
        mobileNumber: result.mobileNumber,
        role: result.role,
      });
      navigate(from, { replace: true });
    } catch {
      navigate("/login", { replace: true, state: { from } });
    } finally {
      setRegisterLoading(false);
    }
  };

  const panelAnimation = reduceMotion
    ? {}
    : { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 } };

  const isLogin = mode === "login";

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background text-brandText">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <img
          src={isLogin ? "/images/auth-signin-theatre.png" : "/images/auth-signup-theatre.png"}
          alt=""
          className="auth-background-image h-full w-full object-cover object-[34%_center] sm:object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#071326]/10 via-[#071326]/20 to-[#071326]/60" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#071326]/45 via-transparent to-[#071326]/25" />
      </div>

      <div className="auth-bulb-rail" aria-hidden="true">
        <span className="auth-bulb-wire" />
        {Array.from({ length: 22 }, (_, index) => (
          <span
            key={index}
            className="auth-bulb"
            style={{ animationDelay: `${(index % 7) * 0.19}s` }}
          />
        ))}
      </div>

      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -right-32 top-1/4 h-96 w-96 rounded-full bg-[#ffb24a]/10 blur-[100px]"
        animate={reduceMotion ? undefined : { x: [0, -24, 0], opacity: [0.35, 0.65, 0.35] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
      />

      <header className="relative z-10 mx-auto flex h-[76px] w-full max-w-7xl items-center justify-between px-5 sm:px-8">
        <Logo />
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-lg px-2 py-2 text-xs font-bold text-[#f3d898] transition duration-200 hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f7d98a]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to welcome
        </Link>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 items-center justify-center px-5 pb-10 pt-4 sm:px-8 md:justify-end md:px-10">
        <motion.section
          {...panelAnimation}
          transition={{ duration: reduceMotion ? 0 : 0.55, ease: "easeOut" }}
          ref={panelRef}
          id={isLogin ? "sign-in-panel" : "sign-up-panel"}
          tabIndex={-1}
          aria-labelledby={isLogin ? "sign-in-title" : "sign-up-title"}
          className="auth-card-reflection relative w-full max-w-[470px] rounded-[28px] border border-[#D6A34A]/40 bg-[#101F35]/80 p-6 outline-none backdrop-blur-xl transition duration-300 hover:border-[#F2B45C]/70 sm:p-8"
        >
          <div className="relative z-10">
            {isLogin ? (
              <>
              <div className="mb-6">
                <p className="mb-2 inline-flex items-center gap-2 text-[10px] font-extrabold tracking-[0.2em] text-[#f7d98a]">
                  <Sparkles className="h-3.5 w-3.5" /> WELCOME BACK
                </p>
                <h1
                  id="sign-in-title"
                  className="font-serif text-3xl font-bold leading-tight text-[#ffe2a1] sm:text-[2.1rem]"
                >
                  Your next show awaits
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-[#d7c9bd]">
                  Sign in to pick up where the good times begin.
                </p>
              </div>
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <Field
                  id="mobileNumber"
                  label="Mobile Number"
                  type="tel"
                  inputMode="tel"
                  maxLength={13}
                  autoComplete="tel"
                  placeholder="Enter your mobile number"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  required
                />
                <Field
                  id="password"
                  label="Password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <div className="-mt-1 text-right">
                  <Link
                    to="/forgot-password"
                    className="text-[11px] font-semibold text-[#d7c9a5] transition hover:text-[#f7d98a]"
                  >
                    Forgot password?
                  </Link>
                </div>
                {loginError && <FormMessage type="error">{loginError}</FormMessage>}
                <SubmitButton loading={loginLoading}>
                  {loginLoading ? "Logging in..." : "Sign in"}
                </SubmitButton>
              </form>
              <p className="mt-6 border-t border-[#f4c86d]/15 pt-5 text-center text-xs text-[#cbbcb0]">
                New to Show & Space?{" "}
                <Link
                  to="/register"
                  state={{ from }}
                  className="font-semibold text-[#f7d98a] transition hover:text-white"
                >
                  Create an account
                </Link>
              </p>
              </>
            ) : (
              <>
              <div className="mb-6">
                <p className="mb-2 inline-flex items-center gap-2 text-[10px] font-extrabold tracking-[0.2em] text-[#f7d98a]">
                  <Sparkles className="h-3.5 w-3.5" /> JOIN TENDY & TRENDY
                </p>
                <h1
                  id="sign-up-title"
                  className="font-serif text-3xl font-bold leading-tight text-[#ffe2a1] sm:text-[2.1rem]"
                >
                  Make it a night to remember
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-[#d7c9bd]">
                  Create an account and bring every great outing together.
                </p>
              </div>
              <form onSubmit={handleRegisterSubmit} className="space-y-4">
                <Field
                  id="fullName"
                  label="Full Name"
                  type="text"
                  maxLength={100}
                  autoComplete="name"
                  placeholder="Enter your full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
                <Field
                  id="registerMobileNumber"
                  label="Mobile Number"
                  type="tel"
                  inputMode="tel"
                  maxLength={13}
                  autoComplete="tel"
                  placeholder="Enter your 10-digit mobile number"
                  value={registrationMobileNumber}
                  onChange={(e) => setRegistrationMobileNumber(e.target.value)}
                  required
                />
                <Field
                  id="registerPassword"
                  label="Password"
                  type="password"
                  minLength={8}
                  maxLength={72}
                  autoComplete="new-password"
                  placeholder="Create a password (8-72 characters)"
                  value={registrationPassword}
                  onChange={(e) => setRegistrationPassword(e.target.value)}
                  required
                />
                {registerError && <FormMessage type="error">{registerError}</FormMessage>}
                <SubmitButton loading={registerLoading}>
                  {registerLoading ? "Creating account..." : "Create account"}
                </SubmitButton>
              </form>
              <p className="mt-6 border-t border-[#f4c86d]/15 pt-5 text-center text-xs text-[#cbbcb0]">
                Already have an account?{" "}
                <Link
                  to="/login"
                  state={{ from }}
                  className="font-semibold text-[#f7d98a] transition hover:text-white"
                >
                  Sign in
                </Link>
              </p>
              </>
            )}
          </div>
        </motion.section>
      </main>
    </div>
  );
}
