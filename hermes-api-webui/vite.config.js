var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
var __asyncValues = (this && this.__asyncValues) || function (o) {
    if (!Symbol.asyncIterator) throw new TypeError("Symbol.asyncIterator is not defined.");
    var m = o[Symbol.asyncIterator], i;
    return m ? m.call(o) : (o = typeof __values === "function" ? __values(o) : o[Symbol.iterator](), i = {}, verb("next"), verb("throw"), verb("return"), i[Symbol.asyncIterator] = function () { return this; }, i);
    function verb(n) { i[n] = o[n] && function (v) { return new Promise(function (resolve, reject) { v = o[n](v), settle(resolve, reject, v.done, v.value); }); }; }
    function settle(resolve, reject, d, v) { Promise.resolve(v).then(function(v) { resolve({ value: v, done: d }); }, reject); }
};
import { Readable } from 'node:stream';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
var PROXY_PREFIX = '/__hermes_proxy__';
var SKIPPED_REQUEST_HEADERS = new Set([
    'connection',
    'content-length',
    'expect',
    'host',
    'keep-alive',
    'origin',
    'proxy-connection',
    'referer',
    'sec-fetch-dest',
    'sec-fetch-mode',
    'sec-fetch-site',
    'te',
    'trailer',
    'transfer-encoding',
    'upgrade',
    'x-hermes-target',
]);
function normalizeTarget(rawTarget) {
    var withProtocol = /^[a-z]+:\/\//i.test(rawTarget)
        ? rawTarget
        : "http://".concat(rawTarget);
    var url = new URL(withProtocol);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        throw new Error('Only http and https endpoints are supported.');
    }
    url.pathname = url.pathname.replace(/\/+$/, '') || '/';
    url.search = '';
    url.hash = '';
    return url;
}
function readRequestBody(request) {
    return __awaiter(this, void 0, void 0, function () {
        var method, chunks, chunk, e_1_1;
        var _a, request_1, request_1_1;
        var _b, e_1, _c, _d;
        return __generator(this, function (_e) {
            switch (_e.label) {
                case 0:
                    method = (request.method || 'GET').toUpperCase();
                    if (method === 'GET' || method === 'HEAD') {
                        return [2 /*return*/, undefined];
                    }
                    chunks = [];
                    _e.label = 1;
                case 1:
                    _e.trys.push([1, 6, 7, 12]);
                    _a = true, request_1 = __asyncValues(request);
                    _e.label = 2;
                case 2: return [4 /*yield*/, request_1.next()];
                case 3:
                    if (!(request_1_1 = _e.sent(), _b = request_1_1.done, !_b)) return [3 /*break*/, 5];
                    _d = request_1_1.value;
                    _a = false;
                    chunk = _d;
                    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
                    _e.label = 4;
                case 4:
                    _a = true;
                    return [3 /*break*/, 2];
                case 5: return [3 /*break*/, 12];
                case 6:
                    e_1_1 = _e.sent();
                    e_1 = { error: e_1_1 };
                    return [3 /*break*/, 12];
                case 7:
                    _e.trys.push([7, , 10, 11]);
                    if (!(!_a && !_b && (_c = request_1.return))) return [3 /*break*/, 9];
                    return [4 /*yield*/, _c.call(request_1)];
                case 8:
                    _e.sent();
                    _e.label = 9;
                case 9: return [3 /*break*/, 11];
                case 10:
                    if (e_1) throw e_1.error;
                    return [7 /*endfinally*/];
                case 11: return [7 /*endfinally*/];
                case 12:
                    if (chunks.length === 0) {
                        return [2 /*return*/, undefined];
                    }
                    return [2 /*return*/, Buffer.concat(chunks)];
            }
        });
    });
}
function copyUpstreamHeaders(response, serverResponse) {
    response.headers.forEach(function (value, key) {
        if (key.toLowerCase() === 'transfer-encoding') {
            return;
        }
        serverResponse.setHeader(key, value);
    });
}
function proxyHermesRequest(request, response) {
    return __awaiter(this, void 0, void 0, function () {
        var requestUrl, proxyPath, targetHeader, targetValue, target, upstreamUrl, body, headers, requestId, _i, _a, _b, key, value, upstreamResponse, upstreamStream;
        return __generator(this, function (_c) {
            switch (_c.label) {
                case 0:
                    requestUrl = request.url || '/';
                    proxyPath = requestUrl.slice(PROXY_PREFIX.length) || '/';
                    targetHeader = request.headers['x-hermes-target'];
                    targetValue = Array.isArray(targetHeader) ? targetHeader[0] : targetHeader;
                    if (!targetValue) {
                        response.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
                        response.end(JSON.stringify({ error: 'Missing x-hermes-target header.' }));
                        return [2 /*return*/];
                    }
                    try {
                        target = normalizeTarget(targetValue);
                    }
                    catch (error) {
                        response.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
                        response.end(JSON.stringify({
                            error: error instanceof Error ? error.message : 'Invalid target URL.',
                        }));
                        return [2 /*return*/];
                    }
                    upstreamUrl = new URL(proxyPath.startsWith('/') ? proxyPath : "/".concat(proxyPath), target);
                    return [4 /*yield*/, readRequestBody(request)];
                case 1:
                    body = _c.sent();
                    headers = new Headers();
                    requestId = "".concat(Date.now().toString(36), "-").concat(Math.random().toString(36).slice(2, 8));
                    for (_i = 0, _a = Object.entries(request.headers); _i < _a.length; _i++) {
                        _b = _a[_i], key = _b[0], value = _b[1];
                        if (!value || SKIPPED_REQUEST_HEADERS.has(key.toLowerCase())) {
                            continue;
                        }
                        headers.set(key, Array.isArray(value) ? value.join(', ') : value);
                    }
                    console.info("[hermes-proxy:".concat(requestId, "] ").concat(request.method || 'GET', " ").concat(requestUrl, " -> ").concat(upstreamUrl.toString()));
                    return [4 /*yield*/, fetch(upstreamUrl, {
                            method: request.method || 'GET',
                            headers: headers,
                            body: body ? new Uint8Array(body) : undefined,
                        })];
                case 2:
                    upstreamResponse = _c.sent();
                    console.info("[hermes-proxy:".concat(requestId, "] upstream status ").concat(upstreamResponse.status));
                    response.statusCode = upstreamResponse.status;
                    response.setHeader('x-hermes-proxy-id', requestId);
                    copyUpstreamHeaders(upstreamResponse, response);
                    if (!upstreamResponse.body) {
                        response.end();
                        return [2 /*return*/];
                    }
                    upstreamStream = Readable.fromWeb(upstreamResponse.body);
                    upstreamStream.pipe(response);
                    return [2 /*return*/];
            }
        });
    });
}
function runtimeHermesProxy() {
    var middleware = function (request, response, next) {
        if (!(request.url || '').startsWith(PROXY_PREFIX)) {
            next();
            return;
        }
        proxyHermesRequest(request, response).catch(function (error) {
            console.error("[hermes-proxy] request failed: ".concat(error instanceof Error ? error.stack || error.message : String(error)));
            response.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
            response.end(JSON.stringify({
                error: error instanceof Error
                    ? error.message
                    : 'Failed to proxy request to Hermes.',
            }));
        });
    };
    return {
        name: 'runtime-hermes-proxy',
        configureServer: function (server) {
            server.middlewares.use(middleware);
        },
        configurePreviewServer: function (server) {
            server.middlewares.use(middleware);
        },
    };
}
export default defineConfig({
    plugins: [react(), tailwindcss(), runtimeHermesProxy()],
    build: {
        rollupOptions: {
            output: {
                manualChunks: function (id) {
                    if (id.includes('node_modules/streamdown')) {
                        return 'streamdown';
                    }
                    if (id.includes('node_modules/react') ||
                        id.includes('node_modules/react-dom')) {
                        return 'react-vendor';
                    }
                },
            },
        },
    },
    server: {
        host: '0.0.0.0',
        port: 5173,
    },
    preview: {
        host: '0.0.0.0',
        port: 4173,
    },
});
