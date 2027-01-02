"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.initBuilderClass = initBuilderClass;
exports.createBuilder = createBuilder;
exports.initBuilderState = initBuilderState;
exports.getBuilderState = getBuilderState;
// The public builder supplies its constructor once. Internal templates and
// standalone collapsibles can then create children without importing their parent.
let Builder;
function initBuilderClass(ctor) {
    Builder = ctor;
}
function createBuilder(...args) {
    return new Builder(...args);
}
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