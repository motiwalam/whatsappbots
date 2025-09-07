export const splitFirst = (t, d = ' ', n = 1) => {
    const s = t.split(d);
    const f = s.slice(0, n);
    const r = s.slice(n).join(d);

    return [...f, r]
}


export const indicesOf = (arr, c) => arr.map((v, i) => [v, i]).filter(([v]) => c == v).map(([_, i]) => i)
