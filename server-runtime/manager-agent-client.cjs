'use strict';
// Server-only transport for a BE controller that already enforces authentication
// and administrator permissions. This module exposes no HTTP endpoint.
const ACTIONS = {
  CLIENT: ['Branches', 'Build'],
  GAME: ['Branches', 'Build', 'Deploy', 'Backup', 'Rollback', 'Probe', 'SaveBackendConfig'],
  BE: ['Branches', 'Deploy', 'Rollback', 'Status', 'SaveEnv'],
  FE: ['Branches', 'Deploy', 'Rollback', 'Status', 'SaveEnv'],
};
function valid(value, pattern, name) {
  if (typeof value !== 'string' || !pattern.test(value)) throw new Error('Invalid ' + name);
  return value;
}
class ManagerAgentClient {
  constructor({baseUrl = 'http://127.0.0.1:8787', allowEnvironmentAccess = false,
    fetchImpl = globalThis.fetch} = {}) {
    const url = new URL(baseUrl);
    if (url.protocol !== 'http:' || url.hostname !== '127.0.0.1' ||
        url.pathname !== '/' || url.search || url.hash || url.username || url.password) {
      throw new Error('Manager agent must use a loopback origin');
    }
    if (typeof fetchImpl !== 'function') throw new Error('Node fetch is required');
    this.origin = url.origin;
    this.allowEnvironmentAccess = allowEnvironmentAccess;
    this.fetch = fetchImpl;
  }
  async #request(method, route, body, stream = false) {
    const headers = {};
    if (method === 'POST') {
      headers.Origin = this.origin;
      headers['X-Manager-Action'] = '1';
      headers['Content-Type'] = 'application/json';
    }
    const response = await this.fetch(this.origin + route, {
      method, headers, redirect: 'error', signal: AbortSignal.timeout(stream ? 600000 : 20000),
      ...(body === undefined ? {} : {body: JSON.stringify(body)}),
    });
    if (!response.ok) {
      // Do not forward an arbitrary upstream response body into public errors/logs.
      const error = new Error('Manager agent returned HTTP ' + response.status);
      error.status = response.status;
      throw error;
    }
    return stream ? response : response.json();
  }
  overview() { return this.#request('GET', '/api/overview'); }
  job(id) {
    valid(id, /^[a-f0-9]{32}$/, 'job id');
    return this.#request('GET', '/api/jobs/' + id);
  }
  submit(input) {
    if (!input || !Object.hasOwn(ACTIONS, input.target) ||
        !ACTIONS[input.target].includes(input.action)) throw new Error('Invalid job');
    const body = {target: input.target, action: input.action};
    const {target, action} = body;
    if (action === 'SaveBackendConfig') {
      this.requireEnvironmentAccess();
      if (typeof input.backendUrl !== 'string' || input.backendUrl.length > 2048 ||
          typeof (input.serverToken ?? '') !== 'string' || (input.serverToken || '').length > 512) throw new Error('Invalid backend config');
      body.backendUrl = input.backendUrl;
      body.serverToken = input.serverToken || '';
    }
    if (action === 'Build' || (action === 'Deploy' && target !== 'GAME')) {
      valid(input.branch, /^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,150}$/, 'branch');
      if (input.branch.includes('..')) throw new Error('Invalid branch');
      body.branch = input.branch;
    }
    if (target === 'GAME' && action === 'Build') {
      if (!Number.isInteger(input.duration) || input.duration < 30 || input.duration > 7200) {
        throw new Error('Invalid duration');
      }
      body.duration = input.duration;
    }
    if (target === 'GAME' && ['Deploy', 'Rollback'].includes(action)) {
      body.version = valid(input.version, /^[a-zA-Z0-9_-]{1,90}$/, 'version');
    }
    if (action === 'SaveEnv') {
      this.requireEnvironmentAccess();
      if (typeof input.env !== 'string' || input.env.length > 64000) throw new Error('Invalid env');
      body.env = input.env;
    }
    return this.#request('POST', '/api/jobs', body);
  }
  closeRoom(id) {
    valid(id, /^[A-Z0-9]{6}$/, 'room id');
    return this.#request('POST', '/api/rooms/' + id + '/close');
  }
  environment(app) {
    this.requireEnvironmentAccess();
    valid(app, /^(BE|FE)$/, 'app');
    return this.#request('GET', '/api/env?app=' + app);
  }
  download(id) {
    valid(id, /^[a-zA-Z0-9_-]{1,90}$/, 'client build id');
    return this.#request('GET', '/api/client-builds/' + id + '/download', undefined, true);
  }
  requireEnvironmentAccess() {
    if (!this.allowEnvironmentAccess) throw new Error('Environment access is disabled');
  }
}
module.exports = {ManagerAgentClient};
