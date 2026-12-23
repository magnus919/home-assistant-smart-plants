// Where the harness server listens. Set PORT to run the browser tests of two
// checkouts at the same time; serve-harness.mjs reads the same variable.
export const origin = `http://127.0.0.1:${process.env.PORT ?? 4179}`;
