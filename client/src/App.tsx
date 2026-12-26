import { useState } from 'react'
import Header from './components/Header.tsx'
import CodeInput from './components/CodeInput.tsx'
import ProgressPanel from './components/ProgressPanel.tsx'
import { ReviewRequest, StreamEvent } from './types.ts'
import demo from './demo.json' // a real review of examples/sample.py, saved from /stream

type AppState = 'idle' | 'streaming' | 'done'

export default function App() {
    const [appState, setAppState] = useState<AppState>('idle')
    const [request, setRequest] = useState<ReviewRequest | null>(null)

    const [isDemo, setIsDemo] = useState(false)

    function showDemo() {
        setIsDemo(true)
        setRequest({ code: demo.code, filename: 'sample.py', language: 'python' })
        setAppState('streaming')
    }

    function handleSubmit(req: ReviewRequest) {
        setIsDemo(false)
        setRequest(req)
        setAppState('streaming')
    }

    function handleReset() {
        setRequest(null)
        setAppState('idle')
    }

    return (
        <div className="min-h-screen flex flex-col">
            <Header />

            <main className="flex-1 flex flex-col items-center px-4 py-10">

                {/* ── Page 1: Landing ── */}
                {appState === 'idle' && (
                    <div className="hero-glow self-stretch -mx-4 -mt-24 px-4 pt-[120px] flex justify-center">
                    <div className="w-full max-w-3xl text-center animate-fade-in-up">
                        <span className="inline-block border border-line rounded-full px-3 py-1 text-[12px] text-muted">
                            Python and JavaScript
                        </span>
                        <h1 className="text-[28px] sm:text-[36px] font-semibold tracking-tight leading-tight mt-4 mb-2">
                            Code review with three AI agents
                        </h1>
                        <p className="text-muted text-[14px] mb-8">
                            Static analysers run first. Security, performance and maintainability agents then review in parallel.
                        </p>
                        <CodeInput onSubmit={handleSubmit} onExample={showDemo} />
                    </div>
                    </div>
                )}

                {/* ── Page 2: Results ── */}
                {(appState === 'streaming' || appState === 'done') && request && (
                    <div className="w-full max-w-6xl animate-fade-in-up">
                        {isDemo && (
                            <p className="mb-4 text-center text-[13px] text-muted">
                                Replay of a saved, real review, sped up. A live review takes about 10 seconds. No code is sent to the server.
                            </p>
                        )}
                        <ProgressPanel
                            request={request}
                            onReset={handleReset}
                            onDone={() => setAppState('done')}
                            replay={isDemo ? demo.events as StreamEvent[] : undefined}
                        />
                    </div>
                )}

            </main>
        </div>
    )
}
