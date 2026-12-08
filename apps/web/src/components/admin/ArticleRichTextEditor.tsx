
"use client";

import { useCallback, useEffect, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import Color from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import { TextStyle } from "@tiptap/extension-text-style";
import Image from "@tiptap/extension-image";
import Superscript from "@tiptap/extension-superscript";
import Subscript from "@tiptap/extension-subscript";
import Placeholder from "@tiptap/extension-placeholder";
import {
  Table,
  TableRow,
  TableCell,
  TableHeader,
} from "@tiptap/extension-table";

import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Code,
  Highlighter,
  Image as ImageIcon,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Minus,
  Palette,
  Quote,
  Redo2,
  Strikethrough,
  Subscript as SubscriptIcon,
  Superscript as SuperscriptIcon,
  Table as TableIcon,
  Underline as UnderlineIcon,
  Undo2,
} from "lucide-react";

type Props = {
  name: string;
  initialContent?: string;
  required?: boolean;
  placeholder?: string;
};

export default function ArticleRichTextEditor({
  name,
  initialContent = "",
  required = false,
  placeholder = "Start writing your legal article...",
}: Props) {
  const [content, setContent] = useState(initialContent);
  const [wordCount, setWordCount] = useState(0);
  const [characterCount, setCharacterCount] = useState(0);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3, 4, 5, 6],
        },
      }),

      Underline,

      Link.configure({
        openOnClick: false,
        autolink: true,
        defaultProtocol: "https",
        HTMLAttributes: {
          rel: "noopener noreferrer nofollow",
          target: "_blank",
        },
      }),

      TextAlign.configure({
        types: ["heading", "paragraph"],
        alignments: ["left", "center", "right", "justify"],
      }),

      TextStyle,
      Color.configure({
        types: ["textStyle"],
      }),

      Highlight.configure({
        multicolor: true,
      }),

      Image.configure({
        inline: false,
        allowBase64: false,
        HTMLAttributes: {
          class: "article-image",
        },
      }),

      Table.configure({
        resizable: true,
        HTMLAttributes: {
          class: "article-table",
        },
      }),

      TableRow,
      TableHeader,
      TableCell,
      Superscript,
      Subscript,

      Placeholder.configure({
        placeholder,
      }),
    ],

    content: initialContent,

    editorProps: {
      attributes: {
        class:
          "la-editor-content prose prose-slate max-w-none min-h-[420px] px-5 py-4 text-base leading-8 focus:outline-none",
        "aria-label": "Article body editor",
        spellcheck: "true",
      },
    },

    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      const text = editor.getText().trim();

      setContent(html);
      setWordCount(
        text ? text.split(/\s+/).filter(Boolean).length : 0
      );
      setCharacterCount(text.length);
    },
  });

  useEffect(() => {
    if (!editor) return;

    if (initialContent !== editor.getHTML()) {
      editor.commands.setContent(initialContent || "");
      setContent(editor.getHTML());

      const text = editor.getText().trim();
      setWordCount(
        text ? text.split(/\s+/).filter(Boolean).length : 0
      );
      setCharacterCount(text.length);
    }
  }, [editor, initialContent]);

  const run = useCallback(
    (callback: () => void) => {
      if (!editor) return;
      callback();
    },
    [editor]
  );

  const setLink = useCallback(() => {
    if (!editor) return;

    const currentUrl = editor.getAttributes("link").href ?? "";
    const enteredUrl = window.prompt("Enter the link URL", currentUrl);

    if (enteredUrl === null) return;

    const value = enteredUrl.trim();

    if (!value) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }

    try {
      const url = new URL(value);

      if (!["http:", "https:", "mailto:"].includes(url.protocol)) {
        window.alert("Use an HTTP, HTTPS, or mailto link.");
        return;
      }

      editor
        .chain()
        .focus()
        .extendMarkRange("link")
        .setLink({ href: url.href })
        .run();
    } catch {
      window.alert(
        "Enter a valid absolute URL, such as https://example.com."
      );
    }
  }, [editor]);

  const insertImage = useCallback(() => {
    if (!editor) return;

    const src = window.prompt(
      "Enter the image URL",
      "https://"
    );

    if (src === null || !src.trim()) return;

    try {
      const url = new URL(src.trim());

      if (!["http:", "https:"].includes(url.protocol)) {
        window.alert("Images must use an HTTP or HTTPS URL.");
        return;
      }

      const alt =
        window.prompt("Enter alternative text for accessibility", "") ?? "";

      editor
        .chain()
        .focus()
        .setImage({
          src: url.href,
          alt: alt.trim(),
        })
        .run();
    } catch {
      window.alert("Enter a valid image URL.");
    }
  }, [editor]);

  const setTextColor = useCallback(() => {
    if (!editor) return;

    const color = window.prompt(
      "Enter a CSS color (for example #0e2238)",
      "#0e2238"
    );

    if (color === null) return;

    const value = color.trim();

    if (!/^#[0-9a-fA-F]{3,8}$/.test(value) &&
        !/^[a-zA-Z]+$/.test(value)) {
      window.alert("Enter a valid named color or hexadecimal color.");
      return;
    }

    editor.chain().focus().setColor(value).run();
  }, [editor]);

  const setHighlight = useCallback(() => {
    if (!editor) return;

    const color = window.prompt(
      "Enter a highlight color",
      "#fff1a8"
    );

    if (color === null) return;

    const value = color.trim();

    if (!/^#[0-9a-fA-F]{3,8}$/.test(value) &&
        !/^[a-zA-Z]+$/.test(value)) {
      window.alert("Enter a valid named or hexadecimal color.");
      return;
    }

    editor.chain().focus().toggleHighlight({ color: value }).run();
  }, [editor]);

  const insertTable = useCallback(() => {
    if (!editor) return;

    editor
      .chain()
      .focus()
      .insertTable({
        rows: 3,
        cols: 3,
        withHeaderRow: true,
      })
      .run();
  }, [editor]);

  if (!editor) {
    return (
      <div
        className="min-h-[460px] animate-pulse rounded-lg border border-slate-200 bg-slate-50"
        aria-label="Loading article editor"
      />
    );
  }

  const buttonClass = (active = false, extra = "") =>
    `inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-md border px-2 text-sm transition disabled:cursor-not-allowed disabled:opacity-40 ${
      active
        ? "border-legal-navy bg-legal-navy text-white"
        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
    } ${extra}`;

  const ToolButton = ({
    label,
    active = false,
    disabled = false,
    onClick,
    children,
  }: {
    label: string;
    active?: boolean;
    disabled?: boolean;
    onClick: () => void;
    children: React.ReactNode;
  }) => (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      className={buttonClass(active)}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  );

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div
        className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50 p-3"
        role="toolbar"
        aria-label="Article formatting tools"
      >
        <ToolButton
          label="Bold"
          active={editor.isActive("bold")}
          onClick={() =>
            run(() => editor.chain().focus().toggleBold().run())
          }
        >
          <Bold size={16} />
        </ToolButton>

        <ToolButton
          label="Italic"
          active={editor.isActive("italic")}
          onClick={() =>
            run(() => editor.chain().focus().toggleItalic().run())
          }
        >
          <Italic size={16} />
        </ToolButton>

        <ToolButton
          label="Underline"
          active={editor.isActive("underline")}
          onClick={() =>
            run(() => editor.chain().focus().toggleUnderline().run())
          }
        >
          <UnderlineIcon size={16} />
        </ToolButton>

        <ToolButton
          label="Strikethrough"
          active={editor.isActive("strike")}
          onClick={() =>
            run(() => editor.chain().focus().toggleStrike().run())
          }
        >
          <Strikethrough size={16} />
        </ToolButton>

        <ToolButton
          label="Superscript"
          active={editor.isActive("superscript")}
          onClick={() =>
            run(() => editor.chain().focus().toggleSuperscript().run())
          }
        >
          <SuperscriptIcon size={16} />
        </ToolButton>

        <ToolButton
          label="Subscript"
          active={editor.isActive("subscript")}
          onClick={() =>
            run(() => editor.chain().focus().toggleSubscript().run())
          }
        >
          <SubscriptIcon size={16} />
        </ToolButton>

        <span className="mx-1 h-6 border-l border-slate-300" />

        <select
          aria-label="Block format"
          value={
            editor.isActive("heading", { level: 1 }) ? "h1" :
            editor.isActive("heading", { level: 2 }) ? "h2" :
            editor.isActive("heading", { level: 3 }) ? "h3" :
            editor.isActive("heading", { level: 4 }) ? "h4" :
            editor.isActive("heading", { level: 5 }) ? "h5" :
            editor.isActive("heading", { level: 6 }) ? "h6" :
            editor.isActive("blockquote") ? "quote" :
            editor.isActive("codeBlock") ? "code" : "p"
          }
          onChange={(event) => {
            const value = event.target.value;
            const chain = editor.chain().focus();

            if (value === "p") chain.setParagraph().run();
            else if (value === "quote") chain.toggleBlockquote().run();
            else if (value === "code") chain.toggleCodeBlock().run();
            else {
              chain
                .setHeading({
                  level: Number(value.slice(1)) as
                    | 1 | 2 | 3 | 4 | 5 | 6,
                })
                .run();
            }
          }}
          className="h-9 max-w-full rounded-md border border-slate-200 bg-white px-2 text-sm text-slate-700"
        >
          <option value="p">Paragraph</option>
          <option value="h1">Heading 1</option>
          <option value="h2">Heading 2</option>
          <option value="h3">Heading 3</option>
          <option value="h4">Heading 4</option>
          <option value="h5">Heading 5</option>
          <option value="h6">Heading 6</option>
          <option value="quote">Blockquote</option>
          <option value="code">Code block</option>
        </select>

        <span className="mx-1 h-6 border-l border-slate-300" />

        <ToolButton
          label="Bullet list"
          active={editor.isActive("bulletList")}
          onClick={() =>
            editor.chain().focus().toggleBulletList().run()
          }
        >
          <List size={16} />
        </ToolButton>

        <ToolButton
          label="Numbered list"
          active={editor.isActive("orderedList")}
          onClick={() =>
            editor.chain().focus().toggleOrderedList().run()
          }
        >
          <ListOrdered size={16} />
        </ToolButton>

        <ToolButton
          label="Blockquote"
          active={editor.isActive("blockquote")}
          onClick={() =>
            editor.chain().focus().toggleBlockquote().run()
          }
        >
          <Quote size={16} />
        </ToolButton>

        <ToolButton
          label="Horizontal divider"
          onClick={() =>
            editor.chain().focus().setHorizontalRule().run()
          }
        >
          <Minus size={16} />
        </ToolButton>

        <span className="mx-1 h-6 border-l border-slate-300" />

        <ToolButton
          label="Align left"
          active={editor.isActive({ textAlign: "left" })}
          onClick={() =>
            editor.chain().focus().setTextAlign("left").run()
          }
        >
          <AlignLeft size={16} />
        </ToolButton>

        <ToolButton
          label="Align center"
          active={editor.isActive({ textAlign: "center" })}
          onClick={() =>
            editor.chain().focus().setTextAlign("center").run()
          }
        >
          <AlignCenter size={16} />
        </ToolButton>

        <ToolButton
          label="Align right"
          active={editor.isActive({ textAlign: "right" })}
          onClick={() =>
            editor.chain().focus().setTextAlign("right").run()
          }
        >
          <AlignRight size={16} />
        </ToolButton>

        <ToolButton
          label="Justify"
          active={editor.isActive({ textAlign: "justify" })}
          onClick={() =>
            editor.chain().focus().setTextAlign("justify").run()
          }
        >
          <AlignJustify size={16} />
        </ToolButton>

        <span className="mx-1 h-6 border-l border-slate-300" />

        <ToolButton
          label="Add or edit link"
          active={editor.isActive("link")}
          onClick={setLink}
        >
          <LinkIcon size={16} />
        </ToolButton>

        <ToolButton
          label="Text color"
          onClick={setTextColor}
        >
          <Palette size={16} />
        </ToolButton>

        <ToolButton
          label="Highlight text"
          active={editor.isActive("highlight")}
          onClick={setHighlight}
        >
          <Highlighter size={16} />
        </ToolButton>

        <ToolButton
          label="Insert image by URL"
          onClick={insertImage}
        >
          <ImageIcon size={16} />
        </ToolButton>

        <ToolButton
          label="Insert table"
          onClick={insertTable}
        >
          <TableIcon size={16} />
        </ToolButton>

        <ToolButton
          label="Undo"
          disabled={!editor.can().undo()}
          onClick={() => editor.chain().focus().undo().run()}
        >
          <Undo2 size={16} />
        </ToolButton>

        <ToolButton
          label="Redo"
          disabled={!editor.can().redo()}
          onClick={() => editor.chain().focus().redo().run()}
        >
          <Redo2 size={16} />
        </ToolButton>

        <ToolButton
          label="Clear formatting"
          onClick={() =>
            editor.chain().focus().unsetAllMarks().clearNodes().run()
          }
        >
          <Code size={16} />
        </ToolButton>
      </div>

      <EditorContent editor={editor} />

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500">
        <span>
          {wordCount} words · {characterCount} characters
        </span>
        <span>HTML formatting is saved with the article.</span>
      </div>

      <input
        type="hidden"
        name={name}
        value={content}
        data-required={required ? "true" : "false"}
      />

      <style jsx global>{`
        .la-editor-content {
          min-height: 420px;
          outline: none;
        }

        .la-editor-content .ProseMirror {
          min-height: 420px;
          outline: none;
        }

        .la-editor-content .ProseMirror p.is-editor-empty:first-child::before {
          color: #94a3b8;
          content: attr(data-placeholder);
          float: left;
          height: 0;
          pointer-events: none;
        }

        .la-editor-content h1 {
          font-size: 2rem;
          font-weight: 700;
          line-height: 1.25;
          margin: 1.5rem 0 0.75rem;
        }

        .la-editor-content h2 {
          font-size: 1.65rem;
          font-weight: 700;
          line-height: 1.3;
          margin: 1.4rem 0 0.7rem;
        }

        .la-editor-content h3 {
          font-size: 1.35rem;
          font-weight: 650;
          margin: 1.2rem 0 0.6rem;
        }

        .la-editor-content h4,
        .la-editor-content h5,
        .la-editor-content h6 {
          font-weight: 650;
          margin: 1rem 0 0.5rem;
        }

        .la-editor-content ul {
          list-style: disc;
          padding-left: 1.5rem;
          margin: 0.75rem 0;
        }

        .la-editor-content ol {
          list-style: decimal;
          padding-left: 1.5rem;
          margin: 0.75rem 0;
        }

        .la-editor-content blockquote {
          border-left: 4px solid #c9a45c;
          margin: 1rem 0;
          padding: 0.5rem 1rem;
          color: #475569;
          background: #f8fafc;
        }

        .la-editor-content a {
          color: #1d4ed8;
          text-decoration: underline;
        }

        .la-editor-content img {
          display: block;
          max-width: 100%;
          height: auto;
          margin: 1rem auto;
          border-radius: 0.5rem;
        }

        .la-editor-content table {
          width: 100%;
          border-collapse: collapse;
          table-layout: fixed;
          margin: 1rem 0;
          overflow: hidden;
        }

        .la-editor-content th,
        .la-editor-content td {
          border: 1px solid #cbd5e1;
          padding: 0.6rem;
          vertical-align: top;
        }

        .la-editor-content th {
          background: #f1f5f9;
          font-weight: 650;
        }

        .la-editor-content pre {
          background: #0f172a;
          color: #f8fafc;
          padding: 1rem;
          border-radius: 0.5rem;
          overflow-x: auto;
        }

        .la-editor-content code {
          font-family: ui-monospace, monospace;
        }

        .la-editor-content hr {
          border: 0;
          border-top: 1px solid #cbd5e1;
          margin: 1.5rem 0;
        }

        .la-editor-content p {
          margin: 0.65rem 0;
        }

        .la-editor-content .selectedCell {
          background: #dbeafe;
        }
      `}</style>
    </div>
  );
}
