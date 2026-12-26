import { useState, useRef, DragEvent } from 'react'
import { ReviewRequest, Language } from '../types.ts'

const LANGUAGES: { value: Language; label: string }[] = [
    { value: 'python', label: 'Python' },
    { value: 'javascript', label: 'JavaScript' },
]

const EXT_MAP: Record<string, Language> = {
    py: 'python', js: 'javascript', ts: 'javascript',
    jsx: 'javascript', tsx: 'javascript',
}

interface CodeInputProps {
    onSubmit: (req: ReviewRequest) => void
    isLoading?: boolean
    onExample: () => void
}

export default function CodeInput({ onSubmit, isLoading = false, onExample }: CodeInputProps) {
    const [code, setCode] = useState('')
    const [lang, setLang] = useState<Language>('python')
    const [filename, setFilename] = useState<string | undefined>(undefined)
    const [isDragging, setIsDragging] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)

    function handleSubmit() {
        if (!code.trim() || isLoading) return
        onSubmit({ code, language: lang, filename })
    }

    function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') handleSubmit()
    }

    function readFile(file: File) {
        const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
        const detectedLang = EXT_MAP[ext]
        if (detectedLang) setLang(detectedLang)
        setFilename(file.name)

        const reader = new FileReader()
        reader.onload = e => setCode(e.target?.result as string ?? '')
        reader.readAsText(file)
    }

    function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0]
        if (file) readFile(file)
        e.target.value = ''
    }

    function handleDrop(e: DragEvent<HTMLDivElement>) {
        e.preventDefault()
        setIsDragging(false)
        const file = e.dataTransfer.files?.[0]
        if (file) readFile(file)
    }

    function handleDragOver(e: DragEvent<HTMLDivElement>) {
        e.preventDefault()
        setIsDragging(true)
    }

    function handleDragLeave() {
        setIsDragging(false)
    }

    function clearFile() {
        setCode('')
        setFilename(undefined)
    }

    const lineCount = code ? code.split('\n').length : 0

    return (
        <div
            className={`w-full text-left bg-surface border rounded-xl overflow-hidden ${isDragging ? 'border-accent' : 'border-line'}`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
        >
            <div className="flex items-center justify-between gap-2 px-4 py-2 border-b border-line">
                <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-[12px] truncate">{filename ?? (lang === 'python' ? 'main.py' : 'main.js')}</span>
                    {filename && <button onClick={clearFile} aria-label="Remove file" className="text-muted hover:text-text">✕</button>}
                </div>
                <div className="flex items-center gap-2 text-[12px]">
                    <input ref={fileInputRef} type="file" accept=".py,.js,.ts,.jsx,.tsx" className="hidden" onChange={handleFileChange} />
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isLoading}
                        className="border border-line rounded-lg px-2.5 py-1 hover:bg-raised disabled:opacity-50"
                        title="Upload a .py or .js/.ts file"
                    >
                        Upload file
                    </button>
                    <select
                        aria-label="Language"
                        value={lang}
                        onChange={e => setLang(e.target.value as Language)}
                        disabled={isLoading}
                        className="bg-surface text-text border border-line rounded-lg px-2 py-1 cursor-pointer disabled:opacity-50"
                    >
                        {LANGUAGES.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
                    </select>
                </div>
            </div>

            <textarea
                aria-label="Code to review"
                value={code}
                onChange={e => setCode(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={isLoading}
                spellCheck={false}
                autoComplete="off"
                placeholder="Paste your code here, or drag & drop a file…"
                className="block w-full min-h-[280px] px-4 py-3 font-mono text-[13px] leading-relaxed bg-surface text-text placeholder:text-muted outline-none focus:bg-raised resize-y disabled:opacity-60"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-t border-line">
                <button onClick={onExample} className="text-[13px] text-accent font-medium hover:underline">See an example review →</button>
                <div className="flex items-center gap-3">
                    <span className="text-[12px] font-mono text-muted">{code ? `${lineCount} lines · ${code.length} chars` : '⌘ + Enter'}</span>
                    <button
                        onClick={handleSubmit}
                        disabled={!code.trim() || isLoading}
                        className="bg-btn text-btn-fg rounded-lg px-4 py-2 text-[13px] font-medium hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                        Review code
                    </button>
                </div>
            </div>
        </div>
    )
}
