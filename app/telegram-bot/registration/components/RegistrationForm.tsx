'use client';
import React, { startTransition, useEffect, useState } from 'react';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { schools } from '@/lib/constants';
import { profileFormSchema } from '@/schemas/validationSchemas';
import toast from 'react-hot-toast';
import { Course } from '@prisma/client';
import { TelegramFileUpload } from '@/components/file-upload';
import { Button } from '@/components/ui/button';
import { handleTelegramRegistration } from './actions';
import { validatePromoCode, type PromoValidationResult } from './promo-actions';
import { accounts } from '@/lib/constants';
import Image from 'next/image';
import { cn } from '@/lib/utils';

const referrerOptions = [
  { value: 'Google', label: 'Google' },
  { value: 'Telegram', label: 'Telegram' },
  { value: 'Instagram', label: 'Instagram' },
  { value: 'Tiktok', label: 'TikTok' },
  { value: 'Youtube', label: 'YouTube' },
  { value: 'Friend', label: 'Friend' },
  { value: 'Other', label: 'Other' },
];

const formSchema = profileFormSchema.extend({
  courseId: z.string().min(1, { message: 'Course is required' }),
  imageUrl: z.url({ message: 'Image URL is required' }),
  promoCode: z.string().optional(),
});
type formType = z.infer<typeof formSchema>;

type PropType = {
  courses: Course[];
  courseId?: string;
  firstName?: string;
  promoCode?: string;
};

export default function RegistrationForm({
  courses,
  courseId,
  firstName,
  promoCode,
}: PropType) {
  const isPromoPrefilled = Boolean(promoCode);
  const [promoState, setPromoState] = useState<PromoValidationResult | null>(
    null
  );
  const [isValidatingPromo, setIsValidatingPromo] = useState(false);

  const form = useForm<formType>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      courseId: courseId || '',
      firstName: firstName || '',
      lastName: '',
      phoneNumber: '',
      email: '',
      university: '',
      stream: 'Natural science',
      referrer: 'Telegram',
      imageUrl: '',
      promoCode: promoCode || '',
    },
  });

  const selectedCourseId = form.watch('courseId');

  const runPromoValidation = async (code: string, forCourseId: string) => {
    if (!code.trim()) {
      setPromoState(null);
      return;
    }
    setIsValidatingPromo(true);
    try {
      const result = await validatePromoCode(code, forCourseId || undefined);
      setPromoState(result);
    } finally {
      setIsValidatingPromo(false);
    }
  };

  useEffect(() => {
    const code = form.getValues('promoCode');
    if (code) {
      runPromoValidation(code, selectedCourseId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCourseId]);

  const isCourseLocked =
    isPromoPrefilled && promoState?.valid === true && !!promoState.promo.courseId;
  const isPromoInputLocked = isPromoPrefilled && promoState?.valid !== false;

  const selectedCourse = courses.find((c) => c.id === selectedCourseId);
  const discount =
    promoState?.valid &&
    (!promoState.promo.courseId || promoState.promo.courseId === selectedCourseId)
      ? promoState.promo
      : null;

  return (
    <div className="max-w-2xl m-auto my-10 px-6 transition-all">
      <Form {...form}>
        <form
          className="space-y-4"
          onSubmit={form.handleSubmit(
            async (data) => {
              try {
                const res = await handleTelegramRegistration(data);

                startTransition(() => {
                  if (res?.status === 200) {
                    toast.success(
                      'Payment successful. We are processing your payments'
                    );
                  } else {
                    toast.error('Failed to register. Please try again.');
                  }
                });
              } catch (error) {
                console.error(error);
                startTransition(() => {
                  toast.error('Something went wrong. Please try again.');
                });
              }
            },
            (errors) => {
              console.log(errors);
            }
          )}
        >
          <div className="flex space-between gap-4">
            <FormField
              control={form.control}
              name="firstName"
              render={({ field }) => (
                <FormItem className="flex-1">
                  <FormLabel className="font-medium">First Name *</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="First Name"
                      variant="custom"
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="lastName"
              render={({ field }) => (
                <FormItem className="flex-1">
                  <FormLabel className="font-medium">Last Name *</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="Last Name"
                      variant="custom"
                    />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>

          <div className="flex gap-4 justify-between">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem className="flex-1">
                  <FormLabel className="font-medium">Email *</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="Email" variant="custom" />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="phoneNumber"
              render={({ field }) => (
                <FormItem className="flex-1">
                  <FormLabel className="font-medium">Phone Number</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="Phone Number"
                      variant="custom"
                    />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>

          {/* course  */}
          <FormField
            control={form.control}
            name="courseId"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="">Course</FormLabel>
                <Select
                  name={field.name}
                  value={field.value}
                  disabled={isCourseLocked}
                  onValueChange={(value) => field.onChange(value)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a course" />
                  </SelectTrigger>
                  <SelectContent>
                    {courses.map((course) => (
                      <SelectItem key={course.id} value={course.id}>
                        {course.title}{' '}
                        {course.price ? `(ETB ${course.price})` : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormItem>
            )}
          />

          {/* promo code */}
          <FormField
            control={form.control}
            name="promoCode"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="">Promo Code</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder="Promo code (optional)"
                    variant="custom"
                    disabled={isPromoInputLocked}
                    onBlur={(e) => {
                      field.onBlur();
                      if (!isPromoPrefilled) {
                        runPromoValidation(e.target.value, selectedCourseId);
                      }
                    }}
                  />
                </FormControl>
                {isValidatingPromo && (
                  <p className="text-sm text-gray-500">Checking code...</p>
                )}
                {!isValidatingPromo && promoState?.valid === false && (
                  <p className="text-sm text-red-600">
                    {promoState.reason === 'course_mismatch'
                      ? 'This code is only valid for the course it was issued for.'
                      : 'This promo code is no longer valid.'}
                  </p>
                )}
                {!isValidatingPromo && discount && (
                  <p className="text-sm text-green-600">
                    {discount.discountValue === 0
                      ? `${discount.ownerName} Promo Applied`
                      : <>
                          Promo applied:{' '}
                          {discount.discountType === 'PERCENTAGE'
                            ? `${discount.discountValue}% off`
                            : `ETB ${discount.discountValue} off`}{' '}
                          (via {discount.ownerName})
                        </>}
                  </p>
                )}
              </FormItem>
            )}
          />
          {/* University */}
          <FormField
            control={form.control}
            name="university"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="">
                  Where are you currently enrolled in?
                </FormLabel>
                <FormControl>
                  <Command {...field}>
                    <CommandInput placeholder="Type your school name" value={field.value} onValueChange={(v) => form.setValue('university', v, { shouldValidate: true })} />
                    <CommandList>
                      <CommandEmpty>{field.value ? `✓ ${field.value}` : "Type your school name above."}</CommandEmpty>
                      <CommandGroup heading="Schools">
                        {schools.map((university) => (
                          <CommandItem
                            key={university}
                            value={university}
                            onSelect={() => {
                              form.setValue('university', university);
                              form.reset({
                                ...form.getValues(),
                                university: university,
                              });
                            }}
                          >
                            {university}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </FormControl>
              </FormItem>
            )}
          />

          <div className="flex gap-4 items-end">
            <FormField
              control={form.control}
              name="stream"
              render={({ field }) => (
                <FormItem className="flex-1 hidden">
                  <FormLabel>Stream</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select a stream" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Natural science">
                        Natural science
                      </SelectItem>
                      <SelectItem value="Social science">
                        Social science
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />
            {/* Referrer */}
            <FormField
              control={form.control}
              name="referrer"
              render={({ field }) => (
                <FormItem className="flex-1">
                  <FormLabel className="">How did you hear about us?</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="How did you hear about us?" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {referrerOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />
          </div>
          <div
            className={cn('mt-6', selectedCourse ? '' : 'hidden')}
          >
            <FormField
              control={form.control}
              name="imageUrl"
              render={({ field }) => (
                <FormItem className="mt-6">
                  <FormLabel className="text-xl">
                    Payment Info{' '}
                    {selectedCourse?.price ? (
                      discount && discount.discountValue > 0 ? (
                        <>
                          <span className="line-through text-gray-400 mr-2">
                            ETB {selectedCourse.price}
                          </span>
                          <span className="text-green-600">
                            ETB {discount.finalPrice}
                          </span>
                        </>
                      ) : (
                        `(ETB ${selectedCourse.price})`
                      )
                    ) : (
                      ''
                    )}
                  </FormLabel>
                  <FormDescription>
                    Complete payment to the account below and upload the payment
                    receipt.
                  </FormDescription>
                  <div className="space-y-4 flex md:justify-between justify-center md:flex-row flex-col">
                    {accounts.map((account) => (
                      <CardItem key={account.name} {...account} />
                    ))}
                  </div>
                  <FormControl>
                    <TelegramFileUpload
                      endpoint="purchaseImageTelegram"
                      onChange={(url) => {
                        if (url) {
                          form.setValue('imageUrl', url);
                        }
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <div className="mt-4">
            <Button
              className="bg-sky-600 hover:bg-sky-700 mb-10"
              type="submit"
              disabled={form.formState.isSubmitting}
            >
              {form.formState.isSubmitting ? 'Submitting...' : 'Submit'}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}

interface CardItemProps {
  name: string;
  image: string;
  accountHolder: string;
  accountNumber: string;
}
function CardItem({
  name,
  image,
  accountHolder,
  accountNumber,
}: CardItemProps) {
  return (
    <div className="my-2">
      <div className="flex items-center gap-x-2">
        <Image
          src={image}
          className="w-8 h-8"
          alt={name}
          width={2000}
          height={1958}
        />
        <h1 className="text-xl font-bold text-gray-800">{name}</h1>
      </div>
      <p className="text-gray-600 font-semibold text-sm ml-4 space-x-2 flex flex-col">
        <span>Account Holder: {accountHolder}</span>
        <span className="text-sky-600 text-sm">
          Account Number: {accountNumber}
        </span>
      </p>
    </div>
  );
}
