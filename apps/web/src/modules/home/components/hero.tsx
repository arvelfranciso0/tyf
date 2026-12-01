import { MISSION, VISION } from "../content";

/** Home page hero with the mission and vision. */
export function Hero() {
  return (
    <section className="bg-ink text-white">
      <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-20">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-gold">
          A youth movement for Jesus Christ · Toledo City
        </p>
        <h1 className="text-4xl sm:text-6xl">A generation that follows Christ and impacts the city.</h1>
        <dl className="grid gap-6 text-stone-300 sm:grid-cols-2">
          <div>
            <dt className="font-semibold text-white">Mission</dt>
            <dd>{MISSION}</dd>
          </div>
          <div>
            <dt className="font-semibold text-white">Vision</dt>
            <dd>{VISION}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
