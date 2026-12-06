import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import path from "node:path";

export type AsrTranscriptionResult = {
  text: string;
  tooQuiet: boolean;
};

type WorkerResponse = {
  id?: string | null;
  ready?: boolean;
  ok?: boolean;
  text?: string;
  tooQuiet?: boolean;
  error?: string;
};

type PendingRequest = {
  id: string;
  resolve: (value: AsrTranscriptionResult) => void;
  reject: (reason: Error) => void;
  timer: ReturnType<typeof setTimeout>;
};

type AsrWorkerSingleton = {
  proc: ChildProcessWithoutNullStreams;
  readyPromise: Promise<void>;
  buffer: string;
  current: PendingRequest | null;
  queue: Promise<void>;
};

const globalForAsr = globalThis as unknown as {
  __asrWorkerSingleton?: AsrWorkerSingleton;
};

const PYTHON_BIN = process.env.ASR_PYTHON_BIN || "python";
const WORKER_SCRIPT = path.join(process.cwd(), "scripts", "asr_transcribe.py");

function rejectCurrentAndClear(singleton: AsrWorkerSingleton, message: string) {
  if (singleton.current) {
    clearTimeout(singleton.current.timer);
    singleton.current.reject(new Error(message));
    singleton.current = null;
  }
  if (globalForAsr.__asrWorkerSingleton === singleton) {
    globalForAsr.__asrWorkerSingleton = undefined;
  }
}

function createAsrWorker(): AsrWorkerSingleton {
  const proc = spawn(PYTHON_BIN, [WORKER_SCRIPT, "--server"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      PYTHONUTF8: "1",
      PYTHONUNBUFFERED: "1",
    },
    windowsHide: true,
    stdio: ["pipe", "pipe", "pipe"],
  });

  let resolveReady!: () => void;
  let rejectReady!: (err: Error) => void;
  let settledReady = false;

  const readyPromise = new Promise<void>((resolve, reject) => {
    resolveReady = resolve;
    rejectReady = reject;
  });

  const readyTimer = setTimeout(() => {
    if (!settledReady) {
      settledReady = true;
      proc.kill();
      rejectReady(new Error("本地语音识别引擎初始化超时"));
    }
  }, 60000);

  const singleton: AsrWorkerSingleton = {
    proc,
    readyPromise,
    buffer: "",
    current: null,
    queue: Promise.resolve(),
  };

  let stderrTail = "";
  proc.stderr.setEncoding("utf8");
  proc.stderr.on("data", (chunk: string) => {
    stderrTail = (stderrTail + chunk).slice(-800);
  });

  proc.stdout.setEncoding("utf8");
  proc.stdout.on("data", (chunk: string) => {
    singleton.buffer += chunk;
    let newlineIdx = singleton.buffer.indexOf("\n");
    while (newlineIdx !== -1) {
      const line = singleton.buffer.slice(0, newlineIdx).trim();
      singleton.buffer = singleton.buffer.slice(newlineIdx + 1);
      newlineIdx = singleton.buffer.indexOf("\n");
      if (!line) continue;

      let msg: WorkerResponse;
      try {
        msg = JSON.parse(line) as WorkerResponse;
      } catch {
        continue;
      }

      if (msg.ready) {
        if (!settledReady) {
          settledReady = true;
          clearTimeout(readyTimer);
          resolveReady();
        }
        continue;
      }

      const active = singleton.current;
      if (active && (!msg.id || msg.id === active.id)) {
        clearTimeout(active.timer);
        singleton.current = null;
        if (msg.ok) {
          active.resolve({
            text: typeof msg.text === "string" ? msg.text : "",
            tooQuiet: Boolean(msg.tooQuiet),
          });
        } else {
          active.reject(new Error(msg.error || "语音识别失败"));
        }
      }
    }
  });

  proc.on("error", (err) => {
    clearTimeout(readyTimer);
    if (!settledReady) {
      settledReady = true;
      rejectReady(err);
    }
    rejectCurrentAndClear(singleton, err.message || "语音识别进程启动失败");
  });

  proc.on("exit", (code) => {
    clearTimeout(readyTimer);
    if (!settledReady) {
      settledReady = true;
      rejectReady(
        new Error(
          `语音识别进程提前退出 (code=${code ?? "null"})${stderrTail ? `: ${stderrTail}` : ""}`,
        ),
      );
    }
    rejectCurrentAndClear(singleton, `语音识别进程意外退出 (code=${code ?? "null"})`);
  });

  return singleton;
}

function getOrStartWorker(): AsrWorkerSingleton {
  if (globalForAsr.__asrWorkerSingleton && !globalForAsr.__asrWorkerSingleton.proc.killed) {
    return globalForAsr.__asrWorkerSingleton;
  }
  const worker = createAsrWorker();
  globalForAsr.__asrWorkerSingleton = worker;
  return worker;
}

export async function transcribeAudioFile(filePath: string): Promise<AsrTranscriptionResult> {
  const worker = getOrStartWorker();
  await worker.readyPromise;

  const task = worker.queue.then(
    () =>
      new Promise<AsrTranscriptionResult>((resolve, reject) => {
        if (worker.proc.killed || !worker.proc.stdin.writable) {
          reject(new Error("语音识别通道不可用"));
          return;
        }
        const id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        const timer = setTimeout(() => {
          if (worker.current?.id === id) {
            worker.current = null;
            reject(new Error("语音识别响应超时"));
          }
        }, 20000);

        worker.current = { id, resolve, reject, timer };
        worker.proc.stdin.write(`${JSON.stringify({ id, path: filePath })}\n`, "utf8", (err) => {
          if (err && worker.current?.id === id) {
            clearTimeout(timer);
            worker.current = null;
            reject(err);
          }
        });
      }),
  );

  worker.queue = task.then(
    () => undefined,
    () => undefined,
  );

  return task;
}
