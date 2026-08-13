import Link from "next/link";
import { AuthForm } from "@/components/AuthForm";

export default function LoginPage() {
  return (
    <main className="auth-page">
      <section className="auth-panel">
        <Link className="brand" href="/"><span className="brand-mark">M</span><span>mediflow</span></Link>
        <div className="auth-content">
          <span className="mini-label">WELCOME BACK</span>
          <h1>Continue your<br /><em>care journey.</em></h1>
          <p>Sign in securely to access your workspace.</p>
          <AuthForm mode="login" />
        </div>
      </section>
      <aside className="auth-aside"><div><span>“</span><p>Better care begins when everyone has the right information at the right moment.</p><small>MEDIFLOW CARE PRINCIPLE</small></div></aside>
    </main>
  );
}
