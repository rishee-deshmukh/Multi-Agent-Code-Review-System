import { useMemo, useRef, useState } from 'react'
import { Issue, Language, SeverityLevel } from '../types.ts'
import { highlight } from '../highlight.ts'

interface Props {
    code: string
    fixedCode: string
    language: Language
    filename: string
    issues: Issue[]
    done: boolean
    example: boolean
}

const SEVERITIES: SeverityLevel[] = ['critical', 'high', 'medium', 'low']
const DOT: Record<SeverityLevel, string> = { critical: 'bg-critical', high: 'bg-high', medium: 'bg-medium', low: 'bg-low' }

// Maintainability and synthesizer-only findings are advice: they never change the fixed code.
export const isAdvice = (issue: Issue) => !issue.agent_agreement.some(a => a === 'security' || a === 'performance')

function Detail({ label, text, mono }: { label: string; text: string | null; mono?: boolean }) {
    if (!text) return null
    return (
        <div>
            <p className="text-[11px] font-medium text-muted mb-1">{label}</p>
            {mono
                ? <pre className="text-[11.5px] whitespace-pre-wrap break-words bg-raised rounded-md p-2">{text}</pre>
                : <p className="leading-relaxed">{text}</p>}
        </div>
    )
}

// Lives in the Fixed bar, so leaving the tab resets the label.
function CopyButton({ text, disabled }: { text: string; disabled: boolean }) {
    const [label, setLabel] = useState('Copy')

    async function copy() {
        try {
            await navigator.clipboard.writeText(text)
            setLabel('Copied')
        } catch {
            setLabel('Copy failed')
        }
        setTimeout(() => setLabel('Copy'), 2000)
    }

    return (
        <button onClick={copy} aria-live="polite" disabled={disabled}
            title={disabled ? 'Copy is off in the example review' : undefined}
            className="shrink-0 -my-1 px-2.5 py-1 rounded-md border border-line text-text enabled:hover:bg-raised disabled:opacity-40 disabled:cursor-not-allowed">
            {label}
        </button>
    )
}

export default function Workbench({ code, fixedCode, language, filename, issues, done, example }: Props) {
    const [tab, setTab] = useState<'original' | 'fixed'>('original')
    const [selected, setSelected] = useState<Issue | null>(null)
    const pane = useRef<HTMLDivElement>(null)

    const shown = tab === 'fixed' && fixedCode ? fixedCode : code
    const lines = useMemo(() => highlight(shown, language), [shown, language])
    const sorted = useMemo(
        () => [...issues].sort((a, b) => Number(isAdvice(a)) - Number(isAdvice(b))
            || SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity) || a.line - b.line),
        [issues])
    const firstAdvice = sorted.findIndex(isAdvice)
    const findings = firstAdvice === -1 ? sorted.length : firstAdvice

    // Synthesis replaces the live list, so an earlier selection may no longer exist.
    const current = selected && issues.includes(selected) ? selected : null

    function select(issue: Issue) {
        if (issue === current) return setSelected(null)
        setSelected(issue)
        setTab('original')
        // Scroll only the code pane. Line numbers come from the model, so one may not exist.
        requestAnimationFrame(() => {
            const row = pane.current?.querySelector<HTMLElement>(`[data-line="${issue.line}"]`)
            if (row && pane.current) pane.current.scrollTop = row.offsetTop - pane.current.clientHeight / 3
        })
    }

    const flagged = new Set(issues.map(i => i.line))

    return (
        <div className="grid gap-3 lg:grid-cols-5">
            <section className="lg:col-span-3 min-w-0 bg-surface border border-line rounded-xl overflow-hidden self-start">
                <div className="flex items-center justify-between gap-2 px-4 py-2 border-b border-line">
                    <span className="font-mono text-[12px] truncate">{filename}</span>
                    {done && fixedCode === code && <span className="text-[12px] text-muted">No code changes</span>}
                    {fixedCode && fixedCode !== code && (
                        <div className="flex gap-1 text-[12px]">
                            {(['original', 'fixed'] as const).map(t => (
                                <button key={t} onClick={() => setTab(t)} aria-pressed={tab === t}
                                    className={`px-2.5 py-1 rounded-md capitalize ${tab === t ? 'bg-raised text-text' : 'text-muted'}`}>
                                    {t}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
                {tab === 'fixed' && (
                    <div className="flex items-center justify-between gap-2 px-4 py-2 text-[12px] text-muted border-b border-line">
                        <p>AI-suggested code. Review it before use.</p>
                        <CopyButton text={shown} disabled={example} />
                    </div>
                )}
                <div ref={pane} className="relative max-h-[65vh] overflow-auto py-2 font-mono text-[12px] leading-6">
                    <div className="min-w-max">
                        {lines.map((tokens, i) => {
                            const active = tab === 'original' && current?.line === i + 1
                            const marked = tab === 'original' && flagged.has(i + 1)
                            return (
                                <div key={i} data-line={i + 1}
                                    className={`flex pr-4 border-l-2 ${active ? 'bg-flag border-critical' : 'border-transparent'}`}>
                                    <span className={`w-12 shrink-0 text-right pr-3 select-none ${marked ? 'text-critical' : 'text-muted'}`}>{i + 1}</span>
                                    <span className="whitespace-pre">
                                        {tokens.map((t, j) => <span key={j} className={t.cls}>{t.text}</span>)}
                                    </span>
                                </div>
                            )
                        })}
                    </div>
                </div>
            </section>

            <section className="lg:col-span-2 min-w-0 bg-surface border border-line rounded-xl overflow-hidden self-start">
                <div className="flex justify-between px-4 py-3 border-b border-line text-[13px] font-medium">
                    <h2>{done ? 'Findings' : 'Findings (live)'}</h2>
                    <span className="text-muted">{findings}</span>
                </div>
                <ul className="max-h-[65vh] overflow-auto divide-y divide-line text-[13px]">
                    {issues.length === 0 && <li className="px-4 py-3 text-muted">{done ? 'No issues found.' : 'Waiting for the agents…'}</li>}
                    {done && firstAdvice === 0 && <li className="px-4 py-3 text-muted">No security or performance issues found.</li>}
                    {sorted.map((issue, n) => {
                        const open = issue === current
                        const agents = issue.agent_agreement.length ? issue.agent_agreement : [issue.category]
                        return (
                            <li key={n}>
                                {n === firstAdvice && (
                                    <p className="px-4 py-2 text-[11px] font-medium text-muted bg-raised">
                                        Suggestions ({sorted.length - firstAdvice}) · not applied to the fixed code
                                    </p>
                                )}
                                <div className={`border-l-2 ${open ? 'bg-selected border-accent' : 'border-transparent'}`}>
                                <button onClick={() => select(issue)} aria-expanded={open} className="w-full text-left px-4 py-3 hover:bg-raised">
                                    <span className="flex items-center gap-2 font-medium">
                                        <span className={`w-2 h-2 rounded-full shrink-0 ${DOT[issue.severity]}`} />
                                        {issue.issue_type}
                                    </span>
                                    <span className="block text-[12px] text-muted capitalize">
                                        {issue.severity} · line {issue.line} · {agents.join(', ')}
                                    </span>
                                </button>
                                {open && (
                                    <div className="px-4 pb-4 flex flex-col gap-3">
                                        <Detail label="Evidence" text={issue.evidence} mono />
                                        <Detail label="Analysis" text={issue.llm_reasoning} />
                                        <Detail label="Suggested fix" text={issue.suggested_fix} mono />
                                        <Detail label="Across domains" text={issue.cross_domain_notes} />
                                    </div>
                                )}
                                </div>
                            </li>
                        )
                    })}
                </ul>
            </section>
        </div>
    )
}
