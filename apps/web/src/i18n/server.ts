import { cookies } from "next/headers";
import type { Locale } from "@follnexa/core";

export const LANG_COOKIE = "follnexa_lang";
export const THEME_COOKIE = "follnexa_theme";

export async function getLocale(): Promise<Locale> {
  const jar = await cookies();
  return jar.get(LANG_COOKIE)?.value === "en" ? "en" : "fa";
}

export async function getTheme(): Promise<"light" | "dark"> {
  const jar = await cookies();
  return jar.get(THEME_COOKIE)?.value === "light" ? "light" : "dark";
}
