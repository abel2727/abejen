'use client';

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { zodResolver } from '@hookform/resolvers/zod';
import axios from 'axios';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Chapter, Subject } from '@prisma/client';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import ChaptersList from '../../../[courseId]/chapters-list';
import { cn } from '@/lib/utils';

const formSchema = z.object({
  title: z.string().min(1),
});

interface SubjectsChaptersFormProps {
  subject: Subject & { chapters: Chapter[] };
  courseId: string;
  subjectId: string;
}

export default function SubjectsChaptersForm({
  subject,
  courseId,
  subjectId,
}: SubjectsChaptersFormProps) {
  const router = useRouter();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { title: '' },
  });

  const { isSubmitting, isValid } = form.formState;

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      // NOTE: API implementation will be added later.
      await axios.post(
        `/api/courses/${courseId}/subjects/${subjectId}/chapters`,
        values,
      );
      toast.success('Chapter created successfully');
      router.refresh();
    } catch {
      toast.error('Something went wrong');
    }
  };

  const onReorder = async (_updateData: { id: string; position: number }[]) => {
    // NOTE: Reordering via API will be wired up later.
    toast('Chapter reordering will be enabled after API update.');
  };

  const onEdit = (id: string) => {
    router.push(
      `/dashboard/teacher/courses/${courseId}/subjects/${subjectId}/chapters/${id}`,
    );
  };

  return (
    <div className="mt-6">
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-8 mt-8"
        >
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Subject chapters</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="Introduction to the subject" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" disabled={!isValid || isSubmitting}>
            Create chapter
          </Button>
        </form>
      </Form>
      <div
        className={cn(
          'text-sm mt-2',
          !subject.chapters.length && 'text-slate-500 italic',
        )}
      >
        {!subject.chapters.length && 'No chapters'}
        <ChaptersList
          onEdit={onEdit}
          onReorder={onReorder}
          items={subject.chapters}
        />
      </div>
    </div>
  );
}


