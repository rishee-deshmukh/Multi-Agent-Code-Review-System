import { Language } from './types.ts'

export type Token = { text: string; cls?: string }

const KEYWORDS: Record<Language, string> = {
    python: 'and|as|assert|async|await|break|class|continue|def|del|elif|else|except|False|finally|for|from|global|if|import|in|is|lambda|None|nonlocal|not|or|pass|raise|return|True|try|while|with|yield',
    javascript: 'async|await|break|case|catch|class|const|continue|default|delete|do|else|export|extends|false|finally|for|from|function|if|import|in|instanceof|let|new|null|of|return|switch|this|throw|true|try|typeof|undefined|var|void|while|yield',
}

// shortcut: regex tokens, not a parser (a quote inside a JS regex literal mis-colours that line); use a highlighter library if more languages arrive.
const COMMENT: Record<Language, string> = { python: '#.*', javascript: '\\/\\/.*|\\/\\*[\\s\\S]*?\\*\\/' }
const QUOTED = `"(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*'`
const STRING: Record<Language, string> = {
    python: `"""[\\s\\S]*?"""|'''[\\s\\S]*?'''|${QUOTED}`,
    javascript: `\`(?:\\\\.|[^\`\\\\])*\`|${QUOTED}`,
}

// Literal class names: Tailwind only generates classes it can find as whole strings.
const CLASS: Record<string, string> = { com: 'text-syn-com', str: 'text-syn-str', kw: 'text-syn-kw', fn: 'text-syn-fn' }

/** Tokenises the whole file first, so multi-line strings keep their colour, then splits into lines. */
export function highlight(code: string, language: Language): Token[][] {
    const pattern = new RegExp(
        `(?<com>${COMMENT[language]})|(?<str>${STRING[language]})|(?<kw>\\b(?:${KEYWORDS[language]})\\b)|(?<fn>\\b[A-Za-z_]\\w*(?=\\())`, 'g')
    const lines: Token[][] = [[]]
    const push = (text: string, cls?: string) =>
        text.split('\n').forEach((part, i) => {
            if (i > 0) lines.push([])
            if (part) lines[lines.length - 1].push({ text: part, cls })
        })

    let end = 0
    for (const match of code.matchAll(pattern)) {
        push(code.slice(end, match.index))
        const kind = Object.entries(match.groups!).find(([, value]) => value !== undefined)![0]
        push(match[0], CLASS[kind])
        end = match.index! + match[0].length
    }
    push(code.slice(end))
    return lines
}

if (import.meta.env.DEV) {
    const sample = 'def f():\n    """a # b\n    c"""'
    const out = highlight(sample, 'python')
    console.assert(out.map(l => l.map(t => t.text).join('')).join('\n') === sample, 'highlight must not change the code')
    console.assert(out.length === 3 && out[2][0].cls === 'text-syn-str', 'multi-line strings stay strings')
}
