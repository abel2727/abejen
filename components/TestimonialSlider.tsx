'use client'
import { Card, CardContent } from '@/components/ui/card';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel';
import Image from 'next/image';

// Testimonials — add REAL reviews from Abejen Grade 8 students (with their
// permission). The section stays hidden on the homepage until this list has items.
// Example:
// {
//   quote: "Abejen helped me understand algebra before my Grade 8 exam.",
//   name: "Student name",
//   title: "Grade 8 student, Addis Ababa",
//   image: "/images/testimonials/student-1.jpg",
// },
const testimonials: { quote: string; name: string; title: string; image: string }[] = [];

export default function TestimonialSlider() {
  if (testimonials.length === 0) return null;
  return (
    <div className="bg-gradient-to-br from-blue-50 to-purple-50 dark:from-slate-950 dark:to-slate-900 py-16 px-4 md:px-10">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-800 mb-4">
            What Our Students Say About Us
          </h2>
        </div>

        {/* Carousel */}
        <Carousel
          opts={{
            align: "start",
            loop: true,
            
          }}
          className="w-full max-w-6xl mx-auto"
        >
          <CarouselContent className="-ml-2 md:-ml-4">
            {testimonials.map((testimonial, index) => (
              <CarouselItem 
                key={index} 
                className="pl-2 md:pl-4 basis-full md:basis-1/2 lg:basis-1/3"
              >
                <Card className="h-full">
                  <CardContent className="p-6">
                    {/* Quote Icon */}
                    <div className="mb-4">
                      <svg 
                        className="w-8 h-8 text-blue-500" 
                        fill="currentColor" 
                        viewBox="0 0 24 24"
                      >
                        <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.983zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h4v10h-10z"/>
                      </svg>
                    </div>

                    {/* Quote Text */}
                    <p className="text-gray-700 text-sm md:text-base leading-relaxed mb-6">
                      &ldquo;{testimonial.quote}&rdquo;
                    </p>

                    {/* Author Info */}
                    <div className="flex items-center mt-auto">
                      <div className="relative w-12 h-12 mr-3">
                        <Image
                          src={testimonial.image}
                          alt={testimonial.name}
                          fill
                          className="rounded-full object-cover"
                        />
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-800 text-sm md:text-base">
                          {testimonial.name}
                        </h4>
                        <p className="text-gray-600 text-xs md:text-sm">
                          {testimonial.title}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious className="hidden lg:block lg:-left-8 bg-white shadow-lg hover:shadow-xl" />
          <CarouselNext className="hidden lg:block lg:-right-8 bg-white shadow-lg hover:shadow-xl" />
        </Carousel>
      </div>
    </div>
  );
}