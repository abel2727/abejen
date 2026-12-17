import Image from "next/image"

const sectionImages = [
  {
    src: "/images/home/abejen-grade8-1.webp",
    alt: "Abejen Academy Grade 8 students studying in class, with the Abejen Academy Grade 8 banner",
    className: "col-span-2",
  },
  {
    src: "/images/home/abejen-grade8-2.webp",
    alt: "Abejen Academy students smiling in class and studying together in the library",
    className: "",
  },
  {
    src: "/images/home/abejen-grade8-3.webp",
    alt: "Grade 8: Learn, Excel, Succeed. A student writing beside Mathematics, Science, Social Studies and English books",
    className: "",
  },
]


export default function SectionFeature() {

  return (
    <section
      aria-labelledby="features-heading"
      className="relative bg-gradient-to-br from-amber-50 via-orange-50 to-white text-slate-900 py-20 px-8"
    >
  <p className="text-center font-semibold text-xl md:text-2xl mb-10">
              Learn Anything, Anytime, Anywhere
            </p>
            <div className="flex flex-col lg:flex-row gap8 md:gap-48 lg:gap-12">
            <div className="grid w-full grid-cols-2 gap-3 md:gap-4 order-2 lg:order-1 mt-4 lg:max-w-2xl self-center">
              {sectionImages.map((image) => (
                <Image
                  key={image.src}
                  src={image.src}
                  alt={image.alt}
                  width={1400}
                  height={933}
                  sizes="(min-width: 1024px) 40vw, 100vw"
                  className={`${image.className} h-auto w-full rounded-2xl object-cover shadow-lg`}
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
        {!last && <span className="h-[80px] md:h-[110px] w-0.5  bg-orange-500/20 rounded-full" />}
      </div>
      <div className="flex-1">
        <p className="text-lg md:text-xl font-semibold mb-2">{title}</p>
        <p className="text-sm md:text-base leading-relaxed ">{description}</p>
      </div>
    </div>
  );
}

