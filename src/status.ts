export type LineIssues = Record<string, { severity: number; text: string }>;

/** Live line status, or null when TfL or the network did not answer. "No issues" and "not known" must
 *  never look the same: /api/status answers 200 with no lines and a reason when TfL fails. */
export async function readStatus(fetchImpl: typeof fetch = fetch): Promise<LineIssues | null> {
    try {
        const r = await fetchImpl('/api/status');
        if (!r.ok) return null;
        const body = (await r.json()) as { lines?: LineIssues; reason?: string };
        return body.lines && !body.reason ? body.lines : null;
    } catch {
        return null;
    }
}
