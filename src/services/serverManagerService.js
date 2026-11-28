import axiosInstance from './axiosInstance'

const base = '/api/admin/server-manager'
const privateRequest = { sensitive: true, timeout: 40000 }

// VM is the source of truth. Job history, configuration, builds and logs are not
// persisted in browser storage. Existing auth/refresh interceptors are reused.
const serverManagerService = {
  overview: (signal) => axiosInstance.get(base + '/overview', { ...privateRequest, signal }),
  job: (id, signal) => axiosInstance.get(base + '/jobs/' + encodeURIComponent(id), { ...privateRequest, signal }),
  submit: (body) => axiosInstance.post(base + '/jobs', body, privateRequest),
  closeRoom: (id) => axiosInstance.post(base + '/rooms/' + encodeURIComponent(id) + '/close', {}, privateRequest),
  environment: (app, signal) => axiosInstance.get(base + '/env', { ...privateRequest, signal, params: { app } }),
  download: (id) => axiosInstance.get(base + '/client-builds/' + encodeURIComponent(id) + '/download', {
    ...privateRequest, responseType: 'blob', timeout: 600000,
  }),
}
export default serverManagerService
