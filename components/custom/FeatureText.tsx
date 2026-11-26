import { ContainerTextFlip } from "@/components/ui/container-text-flip";

export default function FeatureText() {
  return (
                      <div className="text-gray-600 text-base md:text-lg leading-relaxed">
                Grade 8 is a big year, with new topics in every subject and
                the regional exam at the end. We make learning 
                    {<TextFlip words={["better", "great", "fun", "easy"]} />}                
                
                 for you, with clear lessons, lots of practice and help whenever
                you need it. We walk with you from the first unit of the year
                all the way to your Grade 8 exam. That&apos;s the plan we have with you.
              </div>
      
  )
}



 
 function TextFlip({words}: {words: string[]}) {
  return (
    <ContainerTextFlip
    className="text-base p-1 mx-2"
      words={words}
    />
  );
}