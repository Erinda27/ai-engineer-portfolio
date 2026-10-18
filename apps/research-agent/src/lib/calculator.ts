/**
 * Safe arithmetic evaluator (recursive-descent parser). Never uses `eval` or
 * `Function`, so model-provided expressions cannot execute code.
 *
 * Grammar:
 *   expr   := term (("+" | "-") term)*
 *   term   := power (("*" | "/" | "%") power)*
 *   power  := unary ("^" power)?           // right-associative
 *   unary  := ("-" | "+") unary | call
 *   call   := ident "(" expr ("," expr)* ")" | ident | number | "(" expr ")"
 */

const FUNCTIONS: Record<string, (...args: number[]) => number> = {
  sqrt: Math.sqrt,
  abs: Math.abs,
  round: Math.round,
  floor: Math.floor,
  ceil: Math.ceil,
  ln: Math.log,
  log: Math.log10,
  log2: Math.log2,
  exp: Math.exp,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  min: Math.min,
  max: Math.max,
  pow: Math.pow,
};
const CONSTANTS: Record<string, number> = { pi: Math.PI, e: Math.E };

export class CalcError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CalcError";
  }
}

type Token = { t: "num"; v: number } | { t: "id"; v: string } | { t: "op"; v: string };

function lex(src: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i]!;
    if (/\s/.test(ch)) {
      i++;
    } else if (/[0-9.]/.test(ch)) {
      const m = src.slice(i).match(/^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i);
      if (!m) throw new CalcError(`Invalid number at position ${i + 1}.`);
      tokens.push({ t: "num", v: Number(m[0]) });
      i += m[0].length;
    } else if (/[a-z]/i.test(ch)) {
      const m = src.slice(i).match(/^[a-z][a-z0-9]*/i)!;
      tokens.push({ t: "id", v: m[0].toLowerCase() });
      i += m[0].length;
    } else if ("+-*/%^(),".includes(ch)) {
      tokens.push({ t: "op", v: ch });
      i++;
    } else {
      throw new CalcError(`Unexpected character "${ch}".`);
    }
  }
  return tokens;
}

/** Evaluate an arithmetic expression. Throws `CalcError` with a readable message. */
export function evaluate(expression: string): number {
  if (expression.length > 300) throw new CalcError("Expression is too long (max 300 characters).");
  const tokens = lex(expression.replace(/×/g, "*").replace(/÷/g, "/"));
  if (tokens.length === 0) throw new CalcError("Expression is empty.");
  let pos = 0;
  let depth = 0;

  const peek = () => tokens[pos];
  const isOp = (v: string) => peek()?.t === "op" && peek()!.v === v;
  const expect = (v: string) => {
    if (!isOp(v)) throw new CalcError(`Expected "${v}".`);
    pos++;
  };

  function expr(): number {
    if (++depth > 100) throw new CalcError("Expression is nested too deeply.");
    let v = term();
    while (isOp("+") || isOp("-")) v = tokens[pos++]!.v === "+" ? v + term() : v - term();
    depth--;
    return v;
  }
  function term(): number {
    let v = power();
    while (isOp("*") || isOp("/") || isOp("%")) {
      const op = tokens[pos++]!.v;
      const r = power();
      if ((op === "/" || op === "%") && r === 0) throw new CalcError("Division by zero.");
      v = op === "*" ? v * r : op === "/" ? v / r : v % r;
    }
    return v;
  }
  function power(): number {
    const base = unary();
    if (isOp("^")) {
      pos++;
      return Math.pow(base, power());
    }
    return base;
  }
  function unary(): number {
    if (isOp("-")) {
      pos++;
      return -unary();
    }
    if (isOp("+")) {
      pos++;
      return unary();
    }
    return primary();
  }
  function primary(): number {
    const tok = peek();
    if (!tok) throw new CalcError("Unexpected end of expression.");
    if (tok.t === "num") {
      pos++;
      return tok.v;
    }
    if (tok.t === "op" && tok.v === "(") {
      pos++;
      const v = expr();
      expect(")");
      return v;
    }
    if (tok.t === "id") {
      pos++;
      if (isOp("(")) {
        // Own-property check: "constructor" etc. must not resolve via Object.prototype.
        const fn = Object.hasOwn(FUNCTIONS, tok.v) ? FUNCTIONS[tok.v] : undefined;
        if (!fn) throw new CalcError(`Unknown function "${tok.v}".`);
        pos++;
        const args = [expr()];
        while (isOp(",")) {
          pos++;
          args.push(expr());
        }
        expect(")");
        return fn(...args);
      }
      const c = Object.hasOwn(CONSTANTS, tok.v) ? CONSTANTS[tok.v] : undefined;
      if (c === undefined) throw new CalcError(`Unknown name "${tok.v}".`);
      return c;
    }
    throw new CalcError(`Unexpected "${tok.v}".`);
  }

  const result = expr();
  if (pos < tokens.length) throw new CalcError(`Unexpected "${tokens[pos]!.v}" after end of expression.`);
  if (!Number.isFinite(result)) throw new CalcError("Result is not a finite number.");
  return result;
}
