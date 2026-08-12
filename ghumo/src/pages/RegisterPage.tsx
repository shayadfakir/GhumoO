import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { register as registerApi, saveToken } from "@/lib/api";
import { useApp } from "@/context/AppContext";

const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { actions } = useApp();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const u = username.trim();
    if (u.length < 3) return setError("Username must be at least 3 characters.");
    if (password.length < 6) return setError("Password must be at least 6 characters.");
    if (password !== confirm) return setError("Passwords do not match.");

    setLoading(true);
    try {
      const res = await registerApi(u, password);
      saveToken(res.access_token);
      actions.setUser({
        name: u,
        email: `${u}@example.com`,
        type: "Traveler",
      });
      await actions.fetchTrips();
      await actions.fetchPreferences();
      navigate("/", { replace: true });
    } catch (err: any) {
      setError(err?.message || "Account creation failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-xl border border-white/10 bg-card/60 backdrop-blur p-6 shadow-xl">
        <h1 className="text-2xl font-semibold mb-1">Create your account</h1>
        <p className="text-sm text-muted-foreground mb-6">Simple, clean planning starts here.</p>

        {error && (
          <div className="mb-4 rounded-md border border-red-500/30 bg-red-500/10 text-red-200 px-3 py-2 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm mb-1">Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-md border border-white/10 bg-background/60 px-3 py-2 outline-none focus:ring-2 focus:ring-primary"
              placeholder="e.g., rahul"
              autoComplete="username"
            />
          </div>

          <div>
            <label className="block text-sm mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-md border border-white/10 bg-background/60 px-3 py-2 outline-none focus:ring-2 focus:ring-primary"
              placeholder="Create a password"
              autoComplete="new-password"
            />
          </div>

          <div>
            <label className="block text-sm mb-1">Confirm password</label>
            <input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="w-full rounded-md border border-white/10 bg-background/60 px-3 py-2 outline-none focus:ring-2 focus:ring-primary"
              placeholder="Repeat password"
              autoComplete="new-password"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-primary text-primary-foreground py-2 font-medium hover:opacity-90 disabled:opacity-60"
          >
            {loading ? "Creating..." : "Create account"}
          </button>
        </form>

        <div className="mt-6 text-sm text-muted-foreground flex items-center justify-between">
          <span>Already have an account?</span>
          <Link to="/login" className="text-primary hover:underline">
            Sign in
          </Link>
        </div>

        <div className="mt-3 text-[11px] text-muted-foreground">
          Note: this demo backend stores users in-memory (server restart clears them).
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;

