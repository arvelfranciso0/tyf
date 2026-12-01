import type { Metadata } from "next";
import { AboutPage } from "@/modules/about";

export const metadata: Metadata = {
  title: "About us",
  description: "Our mission and vision for the young people of Toledo City.",
};

export default function Page() {
  return <AboutPage />;
}
