"use client";

import type { SupabaseClient } from "@supabase/supabase-js";

// The Supabase library (~77 KB gz) loads only when first needed, so it never
// delays the first paint of /app, and guests on a setup without Supabase never load it.
let clientPromise: Promise<SupabaseClient | null> | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function getSupabaseBrowserClient(): Promise<SupabaseClient | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return Promise.resolve(null);

  if (!clientPromise) {
    clientPromise = import("@supabase/ssr")
      .then(({ createBrowserClient }) => createBrowserClient(url, anonKey))
      .catch(() => {
        // Chunk failed to load (offline): allow a later retry, stay local-only now
        clientPromise = null;
        return null;
      });
  }
  return clientPromise;
}
