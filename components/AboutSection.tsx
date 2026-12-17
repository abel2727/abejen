import Image from "next/image";
import { Eye, Target } from "lucide-react";

const team = ["Abel Solomon", "Emeliya Abraham", "Ikram Seifedin", "Hilwa Bahru"];

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function AboutSection() {
  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="scroll-mt-20 bg-white px-4 py-12 text-slate-900 md:px-10 md:py-20"
    >
      <div className="mx-auto max-w-7xl space-y-12 md:space-y-16">
        {/* Story */}
        <div id="our-story" className="grid items-center gap-8 scroll-mt-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-14">
          <div className="mx-auto w-full max-w-sm lg:max-w-none dark:rounded-2xl dark:bg-white dark:p-4">
            <Image
              src="/images/abejen-logo-full.png"
              alt="Abejen Academy — Learn, Excel, Succeed"
              width={900}
              height={665}
              className="h-auto w-full object-contain"
            />
          </div>

          <div className="space-y-5">
            <p className="text-sm font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">About us</p>
            <h2 id="about-heading" className="text-3xl font-bold leading-tight text-blue-900 dark:text-blue-300 md:text-4xl lg:text-5xl">
              About Abejen
            </h2>
            <p className="max-w-[65ch] text-base leading-relaxed text-slate-700 md:text-lg">
              Abejen is an innovative online learning platform designed specifically to empower Grade 8 students across
              Ethiopia. Combining the power of personalized AI tutoring with interactive live classes, our platform
              bridges educational gaps by providing accessible, engaging, and curriculum-aligned learning support
              anytime, anywhere. Built as a senior project by dedicated students from the School of Computer Science and
              Technology—Abel Solomon, Emeliya Abraham, Ikram Seifedin, and Hilwa Bahru—Abejen reflects our commitment
              to harnessing modern technology to transform education, inspire confidence, and help young learners excel
              in their national exams and beyond.
            </p>

            {/* Team */}
            <div id="our-team" className="scroll-mt-20 space-y-3 pt-2">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500">Our team</h3>
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {team.map((name) => (
                  <li key={name} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <span
                      aria-hidden="true"
                      className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-700 text-sm font-bold text-white"
                    >
                      {initials(name)}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-semibold text-slate-900">{name}</span>
                      <span className="block text-xs text-slate-500">School of Computer Science and Technology</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Mission & vision */}
        <div id="mission-vision" className="grid scroll-mt-20 gap-6 md:grid-cols-2">
          <article className="space-y-4 rounded-2xl bg-blue-900 p-6 text-white md:p-8">
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-full bg-amber-400 text-blue-950">
                <Target className="size-5" aria-hidden="true" />
              </span>
              <h3 className="text-2xl font-bold">Our Mission</h3>
            </div>
            <p className="leading-relaxed text-blue-50 md:text-lg">
              To empower Grade 8 students across Ethiopia with accessible, engaging, and curriculum-aligned education by
              seamlessly blending personalized AI tutoring with interactive live classes—helping every learner build
              confidence, master core subjects, and excel in their national exams.
            </p>
          </article>

          <article className="space-y-4 rounded-2xl border-2 border-amber-400 bg-amber-50 p-6 text-slate-900 dark:bg-amber-950/40 dark:text-slate-100 md:p-8">
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-full bg-blue-900 text-amber-300">
                <Eye className="size-5" aria-hidden="true" />
              </span>
              <h3 className="text-2xl font-bold text-blue-900 dark:text-amber-300">Our Vision</h3>
            </div>
            <p className="leading-relaxed text-slate-700 dark:text-slate-200 md:text-lg">
              To become Ethiopia&apos;s leading digital learning platform, transforming education through technology so
              that every student, regardless of location or background, has the support and tools they need to reach
              their full academic potential.
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}
