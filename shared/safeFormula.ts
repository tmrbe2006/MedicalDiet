/**
 * Safe Mathematical Expression Parser & Evaluator (Recursive Descent)
 * Zero eval() / zero new Function() — immune to code injection.
 * Supports: + - * / ^ ( ) unary +/-, variables, constants (pi, e),
 * and functions: sqrt, pow, abs, round, min, max, log, log10, ln, exp, floor, ceil.
 */

export interface FormulaVariable {
  key: string;
  labelAr: string;
  labelEn: string;
  unit: string;
  defaultValue: number;
  min?: number;
  max?: number;
}

export interface FormulaRange {
  min: number | null;
  max: number | null;
  labelAr: string;
  labelEn: string;
  status: 'normal' | 'warning' | 'alert';
}

export interface CustomEquationDef {
  id: string;
  nameAr: string;
  nameEn: string;
  category: string;
  descriptionAr: string;
  descriptionEn: string;
  formula: string;
  unit: string;
  reference: string;
  variables: FormulaVariable[];
  ranges: FormulaRange[];
  isActive?: boolean;
  createdAt?: string;
}

type Token =
  | { type: 'num'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'comma' }
  | { type: 'eof' };

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < input.length && /[0-9.]/.test(input[i])) {
        numStr += input[i++];
      }
      const value = Number(numStr);
      if (!Number.isFinite(value)) {
        throw new Error(`Invalid number: ${numStr}`);
      }
      tokens.push({ type: 'num', value });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let ident = '';
      while (i < input.length && /[a-zA-Z0-9_]/.test(input[i])) {
        ident += input[i++];
      }
      tokens.push({ type: 'ident', value: ident });
      continue;
    }
    if (ch === '(') { tokens.push({ type: 'lparen' }); i++; continue; }
    if (ch === ')') { tokens.push({ type: 'rparen' }); i++; continue; }
    if (ch === ',') { tokens.push({ type: 'comma' }); i++; continue; }
    if ('+-*/^'.includes(ch)) { tokens.push({ type: 'op', value: ch }); i++; continue; }
    throw new Error(`Unexpected character "${ch}" at position ${i + 1}`);
  }
  tokens.push({ type: 'eof' });
  return tokens;
}

const FUNCTIONS: Record<string, (...args: number[]) => number> = {
  sqrt: (x) => Math.sqrt(x),
  abs: (x) => Math.abs(x),
  round: (x, d = 0) => {
    const f = 10 ** Math.max(0, Math.min(6, Math.round(d)));
    return Math.round((x + Number.EPSILON) * f) / f;
  },
  floor: (x) => Math.floor(x),
  ceil: (x) => Math.ceil(x),
  pow: (a, b) => Math.pow(a, b),
  min: (...args) => Math.min(...args),
  max: (...args) => Math.max(...args),
  ln: (x) => Math.log(x),
  log: (x) => Math.log(x),
  log10: (x) => Math.log10(x),
  exp: (x) => Math.exp(x),
};

export function evaluateSafeFormula(
  expression: string,
  variables: Record<string, number>,
): { value: number | null; error: string | null } {
  if (!expression || !expression.trim()) {
    return { value: null, error: 'Formula is empty' };
  }
  try {
    const tokens = tokenize(expression);
    let pos = 0;

    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    const parseExpr = (): number => {
      let left = parseTerm();
      while (peek().type === 'op' && (peek() as { type: 'op'; value: string }).value.match(/^[+-]$/)) {
        const op = (consume() as { type: 'op'; value: string }).value;
        const right = parseTerm();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    };

    const parseTerm = (): number => {
      let left = parsePower();
      while (peek().type === 'op' && (peek() as { type: 'op'; value: string }).value.match(/^[*/]$/)) {
        const op = (consume() as { type: 'op'; value: string }).value;
        const right = parsePower();
        if (op === '/') {
          if (right === 0) throw new Error('Division by zero');
          left = left / right;
        } else {
          left = left * right;
        }
      }
      return left;
    };

    const parsePower = (): number => {
      let base = parseUnary();
      if (peek().type === 'op' && (peek() as { type: 'op'; value: string }).value === '^') {
        consume();
        const exp = parsePower();
        base = Math.pow(base, exp);
      }
      return base;
    };

    const parseUnary = (): number => {
      const t = peek();
      if (t.type === 'op' && t.value === '+') { consume(); return parseUnary(); }
      if (t.type === 'op' && t.value === '-') { consume(); return -parseUnary(); }
      return parsePrimary();
    };

    const parsePrimary = (): number => {
      const t = peek();
      if (t.type === 'num') {
        consume();
        return t.value;
      }
      if (t.type === 'lparen') {
        consume();
        const val = parseExpr();
        if (peek().type !== 'rparen') throw new Error('Missing closing parenthesis ")"');
        consume();
        return val;
      }
      if (t.type === 'ident') {
        consume();
        const name = t.value;
        if (peek().type === 'lparen') {
          const fn = FUNCTIONS[name.toLowerCase()];
          if (!fn) throw new Error(`Unknown function "${name}"`);
          consume(); // '('
          const args: number[] = [];
          if (peek().type !== 'rparen') {
            args.push(parseExpr());
            while (peek().type === 'comma') {
              consume();
              args.push(parseExpr());
            }
          }
          if (peek().type !== 'rparen') throw new Error(`Missing ")" after ${name}(...)`);
          consume();
          return fn(...args);
        }
        if (name.toLowerCase() === 'pi') return Math.PI;
        if (name.toLowerCase() === 'e') return Math.E;
        if (Object.prototype.hasOwnProperty.call(variables, name)) {
          const val = Number(variables[name]);
          if (!Number.isFinite(val)) throw new Error(`Variable "${name}" must be a valid number`);
          return val;
        }
        throw new Error(`Unknown variable "${name}"`);
      }
      throw new Error('Unexpected token in formula');
    };

    const result = parseExpr();
    if (peek().type !== 'eof') throw new Error('Unexpected trailing characters in formula');
    if (!Number.isFinite(result)) return { value: null, error: 'Result is not a finite number' };
    return { value: Math.round((result + Number.EPSILON) * 10000) / 10000, error: null };
  } catch (err) {
    return { value: null, error: (err as Error).message };
  }
}

export function extractFormulaVariables(expression: string): string[] {
  try {
    const tokens = tokenize(expression);
    const seen = new Set<string>();
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      if (t.type === 'ident') {
        const next = tokens[i + 1];
        if (next && next.type === 'lparen') continue; // function call
        const lower = t.value.toLowerCase();
        if (lower === 'pi' || lower === 'e') continue;
        seen.add(t.value);
      }
    }
    return Array.from(seen);
  } catch {
    return [];
  }
}

export function classifyFormulaResult(value: number | null, ranges: FormulaRange[]): FormulaRange | null {
  if (value === null || !Array.isArray(ranges)) return null;
  for (const r of ranges) {
    const minOk = r.min === null || r.min === undefined || value >= r.min;
    const maxOk = r.max === null || r.max === undefined || value <= r.max;
    if (minOk && maxOk) return r;
  }
  return null;
}
