"use client";

import { applyThemeToDocument, getStoredTheme, type PayDeskTheme } from "@/src/lib/theme";
import Image from "next/image";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";

const SPLASH_DURATION_MS = 3500;
const LOGO_SRC = "/paydesk-logo-transparent.png";

export function PayDeskSplash() {
  const router = useRouter();
  const [theme, setTheme] = useState<PayDeskTheme>("light");
  const [isLogoAvailable, setIsLogoAvailable] = useState(true);

  useEffect(() => {
    queueMicrotask(() => {
      const storedTheme = getStoredTheme();
      applyThemeToDocument(storedTheme);
      setTheme(storedTheme);
    });
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      router.replace("/login");
    }, SPLASH_DURATION_MS);

    return () => window.clearTimeout(timeoutId);
  }, [router]);

  return (
    <motion.main
      data-paydesk-theme={theme}
      className="relative grid min-h-dvh w-full place-items-center overflow-hidden px-6 bg-background text-foreground"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.55, ease: "easeOut" }}
    >


      <motion.section
        className="relative z-10 flex -translate-y-3 flex-col items-center justify-center sm:-translate-y-4"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        aria-label="PayDesk is loading"
      >
        {isLogoAvailable ? (
          <Image
            src={LOGO_SRC}
            alt=""
            width={180}
            height={180}
            priority
            className="h-auto w-[clamp(5.5rem,17vw,8.25rem)]"
            onError={() => setIsLogoAvailable(false)}
          />
        ) : (
          <div
            className="text-[clamp(3.25rem,10vw,5.2rem)] font-black leading-none tracking-normal"
            aria-hidden="true"
          >
            PD
          </div>
        )}

        <motion.h1
          className="mt-8 text-[clamp(2.05rem,8vw,3rem)] font-semibold leading-none tracking-normal"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.62, delay: 0.22, ease: "easeOut" }}
        >
          PayDesk
        </motion.h1>
      </motion.section>

      <div
        className="absolute bottom-[max(4.4rem,calc(env(safe-area-inset-bottom)+3.5rem))] left-1/2 z-10 h-px w-[min(34vw,148px)] -translate-x-1/2 overflow-hidden rounded-full bg-line"
      >
        <motion.div
          className="h-full w-full rounded-full bg-action"
          initial={{ x: "-100%" }}
          animate={{ x: "100%" }}
          transition={{ duration: SPLASH_DURATION_MS / 1000, ease: [0.4, 0, 0.2, 1] }}
        />
      </div>
    </motion.main>
  );
}
