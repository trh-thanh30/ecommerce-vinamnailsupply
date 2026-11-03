'use client';

import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { cn } from './lib/utils';

interface RichTextEditorProps {
  value: string;
  onChange: (content: string) => void;
  placeholder?: string;
  className?: string;
  minHeight?: string | number;
  readOnly?: boolean;
}

export function RichTextEditor({
  value,
  onChange,
  placeholder,
  className,
  minHeight = 200,
  readOnly = false,
}: RichTextEditorProps) {
  const modules = {
    toolbar: readOnly
      ? false
      : [
          [{ header: [1, 2, 3, false] }],
          ['bold', 'italic', 'underline', 'strike'],
          [{ list: 'ordered' }, { list: 'bullet' }],
          ['link', 'clean'],
        ],
  };

  const formats = ['header', 'bold', 'italic', 'underline', 'strike', 'list', 'link'];

  return (
    <div
      className={cn('rich-text-editor bg-background', className)}
      style={
        {
          '--editor-min-height': typeof minHeight === 'number' ? `${minHeight}px` : minHeight,
        } as React.CSSProperties
      }
    >
      <ReactQuill
        theme={readOnly ? 'bubble' : 'snow'}
        value={value}
        onChange={(content, _delta, source, editor) => {
          if (source === 'user') onChange(editor.getLength() === 1 ? '' : content);
        }}
        modules={modules}
        formats={formats}
        placeholder={placeholder}
        className="h-full"
        readOnly={readOnly}
      />
    </div>
  );
}
