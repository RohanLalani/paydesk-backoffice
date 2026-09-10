"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LoginForm } from "@/src/components/auth/LoginForm";
import { getAccount, getToken } from "@/src/lib/authStorage";

export default function LoginPage() {
  const router = useRouter();
  const [hasCheckedAuth, setHasCheckedAuth] = useState(false);

  useEffect(() => {
    if (getToken() && getAccount()) {
      router.replace("/store-select");
      return;
    }

    queueMicrotask(() => {
      setHasCheckedAuth(true);
    });
  }, [router]);

  if (!hasCheckedAuth) {
    return null;
  }

  return <LoginForm />;
}
