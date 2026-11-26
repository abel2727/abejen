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
import { Course, Subject } from '@prisma/client';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import SubjectsList from './subjects-list';
import { cn } from '@/lib/utils';

const formSchema = z.object({
  name: z.string().min(1),
});

interface SubjectsFormProps {
  initialData: Course & { subjects: Subject[] };
  courseId: string;
}

export default function SubjectsForm({
  initialData,
  courseId,
}: SubjectsFormProps) {
  const router = useRouter();
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: '' },
  });

  const { isSubmitting, isValid } = form.formState;

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      await axios.post(`/api/courses/${courseId}/subjects`, values);
      toast.success('Subject created successfully');
      router.refresh();
    } catch {
      toast.error('Something went wrong');
    }
  };

  const onEdit = (id: string) => {
    router.push(`/dashboard/teacher/courses/${courseId}/subjects/${id}`);
  };

  const onReorder = async (updateData: { id: string; position: number }[]) => {
    try {
      await axios.put(`/api/courses/${courseId}/subjects/reorder`, {
        list: updateData,
      });
      toast.success('Subjects reordered successfully');
      router.refresh();
    } catch {
      toast.error('Something went wrong');
    }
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
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Course subjects</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="Algebra, Chemistry, etc." />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" disabled={!isValid || isSubmitting}>
            Create subject
          </Button>
        </form>
      </Form>
      <div
        className={cn(
          'text-sm mt-2',
          !initialData.subjects.length && 'text-slate-500 italic',
        )}
      >
        {!initialData.subjects.length && 'No subjects'}
        <SubjectsList
          items={initialData.subjects}
          onEdit={onEdit}
          onReorder={onReorder}
        />
      </div>
    </div>
  );
}


