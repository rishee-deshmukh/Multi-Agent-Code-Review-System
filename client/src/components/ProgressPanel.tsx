import { useEffect, useRef, useState } from 'react'
import { Issue, Language, ReviewRequest, StreamEvent } from '../types.ts'
import Workbench, { isAdvice } from './Workbench.tsx'
import { API_BASE, errorMessage } from '../api.ts'

interface Props {
    request: ReviewRequest
    onReset: () => void
    onDone: () => void
    replay?: StreamEvent[] // saved events to play back instead of calling the server
}

type StepStatus = 'waiting' | 'running' | 'done' | 'error'

interface Step {
    id: string
    label: string
    status: StepStatus
    detail?: string
}

const INITIAL_STEPS: Step[] = [
    { id: 'language', label: 'Language', status: 'waiting' },
    { id: 'tools', label: 'Static analysers', status: 'waiting' },
    { id: 'security', label: 'Security', status: 'waiting' },
    { id: 'performance', label: 'Performance', status: 'waiting' },
    { id: 'maintainability', label: 'Maintainability', status: 'waiting' },
    { id: 'synthesizer', label: 'Synthesizer', status: 'waiting' },
]

const AGENT_IDS = ['security', 'performance', 'maintainability']

function updateStep(steps: Step[], id: string, patch: Partial<Step>): Step[] {
    return steps.map(s => s.id === id ? { ...s, ...patch } : s)
}

export default function ProgressPanel({ request, onReset, onDone, replay }: Props) {
    const [steps, setSteps] = useState<Step[]>(INITIAL_STEPS)
    const [securityIssues, setSecurityIssues] = useState<Issue[]>([])
    const [perfIssues, setPerfIssues] = useState<Issue[]>([])
    const [maintIssues, setMaintIssues] = useState<Issue[]>([])
    const [finalIssues, setFinalIssues] = useState<Issue[] | null>(null)   // null until synthesis
    const [summary, setSummary] = useState('')
    const [fixedCode, setFixedCode] = useState('')
    const [language, setLanguage] = useState<Language>(request.language ?? 'python')
    const [phase, setPhase] = useState<'connecting' | 'streaming' | 'done' | 'error'>('connecting')
    const [errorMsg, setErrorMsg] = useState('')
    const [warnings, setWarnings] = useState<string[]>([])
    const esRef = useRef<EventSource | null>(null)

    useEffect(() => {
        if (replay) {
            setPhase('streaming')
            setSteps(s => updateStep(s, 'language', { status: 'running' }))
            // Linger on each agent's findings before synthesis replaces them with the merged list.
            let at = 0
            const timers = replay.map(evt => {
                at += /^(security|performance|maintainability|synthesis)_done$/.test(evt.event) ? 2500 : 800
                return setTimeout(() => handleEvent(evt), at)
            })
            return () => timers.forEach(clearTimeout)
        }

        // build query params — POST via SSE workaround using fetch + ReadableStream
        const ctrl = new AbortController()

        async function startStream() {
            try {
                const res = await fetch(`${API_BASE}/stream`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(request),
                    signal: ctrl.signal,
                })

                if (!res.ok) throw new Error(await errorMessage(res))
                if (!res.body) throw new Error('No response body')

                setPhase('streaming')

                // step 1 immediately running
                setSteps(s => updateStep(s, 'language', { status: 'running' }))

                const reader = res.body.getReader()
                const decoder = new TextDecoder()
                let buffer = ''

                while (true) {
                    const { done, value } = await reader.read()
                    if (done) break

                    buffer += decoder.decode(value, { stream: true })
                    const lines = buffer.split('\n')
                    buffer = lines.pop() ?? ''

                    for (const line of lines) {
                        if (!line.startsWith('data: ')) continue
                        const raw = line.slice(6).trim()
                        if (!raw) continue

                        let evt: StreamEvent
                        try { evt = JSON.parse(raw) } catch { continue }

                        handleEvent(evt)
                    }
                }

            } catch (e: unknown) {
                if ((e as Error).name === 'AbortError') return
                setPhase('error')
                setErrorMsg((e as Error).message ?? 'Unknown error')
            }
        }

        startStream()
        return () => ctrl.abort()
    }, [])   // eslint-disable-line react-hooks/exhaustive-deps

    function agentDone(id: string, count: number) {
        setSteps(s => {
            const next = updateStep(s, id, { status: 'done', detail: `${count} finding${count !== 1 ? 's' : ''}` })
            const allDone = next.filter(x => AGENT_IDS.includes(x.id)).every(x => x.status === 'done')
            return allDone ? updateStep(next, 'synthesizer', { status: 'running' }) : next
        })
    }

    function handleEvent(evt: StreamEvent) {
        switch (evt.event) {
            case 'language':
                setLanguage(evt.language)
                setSteps(s => {
                    let next = updateStep(s, 'language', { status: 'done', detail: evt.language })
                    next = updateStep(next, 'tools', { status: 'running' })
                    return next
                })
                break

            case 'tools_done':
                setWarnings(evt.warnings ?? [])
                setSteps(s => {
                    let next = updateStep(s, 'tools', { status: 'done' })
                    next = updateStep(next, 'security', { status: 'running' })
                    next = updateStep(next, 'performance', { status: 'running' })
                    next = updateStep(next, 'maintainability', { status: 'running' })
                    return next
                })
                break

            case 'security_done':
                setSecurityIssues(evt.issues)
                agentDone('security', evt.issues.length)
                break

            case 'performance_done':
                setPerfIssues(evt.issues)
                agentDone('performance', evt.issues.length)
                break

            case 'maintainability_done':
                setMaintIssues(evt.issues)
                agentDone('maintainability', evt.issues.length)
                break

            case 'synthesis_done':
                setWarnings(evt.warnings ?? [])
                setFinalIssues(evt.issues)
                setSummary(evt.summary)
                setFixedCode(evt.fixed_code ?? '')
                setSecurityIssues([])
                setPerfIssues([])
                setMaintIssues([])
                setSteps(s => updateStep(s, 'synthesizer', {
                    status: 'done',
                    detail: `${evt.issues.length} total issues`,
                }))
                break

            case 'error':
                setPhase('error')
                setErrorMsg(evt.detail)
                break

            case 'done':
                // fetch fixed_code — not in SSE, pull from full response later
                // for now mark complete
                setPhase('done')
                onDone()
                break
        }
    }

    // issues to show during streaming — pre-synthesis per-agent results
    const streamingIssues = [...securityIssues, ...perfIssues, ...maintIssues]
    // after synthesis — use final merged list, even when the checker left it empty
    const displayIssues = finalIssues ?? streamingIssues

    const step = (id: string) => steps.find(x => x.id === id)!
    const count = (sev: string) => displayIssues.filter(i => i.severity === sev && !isAdvice(i)).length

    function node(id: string) {
        const { label, status, detail } = step(id)
        return (
            <div key={id} className={`rounded-lg border px-3 py-2 text-center text-[13px] ${status === 'running' ? 'border-accent' : 'border-line'} ${status === 'waiting' ? 'text-muted' : ''}`}>
                <div className="font-medium">{status === 'done' && <span className="text-ok">✓ </span>}{label}</div>
                <div className={`text-[12px] ${status === 'running' ? 'text-accent animate-pulse' : 'text-muted'}`}>
                    {status === 'running' ? 'running…' : detail ?? (status === 'done' ? 'done' : 'waiting')}
                </div>
            </div>
        )
    }

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3 text-[13px]">
                <button onClick={onReset} className="text-muted hover:text-text">← Back</button>
                <span role="status" className="text-muted">
                    {phase === 'connecting' && 'Connecting to agents…'}
                    {phase === 'streaming' && 'Analysis in progress…'}
                    {phase === 'done' && 'Analysis complete'}
                </span>
            </div>

            {phase === 'error' && (
                <div role="alert" className="bg-flag border border-critical rounded-xl px-4 py-3 text-[13px]">
                    <p className="font-semibold text-critical mb-1">Something went wrong</p>
                    {errorMsg || 'Failed to connect to backend. Make sure the server is running on port 8000.'}
                </div>
            )}

            {(phase === 'connecting' || phase === 'streaming') && (
                <div className="bg-surface border border-line rounded-xl p-4 flex flex-col gap-2">
                    {phase === 'connecting' && (
                        <p className="text-center text-[13px] text-accent animate-pulse">Waking the server. The first request after a quiet spell takes a few seconds.</p>
                    )}
                    <div className="mx-auto w-full sm:w-1/2 grid grid-cols-2 gap-2">{node('language')}{node('tools')}</div>
                    <div className="text-center text-muted">↓</div>
                    <div className="grid sm:grid-cols-3 gap-2">{AGENT_IDS.map(node)}</div>
                    <div className="text-center text-muted">↓</div>
                    <div className="mx-auto w-full sm:w-1/2">{node('synthesizer')}</div>
                </div>
            )}

            {phase === 'done' && (
                <div className="bg-surface border border-line rounded-xl px-4 py-3 text-[13px] animate-fade-in-up">
                    <div className="flex flex-wrap justify-between gap-2">
                        <span><span className="text-ok">✓</span> Analysers → 3 agents → Checker → Synthesizer</span>
                        <span className="flex gap-3 font-medium">
                            <span className="text-critical">{count('critical')} critical</span>
                            <span className="text-high">{count('high')} high</span>
                            <span className="text-medium">{count('medium')} medium</span>
                            <span className="text-low">{count('low')} low</span>
                        </span>
                    </div>
                    {summary && <p className="mt-2 text-muted leading-relaxed">{summary}</p>}
                </div>
            )}

            {/* ── Degraded-run warnings: a tool or agent did not run, so results may be incomplete ── */}
            {warnings.length > 0 && (
                <div role="alert" className="text-[13px] bg-surface border border-medium rounded-xl px-4 py-3">
                    <p className="font-semibold text-medium mb-1">Results may be incomplete</p>
                    <ul className="list-disc pl-5 space-y-0.5">
                        {warnings.map((w, i) => <li key={i}>{w}</li>)}
                    </ul>
                </div>
            )}

            {(phase !== 'error' || displayIssues.length > 0) && (
                <Workbench example={!!replay}
                    code={request.code}
                    fixedCode={fixedCode}
                    language={language}
                    filename={request.filename ?? 'submitted code'}
                    issues={displayIssues}
                    done={phase === 'done'}
                />
            )}

            {phase === 'done' && (
                <div className="flex justify-center pb-8">
                    <button onClick={onReset} className="bg-btn text-btn-fg rounded-lg px-5 py-2 text-[13px] font-medium hover:opacity-90">
                        {replay ? 'Try your own code' : 'Review another file'}
                    </button>
                </div>
            )}
        </div>
    )
}
