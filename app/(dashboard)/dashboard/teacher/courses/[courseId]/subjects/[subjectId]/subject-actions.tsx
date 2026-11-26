'use client';

import { Button } from '@/components/ui/button';
import axios from 'axios';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import toast from 'react-hot-toast';

interface SubjectActionsProps {
  disabled: boolean;
  courseId: string;
  subjectId: string;
  isPublished: boolean;
}

export default function SubjectActions({
  disabled,
  courseId,
  subjectId,
  isPublished,
}: SubjectActionsProps) {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const onClickPublish = async () => {
    try {
      setIsLoading(true);

      if (isPublished) {
        await axios.patch(
          `/api/courses/${courseId}/subjects/${subjectId}/unpublish`,
        );
        toast.success('Subject unpublished');
      } else {
        await axios.patch(
          `/api/courses/${courseId}/subjects/${subjectId}/publish`,
        );
        toast.success('Subject published');
      }

      router.refresh();
    } catch {
      toast.error('Something went wrong');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-x-2">
      <Button
        onClick={onClickPublish}
        disabled={disabled || isLoading}
        variant="outline"
        size="sm"
      >
        {isPublished ? 'Unpublish subject' : 'Publish subject'}
      </Button>
    </div>
  );
}


