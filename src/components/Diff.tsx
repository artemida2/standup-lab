// Пословное сравнение двух версий (LCS)
type Part = { t: string; k: 'same' | 'add' | 'del' }

export function diffWords(a: string, b: string): Part[] {
  const x = a.split(/(\s+)/).filter((s) => s.length)
  const y = b.split(/(\s+)/).filter((s) => s.length)
  const n = x.length
  const m = y.length
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--) dp[i][j] = x[i] === y[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
  const out: Part[] = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (x[i] === y[j]) out.push({ t: x[i++], k: 'same' }), j++
    else if (dp[i + 1][j] >= dp[i][j + 1]) out.push({ t: x[i++], k: 'del' })
    else out.push({ t: y[j++], k: 'add' })
  }
  while (i < n) out.push({ t: x[i++], k: 'del' })
  while (j < m) out.push({ t: y[j++], k: 'add' })
  return out
}

export function DiffView({ before, after, side }: { before: string; after: string; side: 'before' | 'after' }) {
  const parts = diffWords(before, after)
  return (
    <p className="text-[15px] leading-relaxed">
      {parts.map((p, i) =>
        p.k === 'same' ? (
          <span key={i}>{p.t}</span>
        ) : p.k === 'del' && side === 'before' ? (
          <del key={i} className="rounded-[3px] bg-brand-tint text-[#ad0f24] decoration-[#ad0f24]/40">
            {p.t}
          </del>
        ) : p.k === 'add' && side === 'after' ? (
          <ins key={i} className="rounded-[3px] bg-ok-tint text-[#087221] no-underline">
            {p.t}
          </ins>
        ) : null,
      )}
    </p>
  )
}
