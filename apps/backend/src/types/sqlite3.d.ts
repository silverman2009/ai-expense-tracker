declare module 'sqlite3' {
  export class Database {
    constructor(filename: string, mode?: number, callback?: (err: Error | null) => void);
    close(callback?: (err: Error | null) => void): void;
    exec(sql: string, callback?: (err: Error | null) => void): this;
    get(sql: string, params: any[], callback: (err: Error | null, row: any) => void): this;
    get(sql: string, callback: (err: Error | null, row: any) => void): this;
    all(sql: string, params: any[], callback: (err: Error | null, rows: any[]) => void): this;
    all(sql: string, callback: (err: Error | null, rows: any[]) => void): this;
    run(sql: string, params: any[], callback?: (this: RunResult, err: Error | null) => void): this;
    run(sql: string, callback?: (this: RunResult, err: Error | null) => void): this;
    prepare(sql: string, params?: any[], callback?: (err: Error | null) => void): Statement;
    prepare(sql: string, callback?: (err: Error | null) => void): Statement;
  }

  export class RunResult {
    lastID: number;
    changes: number;
  }

  export class Statement {
    run(params: any[], callback?: (this: RunResult, err: Error | null) => void): this;
    run(callback?: (this: RunResult, err: Error | null) => void): this;
    get(params: any[], callback: (err: Error | null, row: any) => void): this;
    get(callback: (err: Error | null, row: any) => void): this;
    all(params: any[], callback: (err: Error | null, rows: any[]) => void): this;
    all(callback: (err: Error | null, rows: any[]) => void): this;
    finalize(callback?: (err: Error | null) => void): void;
  }

  export const OPEN_READONLY: number;
  export const OPEN_READWRITE: number;
  export const OPEN_CREATE: number;
  export const OPEN_FULLMUTEX: number;
  export const OPEN_URI: number;
  export const OPEN_SHAREDCACHE: number;
  export const OPEN_PRIVATECACHE: number;
}
