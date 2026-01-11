let ready = false;
export function markReady() {
    ready = true;
}
export function isReady() {
    return ready;
}
