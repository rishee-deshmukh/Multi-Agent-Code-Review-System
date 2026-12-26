import { useState } from 'react'

const REPO = 'https://github.com/rishee-deshmukh/Multi-Agent-Code-Review-System'
const THEMES = ['system', 'light', 'dark', 'amoled'] as const

function applyTheme(theme: string) {
    if (theme === 'system') delete document.documentElement.dataset.theme
    else document.documentElement.dataset.theme = theme
    try { localStorage.setItem('theme', theme) } catch { /* storage blocked: lasts for this visit only */ }
}

export default function Header() {
    const [theme, setTheme] = useState(document.documentElement.dataset.theme ?? 'system')

    return (
        <header className="sticky top-0 z-50 flex items-center justify-between gap-3 px-4 sm:px-6 h-14 border-b border-line bg-[color:color-mix(in_srgb,var(--bg)_60%,transparent)] backdrop-blur-md">
            <span className="text-[14px] font-semibold whitespace-nowrap"><span className="text-accent">◆</span> Code Review</span>
            <nav className="flex items-center gap-3 sm:gap-5 text-[13px] text-muted">
                <a className="hover:text-text" href={`${REPO}/blob/main/evaluation/README.md`} target="_blank" rel="noreferrer">Evaluation</a>
                <a className="hover:text-text" href={REPO} target="_blank" rel="noreferrer">GitHub</a>
                <select
                    aria-label="Theme"
                    value={theme}
                    onChange={e => { setTheme(e.target.value); applyTheme(e.target.value) }}
                    className="bg-surface text-text border border-line rounded-lg px-2 py-1 capitalize cursor-pointer"
                >
                    {THEMES.map(t => <option key={t} value={t}>{t === 'amoled' ? 'AMOLED' : t[0].toUpperCase() + t.slice(1)}</option>)}
                </select>
            </nav>
        </header>
    )
}
