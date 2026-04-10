// Undo/Redo system using command pattern

export class History {
  constructor(maxSteps = 50) {
    this.undoStack = [];
    this.redoStack = [];
    this.maxSteps = maxSteps;
    this.listeners = [];
  }

  push(state) {
    this.undoStack.push(JSON.stringify(state));
    if (this.undoStack.length > this.maxSteps) {
      this.undoStack.shift();
    }
    this.redoStack = [];
    this.notify();
  }

  undo() {
    if (this.undoStack.length === 0) return null;
    const state = this.undoStack.pop();
    this.redoStack.push(state);
    this.notify();
    return JSON.parse(state);
  }

  redo() {
    if (this.redoStack.length === 0) return null;
    const state = this.redoStack.pop();
    this.undoStack.push(state);
    this.notify();
    return JSON.parse(state);
  }

  canUndo() {
    return this.undoStack.length > 0;
  }

  canRedo() {
    return this.redoStack.length > 0;
  }

  onChange(fn) {
    this.listeners.push(fn);
  }

  notify() {
    this.listeners.forEach(fn => fn({
      canUndo: this.canUndo(),
      canRedo: this.canRedo()
    }));
  }

  clear() {
    this.undoStack = [];
    this.redoStack = [];
    this.notify();
  }
}
