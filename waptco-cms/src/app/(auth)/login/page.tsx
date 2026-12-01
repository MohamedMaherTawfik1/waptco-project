"use client";

import { Suspense, useState, useEffect, useRef } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { publicPath } from "@/utils/publicPath";
import { useAuth } from "@/providers/AuthProvider";
import ProtoIcon from "@/components/common/ProtoIcon";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, isAuthenticated, loading: authLoading } = useAuth();
  const redirectedRef = useRef(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (redirectedRef.current || authLoading) return;
    if (isAuthenticated) {
      redirectedRef.current = true;
      const next = searchParams.get("next") || "/dashboard";
      router.replace(next);
    }
  }, [isAuthenticated, authLoading, router, searchParams]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      await login(email.trim(), password);
      redirectedRef.current = true;
      const next = searchParams.get("next") || "/dashboard";
      router.replace(next);
    } catch (err: any) {
      setError(err.message || "Invalid email or password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6 login-layout">
      <div className="login-card max-w-4xl rounded-2xl shadow-subtle">
        {/* Left Dark Navy Branding Panel */}
        <div className="branding-panel art d-none d-md-flex">
          <div>
            <div className="d-flex align-items-center gap-3 mb-5">
              <div className="branding-logo-box">
                <Image
                  src={publicPath("/images/logo.png")}
                  alt="WAPTCO Logo"
                  width={40}
                  height={40}
                  className="object-fit-contain"
                  priority
                />
              </div>
              <span style={{ fontSize: "24px", fontWeight: "800", letterSpacing: "1px", color: "#ffffff" }}>
                WAPTCO
              </span>
            </div>

            <h2 style={{ fontSize: "24px", fontWeight: "700", color: "#ffffff", lineHeight: "1.3", marginBottom: "16px" }}>
              Engineering Water &amp; Process Purity
            </h2>
            <p style={{ fontSize: "14px", color: "#C9D3E8", lineHeight: "1.6", margin: 0 }}>
              WAPTCO administration console for content delivery, industrial enquiries, and operational management.
            </p>
          </div>

          <small style={{ color: "#7183AA", fontSize: "12px", marginTop: "40px" }}>
            Water &amp; Process Technologies Co. &bull; All rights reserved &bull; v1.0.0
          </small>
        </div>

        {/* Right Login Form Column */}
        <div className="form-panel frm p-6">
          <form onSubmit={handleSubmit} style={{ width: "100%", maxWidth: "380px" }}>
            {/* Mobile Branding (visible on small screens) */}
            <div className="d-md-none text-center mb-4">
              <div className="d-inline-flex align-items-center gap-2 mb-2">
                <Image
                  src={publicPath("/images/logo.png")}
                  alt="WAPTCO Logo"
                  width={40}
                  height={40}
                  className="object-fit-contain"
                  priority
                />
                <span style={{ fontSize: "22px", fontWeight: "800", letterSpacing: "0.5px", color: "#0A193F" }}>
                  WAPTCO
                </span>
              </div>
            </div>

            <h1 style={{ fontSize: "24px", fontWeight: "700", color: "#0F1A33", marginBottom: "8px" }}>
              Sign In
            </h1>
            <p style={{ fontSize: "13.5px", color: "#5B6680", marginBottom: "24px" }}>
              Enter your credentials to access the WAPTCO Control Panel.
            </p>

            {error && (
              <div
                role="alert"
                className="badge err w-100 d-flex align-items-center gap-2"
                style={{
                  whiteSpace: "normal",
                  padding: "12px 14px",
                  borderRadius: "8px",
                  marginBottom: "20px",
                  fontSize: "13px",
                  lineHeight: "1.4",
                }}
              >
                <ProtoIcon name="alert" size={16} />
                <span>{error}</span>
              </div>
            )}

            <div className="fld" style={{ marginBottom: "20px" }}>
              <label className="lbl" htmlFor="email-address">
                Email Address
              </label>
              <input
                id="email-address"
                type="email"
                className="inp"
                required
                autoFocus
                placeholder="waptco@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                style={{ height: "42px" }}
              />
            </div>

            <div className="fld" style={{ marginBottom: "24px" }}>
              <label className="lbl" htmlFor="password-field">
                Password
              </label>
              <div className="pw relative position-relative pw-wrapper">
                <input
                  id="password-field"
                  type={showPassword ? "text" : "password"}
                  className="inp pe-5"
                  required
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  style={{ height: "42px", paddingRight: "44px" }}
                />
                <button
                  type="button"
                  className="ib absolute right-3 top-1/2 -translate-y-1/2 position-absolute pw-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  title={showPassword ? "Hide password" : "Show password"}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  tabIndex={-1}
                >
                  <ProtoIcon name={showPassword ? "eyeoff" : "eye"} size={16} />
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn pri w-100 justify-content-center"
              disabled={loading}
              style={{ height: "44px", fontWeight: "600", fontSize: "14px" }}
            >
              {loading ? (
                <span>Signing in...</span>
              ) : (
                <>
                  <ProtoIcon name="out" size={16} />
                  <span>Sign in to Control Panel</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
          <div className="spinner-border" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
