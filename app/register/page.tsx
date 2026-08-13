import Link from "next/link";
import { AuthForm } from "@/components/AuthForm";

export default function RegisterPage() {
  return (
    <main className="auth-page">
      <section className="auth-panel">
        <Link className="brand" href="/"><span className="brand-mark">M</span><span>mediflow</span></Link>
        <div className="auth-content">
          <span className="mini-label">JOIN MEDIFLOW</span>
          <h1>Care starts with<br /><em>connection.</em></h1>
          <p>Create your secure hospital account.</p>
          <AuthForm mode="register" />
        </div>
      </section>
      <aside className="auth-aside register-art"><div><span>24/7</span><p>A connected view of care, from first appointment to recovery.</p><small>PRIVATE · SECURE · AVAILABLE</small></div></aside>
    </main>
  );
}
