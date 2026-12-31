/** Asks a person to confirm something that matters. components/dashboard/confirm.tsx shows the question. */
export type Question = { title: string; text: string; button: string; danger?: boolean };
type Asked = Question & { answer: (yes: boolean) => void };

let show: ((q: Asked) => void) | null = null;
export const onQuestion = (f: typeof show) => { show = f; };
export const askFirst = (q: Question) => new Promise<boolean>(answer => (show ? show({ ...q, answer }) : answer(window.confirm(`${q.title}\n\n${q.text}`))));
