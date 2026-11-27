export type LogLevel = "info" | "warn" | "error";

export type LogFields = Record<string, unknown>;

/** Writes one JSON object per line. Never pass secrets or request bodies. */
function write(level: LogLevel, message: string, fields: LogFields = {}): void {
  const line = JSON.stringify({
    ...fields,
    timestamp: new Date().toISOString(),
    level,
    message,
  });

  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.log(line);
  }
}

export const logger = {
  info: (message: string, fields?: LogFields) => write("info", message, fields),
  warn: (message: string, fields?: LogFields) => write("warn", message, fields),
  error: (message: string, fields?: LogFields) =>
    write("error", message, fields),
};
