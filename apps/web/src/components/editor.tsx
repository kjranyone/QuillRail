"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import Image from "@tiptap/extension-image";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableHeader } from "@tiptap/extension-table-header";
import { TableCell } from "@tiptap/extension-table-cell";
import { Markdown } from "tiptap-markdown";
import { common, createLowlight } from "lowlight";
import { useCallback, useRef, useState } from "react";

const lowlight = createLowlight(common);

interface EditorProps {
  content: string;
  onChange: (content: string) => void;
}

function isValidUrl(str: string): boolean {
  try {
    const url = new URL(str);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function TipTapEditor({ content, onChange }: EditorProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [urlError, setUrlError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const urlInputRef = useRef<HTMLInputElement>(null);

  const uploadImage = useCallback(
    async (file: File): Promise<string | null> => {
      setUploading(true);
      setUploadError(null);
      try {
        const formData = new FormData();
        formData.append("file", file);

        const response = await fetch("/api/media/upload", {
          method: "POST",
          body: formData,
        });

        if (!response.ok) {
          const error = (await response.json()) as { error?: string };
          throw new Error(error.error || "Upload failed");
        }

        const data = (await response.json()) as { url: string };
        return data.url;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "画像のアップロードに失敗しました";
        setUploadError(message);
        console.error("Upload error:", err);
        return null;
      } finally {
        setUploading(false);
      }
    },
    [],
  );

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        codeBlock: false,
      }),
      CodeBlockLowlight.configure({
        lowlight,
      }),
      Markdown.configure({
        html: true,
      }),
      Image.configure({
        HTMLAttributes: {
          class: "max-w-full h-auto rounded-lg shadow-sm my-4",
        },
      }),
      Table.configure({
        resizable: true,
      }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class:
          "prose prose-sm sm:prose-base max-w-none focus:outline-none min-h-[400px] px-6 py-4 bg-white",
      },
      handleDrop: (view, event, slice, moved) => {
        if (
          !moved &&
          event.dataTransfer &&
          event.dataTransfer.files &&
          event.dataTransfer.files[0]
        ) {
          const file = event.dataTransfer.files[0];
          if (/image\/(png|jpe?g|gif|webp)/.test(file.type)) {
            uploadImage(file).then((url) => {
              if (url && editor) {
                editor.chain().focus().setImage({ src: url }).run();
              }
            });
            return true;
          }
        }
        return false;
      },
    },
  });

  const handleFileSelect = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file && editor) {
        const url = await uploadImage(file);
        if (url) {
          editor.chain().focus().setImage({ src: url }).run();
        }
      }
      e.target.value = "";
    },
    [editor, uploadImage],
  );

  const openUrlInput = useCallback(() => {
    setShowUrlInput(true);
    setUrlInput("");
    setUrlError(null);
    setTimeout(() => urlInputRef.current?.focus(), 0);
  }, []);

  const handleUrlSubmit = useCallback(() => {
    if (!urlInput.trim()) {
      setUrlError("URLを入力してください");
      return;
    }

    const trimmed = urlInput.trim();
    if (!isValidUrl(trimmed)) {
      setUrlError("有効なURLを入力してください (https://...)");
      return;
    }

    if (editor) {
      editor.chain().focus().setImage({ src: trimmed }).run();
    }
    setShowUrlInput(false);
    setUrlInput("");
    setUrlError(null);
  }, [urlInput, editor]);

  const handleUrlKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleUrlSubmit();
      } else if (e.key === "Escape") {
        setShowUrlInput(false);
        setUrlInput("");
        setUrlError(null);
      }
    },
    [handleUrlSubmit],
  );

  const addTable = useCallback(() => {
    if (!editor) return;
    editor
      .chain()
      .focus()
      .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
      .run();
  }, [editor]);

  if (!editor) {
    return (
      <div className="border border-gray-300 rounded-md p-4 min-h-[300px] bg-gray-50 flex items-center justify-center text-gray-400">
        エディタを準備中...
      </div>
    );
  }

  return (
    <div className="border border-gray-300 rounded-lg overflow-hidden shadow-sm bg-white">
      <div className="flex flex-wrap items-center gap-1 p-2 border-b border-gray-200 bg-zinc-50/50 sticky top-0 z-10">
        <div className="flex gap-1 mr-2">
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleBold().run()}
            isActive={editor.isActive("bold")}
            title="太字"
          >
            <span className="font-bold">B</span>
          </ToolbarButton>
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleItalic().run()}
            isActive={editor.isActive("italic")}
            title="斜体"
          >
            <span className="italic">I</span>
          </ToolbarButton>
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleStrike().run()}
            isActive={editor.isActive("strike")}
            title="取り消し線"
          >
            <span className="line-through">S</span>
          </ToolbarButton>
        </div>

        <ToolbarDivider />

        <div className="flex gap-1 mx-2">
          <ToolbarButton
            onClick={() =>
              editor.chain().focus().toggleHeading({ level: 1 }).run()
            }
            isActive={editor.isActive("heading", { level: 1 })}
            title="見出し1"
          >
            H1
          </ToolbarButton>
          <ToolbarButton
            onClick={() =>
              editor.chain().focus().toggleHeading({ level: 2 }).run()
            }
            isActive={editor.isActive("heading", { level: 2 })}
            title="見出し2"
          >
            H2
          </ToolbarButton>
          <ToolbarButton
            onClick={() =>
              editor.chain().focus().toggleHeading({ level: 3 }).run()
            }
            isActive={editor.isActive("heading", { level: 3 })}
            title="見出し3"
          >
            H3
          </ToolbarButton>
        </div>

        <ToolbarDivider />

        <div className="flex gap-1 mx-2">
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            isActive={editor.isActive("bulletList")}
            title="箇条書き"
          >
            •
          </ToolbarButton>
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            isActive={editor.isActive("orderedList")}
            title="番号付きリスト"
          >
            1.
          </ToolbarButton>
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            isActive={editor.isActive("blockquote")}
            title="引用"
          >
            &ldquo;
          </ToolbarButton>
        </div>

        <ToolbarDivider />

        <div className="flex gap-1 mx-2">
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleCodeBlock().run()}
            isActive={editor.isActive("codeBlock")}
            title="コードブロック"
          >
            {"</>"}
          </ToolbarButton>
          <ToolbarButton
            onClick={openUrlInput}
            isActive={false}
            title="画像URLを挿入"
          >
            🔗
          </ToolbarButton>
          <ToolbarButton
            onClick={() => fileInputRef.current?.click()}
            isActive={false}
            title={uploading ? "アップロード中..." : "画像をアップロード"}
            disabled={uploading}
          >
            {uploading ? "⏳" : "📷"}
          </ToolbarButton>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            onChange={handleFileSelect}
            className="hidden"
          />
          <ToolbarButton onClick={addTable} isActive={false} title="表を挿入">
            ⊞
          </ToolbarButton>
        </div>

        <div className="flex-1" />

        <div className="flex gap-1 ml-2">
          <ToolbarButton
            onClick={() => editor.chain().focus().undo().run()}
            isActive={false}
            title="元に戻す"
          >
            ↩
          </ToolbarButton>
          <ToolbarButton
            onClick={() => editor.chain().focus().redo().run()}
            isActive={false}
            title="やり直し"
          >
            ↪
          </ToolbarButton>
        </div>
      </div>

      {uploadError && (
        <div className="flex items-center justify-between px-3 py-2 border-b border-red-200 bg-red-50">
          <span className="text-xs text-red-600">{uploadError}</span>
          <button
            type="button"
            onClick={() => setUploadError(null)}
            className="text-xs text-red-400 hover:text-red-600"
          >
            閉じる
          </button>
        </div>
      )}

      {showUrlInput && (
        <div className="flex items-center gap-2 px-3 py-2 border-b border-gray-200 bg-amber-50">
          <span className="text-xs text-zinc-500 whitespace-nowrap">
            画像URL:
          </span>
          <input
            ref={urlInputRef}
            type="url"
            value={urlInput}
            onChange={(e) => {
              setUrlInput(e.target.value);
              setUrlError(null);
            }}
            onKeyDown={handleUrlKeyDown}
            placeholder="https://example.com/image.png"
            className="flex-1 px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-zinc-500"
          />
          {urlError && (
            <span className="text-xs text-red-500 whitespace-nowrap">
              {urlError}
            </span>
          )}
          <button
            type="button"
            onClick={handleUrlSubmit}
            className="px-2 py-1 text-xs bg-zinc-900 text-white rounded hover:bg-zinc-800"
          >
            挿入
          </button>
          <button
            type="button"
            onClick={() => {
              setShowUrlInput(false);
              setUrlInput("");
              setUrlError(null);
            }}
            className="px-2 py-1 text-xs text-zinc-500 hover:text-zinc-700"
          >
            取消
          </button>
        </div>
      )}

      <div className="bg-white">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}

function ToolbarButton({
  onClick,
  isActive,
  title,
  children,
  disabled,
}: {
  onClick: () => void;
  isActive: boolean;
  title: string;
  children: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      disabled={disabled}
      className={`min-w-[32px] h-8 flex items-center justify-center rounded transition-all ${
        isActive
          ? "bg-zinc-900 text-white shadow-sm"
          : "text-zinc-600 hover:bg-zinc-200 hover:text-zinc-900"
      } ${disabled ? "opacity-30 cursor-not-allowed" : ""}`}
    >
      {children}
    </button>
  );
}

function ToolbarDivider() {
  return <div className="w-[1px] h-4 bg-zinc-300 self-center" />;
}
