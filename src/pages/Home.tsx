import { Clock, MapPin, Pill, Search, ShieldCheck, Stethoscope } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { TokenSlip } from "../components/TokenSlip";
import { buttonClass } from "../components/ui";
import { images } from "../lib/images";

const rise = (delay: number) => ({
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { delay, duration: 0.55, ease: "easeOut" as const },
});

/** Illustrates how a queue moves. Labelled as an example, not live data. */
function ExampleSlip() {
  const [ahead, setAhead] = useState(4);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || ahead === 1) return;
    const id = setTimeout(() => setAhead(ahead - 1), 1800);
    return () => clearTimeout(id);
  }, [ahead]);

  return (
    <TokenSlip
      number={14}
      title="Example token"
      subtitle="General Medicine, 10:00 AM"
      className="w-60"
      footer={
        <div className="flex justify-between">
          <span>
            <b className="block text-lg tabular-nums">{ahead}</b>
            <span className="text-muted">ahead of you</span>
          </span>
          <span className="text-right">
            <b className="block text-lg tabular-nums">~{ahead * 8} min</b>
            <span className="text-muted">estimated wait</span>
          </span>
        </div>
      }
    />
  );
}

export function Home() {
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  const search = (e: FormEvent) => {
    e.preventDefault();
    navigate(`/hospitals${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`);
  };

  return (
    <>
      <section className="overflow-hidden bg-pine-800 text-white">
        <div className="shell grid items-center gap-12 py-14 lg:grid-cols-[1.1fr_1fr] lg:py-20">
          <div>
            <motion.h1 {...rise(0)} className="text-4xl leading-[1.05] sm:text-5xl lg:text-6xl">
              Take your hospital token before you leave home
            </motion.h1>
            <motion.p {...rise(0.1)} className="mt-5 max-w-lg text-lg text-pine-100">
              Book a doctor, see roughly how long you'll wait, find which pharmacy has your medicine, or have a checkup at your door.
            </motion.p>
            <motion.form {...rise(0.2)} onSubmit={search} className="mt-8 flex max-w-lg flex-col gap-2 rounded-2xl bg-white p-2 sm:flex-row">
              <label className="flex flex-1 items-center gap-2.5 px-3 text-ink">
                <Search className="size-5 text-muted" aria-hidden />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Doctor, hospital or speciality" aria-label="Search doctors" className="w-full py-2.5 outline-none" />
              </label>
              <button className={buttonClass("accent")}>Find a doctor</button>
            </motion.form>
            <motion.p {...rise(0.3)} className="mt-5 flex items-center gap-2 text-sm text-pine-200">
              <ShieldCheck className="size-4.5 text-marigold" aria-hidden />
              Hospitals, pharmacies and care teams are checked by an admin before they appear.
            </motion.p>
          </div>

          <motion.div {...rise(0.15)} className="relative pb-16 sm:pb-8">
            <img src={images.hero} alt="A doctor talking with a patient in a clinic" className="h-72 w-full rounded-3xl object-cover sm:h-[27rem]" />
            <div className="absolute right-2 -bottom-2 origin-bottom-right scale-85 rotate-2 sm:right-4 sm:scale-100 text-ink drop-shadow-2xl sm:-bottom-4 lg:-left-10 lg:right-auto">
              <ExampleSlip />
            </div>
          </motion.div>
        </div>
      </section>

      <section className="shell py-16 sm:py-20">
        <h2 className="max-w-xl text-3xl sm:text-4xl">What you can do here</h2>
        <div className="mt-8 grid gap-5 lg:grid-cols-5">
          <ServiceTile to="/hospitals" image={images.tablet} icon={<Stethoscope />} title="Book a hospital token" action="Find a doctor" className="lg:col-span-3 lg:row-span-2" tall>
            Search by doctor, hospital or speciality, check which tokens are free, pay and keep the receipt. Cancel any time before your token is called.
          </ServiceTile>
          <ServiceTile to="/medicines" image={images.pharmacy} icon={<Pill />} title="Find a medicine" action="Search medicines" className="lg:col-span-2">
            See nearby pharmacies that report it, with phone number and opening hours.
          </ServiceTile>
          <ServiceTile to="/home-care" image={images.homeCare} icon={<MapPin />} title="Checkup at home" action="Request a visit" className="lg:col-span-2">
            Pick a verified care team, a date and a time, then follow the visit's status.
          </ServiceTile>
        </div>
      </section>

      <section className="bg-pine-50 py-16 sm:py-20">
        <div className="shell">
          <h2 className="text-3xl sm:text-4xl">Getting a token takes three steps</h2>
          <ol className="mt-8 grid gap-8 md:grid-cols-3">
            {[
              ["Choose a doctor", "Open a hospital, then pick the doctor, date and session that suit you."],
              ["Pay and get your number", "Your token is held for 10 minutes while you pay. The receipt appears straight away."],
              ["Arrive close to your turn", "Check the estimated wait and how many people are ahead of you before you set out."],
            ].map(([title, text], i) => (
              <li key={title} className="border-t-4 border-pine-800 pt-4">
                <span className="font-display text-5xl font-extrabold text-pine-600">{i + 1}</span>
                <h3 className="mt-2 text-xl">{title}</h3>
                <p className="mt-1.5 text-muted">{text}</p>
              </li>
            ))}
          </ol>
          <p className="mt-8 flex items-start gap-2 text-sm text-muted">
            <Clock className="mt-0.5 size-4.5 shrink-0" aria-hidden />
            Waiting times are estimates from a machine learning model. Emergencies and long consultations can change them.
          </p>
        </div>
      </section>
    </>
  );
}

function ServiceTile({
  to, image, icon, title, action, children, className, tall,
}: {
  to: string; image: string; icon: React.ReactNode; title: string; action: string; children: React.ReactNode; className: string; tall?: boolean;
}) {
  return (
    <Link to={to} className={`group flex flex-col overflow-hidden rounded-3xl border border-line transition hover:border-pine-500 ${tall ? "" : "sm:flex-row"} ${className}`}>
      <div className={`overflow-hidden ${tall ? "h-56 lg:h-auto lg:min-h-72 lg:flex-1" : "h-44 sm:h-auto sm:w-2/5"}`}>
        <img src={image} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
      </div>
      <div className={`p-6 ${tall ? "" : "flex-1"}`}>
        <h3 className="flex items-center gap-2.5 text-xl [&>svg]:size-5 [&>svg]:text-pine-600">{icon}{title}</h3>
        <p className="mt-2 text-sm text-muted">{children}</p>
        <span className="mt-3 inline-block text-sm font-bold text-pine-700 underline decoration-marigold decoration-2 underline-offset-4">{action}</span>
      </div>
    </Link>
  );
}
