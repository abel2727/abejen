'use client';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Chapter, CatboxData } from '@prisma/client';
import { Pencil, PlusCircle, VideoIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import toast from 'react-hot-toast';

interface ChapterVideoFormProps {
  initialData: Chapter & { catboxData?: CatboxData };
  courseId: string;
  chapterId: string;
}
type formSchemaType = { videoUrl: string };

export default function ChapterVideoForm({
  initialData,
  courseId,
  chapterId,
}: ChapterVideoFormProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [catboxUrlInput, setCatboxUrlInput] = useState('');
  const router = useRouter();
  const onSubmit = async (values: formSchemaType) => {
    try {
      await axios.patch(
        `/api/courses/${courseId}/chapters/${chapterId}`,
        values,
      );
      toast.success('Chapter video updated successfully');
      setIsEditing(!isEditing);
      router.refresh();
    } catch {
      toast.error('Something went wrong');
    }
  };

  return (
    <div className="mt-6">
      <div className="font-medium text-base flex items-center justify-between">
        Chapter Video
        <Button variant="ghost" onClick={() => setIsEditing((prev) => !prev)}>
          {isEditing && <>Cancel</>}
          {!isEditing && !initialData.videoUrl && (
            <>
              <PlusCircle className="h-4 w-4 mr-2" />
              Add a video
            </>
          )}
          {!isEditing && initialData.videoUrl && (
            <>
              <Pencil className="h-4 w-4 mr-2" />
              Edit video
            </>
          )}
        </Button>
      </div>
      {!isEditing &&
        (!initialData.videoUrl ? (
          <div className="flex items-center justify-center h-60 bg-slate-200 rounded-md">
            <VideoIcon className="h-10 w-10 text-slate-500" />
          </div>
        ) : (
          <div className="relative aspect-video mt-2">
            <video
              src={initialData.catboxData?.fileUrl || ''}
              controls
              className="rounded-md w-full h-full"
            />
          </div>
        ))}
      {isEditing && (
        <div>
          <div className="flex gap-2">
            <Input
              placeholder="https://files.catbox.moe/xxxxx.mp4"
              value={catboxUrlInput}
              onChange={(e) => setCatboxUrlInput(e.target.value)}
            />
            <Button
              type="button"
              onClick={() => {
                const url = catboxUrlInput.trim();
                if (!url) {
                  toast.error('Paste a Catbox file URL first');
                  return;
                }
                onSubmit({ videoUrl: url });
              }}
            >
              Save
            </Button>
          </div>
          <div className="text-sm text-muted-foreground mt-4">
            Upload your video at catbox.moe first, then paste the resulting file URL here.
          </div>
        </div>
      )}
    </div>
  );
}
