import { RacePicker } from "@/components/RacePicker";

export default function HomePage() {
  return (
    <main className="hero">
      <div className="hero-glow" aria-hidden />
      <div className="hero-circuit" aria-hidden />
      <div className="hero-content">
        <p className="brand">Sector</p>
        <p className="tagline">Compare qualifying sector times</p>
        <RacePicker />
      </div>
    </main>
  );
}
