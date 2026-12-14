import c1 from "@/assets/course-1.jpg.asset.json";
import c2 from "@/assets/course-2.jpg.asset.json";
import c3 from "@/assets/course-3.jpg.asset.json";
import c4 from "@/assets/course-4.jpg.asset.json";

const FALLBACKS = [c1.url, c2.url, c3.url, c4.url];

/** The course's own image_url from the sheet, or an illustrative picture when it is empty. */
export function courseImage(round: number, imageUrl: string): string {
  return imageUrl || (FALLBACKS[(round - 1) % FALLBACKS.length] ?? c1.url);
}
