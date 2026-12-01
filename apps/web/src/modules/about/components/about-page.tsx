import { MISSION, VISION } from "@/modules/home";

/** About page content: who TYF is, mission and vision. */
export function AboutPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-16">
      <h1 className="text-4xl">A youth movement for Jesus Christ in Toledo City</h1>
      <p className="mt-6">{MISSION}</p>
      <p className="mt-4">{VISION}</p>
    </main>
  );
}
