// ── GST Formula Engine & Safe Expression Evaluator ──
// Complies with GST-PRD.md Section 4 F4:
// Custom computed columns: formula builder UI -> col A operator (+ - * /) col B | constant,
// chainable, functions ROUND(x,2), ABS(x).
// NO eval() or Function() constructor! Safe tokenizer & recursive descent evaluator.

export interface CustomFormulaColumn {
  id: string; // e.g. "calc_eff_tax_pct"
  name: string;
  type: "formula";
  expr: string; // e.g. "total_tax / taxable_value * 100"
  format: "currency" | "number" | "percentage" | "text";
  width?: number;
  minWidth?: number;
  pinned?: "left" | "right";
  visible: boolean;
  align?: "left" | "center" | "right";
  isNumeric?: boolean;
}

// 3 Normative Presets shipped out of the box per GST-PRD.md F4
export const FORMULA_PRESETS: Array<{
  name: string;
  expr: string;
  format: "currency" | "number" | "percentage" | "text";
  description: string;
}> = [
  {
    name: "Effective Tax %",
    expr: "total_tax / taxable_value * 100",
    format: "percentage",
    description: "Calculates the blended tax percentage realized on taxable value",
  },
  {
    name: "Taxable + Tax check",
    expr: "taxable_value + total_tax",
    format: "currency",
    description: "Cross-checks that taxable value plus tax heads equal invoice gross",
  },
  {
    name: "Avg Item Value",
    expr: "taxable_value / total_qty",
    format: "currency",
    description: "Average taxable realized value per quantity unit",
  },
];

// Token Types for the Safe Formula Parser
type TokenType = "NUMBER" | "IDENTIFIER" | "OP" | "LPAREN" | "RPAREN" | "COMMA";

interface Token {
  type: TokenType;
  value: string;
}

/**
 * Tokenize a formula expression string
 */
function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const s = expr.trim();

  while (i < s.length) {
    const ch = s[i];

    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if (ch === "(") {
      tokens.push({ type: "LPAREN", value: "(" });
      i++;
      continue;
    }

    if (ch === ")") {
      tokens.push({ type: "RPAREN", value: ")" });
      i++;
      continue;
    }

    if (ch === ",") {
      tokens.push({ type: "COMMA", value: "," });
      i++;
      continue;
    }

    if (ch === "+" || ch === "-" || ch === "*" || ch === "/" || ch === "×" || ch === "÷") {
      const op = ch === "×" ? "*" : ch === "÷" ? "/" : ch;
      tokens.push({ type: "OP", value: op });
      i++;
      continue;
    }

    // Number literal
    if (/[0-9]/.test(ch) || (ch === "." && /[0-9]/.test(s[i + 1] || ""))) {
      let numStr = "";
      while (i < s.length && (/[0-9]/.test(s[i]) || s[i] === ".")) {
        numStr += s[i];
        i++;
      }
      tokens.push({ type: "NUMBER", value: numStr });
      continue;
    }

    // Identifier / Column name / Function name (e.g. ROUND, ABS, total_tax, taxable_value)
    if (/[a-zA-Z_]/.test(ch)) {
      let ident = "";
      while (i < s.length && /[a-zA-Z0-9_]/.test(s[i])) {
        ident += s[i];
        i++;
      }
      tokens.push({ type: "IDENTIFIER", value: ident });
      continue;
    }

    // Unrecognized character: skip
    i++;
  }

  return tokens;
}

/**
 * Recursive descent safe mathematical expression evaluator
 * Supports +, -, *, /, parenthesis, and functions ROUND(x, n) and ABS(x)
 */
class FormulaEvaluator {
  private tokens: Token[];
  private pos = 0;
  private rowData: Record<string, any>;

  constructor(tokens: Token[], rowData: Record<string, any>) {
    this.tokens = tokens;
    this.rowData = rowData;
  }

  private peek(): Token | undefined {
    return this.tokens[this.pos];
  }

  private consume(): Token {
    return this.tokens[this.pos++];
  }

  public parse(): number {
    if (this.tokens.length === 0) return 0;
    const res = this.parseExpression();
    return Number.isFinite(res) ? res : 0;
  }

  // Expression: Term (('+' | '-') Term)*
  private parseExpression(): number {
    let left = this.parseTerm();

    while (this.peek() && (this.peek()!.value === "+" || this.peek()!.value === "-")) {
      const op = this.consume().value;
      const right = this.parseTerm();
      if (op === "+") left = left + right;
      else left = left - right;
    }

    return left;
  }

  // Term: Factor (('*' | '/') Factor)*
  private parseTerm(): number {
    let left = this.parseFactor();

    while (this.peek() && (this.peek()!.value === "*" || this.peek()!.value === "/")) {
      const op = this.consume().value;
      const right = this.parseFactor();
      if (op === "*") {
        left = left * right;
      } else {
        // Prevent division by zero
        left = right === 0 ? 0 : left / right;
      }
    }

    return left;
  }

  // Factor: ('+' | '-')? Primary
  private parseFactor(): number {
    if (this.peek() && (this.peek()!.value === "+" || this.peek()!.value === "-")) {
      const op = this.consume().value;
      const val = this.parsePrimary();
      return op === "-" ? -val : val;
    }
    return this.parsePrimary();
  }

  // Primary: NUMBER | IDENTIFIER | FunctionCall | '(' Expression ')'
  private parsePrimary(): number {
    const token = this.peek();
    if (!token) return 0;

    if (token.type === "NUMBER") {
      this.consume();
      return parseFloat(token.value) || 0;
    }

    if (token.type === "LPAREN") {
      this.consume(); // (
      const val = this.parseExpression();
      if (this.peek() && this.peek()!.type === "RPAREN") {
        this.consume(); // )
      }
      return val;
    }

    if (token.type === "IDENTIFIER") {
      const ident = this.consume().value;
      const upperIdent = ident.toUpperCase();

      // Check if it's a function call e.g. ROUND(...) or ABS(...)
      if (this.peek() && this.peek()!.type === "LPAREN") {
        this.consume(); // (
        if (upperIdent === "ROUND") {
          const arg1 = this.parseExpression();
          let decimals = 2;
          if (this.peek() && this.peek()!.type === "COMMA") {
            this.consume(); // ,
            decimals = this.parseExpression();
          }
          if (this.peek() && this.peek()!.type === "RPAREN") this.consume(); // )
          const factor = Math.pow(10, Math.max(0, Math.round(decimals)));
          return Math.round(arg1 * factor) / factor;
        }

        if (upperIdent === "ABS") {
          const arg1 = this.parseExpression();
          if (this.peek() && this.peek()!.type === "RPAREN") this.consume(); // )
          return Math.abs(arg1);
        }

        // Generic fallback for unknown functions: evaluate arguments inside
        const arg1 = this.parseExpression();
        if (this.peek() && this.peek()!.type === "RPAREN") this.consume();
        return arg1;
      }

      // It's a column identifier from the row data
      const rawVal = this.rowData[ident];
      if (typeof rawVal === "number") return rawVal;
      if (typeof rawVal === "string") {
        const parsed = parseFloat(rawVal);
        return isNaN(parsed) ? 0 : parsed;
      }
      return 0;
    }

    this.consume();
    return 0;
  }
}

/**
 * Safely evaluates a formula expression against a row's numeric values.
 * Returns 0 on any syntax or evaluation error without throwing.
 */
export function evaluateFormula(expr: string, rowData: Record<string, any>): number {
  if (!expr || typeof expr !== "string") return 0;
  try {
    const tokens = tokenize(expr);
    const evaluator = new FormulaEvaluator(tokens, rowData);
    const result = evaluator.parse();
    return Number.isFinite(result) ? result : 0;
  } catch (err) {
    return 0;
  }
}

/**
 * Formats a calculated numeric value according to its format specification
 */
export function formatFormulaValue(
  value: number | string | null | undefined,
  format: "currency" | "number" | "percentage" | "text"
): string {
  if (value === null || value === undefined) return "-";
  const num = typeof value === "number" ? value : parseFloat(String(value));

  if (isNaN(num)) return String(value);

  switch (format) {
    case "currency":
      return `₹${num.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    case "percentage":
      return `${num.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}%`;
    case "number":
      return num.toLocaleString("en-IN", {
        minimumFractionDigits: Number.isInteger(num) ? 0 : 2,
        maximumFractionDigits: 2,
      });
    case "text":
    default:
      return String(num);
  }
}
