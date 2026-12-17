import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type Props = {
  label: string;
  onUploaded: (url: string) => void;
};

export default function ImageUploader({ label, onUploaded }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const r = await api.admin.uploads.create(file);
      onUploaded(r.url);
    } catch (err) {
      toast.error((err as { message?: string }).message ?? 'Upload failed');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <label
      className={cn(
        buttonVariants({ variant: 'outline' }),
        'cursor-pointer has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50',
        busy && 'pointer-events-none opacity-50'
      )}
    >
      <span>{busy ? 'uploading…' : label}</span>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        aria-label={label}
        onChange={handleChange}
        className="sr-only"
      />
    </label>
  );
}
