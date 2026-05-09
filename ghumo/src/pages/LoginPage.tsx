import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { login, saveToken } from "@/lib/api";
import { useApp } from "@/context/AppContext";

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { actions } = useApp();
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("admin123");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await login(username.trim(), password);
      saveToken(res.access_token);
      // Set basic user info in context so the UI reflects the logged-in user
      actions.setUser({
        name: username.trim(),
        email: `${username.trim()}@example.com`,
        type: "Traveler",
      });
      navigate("/", { replace: true });
    } catch (err: any) {
      setError(err?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-xl border border-white/10 bg-card/60 backdrop-blur p-6 shadow-xl">
        <h1 className="text-2xl font-semibold mb-1">Welcome back</h1>
        <p className="text-sm text-muted-foreground mb-6">Sign in to continue</p>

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
              placeholder="admin"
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
              placeholder="••••••••"
              autoComplete="current-password"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-primary text-primary-foreground py-2 font-medium hover:opacity-90 disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <div className="mt-4 text-xs text-muted-foreground">
          Demo credentials: admin / admin123
        </div>

        {/* Social sign in / sign up */}
        <div className="mt-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="h-px flex-1 bg-white/10" />
            <span className="text-xs text-muted-foreground">or continue with</span>
            <div className="h-px flex-1 bg-white/10" />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <a
              href={`${import.meta.env.VITE_API_URL || ''}/auth/google`}
              className="w-full rounded-md border border-white/10 bg-white/5 hover:bg-white/10 py-2 text-sm text-center flex items-center justify-center gap-2"
            >
              <i className="fab fa-google"></i>
              Google
            </a>
            <a
              href={`${import.meta.env.VITE_API_URL || ''}/auth/linkedin`}
              className="w-full rounded-md border border-white/10 bg-white/5 hover:bg-white/10 py-2 text-sm text-center flex items-center justify-center gap-2"
            >
              <i className="fab fa-linkedin"></i>
              LinkedIn
            </a>
            <a
              href={`${import.meta.env.VITE_API_URL || ''}/auth/github`}
              className="w-full rounded-md border border-white/10 bg-white/5 hover:bg-white/10 py-2 text-sm text-center flex items-center justify-center gap-2"
            >
              <i className="fab fa-github"></i>
              GitHub
            </a>
          </div>
          <div className="text-[11px] text-muted-foreground mt-2">These buttons expect backend OAuth routes. If not configured yet, I can wire them up.</div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
