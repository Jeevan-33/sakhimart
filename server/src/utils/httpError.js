// throw httpError(403, 'Message') inside controllers; the central handler sends it as JSON
export const httpError = (status, message) => Object.assign(new Error(message), { status });
