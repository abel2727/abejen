'use client';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { File, Loader2, PlusCircle, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import toast from 'react-hot-toast';
import Link from 'next/link';

interface ChapterLinkItem {
  id: string;
  name: string | null;
  url: string;
}

interface ChapterLinksFormProps {
  initialData: ChapterLinkItem[];
  courseId: string;
  chapterId: string;
  kind: 'notes' | 'resources';
  title: string;
  emptyLabel: string;
}

export default function ChapterLinksForm({
  initialData,
  courseId,
  chapterId,
  kind,
  title,
  emptyLabel,
}: ChapterLinksFormProps) {
  const [urlInput, setUrlInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const router = useRouter();

  const endpoint = `/api/courses/${courseId}/chapters/${chapterId}/${kind}`;

  const onSubmit = async () => {
    const url = urlInput.trim();
    if (!url) {
      toast.error('Paste a Catbox file URL first');
      return;
    }
    try {
      setIsSubmitting(true);
      await axios.post(endpoint, [
        { url, name: nameInput.trim() || url.split('/').pop() },
      ]);
      toast.success(`${title} added`);
      setUrlInput('');
      setNameInput('');
      router.refresh();
    } catch {
      toast.error('Something went wrong');
    } finally {
      setIsSubmitting(false);
    }
  };

  const onDelete = async (id: string) => {
    try {
      setDeleteId(id);
      await axios.delete(`${endpoint}/${id}`);
      toast.success(`${title} deleted`);
      router.refresh();
    } catch {
      toast.error('Something went wrong');
    } finally {
      setDeleteId(null);
    }
  };

  return (
    <div className="mt-6">
      <div className="font-medium text-base flex items-center justify-between">
        {title}
      </div>

      {initialData.length === 0 && (
        <p className="text-sm mt-2 text-slate-500 italic">{emptyLabel}</p>
      )}

      {initialData.length > 0 && (
        <div className="space-y-2 mt-2">
          {initialData.map((item) => (
            <div
              key={item.id}
              className="flex items-center p-3 w-full bg-sky-100 border-sky-200 border text-sky-700 rounded-sm"
            >
              <File className="h-4 w-4 mr-2 flex-shrink-0" />
              <Link
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs line-clamp-1 hover:underline"
              >
                {item.name || item.url}
              </Link>

              {deleteId === item.id ? (
                <div className="ml-auto">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
              ) : (
                <button
                  className="ml-auto hover:opacity-75 transition"
                  onClick={() => onDelete(item.id)}
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-2 mt-4">
        <Input
          placeholder="https://files.catbox.moe/xxxxx.pdf"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
        />
        <Input
          placeholder="Display name (optional)"
          value={nameInput}
          onChange={(e) => setNameInput(e.target.value)}
          className="sm:max-w-[200px]"
        />
        <Button type="button" onClick={onSubmit} disabled={isSubmitting}>
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <>
              <PlusCircle className="h-4 w-4 mr-2" />
              Add
            </>
          )}
        </Button>
      </div>
      <div className="text-sm text-muted-foreground mt-2">
        Upload your file at catbox.moe first, then paste the resulting file
        URL here. You can add multiple links.
      </div>
    </div>
  );
}
