import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatStatus(status: string) {
  return status.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, char => char.toUpperCase());
}

export function severityTone(severity: string) {
  if (severity === "CRITICAL") return "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200";
  if (severity === "HIGH") return "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200";
  if (severity === "MEDIUM") return "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200";
  return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200";
}
