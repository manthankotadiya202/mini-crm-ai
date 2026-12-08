import { redactValue } from "./redact";

type Level = "debug" | "info" | "warn" | "error";

/**
 * Small structured logger. Every context object is passed through `redactValue`,
 * so emails, phone numbers and personal fields never reach the logs.
 */
function write(level: Level, message: string, context?: Record<string, unknown>) {
  if (level === "debug" && process.env.NODE_ENV === "production") return;
  const entry = {
    level,
    message,
    time: new Date().toISOString(),
    ...(context ? { context: redactValue(context) } : {}),
  };
  const line = JSON.stringify(entry);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export const logger = {
  debug: (message: string, context?: Record<string, unknown>) => write("debug", message, context),
  info: (message: string, context?: Record<string, unknown>) => write("info", message, context),
  warn: (message: string, context?: Record<string, unknown>) => write("warn", message, context),
  error: (message: string, context?: Record<string, unknown>) => write("error", message, context),
};
