import { useEffect, useState } from "react";
import { Activity, ArrowLeft, LoaderCircle } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";

function AuthLayout({ title, description, children }) {
  return (
    <main className="flex min-h-screen flex-col bg-[#0b1220] text-white">
      <header className="border-b border-white/10">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
          <Link to="/" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400 text-slate-950">
              <Activity size={22} />
            </span>
            <span>
              <span className="block font-extrabold">MatchPredict AI</span>
              <span className="block text-[10px] font-semibold tracking-[0.18em] text-emerald-400">
                FOOTBALL ANALYTICS
              </span>
            </span>
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm text-slate-300 transition hover:text-white"
          >
            <ArrowLeft size={16} />
            Home
          </Link>
        </nav>
      </header>

      <section className="flex flex-1 items-center justify-center px-5 py-12">
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111b2c] p-6 shadow-2xl sm:p-8">
          <div className="mb-7">
            <h1 className="text-2xl font-extrabold">{title}</h1>
            <p className="mt-2 text-sm leading-6 text-slate-400">{description}</p>
          </div>
          {children}
        </div>
      </section>
      <footer className="px-5 py-5 text-center text-xs text-slate-500">
        © 2026 MatchPredict AI
      </footer>
    </main>
  );
}

function FormAlert({ children, success = false }) {
  if (!children) return null;
  return (
    <div
      role={success ? "status" : "alert"}
      className={`mb-5 rounded-xl border p-3 text-sm ${
        success
          ? "border-emerald-800 bg-emerald-950/50 text-emerald-300"
          : "border-red-900 bg-red-950/50 text-red-300"
      }`}
    >
      {children}
    </div>
  );
}

function FormField({ label, type = "text", ...props }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-slate-200">{label}</span>
      <input
        type={type}
        className="w-full rounded-xl border border-slate-700 bg-[#0b1220] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20"
        {...props}
      />
    </label>
  );
}

function SubmitButton({ loading, children }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-wait disabled:opacity-60"
    >
      {loading && <LoaderCircle size={17} className="animate-spin" />}
      {loading ? "Please wait..." : children}
    </button>
  );
}

function getErrorMessage(error) {
  return (
    error.response?.data?.message ||
    "Something went wrong. Please try again."
  );
}

export function LoginPage() {
  const { login, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState(location.state?.email || "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const destination = "/dashboard";

  useEffect(() => {
    if (user) navigate(destination, { replace: true });
  }, [user, navigate, destination]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login({ email, password });
      navigate(destination, { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      description="Log in to MatchPredict AI to access match analysis and team insights."
    >
      {location.state?.successMessage && (
        <FormAlert success>{location.state.successMessage}</FormAlert>
      )}
      {location.state?.message && (
        <FormAlert>{location.state.message}</FormAlert>
      )}
      <FormAlert>{error}</FormAlert>
      <form className="space-y-5" onSubmit={handleSubmit}>
        <FormField
          label="Email address"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <FormField
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <SubmitButton loading={submitting}>Log in</SubmitButton>
      </form>
      <p className="mt-6 text-center text-sm text-slate-400">
        New to MatchPredict AI?{" "}
        <Link
          to="/register"
          className="font-semibold text-emerald-400 hover:text-emerald-300"
        >
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (event) =>
    setValues((current) => ({ ...current, [field]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (values.password !== values.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await register(values);
      navigate("/login", {
        replace: true,
        state: {
          email: result.email,
          successMessage: "Account created successfully. You can now log in.",
        },
      });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      description="Sign up to unlock detailed match predictions and football analysis."
    >
      <FormAlert>{error}</FormAlert>
      <form className="space-y-4" onSubmit={handleSubmit}>
        <FormField
          label="Full name"
          autoComplete="name"
          required
          maxLength={120}
          value={values.fullName}
          onChange={update("fullName")}
        />
        <FormField
          label="Email address"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
          value={values.email}
          onChange={update("email")}
        />
        <FormField
          label="Password"
          type="password"
          autoComplete="new-password"
          required
          minLength={10}
          maxLength={128}
          value={values.password}
          onChange={update("password")}
        />
        <FormField
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          required
          minLength={10}
          maxLength={128}
          value={values.confirmPassword}
          onChange={update("confirmPassword")}
        />
        <p className="-mt-1 text-xs text-slate-500">
          Use a password between 10 and 128 characters.
        </p>
        <SubmitButton loading={submitting}>Create account</SubmitButton>
      </form>
      <p className="mt-6 text-center text-sm text-slate-400">
        Already registered?{" "}
        <Link
          to="/login"
          className="font-semibold text-emerald-400 hover:text-emerald-300"
        >
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}
