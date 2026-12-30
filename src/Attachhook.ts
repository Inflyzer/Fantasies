import { useState, useRef, useCallback } from 'react';
import { type PendingFileItem, type UploadedAttachment } from './Types';
import { startChatFileUpload, deleteChatFiles } from './Upload';

export function useChatAttachments(onBeforeAdd?: () => void) {
  const [pendingFiles, setPendingFiles] = useState<PendingFileItem[]>([]);
  const abortsRef = useRef<Map<string, () => void>>(new Map());
  const pendingRef = useRef<PendingFileItem[]>([]);
  pendingRef.current = pendingFiles;

  const removePendingFile = useCallback(async (id: string) => {
    const target = pendingRef.current.find((f) => f.id === id);
    abortsRef.current.get(id)?.();
    abortsRef.current.delete(id);
    if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
    setPendingFiles((prev) => prev.filter((f) => f.id !== id));
    if (target?.uploaded?.storagePath) await deleteChatFiles([target.uploaded.storagePath]);
  }, []);

  const clearAllPending = useCallback(async () => {
    const items = [...pendingRef.current];
    abortsRef.current.forEach((abort) => abort());
    abortsRef.current.clear();
    items.forEach((f) => {
      if (f.previewUrl) URL.revokeObjectURL(f.previewUrl);
    });
    setPendingFiles([]);
    const paths = items.map((f) => f.uploaded?.storagePath || '').filter(Boolean);
    if (paths.length > 0) await deleteChatFiles(paths);
  }, []);

  const handleFilesSelect = useCallback(
    (files: File[]) => {
      onBeforeAdd?.();
      for (const file of files) {
        const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const previewUrl = URL.createObjectURL(file);
        const newItem: PendingFileItem = {
          id,
          name: file.name,
          type: file.type,
          previewUrl,
          progress: 0,
          uploading: true,
          uploaded: null,
        };
        setPendingFiles((prev) => [...prev, newItem]);

        const { promise, abort } = startChatFileUpload(file, (pct) => {
          setPendingFiles((prev) =>
            prev.map((it) => (it.id === id ? { ...it, progress: pct } : it))
          );
        });
        abortsRef.current.set(id, abort);

        promise.then(({ attachment, error }) => {
          abortsRef.current.delete(id);
          if (error) {
            if (error !== 'ABORTED') alert(`Ошибка загрузки «${file.name}»: ${error}`);
            URL.revokeObjectURL(previewUrl);
            setPendingFiles((prev) => prev.filter((it) => it.id !== id));
          } else if (attachment) {
            setPendingFiles((prev) =>
              prev.map((it) =>
                it.id === id
                  ? { ...it, uploading: false, progress: 100, uploaded: attachment }
                  : it
              )
            );
          }
        });
      }
    },
    [onBeforeAdd]
  );

  const takePendingSnapshot = useCallback(() => {
    const savedItems = [...pendingRef.current];
    const readyAttachments = savedItems
      .map((f) => f.uploaded)
      .filter(Boolean) as UploadedAttachment[];
    setPendingFiles([]);
    return { savedItems, readyAttachments };
  }, []);

  const restorePendingSnapshot = useCallback((items: PendingFileItem[]) => {
    setPendingFiles(items);
  }, []);

  const revokePreviewUrls = useCallback((items: PendingFileItem[]) => {
    items.forEach((f) => {
      if (f.previewUrl) URL.revokeObjectURL(f.previewUrl);
    });
  }, []);

  const isAnyUploading = pendingFiles.some((f) => f.uploading);

  return {
    pendingFiles,
    isAnyUploading,
    removePendingFile,
    clearAllPending,
    handleFilesSelect,
    takePendingSnapshot,
    restorePendingSnapshot,
    revokePreviewUrls,
  };
}
