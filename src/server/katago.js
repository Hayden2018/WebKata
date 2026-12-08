import EventEmitter from 'events'
import fs from 'fs'
import path from 'path'
import { execFile } from 'child_process'

const DEFAULT_FOLDER_NAME = 'katago-v1.12.4-cuda11.2-windows-x64'
const SIZES = ['6B', '10B', '18B']

function resolveEngineDir() {
    if (process.env.KATAGO_DIR) {
        return path.resolve(process.env.KATAGO_DIR)
    }
    return path.resolve(process.cwd(), DEFAULT_FOLDER_NAME)
}

function getEnginePaths(engineDir) {
    const exeName = process.platform === 'win32' ? 'katago.exe' : 'katago'
    return {
        engineDir,
        enginePath: process.env.KATAGO_BIN || path.join(engineDir, exeName),
        engineCfg: process.env.KATAGO_CFG || path.join(engineDir, 'analysis_example.cfg'),
        weightFile: {
            '6B': path.join(engineDir, 'b6c96-10000.txt.gz'),
            '10B': path.join(engineDir, 'b10c128-11500.txt.gz'),
            '18B': path.join(engineDir, 'b18c384-13500.bin.gz'),
        },
    }
}

function getManager() {
    if (!globalThis.__webkataEngineManager) {
        const emitter = new EventEmitter()
        emitter.setMaxListeners(0)
        globalThis.__webkataEngineManager = {
            emitter,
            engines: {},
            stdoutBuffers: { '6B': '', '10B': '', '18B': '' },
            stderrBuffers: { '6B': '', '10B': '', '18B': '' },
            queryCache: { '6B': {}, '10B': {}, '18B': {} },
            started: false,
            shuttingDown: false,
            hooksRegistered: false,
        }
    }
    return globalThis.__webkataEngineManager
}

function flushJsonLines(mgr, bufferMap, size, chunk) {
    bufferMap[size] += chunk.toString('utf8')
    const lines = bufferMap[size].split(/\r?\n/)
    bufferMap[size] = lines.pop() ?? ''

    for (const rawLine of lines) {
        const line = rawLine.trim()
        if (!line || !line.startsWith('{')) continue
        try {
            const result = JSON.parse(line)
            if (result && result.id) {
                delete mgr.queryCache[size][result.id]
                mgr.emitter.emit(result.id, result)
            }
        } catch {
            // Ignore non-JSON engine log lines
        }
    }
}

function spawnEngine(mgr, paths, size) {
    if (mgr.shuttingDown) return null

    if (!fs.existsSync(paths.enginePath)) {
        console.error(`[WebKata] KataGo executable not found at ${paths.enginePath}`)
        return null
    }

    mgr.stdoutBuffers[size] = ''
    mgr.stderrBuffers[size] = ''

    const child = execFile(
        paths.enginePath,
        ['analysis', '-config', paths.engineCfg, '-model', paths.weightFile[size]],
        { cwd: paths.engineDir, maxBuffer: 50 * 1024 * 1024 },
    )

    mgr.engines[size] = child

    child.stdout.on('data', (chunk) => {
        flushJsonLines(mgr, mgr.stdoutBuffers, size, chunk)
    })

    child.stderr.on('data', (chunk) => {
        flushJsonLines(mgr, mgr.stderrBuffers, size, chunk)
    })

    child.on('error', (err) => {
        console.error(`[WebKata] Engine ${size} error:`, err.message)
    })

    child.on('close', (code, signal) => {
        if (mgr.engines[size] === child) {
            delete mgr.engines[size]
        }
        if (mgr.shuttingDown) return

        console.log(`${new Date().toISOString()} Engine ${size} accidentally exited (code=${code}, signal=${signal})`)
        setTimeout(() => {
            if (mgr.shuttingDown) return
            const restarted = spawnEngine(mgr, paths, size)
            if (restarted && restarted.stdin && !restarted.stdin.destroyed) {
                for (const qid in mgr.queryCache[size]) {
                    restarted.stdin.write(mgr.queryCache[size][qid])
                }
            }
        }, 1000)
    })

    return child
}

function registerShutdownHooks(mgr) {
    if (mgr.hooksRegistered) return
    mgr.hooksRegistered = true

    const cleanup = () => {
        mgr.shuttingDown = true
        for (const size of SIZES) {
            const child = mgr.engines[size]
            if (child && !child.killed) {
                try {
                    child.kill()
                } catch {
                    // ignore
                }
            }
        }
    }

    process.once('SIGINT', cleanup)
    process.once('SIGTERM', cleanup)
    process.once('exit', cleanup)
}

export function ensureEnginesStarted() {
    const mgr = getManager()
    if (mgr.started) return mgr

    mgr.started = true
    mgr.shuttingDown = false
    registerShutdownHooks(mgr)

    const paths = getEnginePaths(resolveEngineDir())
    console.log(`[WebKata] Eager-loading KataGo engines (${SIZES.join(', ')}) from ${paths.engineDir}`)
    for (const size of SIZES) {
        spawnEngine(mgr, paths, size)
    }

    return mgr
}

export function queryEngine(size, qid, query, timeoutMs = 60000) {
    const mgr = ensureEnginesStarted()
    const engine = mgr.engines[size]

    if (!engine || !engine.stdin || engine.stdin.destroyed) {
        return Promise.reject(new Error(`KataGo engine ${size} is not running`))
    }

    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
            mgr.emitter.removeListener(qid, onResult)
            delete mgr.queryCache[size][qid]
            reject(new Error(`KataGo engine ${size} query timed out`))
        }, timeoutMs)

        function onResult(result) {
            clearTimeout(timer)
            delete mgr.queryCache[size][qid]
            resolve(result)
        }

        mgr.emitter.once(qid, onResult)
        mgr.queryCache[size][qid] = query

        try {
            engine.stdin.write(query)
        } catch (err) {
            clearTimeout(timer)
            mgr.emitter.removeListener(qid, onResult)
            delete mgr.queryCache[size][qid]
            reject(err)
        }
    })
}
