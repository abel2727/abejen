import Image from "next/image"

const sectionImages = [
  {
    src: "/images/grade8-students.webp",
    alt: "Smiling Grade 8 students in Abejen Academy uniforms studying in class",
    width: 640,
    height: 480,
    className: "absolute top-0 left-0 md:left-[30px] w-[180px] md:w-[220px] rounded-2xl shadow-lg"
  },
  {
    src: "/images/grade8-computer-class.webp",
    alt: "Grade 8 student smiling and pointing at a lesson on a computer in class",
    width: 518,
    height: 507,
    className: "absolute top-2/6 right-0 md:right-[30px] w-[160px] md:w-[200px] rounded-2xl shadow-lg"
  },
  {
    src: "/images/grade8-laptop-study.webp",
    alt: "Grade 8 student taking notes while studying a lesson on a laptop",
    width: 518,
    height: 507,
    className: "absolute bottom-0 left-0 md:left-[30px] w-[160px] md:w-[200px] rounded-2xl shadow-lg"
  }
]


export default function SectionFeature() {

  return (
    <section
      aria-labelledby="features-heading"
      className="relative bg-gradient-to-br from-amber-50 via-orange-50 to-white text-slate-900 dark:from-slate-950 dark:via-slate-900 dark:to-slate-900 dark:text-slate-100 py-20 px-8"
    >
            <div className="mx-auto mb-10 max-w-2xl space-y-3 text-center">
              <p className="text-sm font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">
                Why Abejen?
              </p>
              <h2 id="features-heading" className="text-2xl font-bold text-slate-900 dark:text-white md:text-4xl">
                Learn Anything, Anytime, Anywhere
              </h2>
              <p className="text-base text-slate-700 dark:text-slate-300 md:text-lg">
                Everything a Grade 8 student needs to prepare for the regional exam, in one place.
              </p>
            </div>
            <div className="flex flex-col lg:flex-row gap8 md:gap-48 lg:gap-12">
            <div className="relative h-[480px] w-full order-2 lg:order-1 mt-4">
               {sectionImages.map((image, index) => (
                <Image
                  key={index}
                  src={image.src}
                  alt={image.alt}
                  width={image.width}
                  height={image.height}
                  className={image.className}
                  priority

                  />
              ))}
              </div>
              <div className="right space-y-6 md:space-y-8 order-1 lg:order-2">
                <LearningDirections
                  number={1}
                  title="Go at your own pace"
                  description="Every Grade 8 subject is broken into short lessons that follow your textbook units. Learn at your own speed — after school, on weekends, anytime."
                />
                <LearningDirections
                  number={2}
                  title="Learn From Great Teachers"
                  description="Experienced teachers explain Mathematics, Science, English, Amharic, Social Studies and more in a simple way. Join their live classes, ask questions in the chat, and get help from Abejen AI any time you are stuck."
                />
                <LearningDirections
                  number={3}
                  title="Videos, Practice Exams and AI Help."
                  description="Watch video lessons, read notes, and practise with chapter quizzes and full exam simulations that feel like the real Grade 8 regional exam. Stuck on homework? Take a photo and ask Abejen AI."
                  last
                />
              </div>
            </div>
    </section>
  )
}


  
function LearningDirections({
  number,
  title,
  description,
  last = false,
}: {
  number: number;
  title: string;
  description: string;
  last?: boolean;
}) {
  return (
    <div className="card flex gap-3 md:gap-4 md:w-[60ch]">
      <div className="text-xl md:text-2xl font-semibold flex flex-col gap-2 items-center flex-shrink-0">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#FB4A19] to-[#F7840C] text-white font-semibold shadow-sm">{number}</span>
        {!last && <span className="h-[80px] md:h-[110px] w-0.5  bg-orange-500/30 dark:bg-orange-400/30 rounded-full" />}
      </div>
      <div className="flex-1">
        <p className="text-lg md:text-xl font-semibold mb-2 text-slate-900 dark:text-white">{title}</p>
        <p className="text-sm md:text-base leading-relaxed text-slate-700 dark:text-slate-300">{description}</p>
      </div>
    </div>
  );
}

