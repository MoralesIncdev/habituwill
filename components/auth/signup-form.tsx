"use client";
import AuthForm from "./auth-form";
export default function SignupForm() {
  return <AuthForm mode="signup" next="/dashboard" />;
}
