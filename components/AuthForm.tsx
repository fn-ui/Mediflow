"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type AuthFormProps = {
  mode: "login" | "register";
};

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [role, setRole] = useState("patient");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const isRegister = mode === "register";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setNotice("");

    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    const response = await fetch(`/api/auth/${mode}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    const result = await response.json();

    if (!response.ok) {
      setError(result.message || "Something went wrong.");
      setLoading(false);

      return;
    }

    if (result.pending) {
      setNotice("Your doctor account was submitted for administrator approval. You can sign in after it is approved.");
      setLoading(false);

      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form className="auth-form" onSubmit={submit}>
      {isRegister && (
        <>
          <label>
            I am joining as
            <span className="role-picker">
              <button className={role === "patient" ? "active" : ""} type="button" onClick={() => setRole("patient")}>Patient</button>
              <button className={role === "doctor" ? "active" : ""} type="button" onClick={() => setRole("doctor")}>Doctor</button>
            </span>
            <input name="role" type="hidden" value={role} />
          </label>
          <label>
            Full name
            <input name="name" autoComplete="name" required minLength={2} placeholder="Your full name" />
          </label>
        </>
      )}
      <label>
        Email address
        <input name="email" type="email" autoComplete="email" required placeholder="name@example.com" />
      </label>
      {isRegister && role === "doctor" && (
        <>
          <label>
            Specialty
            <input name="specialty" required placeholder="e.g. Cardiology" />
          </label>
          <label>
            Medical license number
            <input name="licenseNumber" required placeholder="Professional registration number" />
          </label>
        </>
      )}
      <label>
        Password
        <input name="password" type="password" autoComplete={isRegister ? "new-password" : "current-password"} required minLength={isRegister ? 12 : 1} placeholder="••••••••••••" />
      </label>
      {isRegister && <small className="password-hint">Use 12+ characters with uppercase, lowercase, and a number.</small>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="form-success" role="status">{notice}</p>}
      <button className="button button-primary auth-submit" disabled={loading} type="submit">
        {loading ? "Please wait…" : isRegister ? "Create account" : "Sign in"}
      </button>
      <p className="auth-switch">
        {isRegister ? "Already have an account?" : "New to Mediflow?"}{" "}
        <Link href={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Create an account"}</Link>
      </p>
    </form>
  );
}
