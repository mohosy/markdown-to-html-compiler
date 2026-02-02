export class LineReader {
  constructor(lines) {
    this.lines = lines;
    this.index = 0;
  }

  peek() {
    return this.lines[this.index];
  }

  next() {
    return this.lines[this.index++];
  }

  eof() {
    return this.index >= this.lines.length;
  }
}
