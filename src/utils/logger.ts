/** 日志封装（开发态） */
const isDev = import.meta.env?.DEV ?? false;

export const logger = {
  info(msg: string, ...args: unknown[]) {
    if (isDev) console.info(`[INFO] ${msg}`, ...args);
  },
  warn(msg: string, ...args: unknown[]) {
    console.warn(`[WARN] ${msg}`, ...args);
  },
  error(msg: string, ...args: unknown[]) {
    console.error(`[ERROR] ${msg}`, ...args);
  },
  debug(msg: string, ...args: unknown[]) {
    if (isDev) console.debug(`[DEBUG] ${msg}`, ...args);
  },
};
