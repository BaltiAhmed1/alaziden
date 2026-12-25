import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(price: number | string | null | undefined): string {
  const num = typeof price === "string" ? parseFloat(price) : Number(price ?? 0);
  if (Number.isNaN(num)) return "0.00 DT";
  return `${num.toFixed(2)} DT`;
}

export function getDiscountPercent(price: number, originalPrice?: number | null): number | null {
  if (!originalPrice || originalPrice <= price || originalPrice <= 0) return null;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}
