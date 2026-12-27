"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.initBuilderState = initBuilderState;
exports.getBuilderState = getBuilderState;
const STATES = new WeakMap();
function initBuilderState(target, state) {
    STATES.set(target, state);
    return state;
}
function getBuilderState(target) {
    const state = STATES.get(target);
    if (!state) {
        throw new TypeError("[ComponentsV2Builder] Builder state has not been initialised.");
    }
    return state;
}
//# sourceMappingURL=state.js.map