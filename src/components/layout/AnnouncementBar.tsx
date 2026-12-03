import { CLOSING_NOTICE } from "@/constants/site";

/** Thin strip above the header on every page. */
export function AnnouncementBar() {
  return <p className="bg-inverse px-4 py-2 text-center text-sm text-white">{CLOSING_NOTICE}</p>;
}
