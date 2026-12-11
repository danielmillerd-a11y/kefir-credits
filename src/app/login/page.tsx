import { LoginForm } from "./LoginForm";

export default function LoginPage() {
  return (
    <div className="space-y-6">
      <div className="card text-center">
        <p className="text-5xl" aria-hidden>🍎🫙</p>
        <h1 className="h1 mt-2">Hello, friend</h1>
        <p className="muted mt-1">
          Sign in to see your credits and what&apos;s ready in the crock.
        </p>
      </div>
      <LoginForm />
      <p className="text-center text-base muted">
        Forgot your PIN? Ask Jared or one of the admins to reset it.
      </p>
    </div>
  );
}
