export type LogLevel = "debug" | "info" | "warn" | "error";

export type LogFields = Record<string, unknown>;

const LEVEL_ORDER: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

const REDACT_KEYS = [
  "password",
  "token",
  "accessToken",
  "refreshToken",
  "authorization",
  "cookie",
  "secret",
  "serviceRoleKey",
  "service_role",
  "SUPABASE_SERVICE_ROLE_KEY",
  "AUTH_SESSION_SECRET",
];

function redact(value: unknown, key?: string): unknown {
  if (key && REDACT_KEYS.some((item) => key.toLowerCase().includes(item.toLowerCase()))) {
    return "[redacted]";
  }
  if (Array.isArray(value)) {
    return value.map((item) => redact(item));
  }
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).map(([childKey, child]) => [
      childKey,
      redact(child, childKey),
    ]);
    return Object.fromEntries(entries);
  }
  return value;
}

function currentLevel(): LogLevel {
  const raw = process.env.LOG_LEVEL;
  if (raw === "debug" || raw === "info" || raw === "warn" || raw === "error") {
    return raw;
  }
  return "info";
}

export type Logger = {
  debug: (message: string, fields?: LogFields) => void;
  info: (message: string, fields?: LogFields) => void;
  warn: (message: string, fields?: LogFields) => void;
  error: (message: string, fields?: LogFields) => void;
  child: (bindings: LogFields) => Logger;
};

function write(level: LogLevel, message: string, fields: LogFields, bindings: LogFields): void {
  if (LEVEL_ORDER[level] < LEVEL_ORDER[currentLevel()]) {
    return;
  }
  const record = {
    level,
    message,
    time: new Date().toISOString(),
    ...((redact({ ...bindings, ...fields }) as LogFields) ?? {}),
  };
  const line = JSON.stringify(record);
  if (level === "error") {
    console.error(line);
    return;
  }
  if (level === "warn") {
    console.warn(line);
    return;
  }
  console.log(line);
}

export function createLogger(bindings: LogFields = {}): Logger {
  return {
    debug: (message, fields = {}) => write("debug", message, fields, bindings),
    info: (message, fields = {}) => write("info", message, fields, bindings),
    warn: (message, fields = {}) => write("warn", message, fields, bindings),
    error: (message, fields = {}) => write("error", message, fields, bindings),
    child: (childBindings) => createLogger({ ...bindings, ...childBindings }),
  };
}

export const logger = createLogger({ service: "rizdom" });

export function redactForTest(fields: LogFields): unknown {
  return redact(fields);
}
