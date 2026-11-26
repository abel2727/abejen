'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Combobox } from '@/components/ui/combobox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { createPromoCode, updatePromoCode } from '../_actions';
import { GLOBAL_COURSE_VALUE } from './constants';

const formSchema = z.object({
  ownerId: z.string().min(1, 'Owner is required'),
  courseId: z.string().min(1, 'Course is required'),
  discountType: z.enum(['PERCENTAGE', 'FIXED']),
  discountValue: z.number().min(0, 'Must be zero or greater'),
  code: z.string().optional(),
});
type FormValues = z.infer<typeof formSchema>;

type Option = { label: string; value: string };

type PromoCodeDialogProps = {
  owners: Option[];
  courses: Option[];
  mode: 'create' | 'edit';
  promoCodeId?: string;
  defaultValues?: Partial<FormValues>;
  triggerLabel: string;
};

export function PromoCodeDialog({
  owners,
  courses,
  mode,
  promoCodeId,
  defaultValues,
  triggerLabel,
}: PromoCodeDialogProps) {
  const [open, setOpen] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      ownerId: defaultValues?.ownerId || '',
      courseId: defaultValues?.courseId || GLOBAL_COURSE_VALUE,
      discountType: defaultValues?.discountType || 'PERCENTAGE',
      discountValue: defaultValues?.discountValue ?? 0,
      code: defaultValues?.code || '',
    },
  });

  async function onSubmit(values: FormValues) {
    const courseId =
      values.courseId === GLOBAL_COURSE_VALUE ? null : values.courseId;
    const res =
      mode === 'create'
        ? await createPromoCode({
            ownerId: values.ownerId,
            courseId,
            discountType: values.discountType,
            discountValue: values.discountValue,
          })
        : await updatePromoCode(promoCodeId!, {
            code: values.code,
            courseId,
            discountType: values.discountType,
            discountValue: values.discountValue,
          });

    if (res.status === 200) {
      toast.success(res.message);
      setOpen(false);
      form.reset();
    } else {
      toast.error(res.message);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {mode === 'create' ? (
          <Button>{triggerLabel}</Button>
        ) : (
          <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
            {triggerLabel}
          </DropdownMenuItem>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {mode === 'create' ? 'Create Promo Code' : 'Edit Promo Code'}
          </DialogTitle>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit(onSubmit, (errors) => {
            const firstError = Object.values(errors)[0]?.message;
            toast.error(firstError || 'Please check the form for errors');
          })}
          className="space-y-4"
        >
          {mode === 'create' ? (
            <div>
              <label className="text-sm font-medium">Owner</label>
              <Combobox
                options={owners}
                value={form.watch('ownerId')}
                onChange={(value) => form.setValue('ownerId', value)}
              />
            </div>
          ) : (
            <div>
              <label className="text-sm font-medium">Code</label>
              <Input
                value={form.watch('code') ?? ''}
                onChange={(e) => form.setValue('code', e.target.value)}
                placeholder="promo code"
                variant="custom"
              />
            </div>
          )}

          <div>
            <label className="text-sm font-medium">Course</label>
            <Combobox
              options={courses}
              value={form.watch('courseId')}
              onChange={(value) => form.setValue('courseId', value)}
            />
          </div>

          <div className="flex gap-4">
            <div className="flex-1">
              <label className="text-sm font-medium">Discount Type</label>
              <Select
                value={form.watch('discountType')}
                onValueChange={(value) =>
                  form.setValue(
                    'discountType',
                    value as FormValues['discountType'],
                  )
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PERCENTAGE">Percentage (%)</SelectItem>
                  <SelectItem value="FIXED">Fixed amount (ETB)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex-1">
              <label className="text-sm font-medium">Discount Value</label>
              <Input
                type="number"
                step="0.01"
                value={
                  form.watch('discountValue') === 0
                    ? ''
                    : form.watch('discountValue')
                }
                onChange={(e) => {
                  const val = e.target.value;
                  form.setValue('discountValue', val === '' ? 0 : Number(val));
                }}
                variant="custom"
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {mode === 'create' ? 'Create' : 'Save changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
